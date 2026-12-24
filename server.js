const path = require('node:path');
const express = require('express');
const {
  securityHeaders,
  createRateLimiter,
  parseCookies,
  validateForgeRequest,
  isSafeId,
} = require('./src/security');
const {
  MODES,
  DEFAULT_PLACEHOLDERS,
  LANGUAGES,
  TRANSLATIONS,
  LEADERBOARD_DATA,
  MODELS_CATALOG,
} = require('./src/data');
const { Store } = require('./src/store');
const { forgeArtifact } = require('./src/forgeEngine');

function createApp(options = {}) {
  const app = express();
  const store = new Store(options.dataDir);
  const apiLimiter = createRateLimiter({ windowMs: 60_000, max: options.rateLimitMax || 120 });

  app.disable('x-powered-by');
  app.use(securityHeaders);
  app.use(express.json({ limit: '1mb' }));
  app.use('/api', apiLimiter);

  function getAuthUser(req) {
    const cookies = parseCookies(req);
    const session = store.getSession(cookies.mf_session);
    return session ? { id: session.userId, email: session.email } : null;
  }

  function getWorkspaceOwner(req) {
    const user = getAuthUser(req);
    return user ? user.id : 'guest';
  }

  app.get('/api/health', (req, res) => {
    res.json({ ok: true, app: 'MechForge', version: '1.0.0' });
  });

  app.get('/api/config', (req, res) => {
    res.json({
      appName: 'MechForge',
      modes: MODES,
      defaultPlaceholders: DEFAULT_PLACEHOLDERS,
      languages: LANGUAGES,
      translations: TRANSLATIONS,
    });
  });

  app.get('/api/leaderboards', (req, res) => {
    const view = typeof req.query.view === 'string' ? req.query.view : '';
    const category = typeof req.query.category === 'string' ? req.query.category : '';
    const subtab = typeof req.query.subtab === 'string' ? req.query.subtab : '';

    const items = LEADERBOARD_DATA.filter((row) => {
      if (view && view !== 'All' && row.view !== view) return false;
      if (category && category !== 'All' && row.category !== category) return false;
      if (subtab && subtab !== 'Overall' && row.subtab !== subtab) return false;
      return true;
    });
    res.json({ items });
  });

  app.get('/api/models', (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const arena = typeof req.query.arena === 'string' ? req.query.arena : '';
    const provider = typeof req.query.provider === 'string' ? req.query.provider : '';
    const license = typeof req.query.license === 'string' ? req.query.license : '';

    const items = MODELS_CATALOG.filter((m) => {
      if (q && !m.name.toLowerCase().includes(q) && !m.provider.toLowerCase().includes(q)) return false;
      if (arena && arena !== 'All' && m.arena !== arena) return false;
      if (provider && provider !== 'All' && m.provider !== provider) return false;
      if (license && license !== 'All' && m.license !== license) return false;
      return true;
    });
    res.json({ items, total: MODELS_CATALOG.length });
  });

  app.post('/api/auth/register', (req, res) => {
    const { email, password } = req.body || {};
    const result = store.createUser(email, password);
    if (!result.ok) return res.status(400).json({ error: result.error });
    const token = store.createSession(result.user);
    res.setHeader('Set-Cookie', `mf_session=${encodeURIComponent(token)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=86400`);
    res.status(201).json({ user: result.user });
  });

  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body || {};
    const result = store.authenticateUser(email, password);
    if (!result.ok) return res.status(401).json({ error: result.error });
    const token = store.createSession(result.user);
    res.setHeader('Set-Cookie', `mf_session=${encodeURIComponent(token)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=86400`);
    res.json({ user: result.user });
  });

  app.post('/api/auth/logout', (req, res) => {
    const cookies = parseCookies(req);
    store.deleteSession(cookies.mf_session);
    res.setHeader('Set-Cookie', 'mf_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');
    res.json({ ok: true });
  });

  app.get('/api/auth/me', (req, res) => {
    const user = getAuthUser(req);
    res.json({ user });
  });

  app.post('/api/forge', (req, res) => {
    const check = validateForgeRequest(req.body);
    if (!check.ok) {
      return res.status(400).json({ error: check.error });
    }
    const artifact = forgeArtifact(check.value);
    const ownerId = getWorkspaceOwner(req);
    const project = store.saveProject({
      ownerId,
      ...check.value,
      artifact,
    });
    res.status(201).json({ project });
  });

  app.get('/api/projects', (req, res) => {
    const ownerId = getWorkspaceOwner(req);
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const items = store.listProjects(ownerId, q);
    res.json({ items });
  });

  app.get('/api/projects/:id', (req, res) => {
    if (!isSafeId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid project ID.' });
    }
    const ownerId = getWorkspaceOwner(req);
    const project = store.getProject(req.params.id, ownerId);
    if (!project) {
      return res.status(404).json({ error: 'Project not found.' });
    }
    res.json({ project });
  });

  app.get('/api/projects/:id/preview', (req, res) => {
    if (!isSafeId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid project ID.' });
    }
    const ownerId = getWorkspaceOwner(req);
    const project = store.getProject(req.params.id, ownerId);
    if (!project || !project.artifact || project.artifact.kind !== 'html') {
      return res.status(404).json({ error: 'Preview not found.' });
    }
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline';"
    );
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(project.artifact.content);
  });

  app.delete('/api/projects/:id', (req, res) => {
    if (!isSafeId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid project ID.' });
    }
    const ownerId = getWorkspaceOwner(req);
    const deleted = store.deleteProject(req.params.id, ownerId);
    if (!deleted) {
      return res.status(404).json({ error: 'Project not found.' });
    }
    res.json({ ok: true });
  });

  app.use('/api', (req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  app.use(express.static(path.join(__dirname, 'public')));

  app.use((err, req, res, _next) => {
    if (err && err.type === 'entity.too.large') {
      return res.status(413).json({ error: 'Request payload too large.' });
    }
    if (err && err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Invalid JSON payload.' });
    }
    res.status(500).json({ error: 'Internal server error.' });
  });

  return app;
}

if (require.main === module) {
  const port = Number(process.env.PORT) || 3456;
  const app = createApp();
  app.listen(port, '127.0.0.1', () => {
    console.log(`MechForge running at http://127.0.0.1:${port}`);
  });
}

module.exports = { createApp };
