const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createApp } = require('../server');

describe('MechForge Functional API Suite', () => {
  let server;
  let baseUrl;
  let tmpDir;

  before(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mechforge-fn-'));
    const app = createApp({ dataDir: tmpDir, rateLimitMax: 500 });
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

  it('serves health, index.html, and config with all 12 modes and 13 languages', async () => {
    const html = await fetch(`${baseUrl}/`).then((r) => {
      assert.equal(r.status, 200);
      return r.text();
    });
    assert.ok(html.includes('<title>MechForge'));

    const h = await fetch(`${baseUrl}/api/health`).then((r) => r.json());
    assert.equal(h.ok, true);
    assert.equal(h.app, 'MechForge');

    const cfg = await fetch(`${baseUrl}/api/config`).then((r) => r.json());
    assert.equal(cfg.modes.length, 12);
    assert.equal(cfg.languages.length, 13);
    for (const l of cfg.languages) {
      assert.ok(cfg.translations[l.code], `Missing translation for ${l.code}`);
    }
  });

  it('builds real tailored apps for specific prompts and supports refine', async () => {
    const calc = await fetch(`${baseUrl}/api/forge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'Website', prompt: 'Build a working calculator with dark mode' }),
    }).then((r) => r.json());
    assert.ok(calc.project.artifact.content.includes('Calculator'));

    const snake = await fetch(`${baseUrl}/api/forge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'Game', prompt: 'Build a classic Snake game' }),
    }).then((r) => r.json());
    assert.ok(snake.project.artifact.content.includes('ArrowUp'));

    const refined = await fetch(`${baseUrl}/api/projects/${calc.project.id}/refine`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refinement: 'add light theme toggle' }),
    });
    assert.equal(refined.status, 201);
    const refData = await refined.json();
    assert.ok(refData.project.prompt.includes('add light theme toggle'));

    const fallback = await fetch(`${baseUrl}/api/forge`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-ai-provider': 'gemini',
        'x-ai-api-key': 'invalid-test-key',
      },
      body: JSON.stringify({ mode: 'Website', prompt: 'Build a todo task manager' }),
    });
    assert.equal(fallback.status, 201);
    const fbData = await fallback.json();
    assert.equal(fbData.project.artifact.engine, 'MechForge Built-in Builder');
    assert.ok(fbData.project.artifact.content.includes('Add Task'));
  });

  it('forges outputs for all 12 creation modes', async () => {
    const cases = [
      { mode: 'Website', option: 'Pro', prompt: 'Portfolio site' },
      { mode: 'Mobile App', option: 'Android', prompt: 'Meditation timer' },
      { mode: 'Code Art', prompt: 'Particle field' },
      { mode: 'Code to Video', prompt: 'Product reveal' },
      { mode: 'PDF', prompt: 'Project brief' },
      { mode: 'Spreadsheet', prompt: 'Monthly budget' },
      { mode: 'Image', option: '16:9', prompt: 'Astronaut cat' },
      { mode: 'Game', prompt: 'Brick breaker' },
      { mode: 'Text-to-Speech', prompt: 'Hello MechForge', voiceStyle: 'Warm British narrator' },
      { mode: 'Slides', prompt: 'Pitch deck' },
      { mode: '3D Asset', option: 'Max', prompt: 'Low-poly island' },
      { mode: 'SVG', prompt: 'Geometric anvil logo' },
    ];

    for (const payload of cases) {
      const res = await fetch(`${baseUrl}/api/forge`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      assert.equal(res.status, 201, `Failed on mode ${payload.mode}`);
      const data = await res.json();
      assert.equal(data.project.mode, payload.mode);
      assert.ok(data.project.artifact);
    }
  });

  it('supports library listing, searching, fetching, and deleting', async () => {
    const list = await fetch(`${baseUrl}/api/projects?q=Brick`).then((r) => r.json());
    assert.equal(list.items.length, 1);
    const id = list.items[0].id;

    const single = await fetch(`${baseUrl}/api/projects/${id}`).then((r) => r.json());
    assert.equal(single.project.id, id);

    const del = await fetch(`${baseUrl}/api/projects/${id}`, { method: 'DELETE' });
    assert.equal(del.status, 200);

    const afterDel = await fetch(`${baseUrl}/api/projects/${id}`);
    assert.equal(afterDel.status, 404);
  });

  it('filters leaderboards and models catalog', async () => {
    const lb = await fetch(`${baseUrl}/api/leaderboards?view=DesignArena&category=Code`).then((r) => r.json());
    assert.ok(lb.items.length > 0);
    assert.ok(lb.items.every((i) => i.view === 'DesignArena' && i.category === 'Code'));

    const models = await fetch(`${baseUrl}/api/models?license=Open%20Weights`).then((r) => r.json());
    assert.ok(models.items.length > 0);
    assert.ok(models.items.every((m) => m.license === 'Open Weights'));
  });

  it('isolates authenticated user projects from guest workspace', async () => {
    const reg = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'alice@mechforge.test', password: 'StrongPassword123!' }),
    });
    assert.equal(reg.status, 201);
    const cookie = reg.headers.get('set-cookie').split(';')[0];

    const forged = await fetch(`${baseUrl}/api/forge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ mode: 'Website', prompt: 'Alice private site' }),
    }).then((r) => r.json());

    const guestList = await fetch(`${baseUrl}/api/projects`).then((r) => r.json());
    assert.ok(!guestList.items.some((p) => p.id === forged.project.id));

    const aliceList = await fetch(`${baseUrl}/api/projects`, { headers: { Cookie: cookie } }).then((r) => r.json());
    assert.ok(aliceList.items.some((p) => p.id === forged.project.id));
  });
});
