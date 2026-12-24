const { escapeHtml, safeJsonForScript } = require('./security');
const { extractTitle, buildSmartWebsite, buildSmartGame } = require('./forgeBuilders');

function buildMobileHtml(prompt, option) {
  const title = extractTitle(prompt);
  const safeFw = escapeHtml(option || 'React Native');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<style>
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #f4f4f5; font-family: system-ui, sans-serif; }
  .phone { width: 310px; height: 540px; border: 10px solid #18181b; border-radius: 36px; background: #fff; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 20px 45px rgba(0,0,0,0.14); }
  .notch { width: 110px; height: 20px; background: #18181b; border-radius: 0 0 14px 14px; margin: 0 auto; }
  .screen { padding: 18px; flex: 1; display: flex; flex-direction: column; gap: 12px; overflow-y: auto; }
  .pill { align-self: flex-start; font-size: 11px; font-weight: 700; background: #ede9fe; color: #6d28d9; padding: 4px 10px; border-radius: 999px; }
  .card { background: #faf5ff; border: 1px solid #e9d5ff; border-radius: 14px; padding: 14px; }
  .tabbar { display: flex; justify-content: space-around; padding: 8px; border-top: 1px solid #e4e4e7; }
  .tabbar button { background: transparent; border: 0; color: #71717a; font-size: 12px; font-weight: 600; cursor: pointer; padding: 4px 8px; }
  .tabbar button.active { color: #6d28d9; }
  button.act { background: #6d28d9; color: #fff; border: 0; border-radius: 10px; padding: 10px; font-weight: 600; cursor: pointer; }
  input { border: 1px solid #d4d4d8; border-radius: 10px; padding: 8px 10px; width: 100%; box-sizing: border-box; }
</style>
</head>
<body>
  <div class="phone">
    <div class="notch"></div>
    <div class="screen" id="screen"></div>
    <div class="tabbar">
      <button type="button" data-tab="home" class="active">Home</button>
      <button type="button" data-tab="explore">Items</button>
      <button type="button" data-tab="profile">Profile</button>
    </div>
  </div>
  <script>
    let items = ['First item ready', 'Tap + to add more'], taps = 0;
    const sc = document.getElementById('screen');
    function show(tab) {
      document.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
      sc.textContent = '';
      const p = document.createElement('span'); p.className = 'pill'; p.textContent = ${safeJsonForScript(safeFw)};
      const h = document.createElement('h2'); h.style.margin = '0'; h.style.fontSize = '18px'; h.textContent = ${safeJsonForScript(title)};
      sc.append(p, h);
      if (tab === 'home') {
        const c = document.createElement('div'); c.className = 'card';
        const st = document.createElement('strong'); st.textContent = 'Actions run: ' + taps;
        const desc = document.createElement('p'); desc.style.fontSize = '13px'; desc.style.color = '#52525b'; desc.textContent = ${safeJsonForScript(prompt)};
        c.append(st, desc);
        const btn = document.createElement('button'); btn.className = 'act'; btn.textContent = 'Run Action';
        btn.addEventListener('click', () => { taps++; show('home'); });
        sc.append(c, btn);
      } else if (tab === 'explore') {
        const f = document.createElement('form'); f.style.display = 'flex'; f.style.gap = '6px';
        const inp = document.createElement('input'); inp.placeholder = 'New item...'; inp.required = true;
        const add = document.createElement('button'); add.className = 'act'; add.textContent = '+';
        f.append(inp, add);
        f.addEventListener('submit', e => { e.preventDefault(); items.unshift(inp.value.trim()); show('explore'); });
        sc.appendChild(f);
        items.forEach(it => { const c = document.createElement('div'); c.className = 'card'; c.textContent = it; sc.appendChild(c); });
      } else {
        const c = document.createElement('div'); c.className = 'card';
        c.textContent = 'Local preview running cleanly inside MechForge Mobile Simulator.';
        sc.appendChild(c);
      }
    }
    document.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => show(b.dataset.tab)));
    show('home');
  </script>
</body>
</html>`;
}

function buildCodeArtHtml(prompt, isVideo) {
  const safePrompt = escapeHtml(extractTitle(prompt));
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<style>
  body { margin: 0; background: #09090b; color: #fff; font-family: system-ui, sans-serif; overflow: hidden; }
  canvas { display: block; width: 100vw; height: 100vh; }
  .bar { position: fixed; left: 16px; right: 16px; bottom: 16px; display: flex; gap: 10px; align-items: center; background: rgba(24,24,27,0.82); padding: 8px 14px; border-radius: 999px; font-size: 12px; border: 1px solid rgba(255,255,255,0.16); }
  button { background: #2f5d50; color: #fff; border: 0; border-radius: 999px; padding: 5px 12px; font-weight: 600; cursor: pointer; }
</style>
</head>
<body>
  <canvas id="c"></canvas>
  <div class="bar">
    <span>${isVideo ? 'Motion' : 'Code Art'} · ${safePrompt}</span>
    <button id="toggleBtn">Pause</button>
    <button id="palBtn">Palette</button>
    <input id="spd" type="range" min="0.4" max="3" step="0.2" value="1" />
  </div>
  <script>
    const c = document.getElementById('c'), ctx = c.getContext('2d');
    function resize() { c.width = innerWidth; c.height = innerHeight; }
    resize(); addEventListener('resize', resize);
    let paused = false, pal = 0, spd = 1, t = 0;
    const pals = [[160,260],[10,55],[200,320]];
    const pts = Array.from({ length: 54 }, (_, i) => ({ x: Math.random()*innerWidth, y: Math.random()*innerHeight, vx:(Math.random()-0.5)*1.8, vy:(Math.random()-0.5)*1.8, i }));
    document.getElementById('toggleBtn').addEventListener('click', e => { paused = !paused; e.target.textContent = paused ? 'Play' : 'Pause'; });
    document.getElementById('palBtn').addEventListener('click', () => { pal = (pal + 1) % pals.length; });
    document.getElementById('spd').addEventListener('input', e => { spd = Number(e.target.value); });
    function tick() {
      if (!paused) {
        t += 0.02 * spd;
        ctx.fillStyle = 'rgba(9,9,11,0.16)'; ctx.fillRect(0,0,c.width,c.height);
        const [h1, h2] = pals[pal];
        for (const p of pts) {
          p.x += p.vx * spd; p.y += p.vy * spd;
          if (p.x < 0 || p.x > c.width) p.vx *= -1;
          if (p.y < 0 || p.y > c.height) p.vy *= -1;
          ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI*2);
          ctx.fillStyle = 'hsl(' + (h1 + (p.i * (h2-h1)/pts.length)) + ',85%,65%)';
          ctx.fill();
        }
        ${isVideo ? `ctx.fillStyle='rgba(255,255,255,0.92)';ctx.font='bold 28px Georgia, serif';ctx.textAlign='center';ctx.fillText(${safeJsonForScript(extractTitle(prompt))},c.width/2,c.height/2+Math.sin(t)*14);` : ''}
      }
      requestAnimationFrame(tick);
    }
    tick();
  </script>
</body>
</html>`;
}

function getSvgDimensions(option) {
  const map = {
    '1:1': [600, 600],
    '3:2': [720, 480],
    '2:3': [480, 720],
    '16:9': [800, 450],
    '9:16': [450, 800],
  };
  return map[option] || [640, 360];
}

function buildSvgMarkup(prompt, option) {
  const [w, h] = getSvgDimensions(option);
  const safePrompt = escapeHtml(extractTitle(prompt).slice(0, 44));
  const dark = /\b(dark|night|space|neon)\b/i.test(prompt);
  const bg1 = dark ? '#0f172a' : '#faf9f6';
  const bg2 = dark ? '#1e293b' : '#e7e5e4';
  const txt = dark ? '#f8fafc' : '#18181b';
  const cx = Math.round(w / 2);
  const cy = Math.round(h / 2 - 20);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${bg1}"/>
      <stop offset="100%" stop-color="${bg2}"/>
    </linearGradient>
    <linearGradient id="forge" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#2f5d50"/>
      <stop offset="100%" stop-color="#10b981"/>
    </linearGradient>
  </defs>
  <rect width="${w}" height="${h}" rx="24" fill="url(#bg)"/>
  <circle cx="${cx}" cy="${cy}" r="${Math.round(Math.min(w, h) * 0.22)}" fill="url(#forge)" opacity="0.16"/>
  <path d="M${cx - 80} ${cy + 25} L${cx + 80} ${cy + 25} L${cx + 56} ${cy + 72} L${cx - 56} ${cy + 72} Z" fill="url(#forge)"/>
  <path d="M${cx - 45} ${cy - 20} L${cx} ${cy - 66} L${cx + 45} ${cy - 20} L${cx} ${cy + 5} Z" fill="#d97706" opacity="0.9"/>
  <text x="${cx}" y="${h - 64}" text-anchor="middle" font-family="Georgia, serif" font-size="22" fill="${txt}">${safePrompt}</text>
  <text x="${cx}" y="${h - 34}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" fill="#71717a">Forged by MechForge${option ? ' · ' + escapeHtml(option) : ''}</text>
</svg>`;
}

function build3dHtml(prompt, option) {
  const safePrompt = escapeHtml(extractTitle(prompt));
  const safeOpt = escapeHtml(option || 'Fast');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<style>
  body { margin: 0; background: #0f172a; color: #e2e8f0; font-family: system-ui, sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; gap: 10px; }
  .bar { display: flex; gap: 10px; align-items: center; font-size: 12px; }
  button { background: #1e293b; color: #e2e8f0; border: 1px solid #334155; border-radius: 8px; padding: 5px 10px; cursor: pointer; }
  canvas { cursor: grab; }
</style>
</head>
<body>
  <div class="bar"><strong>3D Asset (${safeOpt})</strong> · ${safePrompt}</div>
  <canvas id="c" width="460" height="290"></canvas>
  <div class="bar">
    <button id="spinBtn">Pause Spin</button>
    <button id="shapeBtn">Switch Shape</button>
    <label>Zoom <input id="zoom" type="range" min="110" max="260" value="180" /></label>
  </div>
  <script>
    const c = document.getElementById('c'), ctx = c.getContext('2d');
    const cube = { v:[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]], e:[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]] };
    const pyr = { v:[[0,-1.3,0],[-1,1,-1],[1,1,-1],[1,1,1],[-1,1,1]], e:[[0,1],[0,2],[0,3],[0,4],[1,2],[2,3],[3,4],[4,1]] };
    let shape=0,ax=0.3,ay=0.4,spin=true,drag=false,lx=0,ly=0,zoom=180;
    document.getElementById('spinBtn').addEventListener('click',e=>{spin=!spin;e.target.textContent=spin?'Pause Spin':'Resume Spin';});
    document.getElementById('shapeBtn').addEventListener('click',()=>{shape=(shape+1)%2;});
    document.getElementById('zoom').addEventListener('input',e=>{zoom=Number(e.target.value);});
    c.addEventListener('mousedown',e=>{drag=true;lx=e.clientX;ly=e.clientY;});
    addEventListener('mouseup',()=>{drag=false;});
    addEventListener('mousemove',e=>{if(!drag)return;ay+=(e.clientX-lx)*0.01;ax+=(e.clientY-ly)*0.01;lx=e.clientX;ly=e.clientY;});
    function draw() {
      if (spin && !drag) ay += 0.018;
      ctx.clearRect(0,0,c.width,c.height);
      const s = shape === 0 ? cube : pyr;
      const proj = s.v.map(([x,y,z]) => {
        const rx = x*Math.cos(ay) - z*Math.sin(ay);
        const rz = x*Math.sin(ay) + z*Math.cos(ay);
        const ry = y*Math.cos(ax) - rz*Math.sin(ax);
        const fz = y*Math.sin(ax) + rz*Math.cos(ax) + 4;
        return [c.width/2 + (rx*zoom)/fz, c.height/2 + (ry*zoom)/fz];
      });
      ctx.strokeStyle = '#34d399'; ctx.lineWidth = 2;
      for (const [i,j] of s.e) { ctx.beginPath(); ctx.moveTo(proj[i][0],proj[i][1]); ctx.lineTo(proj[j][0],proj[j][1]); ctx.stroke(); }
      requestAnimationFrame(draw);
    }
    draw();
  </script>
</body>
</html>`;
}

async function tryExternalAiBuild({ mode, prompt, option, apiKey, provider }) {
  if (!apiKey || !['Website', 'Mobile App', 'Game', 'Code Art', 'Code to Video', '3D Asset'].includes(mode)) {
    return null;
  }
  const sysPrompt = `Return ONLY a complete self-contained HTML5 document (no markdown fences, no external CDN scripts) implementing this ${mode} request${option ? ` (${option} tier)` : ''}: ${prompt}. Make every button, tab, and control fully functional.`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);
  try {
    let text = '';
    if (provider === 'openai') {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [{ role: 'user', content: sysPrompt }],
          temperature: 0.4,
        }),
        signal: controller.signal,
      });
      if (!res.ok) return null;
      const json = await res.json();
      text = json.choices?.[0]?.message?.content || '';
    } else if (provider === 'gemini') {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: sysPrompt }] }] }),
        signal: controller.signal,
      });
      if (!res.ok) return null;
      const json = await res.json();
      text = json.candidates?.[0]?.content?.parts?.[0]?.text || '';
    }
    const cleaned = text.replace(/^```html\s*/i, '').replace(/```\s*$/i, '').trim();
    if (cleaned.toLowerCase().includes('<html') && cleaned.toLowerCase().includes('</html>')) {
      return cleaned;
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

function forgeArtifact({ mode, prompt, option, voiceStyle, attachments, aiHtml, engine }) {
  const createdAt = new Date().toISOString();
  const base = {
    mode,
    option,
    createdAt,
    attachmentCount: (attachments || []).length,
    engine: engine || 'MechForge Built-in Builder',
  };

  if (aiHtml) {
    return { ...base, kind: 'html', filename: `mechforge-${mode.toLowerCase().replace(/\s+/g, '-')}.html`, mime: 'text/html', content: aiHtml };
  }

  switch (mode) {
    case 'Website':
      return { ...base, kind: 'html', filename: 'mechforge-website.html', mime: 'text/html', content: buildSmartWebsite(prompt, option) };
    case 'Mobile App':
      return { ...base, kind: 'html', filename: 'mechforge-mobile-preview.html', mime: 'text/html', content: buildMobileHtml(prompt, option) };
    case 'Code Art':
      return { ...base, kind: 'html', filename: 'mechforge-code-art.html', mime: 'text/html', content: buildCodeArtHtml(prompt, false) };
    case 'Code to Video':
      return { ...base, kind: 'html', filename: 'mechforge-motion.html', mime: 'text/html', content: buildCodeArtHtml(prompt, true) };
    case 'Game':
      return { ...base, kind: 'html', filename: 'mechforge-game.html', mime: 'text/html', content: buildSmartGame(prompt) };
    case '3D Asset':
      return { ...base, kind: 'html', filename: 'mechforge-3d-preview.html', mime: 'text/html', content: build3dHtml(prompt, option) };
    case 'Image':
    case 'SVG':
      return { ...base, kind: 'svg', filename: 'mechforge-graphic.svg', mime: 'image/svg+xml', content: buildSvgMarkup(prompt, option) };
    case 'Spreadsheet':
      return {
        ...base,
        kind: 'spreadsheet',
        filename: 'mechforge-sheet.csv',
        mime: 'text/csv',
        rows: [
          ['Item', 'Category', 'Status', 'Estimate'],
          [extractTitle(prompt), 'Core Build', 'Ready', '1200'],
          ['UI & Interactivity', 'Frontend', 'Complete', '650'],
          ['Security & QA Audit', 'Verification', 'Passed', '400'],
          ['Launch & Docs', 'Release', 'Scheduled', '250'],
        ],
      };
    case 'Slides':
      return {
        ...base,
        kind: 'slides',
        filename: 'mechforge-slides.json',
        mime: 'application/json',
        slides: [
          { title: extractTitle(prompt), body: 'Forged presentation generated by MechForge Slide Studio.', notes: 'Open with the core user problem.' },
          { title: 'Why Now', body: 'Users expect fast, interactive software tailored to their exact workflow.', notes: 'Highlight speed and simplicity.' },
          { title: 'Core Solution', body: `Custom experience built around: ${prompt}`, notes: 'Walk through the live prototype.' },
          { title: 'Architecture & Security', body: 'Strict CSP, sandboxed previews, XSS escaping, and automated test coverage.', notes: 'Reassure stakeholders on safety.' },
          { title: 'Next Milestones', body: 'Gather feedback, iterate with Refine Build, and ship v1.0.', notes: 'End with a clear call to action.' },
        ],
      };
    case 'PDF':
      return {
        ...base,
        kind: 'document',
        filename: 'mechforge-brief.txt',
        mime: 'text/plain',
        doc: {
          title: extractTitle(prompt),
          sections: [
            { heading: 'Executive Summary', text: `Structured document generated by MechForge for: ${prompt}` },
            { heading: 'Objectives & Scope', text: 'Deliver a reliable, bug-free solution with clean UX and verified security controls.' },
            { heading: 'Action Plan', text: '1. Prototype core flow  2. Validate edge cases  3. Run automated security tests  4. Deploy.' },
          ],
        },
      };
    case 'Text-to-Speech':
      return {
        ...base,
        kind: 'speech',
        filename: 'mechforge-speech.txt',
        mime: 'text/plain',
        script: prompt,
        voiceStyle: voiceStyle || 'Neutral, clear narrator',
        meta: safeJsonForScript({ mode, voiceStyle }),
      };
    default:
      return { ...base, kind: 'html', filename: 'mechforge-output.html', mime: 'text/html', content: buildSmartWebsite(prompt, option) };
  }
}

async function forgeArtifactAsync(params) {
  const aiHtml = await tryExternalAiBuild({
    mode: params.mode,
    prompt: params.prompt,
    option: params.option,
    apiKey: params.apiKey,
    provider: params.provider,
  });
  return forgeArtifact({
    ...params,
    aiHtml,
    engine: aiHtml ? `Live AI (${params.provider})` : 'MechForge Built-in Builder',
  });
}

module.exports = { forgeArtifact, forgeArtifactAsync };
