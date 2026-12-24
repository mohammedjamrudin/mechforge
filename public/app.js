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
  slideIdx: 0,
  showCode: false,
  placeholderIndex: 0,
  aiProvider: sessionStorage.getItem('mf_ai_provider') || '',
  aiApiKey: sessionStorage.getItem('mf_ai_key') || '',
};

const el = (id) => document.getElementById(id);

function clearNode(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
}

let toastTimer = null;
function showToast(msg) {
  const t = el('toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.add('hidden'), 2600);
}

async function api(url, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (state.aiProvider && state.aiApiKey && (url === '/api/forge' || url.endsWith('/refine'))) {
    headers['x-ai-provider'] = state.aiProvider;
    headers['x-ai-api-key'] = state.aiApiKey;
  }
  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

function closeAllPopovers() {
  el('attachPopover').classList.add('hidden');
  el('modeSelectPopover').classList.add('hidden');
  el('langPopover').classList.add('hidden');
}

function showView(viewId) {
  for (const id of ['viewHome', 'viewLeaderboard', 'viewModels', 'viewLibrary', 'viewInfo']) {
    el(id).classList.toggle('hidden', id !== viewId);
  }
  closeAllPopovers();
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
    btn.setAttribute('aria-label', `Remove ${att.name}`);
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
    openLibrary(false);
  });
  pop.appendChild(libBtn);
}

function selectMode(modeId, forceSelect = false) {
  state.selectedMode = !forceSelect && state.selectedMode === modeId ? null : modeId;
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

function getArtifactRawText(art) {
  if (art.content) return art.content;
  if (art.rows) return art.rows.map((r) => r.join(',')).join('\n');
  if (art.script) return art.script;
  return JSON.stringify(art, null, 2);
}

function renderSlideStage(body, art) {
  clearNode(body);
  const s = art.slides[state.slideIdx] || art.slides[0];
  const stage = document.createElement('div');
  stage.className = 'slide-stage';
  const badge = document.createElement('span');
  badge.className = 'result-badge';
  badge.style.alignSelf = 'center';
  badge.textContent = `Slide ${state.slideIdx + 1} of ${art.slides.length}`;
  const h = document.createElement('h2');
  h.textContent = s.title;
  const p = document.createElement('p');
  p.textContent = s.body;
  const notes = document.createElement('small');
  notes.className = 'muted';
  notes.textContent = s.notes ? `Speaker note: ${s.notes}` : '';
  stage.append(badge, h, p, notes);

  const nav = document.createElement('div');
  nav.className = 'result-actions';
  nav.style.marginTop = '12px';
  nav.style.justifyContent = 'center';
  const prev = document.createElement('button');
  prev.className = 'btn-outline small';
  prev.textContent = '← Prev';
  prev.disabled = state.slideIdx === 0;
  prev.addEventListener('click', () => { state.slideIdx--; renderSlideStage(body, art); });
  const next = document.createElement('button');
  next.className = 'btn-primary small';
  next.textContent = 'Next →';
  next.disabled = state.slideIdx >= art.slides.length - 1;
  next.addEventListener('click', () => { state.slideIdx++; renderSlideStage(body, art); });
  nav.append(prev, next);
  body.append(stage, nav);
}

function renderSpreadsheet(body, art) {
  clearNode(body);
  const table = document.createElement('table');
  table.className = 'data-table';
  art.rows.forEach((row, rIdx) => {
    const tr = document.createElement('tr');
    row.forEach((cell, cIdx) => {
      const td = document.createElement(rIdx === 0 ? 'th' : 'td');
      if (rIdx === 0) {
        td.textContent = cell;
      } else {
        const inp = document.createElement('input');
        inp.className = 'sheet-input';
        inp.value = cell;
        inp.addEventListener('input', () => { art.rows[rIdx][cIdx] = inp.value; updateSum(); });
        td.appendChild(inp);
      }
      tr.appendChild(td);
    });
    table.appendChild(tr);
  });
  const foot = document.createElement('div');
  foot.className = 'result-actions';
  foot.style.marginTop = '10px';
  foot.style.justifyContent = 'space-between';
  const sumEl = document.createElement('strong');
  function updateSum() {
    const total = art.rows.slice(1).reduce((acc, r) => acc + (Number(String(r[r.length - 1]).replace(/[^0-9.-]/g, '')) || 0), 0);
    sumEl.textContent = `Total (last column): ${total.toLocaleString()}`;
  }
  updateSum();
  const addRowBtn = document.createElement('button');
  addRowBtn.className = 'btn-outline small';
  addRowBtn.textContent = '+ Add Row';
  addRowBtn.addEventListener('click', () => {
    art.rows.push(art.rows[0].map((_, i) => (i === 0 ? 'New Item' : i === art.rows[0].length - 1 ? '0' : '—')));
    renderSpreadsheet(body, art);
  });
  foot.append(sumEl, addRowBtn);
  body.append(table, foot);
}

function renderProjectResult(project) {
  state.lastProject = project;
  state.slideIdx = 0;
  state.showCode = false;
  const panel = el('resultPanel');
  const body = el('resultBody');
  const codeView = el('codeView');
  clearNode(body);

  el('resultBadge').textContent = project.option ? `${project.mode} · ${project.option}` : project.mode;
  el('engineBadge').textContent = project.artifact.engine || 'MechForge Built-in Builder';
  el('resultTitle').textContent = project.title;

  const art = project.artifact;
  const isHtml = art.kind === 'html';
  el('openTabBtn').classList.toggle('hidden', !isHtml);
  el('toggleCodeBtn').classList.toggle('hidden', !art.content);
  el('toggleCodeBtn').textContent = 'View Code';
  codeView.classList.add('hidden');
  codeView.textContent = getArtifactRawText(art);

  if (isHtml) {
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
    renderSpreadsheet(body, art);
  } else if (art.kind === 'slides') {
    renderSlideStage(body, art);
  } else if (art.kind === 'document') {
    art.doc.sections.forEach((sec) => {
      const h = document.createElement('h3');
      h.textContent = sec.heading;
      const p = document.createElement('p');
      p.textContent = sec.text;
      body.append(h, p);
    });
    const printBtn = document.createElement('button');
    printBtn.className = 'btn-primary small';
    printBtn.textContent = 'Print / Save as PDF';
    printBtn.addEventListener('click', () => window.print());
    body.appendChild(printBtn);
  } else if (art.kind === 'speech') {
    const p = document.createElement('p');
    p.className = 'muted';
    p.textContent = `Voice style: ${art.voiceStyle}`;
    const q = document.createElement('blockquote');
    q.textContent = art.script;
    const controls = document.createElement('div');
    controls.className = 'result-actions';
    const playBtn = document.createElement('button');
    playBtn.className = 'btn-primary small';
    playBtn.textContent = '▶ Play';
    playBtn.addEventListener('click', () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(new SpeechSynthesisUtterance(art.script));
        showToast('Playing speech...');
      } else showToast('Speech synthesis not supported in this browser.');
    });
    const stopBtn = document.createElement('button');
    stopBtn.className = 'btn-outline small';
    stopBtn.textContent = '■ Stop';
    stopBtn.addEventListener('click', () => window.speechSynthesis?.cancel());
    controls.append(playBtn, stopBtn);
    body.append(p, q, controls);
  }

  panel.classList.remove('hidden');
  panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

