const state = {
  config: null,
  selectedMode: null,
  selectedOption: null,
  attachments: [],
  pendingAttachType: 'Code',
  lang: 'en',
  user: null,
  authMode: 'login',
  lbView: 'DesignArena',
  lbCategory: 'Code',
  lbSubtab: 'Overall',
  compareIds: new Set(),
  lastProject: null,
  placeholderIndex: 0,
};

const el = (id) => document.getElementById(id);

function clearNode(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
}

async function api(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

function showView(viewId) {
  for (const id of ['viewHome', 'viewLeaderboard', 'viewModels', 'viewLibrary', 'viewInfo']) {
    el(id).classList.toggle('hidden', id !== viewId);
  }
}

function updateSubmitState() {
  el('submitPromptBtn').disabled = !el('promptInput').value.trim();
}

function renderPlaceholders() {
  if (!state.config) return;
  const modeObj = state.config.modes.find((m) => m.id === state.selectedMode);
  const list = modeObj ? modeObj.placeholders : state.config.defaultPlaceholders;
  const text = list[state.placeholderIndex % list.length];
  el('promptInput').placeholder = modeObj ? `Create ${text}...` : text;
}

function renderActiveChips() {
  const wrap = el('activeChips');
  clearNode(wrap);
  if (state.selectedMode) {
    const chip = document.createElement('span');
    chip.className = 'chip';
    chip.textContent = state.selectedMode;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('aria-label', `Remove ${state.selectedMode}`);
    btn.textContent = '×';
    btn.addEventListener('click', () => selectMode(null));
    chip.appendChild(btn);
    wrap.appendChild(chip);
  }
  state.attachments.forEach((att, idx) => {
    const chip = document.createElement('span');
    chip.className = 'chip';
    chip.textContent = `${att.type}: ${att.name}`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = '×';
    btn.addEventListener('click', () => {
      state.attachments.splice(idx, 1);
      renderActiveChips();
    });
    chip.appendChild(btn);
    wrap.appendChild(chip);
  });
}

function renderModeDropdown() {
  const wrap = el('modeDropdownWrap');
  const btn = el('modeSelectBtn');
  const pop = el('modeSelectPopover');
  clearNode(pop);

  const modeObj = state.config?.modes.find((m) => m.id === state.selectedMode);
  if (!modeObj || !modeObj.dropdown) {
    wrap.classList.add('hidden');
    state.selectedOption = null;
    return;
  }

  wrap.classList.remove('hidden');
  if (!state.selectedOption || !modeObj.dropdown.options.some((o) => o.value === state.selectedOption)) {
    state.selectedOption = modeObj.dropdown.default;
  }
  btn.textContent = `${state.selectedOption} ▾`;

  modeObj.dropdown.options.forEach((opt) => {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'pop-item';
    const title = document.createElement('strong');
    title.textContent = opt.title;
    const sub = document.createElement('span');
    sub.className = 'pop-sub';
    sub.textContent = opt.desc;
    item.append(title, sub);
    item.addEventListener('click', () => {
      state.selectedOption = opt.value;
      btn.textContent = `${opt.value} ▾`;
      pop.classList.add('hidden');
    });
    pop.appendChild(item);
  });
}

function renderAttachMenu() {
  const pop = el('attachPopover');
  clearNode(pop);
  const modeObj = state.config?.modes.find((m) => m.id === state.selectedMode);
  const types = modeObj ? modeObj.attachments : ['Image', 'Video', 'Spreadsheet', 'PDF', 'Code'];

  types.forEach((type) => {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'pop-item';
    item.textContent = `Attach ${type}`;
    item.addEventListener('click', () => {
      state.pendingAttachType = type;
      pop.classList.add('hidden');
      el('hiddenFileInput').click();
    });
    pop.appendChild(item);
  });

  const libBtn = document.createElement('button');
  libBtn.type = 'button';
  libBtn.className = 'pop-item';
  libBtn.textContent = 'Add from Library';
  libBtn.addEventListener('click', () => {
    pop.classList.add('hidden');
    openLibrary();
  });
  pop.appendChild(libBtn);
}

function selectMode(modeId) {
  state.selectedMode = state.selectedMode === modeId ? null : modeId;
  state.selectedOption = null;
  document.querySelectorAll('.mode-pill').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.mode === state.selectedMode));
  });
  el('voiceStyleWrap').classList.toggle('hidden', state.selectedMode !== 'Text-to-Speech');
  renderActiveChips();
  renderModeDropdown();
  renderAttachMenu();
  renderPlaceholders();
}

