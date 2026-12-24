const { escapeHtml, safeJsonForScript } = require('./security');

function buildWebsiteHtml(prompt, option) {
  const safePrompt = escapeHtml(prompt);
  const safeTier = escapeHtml(option || 'Fast');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>MechForge Website Preview</title>
<style>
  :root { font-family: system-ui, -apple-system, sans-serif; color: #18181b; background: #faf9f6; }
  body { margin: 0; padding: 32px; line-height: 1.5; }
  .shell { max-width: 820px; margin: 0 auto; background: #fff; border: 1px solid #e4e4e7; border-radius: 18px; padding: 28px; box-shadow: 0 12px 30px rgba(0,0,0,0.05); }
  .badge { display: inline-block; font-size: 12px; font-weight: 600; padding: 4px 10px; border-radius: 999px; background: #dbeafe; color: #1d4ed8; }
  h1 { font-size: 28px; margin: 12px 0 8px; }
  p { color: #52525b; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 14px; margin-top: 22px; }
  .card { border: 1px solid #e4e4e7; border-radius: 12px; padding: 16px; background: #fafafa; }
  .btn { margin-top: 18px; padding: 10px 18px; border: 0; border-radius: 10px; background: #18181b; color: #fff; cursor: pointer; font-weight: 600; }
</style>
</head>
<body>
  <div class="shell">
    <span class="badge">MechForge · Website (${safeTier})</span>
    <h1>${safePrompt}</h1>
    <p>Generated cleanly in a sandboxed preview. Interactive controls below demonstrate the live layout.</p>
    <div class="grid">
      <div class="card"><strong>Overview</strong><p>Responsive layout tailored to your prompt.</p></div>
      <div class="card"><strong>Architecture</strong><p>Tier: ${safeTier} · Zero external trackers.</p></div>
      <div class="card"><strong>Interactive State</strong><p id="counter">Clicks: 0</p></div>
    </div>
    <button class="btn" id="actBtn">Test Interactive Action</button>
  </div>
  <script>
    let n = 0;
    document.getElementById('actBtn').addEventListener('click', () => {
      n += 1;
      document.getElementById('counter').textContent = 'Clicks: ' + n;
    });
  </script>
</body>
</html>`;
}

function buildMobileHtml(prompt, option) {
  const safePrompt = escapeHtml(prompt);
  const safeFw = escapeHtml(option || 'React Native');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<style>
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #f4f4f5; font-family: system-ui, sans-serif; }
  .phone { width: 300px; height: 540px; border: 10px solid #18181b; border-radius: 36px; background: #fff; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 20px 45px rgba(0,0,0,0.14); }
  .notch { width: 110px; height: 20px; background: #18181b; border-radius: 0 0 14px 14px; margin: 0 auto; }
  .screen { padding: 18px; flex: 1; display: flex; flex-direction: column; gap: 12px; }
  .pill { align-self: flex-start; font-size: 11px; font-weight: 600; background: #ede9fe; color: #6d28d9; padding: 4px 10px; border-radius: 999px; }
  .card { background: #faf5ff; border: 1px solid #e9d5ff; border-radius: 14px; padding: 14px; }
  .tabbar { display: flex; justify-content: space-around; padding: 10px; border-top: 1px solid #e4e4e7; font-size: 12px; color: #52525b; }
  button { background: #6d28d9; color: #fff; border: 0; border-radius: 10px; padding: 10px; font-weight: 600; cursor: pointer; }
</style>
</head>
<body>
  <div class="phone">
    <div class="notch"></div>
    <div class="screen">
      <span class="pill">${safeFw}</span>
      <h2 style="margin:0;font-size:18px;">${safePrompt}</h2>
      <div class="card"><strong id="status">Ready</strong><p style="margin:6px 0 0;font-size:13px;color:#52525b;">Tap below to test mobile interaction.</p></div>
      <button id="tap">Run Action</button>
    </div>
    <div class="tabbar"><span>Home</span><span>Explore</span><span>Profile</span></div>
  </div>
  <script>
    let taps = 0;
    document.getElementById('tap').addEventListener('click', () => {
      taps += 1;
      document.getElementById('status').textContent = 'Activated (' + taps + ')';
    });
  </script>
</body>
</html>`;
}

function buildCodeArtHtml(prompt) {
  const safePrompt = escapeHtml(prompt);
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<style>
  body { margin: 0; background: #09090b; color: #fff; font-family: system-ui, sans-serif; overflow: hidden; }
  canvas { display: block; width: 100vw; height: 100vh; }
  .caption { position: fixed; left: 16px; bottom: 16px; background: rgba(24,24,27,0.75); padding: 8px 14px; border-radius: 999px; font-size: 12px; border: 1px solid rgba(255,255,255,0.15); }
</style>
</head>
<body>
  <canvas id="c"></canvas>
  <div class="caption">Code Art · ${safePrompt}</div>
  <script>
    const c = document.getElementById('c');
    const ctx = c.getContext('2d');
    function resize() { c.width = innerWidth; c.height = innerHeight; }
    resize(); addEventListener('resize', resize);
    const pts = Array.from({ length: 48 }, (_, i) => ({
      x: Math.random() * innerWidth, y: Math.random() * innerHeight,
      vx: (Math.random() - 0.5) * 1.6, vy: (Math.random() - 0.5) * 1.6,
      hue: (i * 11) % 360
    }));
    function tick() {
      ctx.fillStyle = 'rgba(9,9,11,0.14)';
      ctx.fillRect(0, 0, c.width, c.height);
      for (const p of pts) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > c.width) p.vx *= -1;
        if (p.y < 0 || p.y > c.height) p.vy *= -1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
        ctx.fillStyle = 'hsl(' + p.hue + ',85%,65%)';
        ctx.fill();
      }
      requestAnimationFrame(tick);
    }
    tick();
  </script>
</body>
</html>`;
}

function buildGameHtml(prompt) {
  const safePrompt = escapeHtml(prompt);
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<style>
  body { margin: 0; background: #111827; color: #f9fafb; font-family: system-ui, sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; }
  canvas { border: 2px solid #4f46e5; border-radius: 12px; background: #030712; }
  .hud { margin-bottom: 10px; font-size: 14px; }
</style>
</head>
<body>
  <div class="hud"><strong>${safePrompt}</strong> · Score: <span id="sc">0</span> (Move mouse to play)</div>
  <canvas id="g" width="460" height="280"></canvas>
  <script>
    const c = document.getElementById('g'), ctx = c.getContext('2d'), sc = document.getElementById('sc');
    let px = 190, bx = 230, by = 140, vx = 3, vy = -3, score = 0;
    c.addEventListener('mousemove', (e) => {
      const r = c.getBoundingClientRect();
      px = Math.max(0, Math.min(c.width - 80, e.clientX - r.left - 40));
    });
    function loop() {
      ctx.clearRect(0, 0, c.width, c.height);
      bx += vx; by += vy;
      if (bx < 8 || bx > c.width - 8) vx *= -1;
      if (by < 8) vy *= -1;
      if (by > c.height - 24 && bx > px && bx < px + 80) {
        vy = -Math.abs(vy); score += 1; sc.textContent = String(score);
      } else if (by > c.height) {
        bx = 230; by = 120; vy = -3; score = 0; sc.textContent = '0';
      }
      ctx.fillStyle = '#818cf8'; ctx.fillRect(px, c.height - 16, 80, 10);
      ctx.beginPath(); ctx.arc(bx, by, 7, 0, Math.PI * 2); ctx.fillStyle = '#34d399'; ctx.fill();
      requestAnimationFrame(loop);
    }
    loop();
  </script>
</body>
</html>`;
}

function buildSvgMarkup(prompt) {
  const safePrompt = escapeHtml(prompt.slice(0, 48));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="640" height="360">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#faf9f6"/>
      <stop offset="100%" stop-color="#e7e5e4"/>
    </linearGradient>
    <linearGradient id="forge" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#2f5d50"/>
      <stop offset="100%" stop-color="#18181b"/>
    </linearGradient>
  </defs>
  <rect width="640" height="360" rx="24" fill="url(#bg)"/>
  <circle cx="320" cy="160" r="88" fill="url(#forge)" opacity="0.12"/>
  <path d="M240 185 L400 185 L376 232 L264 232 Z" fill="url(#forge)"/>
  <path d="M275 140 L320 96 L365 140 L320 165 Z" fill="#d97706" opacity="0.88"/>
  <text x="320" y="290" text-anchor="middle" font-family="Georgia, serif" font-size="20" fill="#18181b">${safePrompt}</text>
  <text x="320" y="318" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" fill="#71717a">Forged by MechForge</text>
</svg>`;
}

function build3dHtml(prompt, option) {
  const safePrompt = escapeHtml(prompt);
  const safeOpt = escapeHtml(option || 'Fast');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<style>
  body { margin: 0; background: #0f172a; color: #e2e8f0; font-family: system-ui, sans-serif; display: grid; place-items: center; height: 100vh; }
  .label { position: fixed; top: 14px; left: 16px; font-size: 12px; background: rgba(15,23,42,0.8); padding: 6px 12px; border-radius: 999px; border: 1px solid #334155; }
</style>
</head>
<body>
  <div class="label">3D Asset (${safeOpt}) · ${safePrompt}</div>
  <canvas id="c" width="460" height="320"></canvas>
  <script>
    const c = document.getElementById('c'), ctx = c.getContext('2d');
    const verts = [[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]];
    const edges = [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
    let a = 0;
    function draw() {
      a += 0.02;
      ctx.clearRect(0, 0, c.width, c.height);
      const proj = verts.map(([x, y, z]) => {
        const rx = x * Math.cos(a) - z * Math.sin(a);
        const rz = x * Math.sin(a) + z * Math.cos(a);
        const ry = y * Math.cos(a * 0.6) - rz * Math.sin(a * 0.6);
        const fz = y * Math.sin(a * 0.6) + rz * Math.cos(a * 0.6) + 4;
        return [c.width / 2 + (rx * 180) / fz, c.height / 2 + (ry * 180) / fz];
      });
      ctx.strokeStyle = '#34d399'; ctx.lineWidth = 2;
      for (const [i, j] of edges) {
        ctx.beginPath(); ctx.moveTo(proj[i][0], proj[i][1]); ctx.lineTo(proj[j][0], proj[j][1]); ctx.stroke();
      }
      requestAnimationFrame(draw);
    }
    draw();
  </script>
</body>
</html>`;
}

function forgeArtifact({ mode, prompt, option, voiceStyle, attachments }) {
  const createdAt = new Date().toISOString();
  const base = { mode, option, createdAt, attachmentCount: attachments.length };

  switch (mode) {
    case 'Website': {
      const html = buildWebsiteHtml(prompt, option);
      return { ...base, kind: 'html', filename: 'mechforge-website.html', mime: 'text/html', content: html };
    }
    case 'Mobile App': {
      const html = buildMobileHtml(prompt, option);
      return { ...base, kind: 'html', filename: 'mechforge-mobile-preview.html', mime: 'text/html', content: html };
    }
    case 'Code Art':
    case 'Code to Video': {
      const html = buildCodeArtHtml(prompt);
      return { ...base, kind: 'html', filename: 'mechforge-motion.html', mime: 'text/html', content: html };
    }
    case 'Game': {
      const html = buildGameHtml(prompt);
      return { ...base, kind: 'html', filename: 'mechforge-game.html', mime: 'text/html', content: html };
    }
    case '3D Asset': {
      const html = build3dHtml(prompt, option);
      return { ...base, kind: 'html', filename: 'mechforge-3d-preview.html', mime: 'text/html', content: html };
    }
    case 'Image':
    case 'SVG': {
      const svg = buildSvgMarkup(prompt);
      return { ...base, kind: 'svg', filename: 'mechforge-graphic.svg', mime: 'image/svg+xml', content: svg };
    }
    case 'Spreadsheet': {
      const rows = [
        ['Item', 'Category', 'Status', 'Estimate'],
        [prompt.slice(0, 40), 'Core', 'Ready', '$1,200'],
        ['Verification & QA', 'Security', 'Passed', '$400'],
        ['Deployment', 'Release', 'Scheduled', '$250'],
      ];
      return { ...base, kind: 'spreadsheet', filename: 'mechforge-sheet.csv', mime: 'text/csv', rows };
    }
    case 'Slides': {
      const slides = [
        { title: prompt.slice(0, 50), body: 'Generated by MechForge Slide Studio' },
        { title: 'Problem & Opportunity', body: 'Streamlined workflow tailored to your prompt.' },
        { title: 'Execution Plan', body: 'Modular architecture, automated security checks, rapid iteration.' },
      ];
      return { ...base, kind: 'slides', filename: 'mechforge-slides.json', mime: 'application/json', slides };
    }
    case 'PDF': {
      const doc = {
        title: prompt.slice(0, 70),
        sections: [
          { heading: 'Executive Summary', text: `MechForge prepared this structured document for: ${prompt}` },
          { heading: 'Key Deliverables', text: 'Validated structure, clean typography, ready to print or save as PDF.' },
        ],
      };
      return { ...base, kind: 'document', filename: 'mechforge-brief.txt', mime: 'text/plain', doc };
    }
    case 'Text-to-Speech': {
      return {
        ...base,
        kind: 'speech',
        filename: 'mechforge-speech.txt',
        mime: 'text/plain',
        script: prompt,
        voiceStyle: voiceStyle || 'Neutral, clear narrator',
        meta: safeJsonForScript({ mode, voiceStyle }),
      };
    }
    default: {
      const html = buildWebsiteHtml(prompt, option);
      return { ...base, kind: 'html', filename: 'mechforge-output.html', mime: 'text/html', content: html };
    }
  }
}

module.exports = { forgeArtifact };