async function submitPrompt() {
  const prompt = el('promptInput').value.trim();
  if (!prompt) return;
  const btn = el('submitPromptBtn');
  btn.disabled = true;
  btn.textContent = '…';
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
    showToast(`Built ${project.mode} successfully!`);
  } catch (err) {
    showToast(err.message);
  } finally {
    btn.textContent = '↑';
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
  if (!items.length) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 6;
    td.className = 'muted';
    td.textContent = 'No benchmark entries for this exact filter yet.';
    tr.appendChild(td);
    tbody.appendChild(tr);
    return;
  }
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
    provider: el('modelProviderFilter').value,
    license: el('modelLicenseFilter').value,
  });
  const { items } = await api(`/api/models?${params.toString()}`);
  const grid = el('modelsGrid');
  clearNode(grid);
  el('toggleCompareBtn').textContent = `Compare Selected (${state.compareIds.size})`;
  el('clearCompareBtn').classList.toggle('hidden', state.compareIds.size === 0);

  if (!items.length) {
    const p = document.createElement('p');
    p.className = 'muted';
    p.textContent = 'No models match your filters.';
    grid.appendChild(p);
    return;
  }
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
    const row = document.createElement('div');
    row.className = 'auth-card-actions';
    const cmpBtn = document.createElement('button');
    cmpBtn.className = state.compareIds.has(m.id) ? 'btn-primary small' : 'btn-outline small';
    cmpBtn.textContent = state.compareIds.has(m.id) ? 'Selected' : 'Compare';
    cmpBtn.addEventListener('click', () => {
      if (state.compareIds.has(m.id)) state.compareIds.delete(m.id);
      else if (state.compareIds.size < 3) state.compareIds.add(m.id);
      else showToast('You can compare up to 3 models at once.');
      loadModels();
    });
    const useBtn = document.createElement('button');
    useBtn.className = 'btn-outline small';
    useBtn.textContent = 'Use in Studio';
    useBtn.addEventListener('click', () => {
      showView('viewHome');
      el('promptInput').focus();
      showToast(`Ready to forge using ${m.name} profile.`);
    });
    row.append(cmpBtn, useBtn);
    card.append(h, meta, desc, row);
    grid.appendChild(card);
  });
}

