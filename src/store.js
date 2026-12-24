const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { isSafeId, hashPassword, verifyPassword } = require('./security');

const DEFAULT_DATA_DIR = path.join(__dirname, '..', 'data');

class Store {
  constructor(dataDir = DEFAULT_DATA_DIR) {
    this.dataDir = dataDir;
    this.filePath = path.join(this.dataDir, 'store.json');
    this.sessions = new Map();
    this._ensureLoaded();
  }

  _ensureLoaded() {
    if (!fs.existsSync(this.dataDir)) {
      fs.mkdirSync(this.dataDir, { recursive: true });
    }
    if (!fs.existsSync(this.filePath)) {
      const initial = { users: [], projects: [] };
      fs.writeFileSync(this.filePath, JSON.stringify(initial, null, 2), 'utf8');
      this.state = initial;
      return;
    }
    try {
      const raw = fs.readFileSync(this.filePath, 'utf8');
      const parsed = JSON.parse(raw);
      this.state = {
        users: Array.isArray(parsed.users) ? parsed.users : [],
        projects: Array.isArray(parsed.projects) ? parsed.projects : [],
      };
    } catch {
      this.state = { users: [], projects: [] };
    }
  }

  _save() {
    const tmpPath = `${this.filePath}.${process.pid}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(this.state, null, 2), 'utf8');
    fs.renameSync(tmpPath, this.filePath);
  }

  createUser(email, password) {
    const normalized = String(email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized) || normalized.length > 120) {
      return { ok: false, error: 'Please enter a valid email address.' };
    }
    if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
      return { ok: false, error: 'Password must be between 8 and 128 characters.' };
    }
    if (this.state.users.some((u) => u.email === normalized)) {
      return { ok: false, error: 'An account with this email already exists.' };
    }
    const user = {
      id: `usr_${crypto.randomBytes(8).toString('hex')}`,
      email: normalized,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    };
    this.state.users.push(user);
    this._save();
    return { ok: true, user: { id: user.id, email: user.email } };
  }

  authenticateUser(email, password) {
    const normalized = String(email || '').trim().toLowerCase();
    const user = this.state.users.find((u) => u.email === normalized);
    if (!user || !verifyPassword(String(password || ''), user.passwordHash)) {
      return { ok: false, error: 'Invalid email or password.' };
    }
    return { ok: true, user: { id: user.id, email: user.email } };
  }

  createSession(user) {
    const token = crypto.randomBytes(32).toString('hex');
    this.sessions.set(token, {
      userId: user.id,
      email: user.email,
      expiresAt: Date.now() + 24 * 60 * 60 * 1000,
    });
    return token;
  }

  getSession(token) {
    if (!token || typeof token !== 'string') return null;
    const session = this.sessions.get(token);
    if (!session) return null;
    if (session.expiresAt <= Date.now()) {
      this.sessions.delete(token);
      return null;
    }
    return session;
  }

  deleteSession(token) {
    if (token) this.sessions.delete(token);
  }

  saveProject({ ownerId, mode, option, prompt, voiceStyle, attachments, artifact }) {
    const project = {
      id: `prj_${crypto.randomBytes(8).toString('hex')}`,
      ownerId: ownerId || 'guest',
      title: prompt.slice(0, 60) + (prompt.length > 60 ? '...' : ''),
      mode,
      option: option || null,
      prompt,
      voiceStyle: voiceStyle || '',
      attachments: attachments || [],
      artifact,
      createdAt: new Date().toISOString(),
    };
    this.state.projects.unshift(project);
    if (this.state.projects.length > 200) {
      this.state.projects = this.state.projects.slice(0, 200);
    }
    this._save();
    return project;
  }

  listProjects(ownerId, query = '') {
    const q = String(query || '').trim().toLowerCase();
    return this.state.projects
      .filter((p) => p.ownerId === ownerId)
      .filter((p) => !q || p.title.toLowerCase().includes(q) || p.mode.toLowerCase().includes(q) || p.prompt.toLowerCase().includes(q))
      .map(({ id, title, mode, option, createdAt }) => ({ id, title, mode, option, createdAt }));
  }

  getProject(id, ownerId) {
    if (!isSafeId(id)) return null;
    return this.state.projects.find((p) => p.id === id && p.ownerId === ownerId) || null;
  }

  deleteProject(id, ownerId) {
    if (!isSafeId(id)) return false;
    const before = this.state.projects.length;
    this.state.projects = this.state.projects.filter((p) => !(p.id === id && p.ownerId === ownerId));
    if (this.state.projects.length !== before) {
      this._save();
      return true;
    }
    return false;
  }
}

module.exports = { Store };
