const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createApp } = require('../server');

describe('MechForge Security Test Suite', () => {
  let server;
  let baseUrl;
  let tmpDir;

  before(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mechforge-sec-'));
    const app = createApp({ dataDir: tmpDir, rateLimitMax: 40 });
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        baseUrl = `http://127.0.0.1:${server.address().port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('sets strict security headers and hides x-powered-by', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.headers.get('x-powered-by'), null);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('x-frame-options'), 'DENY');
    assert.equal(res.headers.get('referrer-policy'), 'no-referrer');
    assert.ok(res.headers.get('content-security-policy').includes("frame-ancestors 'none'"));
  });

  it('escapes XSS payloads in generated HTML and SVG artifacts', async () => {
    const xss = '<script>alert("xss")</script><img src=x onerror=alert(1)>';
    const webRes = await fetch(`${baseUrl}/api/forge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'Website', prompt: xss }),
    }).then((r) => r.json());
    assert.ok(!webRes.project.artifact.content.includes('<script>alert'));
    assert.ok(webRes.project.artifact.content.includes('&lt;script&gt;alert'));

    const svgRes = await fetch(`${baseUrl}/api/forge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'SVG', prompt: xss }),
    }).then((r) => r.json());
    assert.ok(!svgRes.project.artifact.content.includes('<script>alert'));
  });

  it('blocks path traversal and malformed IDs on project endpoints', async () => {
    for (const badId of ['..%2F..%2Fetc%2Fpasswd', 'bad$id!', 'a'.repeat(80)]) {
      const getRes = await fetch(`${baseUrl}/api/projects/${badId}`);
      assert.equal(getRes.status, 400);
      const prevRes = await fetch(`${baseUrl}/api/projects/${badId}/preview`);
      assert.equal(prevRes.status, 400);
      const refRes = await fetch(`${baseUrl}/api/projects/${badId}/refine`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refinement: 'test' }),
      });
      assert.equal(refRes.status, 400);
      const delRes = await fetch(`${baseUrl}/api/projects/${badId}`, { method: 'DELETE' });
      assert.equal(delRes.status, 400);
    }
  });

  it('never leaks user-supplied AI API keys in responses', async () => {
    const fakeKey = 'SECRET_KEY_SHOULD_NOT_LEAK_12345';
    const res = await fetch(`${baseUrl}/api/forge`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-ai-provider': 'openai',
        'x-ai-api-key': fakeKey,
      },
      body: JSON.stringify({ mode: 'Website', prompt: 'Build a notes app' }),
    });
    const text = await res.text();
    assert.equal(res.status, 201);
    assert.ok(!text.includes(fakeKey));
  });

  it('rejects invalid modes, options, disallowed attachments, and oversized payloads', async () => {
    const badMode = await fetch(`${baseUrl}/api/forge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'ShellExec', prompt: 'whoami' }),
    });
    assert.equal(badMode.status, 400);

    const badOpt = await fetch(`${baseUrl}/api/forge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'Website', option: 'RootAccess', prompt: 'test' }),
    });
    assert.equal(badOpt.status, 400);

    const badAttach = await fetch(`${baseUrl}/api/forge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'Text-to-Speech',
        prompt: 'hello',
        attachments: [{ type: 'Code', name: 'evil.js', size: 100 }],
      }),
    });
    assert.equal(badAttach.status, 400);

    const hugePrompt = await fetch(`${baseUrl}/api/forge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'Website', prompt: 'a'.repeat(4001) }),
    });
    assert.equal(hugePrompt.status, 400);

    const hugeBody = await fetch(`${baseUrl}/api/forge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'Website', prompt: 'x'.repeat(1_100_000) }),
    });
    assert.equal(hugeBody.status, 413);
  });

  it('enforces password policy, cookie flags, and rejects invalid credentials', async () => {
    const weak = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'bob@mechforge.test', password: '123' }),
    });
    assert.equal(weak.status, 400);

    const ok = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'bob@mechforge.test', password: 'ValidPassword123!' }),
    });
    assert.equal(ok.status, 201);
    const cookieHeader = ok.headers.get('set-cookie');
    assert.ok(cookieHeader.includes('HttpOnly'));
    assert.ok(cookieHeader.includes('SameSite=Strict'));

    const badLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'bob@mechforge.test', password: 'WrongPassword' }),
    });
    assert.equal(badLogin.status, 401);
  });

  it('enforces API rate limiting', async () => {
    let got429 = false;
    for (let i = 0; i < 45; i++) {
      const r = await fetch(`${baseUrl}/api/health`);
      if (r.status === 429) {
        got429 = true;
        break;
      }
    }
    assert.equal(got429, true);
  });
});