async function openLibrary(focusSearch = false) {
  showView('viewLibrary');
  if (focusSearch) el('librarySearchInput').focus();
  const q = el('librarySearchInput').value.trim();
  const { items } = await api(`/api/projects?q=${encodeURIComponent(q)}`);
  const grid = el('libraryGrid');
  clearNode(grid);
  if (!items.length) {
    const box = document.createElement('div');
    box.className = 'model-card';
    const p = document.createElement('p');
    p.className = 'muted';
    p.textContent = 'No projects yet. Create something on the home screen!';
    const go = document.createElement('button');
    go.className = 'btn-primary small';
    go.textContent = 'Create First Project';
    go.addEventListener('click', () => { showView('viewHome'); el('promptInput').focus(); });
    box.append(p, go);
    grid.appendChild(box);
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
    row.className = 'result-actions';
    const openBtn = document.createElement('button');
    openBtn.className = 'btn-primary small';
    openBtn.textContent = 'Open';
    openBtn.addEventListener('click', async () => {
      const { project } = await api(`/api/projects/${encodeURIComponent(item.id)}`);
      showView('viewHome');
      renderProjectResult(project);
    });
    const attBtn = document.createElement('button');
    attBtn.className = 'btn-outline small';
    attBtn.textContent = 'Attach';
    attBtn.addEventListener('click', () => {
      state.attachments.push({ type: 'Code', name: item.title.slice(0, 30), size: 120 });
      showView('viewHome');
      renderActiveChips();
      showToast('Attached project reference to prompt.');
    });
    const delBtn = document.createElement('button');
    delBtn.className = 'btn-outline small';
    delBtn.textContent = 'Delete';
    delBtn.addEventListener('click', async () => {
      await api(`/api/projects/${encodeURIComponent(item.id)}`, { method: 'DELETE' });
      showToast('Project deleted.');
      openLibrary(false);
    });
    row.append(openBtn, attBtn, delBtn);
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
    methodology: { title: 'Methodology', body: 'MechForge evaluates models via blind side-by-side human preference voting and Elo scoring. All generated HTML previews run in isolated sandboxes with strict CSP.' },
    careers: { title: 'Join Us', body: 'We are building human-centric AI creation tools. Drop your email below to get in touch.' },
  }[section] || { title: 'MechForge', body: 'Create with AI, Compare Models.' };
  const h = document.createElement('h1');
  h.textContent = copy.title;
  const p = document.createElement('p');
  p.textContent = copy.body;
  card.append(h, p);
  if (section === 'careers') {
    const f = document.createElement('form');
    f.className = 'auth-form';
    const inp = document.createElement('input');
    inp.type = 'email';
    inp.required = true;
    inp.placeholder = 'your@email.com';
    const b = document.createElement('button');
    b.type = 'submit';
    b.className = 'btn-primary small';
    b.textContent = 'Send Interest';
    f.append(inp, b);
    f.addEventListener('submit', (e) => { e.preventDefault(); showToast('Thanks! Interest recorded locally.'); f.reset(); });
    card.appendChild(f);
  }
  const back = document.createElement('button');
  back.className = 'btn-outline small';
  back.style.marginTop = '16px';
  back.textContent = '← Back to Studio';
  back.addEventListener('click', () => showView('viewHome'));
  card.appendChild(back);
}

function renderAuthUI() {
  const signedIn = Boolean(state.user);
  el('topSignInBtn').classList.toggle('hidden', signedIn);
  el('userPill').classList.toggle('hidden', !signedIn);
  el('sidebarAuthCard').classList.toggle('hidden', signedIn);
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
  document.documentElement.dir = code === 'ar' || code === 'ur' ? 'rtl' : 'ltr';
  const langObj = state.config.languages.find((l) => l.code === code);
  el('langToggle').textContent = `${langObj ? langObj.short : 'EN'} ▾`;
}