function renderModes() {
  const grid = el('modesGrid');
  clearNode(grid);
  state.config.modes.forEach((m) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mode-pill';
    btn.dataset.mode = m.id;
    btn.setAttribute('aria-pressed', 'false');

    const dot = document.createElement('span');
    dot.className = 'mode-dot';
    dot.style.background = m.color;
    dot.style.color = m.accent;
    dot.textContent = m.label[0];

    const label = document.createElement('span');
    label.textContent = m.label;

    btn.append(dot, label);
    btn.addEventListener('click', () => selectMode(m.id));
    grid.appendChild(btn);
  });
}

function renderProjectResult(project) {
  state.lastProject = project;
  const panel = el('resultPanel');
  const body = el('resultBody');
  clearNode(body);

  el('resultBadge').textContent = project.option ? `${project.mode} · ${project.option}` : project.mode;
  el('resultTitle').textContent = project.title;

  const art = project.artifact;
  if (art.kind === 'html') {
    const iframe = document.createElement('iframe');
    iframe.className = 'preview-frame';
    iframe.setAttribute('sandbox', 'allow-scripts');
    iframe.src = `/api/projects/${encodeURIComponent(project.id)}/preview`;
    body.appendChild(iframe);
  } else if (art.kind === 'svg') {
    const img = document.createElement('img');
    img.alt = project.title;
    img.style.maxWidth = '100%';
    img.style.borderRadius = '12px';
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(art.content)}`;
    body.appendChild(img);
  } else if (art.kind === 'spreadsheet') {
    const table = document.createElement('table');
    table.className = 'data-table';
    art.rows.forEach((r, i) => {
      const tr = document.createElement('tr');
      r.forEach((cell) => {
        const td = document.createElement(i === 0 ? 'th' : 'td');
        td.textContent = cell;
        tr.appendChild(td);
      });
      table.appendChild(tr);
    });
    body.appendChild(table);
  } else if (art.kind === 'slides') {
    art.slides.forEach((s, idx) => {
      const card = document.createElement('div');
      card.className = 'model-card';
      card.style.marginBottom = '10px';
      const h = document.createElement('h3');
      h.textContent = `Slide ${idx + 1}: ${s.title}`;
      const p = document.createElement('p');
      p.className = 'muted';
      p.textContent = s.body;
      card.append(h, p);
      body.appendChild(card);
    });
  } else if (art.kind === 'document') {
    art.doc.sections.forEach((sec) => {
      const h = document.createElement('h3');
      h.textContent = sec.heading;
      const p = document.createElement('p');
      p.textContent = sec.text;
      body.append(h, p);
    });
  } else if (art.kind === 'speech') {
    const p = document.createElement('p');
    p.textContent = `Voice style: ${art.voiceStyle}`;
    const q = document.createElement('blockquote');
    q.textContent = art.script;
    const speakBtn = document.createElement('button');
    speakBtn.className = 'btn-primary small';
    speakBtn.textContent = '▶ Play Speech';
    speakBtn.addEventListener('click', () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(new SpeechSynthesisUtterance(art.script));
      }
    });
    body.append(p, q, speakBtn);
  }

  panel.classList.remove('hidden');
}

async function submitPrompt() {
  const prompt = el('promptInput').value.trim();
  if (!prompt) return;
  const btn = el('submitPromptBtn');
  btn.disabled = true;
  try {
    const payload = {
      mode: state.selectedMode || 'Website',
      option: state.selectedOption,
      prompt,
      voiceStyle: state.selectedMode === 'Text-to-Speech' ? el('voiceStyleInput').value.trim() : undefined,
      attachments: state.attachments,
    };
    const { project } = await api('/api/forge', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    renderProjectResult(project);
  } catch (err) {
    alert(err.message);
  } finally {
    updateSubmitState();
  }
}

async function loadLeaderboards() {
  showView('viewLeaderboard');
  const params = new URLSearchParams({
    view: state.lbView,
    category: state.lbCategory,
    subtab: state.lbCategory === 'Code' ? state.lbSubtab : 'Overall',
  });
  const { items } = await api(`/api/leaderboards?${params.toString()}`);
  const tbody = el('leaderboardBody');
  clearNode(tbody);
  items.forEach((row) => {
    const tr = document.createElement('tr');
    [row.rank, row.model, row.provider, row.category, row.elo, row.winRate].forEach((val) => {
      const td = document.createElement('td');
      td.textContent = String(val);
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });
}

async function loadModels() {
  showView('viewModels');
  const params = new URLSearchParams({
    q: el('modelSearchInput').value.trim(),
    arena: el('modelArenaFilter').value,
    license: el('modelLicenseFilter').value,
  });
  const { items } = await api(`/api/models?${params.toString()}`);
  const grid = el('modelsGrid');
  clearNode(grid);
  items.forEach((m) => {
    const card = document.createElement('div');
    card.className = 'model-card';
    const h = document.createElement('h3');
    h.textContent = m.name;
    const meta = document.createElement('div');
    meta.className = 'muted';
    meta.textContent = `${m.provider} · ${m.arena} · ${m.license} · Elo ${m.elo}`;
    const desc = document.createElement('p');
    desc.textContent = m.summary;
    const cmpBtn = document.createElement('button');
    cmpBtn.className = 'btn-outline small';
    cmpBtn.textContent = state.compareIds.has(m.id) ? 'Selected for Compare' : 'Compare';
    cmpBtn.addEventListener('click', () => {
      if (state.compareIds.has(m.id)) state.compareIds.delete(m.id);
      else if (state.compareIds.size < 3) state.compareIds.add(m.id);
      el('toggleCompareBtn').textContent = `Compare Selected (${state.compareIds.size})`;
      loadModels();
    });
    card.append(h, meta, desc, cmpBtn);
    grid.appendChild(card);
  });
}

async function openLibrary() {
  showView('viewLibrary');
  const q = el('librarySearchInput').value.trim();
  const { items } = await api(`/api/projects?q=${encodeURIComponent(q)}`);
  const grid = el('libraryGrid');
  clearNode(grid);
  if (!items.length) {
    const p = document.createElement('p');
    p.className = 'muted';
    p.textContent = 'No projects yet. Create something on the home screen!';
    grid.appendChild(p);
    return;
  }
  items.forEach((item) => {
    const card = document.createElement('div');
    card.className = 'model-card';
    const h = document.createElement('h3');
    h.textContent = item.title;
    const meta = document.createElement('div');
    meta.className = 'muted';
    meta.textContent = `${item.mode}${item.option ? ' · ' + item.option : ''}`;
    const row = document.createElement('div');
    row.className = 'auth-card-actions';
    const openBtn = document.createElement('button');
    openBtn.className = 'btn-primary small';
    openBtn.textContent = 'Open';
    openBtn.addEventListener('click', async () => {
      const { project } = await api(`/api/projects/${encodeURIComponent(item.id)}`);
      showView('viewHome');
      renderProjectResult(project);
    });
    const delBtn = document.createElement('button');
    delBtn.className = 'btn-outline small';
    delBtn.textContent = 'Delete';
    delBtn.addEventListener('click', async () => {
      await api(`/api/projects/${encodeURIComponent(item.id)}`, { method: 'DELETE' });
      openLibrary();
    });
    row.append(openBtn, delBtn);
    card.append(h, meta, row);
    grid.appendChild(card);
  });
}

function showInfo(section) {
  showView('viewInfo');
  const card = el('infoCard');
  clearNode(card);
  const copy = {
    blog: { title: 'MechForge Blog', body: 'Updates on multi-model benchmarks, clean-room app synthesis, and sandboxed previews.' },
    methodology: { title: 'Methodology', body: 'MechForge evaluates models via blind side-by-side human preference voting and Elo scoring.' },
    careers: { title: 'Join Us', body: 'We are building human-centric AI creation tools. Reach out to collaborate on open benchmarks.' },
  }[section] || { title: 'MechForge', body: 'Create with AI, Compare Models.' };
  const h = document.createElement('h1');
  h.textContent = copy.title;
  const p = document.createElement('p');
  p.textContent = copy.body;
  card.append(h, p);
}

function renderAuthUI() {
  const signedIn = Boolean(state.user);
  el('topSignInBtn').classList.toggle('hidden', signedIn);
  el('userPill').classList.toggle('hidden', !signedIn);
  if (signedIn) el('userEmailLabel').textContent = state.user.email;
}

function openAuthModal(mode = 'login') {
  state.authMode = mode;
  el('authSubmitBtn').textContent = mode === 'login' ? 'Sign In' : 'Create Account';
  el('authSwitchText').textContent = mode === 'login' ? 'New to MechForge?' : 'Already have an account?';
  el('authSwitchBtn').textContent = mode === 'login' ? 'Create account' : 'Sign in';
  el('authError').classList.add('hidden');
  el('authModal').classList.remove('hidden');
}

function applyLanguage(code) {
  state.lang = code;
  const dict = state.config.translations[code] || state.config.translations.en;
  document.querySelectorAll('[data-i18n]').forEach((node) => {
    const key = node.dataset.i18n;
    if (dict[key]) node.textContent = dict[key];
  });
  const langObj = state.config.languages.find((l) => l.code === code);
  el('langToggle').textContent = `${langObj ? langObj.short : 'EN'} ▾`;
}

async function init() {
  state.config = await api('/api/config');
  const me = await api('/api/auth/me').catch(() => ({ user: null }));
  state.user = me.user;
  renderAuthUI();
  renderModes();
  renderAttachMenu();
  renderPlaceholders();

  const langPop = el('langPopover');
  state.config.languages.forEach((l) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pop-item';
    b.textContent = l.label;
    b.addEventListener('click', () => {
      applyLanguage(l.code);
      langPop.classList.add('hidden');
    });
    langPop.appendChild(b);
  });

  setInterval(() => {
    state.placeholderIndex += 1;
    renderPlaceholders();
  }, 3500);

  el('sidebarToggle').addEventListener('click', () => el('sidebar').classList.toggle('collapsed'));
  el('promptInput').addEventListener('input', updateSubmitState);
  el('submitPromptBtn').addEventListener('click', submitPrompt);
  el('newPromptFromResultBtn').addEventListener('click', () => {
    el('resultPanel').classList.add('hidden');
    el('promptInput').value = '';
    updateSubmitState();
  });

  el('downloadResultBtn').addEventListener('click', () => {
    if (!state.lastProject) return;
    const art = state.lastProject.artifact;
    const text =
      art.content ||
      (art.rows ? art.rows.map((r) => r.join(',')).join('\n') : JSON.stringify(art, null, 2));
    const blob = new Blob([text], { type: art.mime || 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = art.filename || 'mechforge-output.txt';
    a.click();
    URL.revokeObjectURL(a.href);
  });

  el('attachBtn').addEventListener('click', () => el('attachPopover').classList.toggle('hidden'));
  el('modeSelectBtn').addEventListener('click', () => el('modeSelectPopover').classList.toggle('hidden'));
  el('langToggle').addEventListener('click', () => el('langPopover').classList.toggle('hidden'));

  el('hiddenFileInput').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 512 * 1024) {
      alert('File must be 512 KB or smaller.');
      return;
    }
    state.attachments.push({ type: state.pendingAttachType, name: file.name, size: file.size });
    renderActiveChips();
    e.target.value = '';
  });

  document.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', (ev) => {
      ev.preventDefault();
      const target = btn.dataset.nav;
      if (target === 'home') showView('viewHome');
      else if (target === 'leaderboard') loadLeaderboards();
      else if (target === 'models') loadModels();
      else showInfo(target);
    });
  });

  el('btnNewProject').addEventListener('click', () => { showView('viewHome'); el('resultPanel').classList.add('hidden'); });
  el('btnSearchNav').addEventListener('click', openLibrary);
  el('btnLibraryNav').addEventListener('click', openLibrary);
  el('librarySearchInput').addEventListener('input', openLibrary);

  document.querySelectorAll('[data-lb-view]').forEach((b) => {
    b.addEventListener('click', () => {
      document.querySelectorAll('[data-lb-view]').forEach((x) => x.classList.remove('active'));
      b.classList.add('active');
      state.lbView = b.dataset.lbView;
      loadLeaderboards();
    });
  });
  document.querySelectorAll('[data-lb-cat]').forEach((b) => {
    b.addEventListener('click', () => {
      document.querySelectorAll('[data-lb-cat]').forEach((x) => x.classList.remove('active'));
      b.classList.add('active');
      state.lbCategory = b.dataset.lbCat;
      el('lbSubtabs').classList.toggle('hidden', state.lbCategory !== 'Code');
      loadLeaderboards();
    });
  });
  document.querySelectorAll('[data-lb-sub]').forEach((b) => {
    b.addEventListener('click', () => {
      document.querySelectorAll('[data-lb-sub]').forEach((x) => x.classList.remove('active'));
      b.classList.add('active');
      state.lbSubtab = b.dataset.lbSub;
      loadLeaderboards();
    });
  });

  el('modelSearchInput').addEventListener('input', loadModels);
  el('modelArenaFilter').addEventListener('change', loadModels);
  el('modelLicenseFilter').addEventListener('change', loadModels);
  el('toggleCompareBtn').addEventListener('click', async () => {
    const drawer = el('compareDrawer');
    if (state.compareIds.size === 0) {
      drawer.classList.add('hidden');
      return;
    }
    const { items } = await api('/api/models');
    const chosen = items.filter((m) => state.compareIds.has(m.id));
    clearNode(drawer);
    const title = document.createElement('strong');
    title.textContent = 'Side-by-Side Comparison';
    drawer.appendChild(title);
    chosen.forEach((m) => {
      const line = document.createElement('div');
      line.textContent = `${m.name} (${m.provider}) — Elo ${m.elo} · ${m.io} · ${m.license}`;
      drawer.appendChild(line);
    });
    drawer.classList.remove('hidden');
  });

  el('topSignInBtn').addEventListener('click', () => openAuthModal('login'));
  el('sidebarLoginBtn').addEventListener('click', () => openAuthModal('login'));
  el('collapsedLoginBtn').addEventListener('click', () => openAuthModal('login'));
  el('sidebarSignupBtn').addEventListener('click', () => openAuthModal('register'));
  el('closeAuthModal').addEventListener('click', () => el('authModal').classList.add('hidden'));
  el('authSwitchBtn').addEventListener('click', () => openAuthModal(state.authMode === 'login' ? 'register' : 'login'));

  el('authForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = el('authError');
    errEl.classList.add('hidden');
    try {
      const endpoint = state.authMode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const { user } = await api(endpoint, {
        method: 'POST',
        body: JSON.stringify({ email: el('authEmail').value, password: el('authPassword').value }),
      });
      state.user = user;
      renderAuthUI();
      el('authModal').classList.add('hidden');
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove('hidden');
    }
  });

  el('logoutBtn').addEventListener('click', async () => {
    await api('/api/auth/logout', { method: 'POST' });
    state.user = null;
    renderAuthUI();
  });

  el('btnCookieSettings').addEventListener('click', () => el('cookieDialog').classList.remove('hidden'));
  el('cookieAccept').addEventListener('click', () => el('cookieDialog').classList.add('hidden'));
  el('cookieDecline').addEventListener('click', () => el('cookieDialog').classList.add('hidden'));
  el('cookieClose').addEventListener('click', () => el('cookieDialog').classList.add('hidden'));
}

init();