function updateAiBtnLabel() {
  el('aiSettingsBtn').textContent = state.aiProvider && state.aiApiKey
    ? `⚙ AI: ${state.aiProvider}`
    : '⚙ AI Engine';
}

async function init() {
  state.config = await api('/api/config');
  const me = await api('/api/auth/me').catch(() => ({ user: null }));
  state.user = me.user;
  renderAuthUI();
  renderModes();
  renderAttachMenu();
  renderPlaceholders();
  updateAiBtnLabel();

  if (localStorage.getItem('mf_sidebar_open') === '1') {
    el('sidebar').classList.remove('collapsed');
  }

  const langPop = el('langPopover');
  state.config.languages.forEach((l) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pop-item';
    b.textContent = l.label;
    b.addEventListener('click', () => {
      applyLanguage(l.code);
      langPop.classList.add('hidden');
      showToast(`Language: ${l.label}`);
    });
    langPop.appendChild(b);
  });

  setInterval(() => { state.placeholderIndex += 1; renderPlaceholders(); }, 3500);

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.attach-wrap')) el('attachPopover').classList.add('hidden');
    if (!e.target.closest('.mode-dropdown-wrap')) el('modeSelectPopover').classList.add('hidden');
    if (!e.target.closest('.lang-wrap')) el('langPopover').classList.add('hidden');
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeAllPopovers();
      el('authModal').classList.add('hidden');
      el('aiModal').classList.add('hidden');
    }
  });

  el('sidebarToggle').addEventListener('click', () => {
    el('sidebar').classList.toggle('collapsed');
    localStorage.setItem('mf_sidebar_open', el('sidebar').classList.contains('collapsed') ? '0' : '1');
  });

  el('promptInput').addEventListener('input', updateSubmitState);
  el('promptInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (el('promptInput').value.trim()) submitPrompt();
    }
  });
  el('submitPromptBtn').addEventListener('click', submitPrompt);

  document.querySelectorAll('.starter-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      selectMode(chip.dataset.mode, true);
      el('promptInput').value = chip.dataset.prompt;
      updateSubmitState();
      submitPrompt();
    });
  });

  el('newPromptFromResultBtn').addEventListener('click', () => {
    el('resultPanel').classList.add('hidden');
    el('promptInput').value = '';
    el('promptInput').focus();
    updateSubmitState();
  });

  el('toggleCodeBtn').addEventListener('click', () => {
    state.showCode = !state.showCode;
    el('codeView').classList.toggle('hidden', !state.showCode);
    el('toggleCodeBtn').textContent = state.showCode ? 'Hide Code' : 'View Code';
  });

  el('copyCodeBtn').addEventListener('click', async () => {
    if (!state.lastProject) return;
    try {
      await navigator.clipboard.writeText(getArtifactRawText(state.lastProject.artifact));
      showToast('Copied to clipboard!');
    } catch {
      showToast('Copy blocked by browser permissions.');
    }
  });

  el('openTabBtn').addEventListener('click', () => {
    if (!state.lastProject) return;
    window.open(`/api/projects/${encodeURIComponent(state.lastProject.id)}/preview`, '_blank', 'noopener,noreferrer');
  });

  el('downloadResultBtn').addEventListener('click', () => {
    if (!state.lastProject) return;
    const art = state.lastProject.artifact;
    const blob = new Blob([getArtifactRawText(art)], { type: art.mime || 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = art.filename || 'mechforge-output.txt';
    a.click();
    URL.revokeObjectURL(a.href);
    showToast(`Downloaded ${art.filename}`);
  });

  el('refineForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!state.lastProject) return;
    const refinement = el('refineInput').value.trim();
    if (!refinement) return;
    el('refineBtn').disabled = true;
    try {
      const { project } = await api(`/api/projects/${encodeURIComponent(state.lastProject.id)}/refine`, {
        method: 'POST',
        body: JSON.stringify({ refinement }),
      });
      el('refineInput').value = '';
      renderProjectResult(project);
      showToast('Rebuilt with your changes!');
    } catch (err) {
      showToast(err.message);
    } finally {
      el('refineBtn').disabled = false;
    }
  });

  el('attachBtn').addEventListener('click', (e) => { e.stopPropagation(); el('attachPopover').classList.toggle('hidden'); });
  el('modeSelectBtn').addEventListener('click', (e) => { e.stopPropagation(); el('modeSelectPopover').classList.toggle('hidden'); });
  el('langToggle').addEventListener('click', (e) => { e.stopPropagation(); el('langPopover').classList.toggle('hidden'); });

  el('hiddenFileInput').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 512 * 1024) {
      showToast('File must be 512 KB or smaller.');
      return;
    }
    state.attachments.push({ type: state.pendingAttachType, name: file.name, size: file.size });
    renderActiveChips();
    showToast(`Attached ${file.name}`);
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

  el('btnNewProject').addEventListener('click', () => {
    showView('viewHome');
    el('resultPanel').classList.add('hidden');
    el('promptInput').value = '';
    state.attachments = [];
    selectMode(null);
    el('promptInput').focus();
  });
  el('btnSearchNav').addEventListener('click', () => openLibrary(true));
  el('btnLibraryNav').addEventListener('click', () => openLibrary(false));
  el('librarySearchInput').addEventListener('input', () => openLibrary(false));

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
  el('modelProviderFilter').addEventListener('change', loadModels);
  el('modelLicenseFilter').addEventListener('change', loadModels);
  el('clearCompareBtn').addEventListener('click', () => {
    state.compareIds.clear();
    el('compareDrawer').classList.add('hidden');
    loadModels();
  });
  el('toggleCompareBtn').addEventListener('click', async () => {
    const drawer = el('compareDrawer');
    if (state.compareIds.size === 0) {
      showToast('Select 1-3 models first using Compare.');
      drawer.classList.add('hidden');
      return;
    }
    const { items } = await api('/api/models');
    const chosen = items.filter((m) => state.compareIds.has(m.id));
    clearNode(drawer);
    const title = document.createElement('strong');
    title.textContent = 'Side-by-Side Model Comparison';
    const table = document.createElement('table');
    table.className = 'data-table';
    table.style.marginTop = '10px';
    const head = document.createElement('tr');
    ['Model', 'Provider', 'Arena', 'Elo', 'I/O', 'License'].forEach((k) => { const th = document.createElement('th'); th.textContent = k; head.appendChild(th); });
    table.appendChild(head);
    chosen.forEach((m) => {
      const tr = document.createElement('tr');
      [m.name, m.provider, m.arena, m.elo, m.io, m.license].forEach((v) => { const td = document.createElement('td'); td.textContent = String(v); tr.appendChild(td); });
      table.appendChild(tr);
    });
    drawer.append(title, table);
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
      showToast(`Signed in as ${user.email}`);
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove('hidden');
    }
  });

  el('logoutBtn').addEventListener('click', async () => {
    await api('/api/auth/logout', { method: 'POST' });
    state.user = null;
    renderAuthUI();
    showToast('Signed out.');
  });

  el('aiSettingsBtn').addEventListener('click', () => {
    el('aiProviderSelect').value = state.aiProvider;
    el('aiKeyInput').value = state.aiApiKey;
    el('aiModal').classList.remove('hidden');
  });
  el('closeAiModal').addEventListener('click', () => el('aiModal').classList.add('hidden'));
  el('clearAiBtn').addEventListener('click', () => {
    state.aiProvider = '';
    state.aiApiKey = '';
    sessionStorage.removeItem('mf_ai_provider');
    sessionStorage.removeItem('mf_ai_key');
    updateAiBtnLabel();
    el('aiModal').classList.add('hidden');
    showToast('Switched to Built-in Smart Builder.');
  });
  el('aiForm').addEventListener('submit', (e) => {
    e.preventDefault();
    state.aiProvider = el('aiProviderSelect').value;
    state.aiApiKey = el('aiKeyInput').value.trim();
    sessionStorage.setItem('mf_ai_provider', state.aiProvider);
    sessionStorage.setItem('mf_ai_key', state.aiApiKey);
    updateAiBtnLabel();
    el('aiModal').classList.add('hidden');
    showToast(state.aiProvider && state.aiApiKey ? `AI Engine set to ${state.aiProvider}` : 'Using Built-in Smart Builder');
  });

  el('btnCookieSettings').addEventListener('click', () => el('cookieDialog').classList.remove('hidden'));
  el('cookieAccept').addEventListener('click', () => { localStorage.setItem('mf_cookies', 'accepted'); el('cookieDialog').classList.add('hidden'); showToast('Cookie preferences saved.'); });
  el('cookieDecline').addEventListener('click', () => { localStorage.setItem('mf_cookies', 'declined'); el('cookieDialog').classList.add('hidden'); showToast('Optional cookies declined.'); });
  el('cookieClose').addEventListener('click', () => el('cookieDialog').classList.add('hidden'));
}

init();
