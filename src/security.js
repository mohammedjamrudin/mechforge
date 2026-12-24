const crypto = require('node:crypto');

const ALLOWED_MODES = new Set([
  'Website',
  'Mobile App',
  'Code Art',
  'Code to Video',
  'PDF',
  'Spreadsheet',
  'Image',
  'Game',
  'Text-to-Speech',
  'Slides',
  '3D Asset',
  'SVG',
]);

const MODE_OPTIONS = {
  Website: new Set(['Fast', 'Pro', 'Max']),
  'Mobile App': new Set(['Auto', 'React Native', 'Android']),
  Image: new Set(['Auto', '1:1', '3:2', '2:3', '16:9', '9:16']),
  '3D Asset': new Set(['Fast', 'Max']),
};

const MODE_ATTACHMENTS = {
  Website: new Set(['Image', 'Video', 'Spreadsheet', 'PDF', 'Code']),
  'Mobile App': new Set(['Spreadsheet', 'PDF', 'Code']),
  'Code Art': new Set(['Image', 'Spreadsheet', 'PDF', 'Code']),
  'Code to Video': new Set(['Image', 'Spreadsheet', 'PDF', 'Code']),
  PDF: new Set(['Spreadsheet', 'PDF', 'Code']),
  Spreadsheet: new Set(['Spreadsheet', 'PDF', 'Code']),
  Image: new Set(['Image']),
  Game: new Set(['Image', 'Spreadsheet', 'PDF', 'Code']),
  'Text-to-Speech': new Set([]),
  Slides: new Set(['Image']),
  '3D Asset': new Set(['Image', 'Spreadsheet', 'PDF', 'Code']),
  SVG: new Set(['Image']),
};

function securityHeaders(req, res, next) {
  res.setHeader(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com data:",
      "img-src 'self' data: blob:",
      "frame-src 'self' blob:",
      "connect-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
    ].join('; ')
  );
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  next();
}

function createRateLimiter({ windowMs = 60_000, max = 120 } = {}) {
  const hits = new Map();
  const timer = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits.entries()) {
      if (entry.resetAt <= now) hits.delete(key);
    }
  }, windowMs);
  if (typeof timer.unref === 'function') timer.unref();

  return function rateLimit(req, res, next) {
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const now = Date.now();
    let entry = hits.get(ip);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(ip, entry);
    }
    entry.count += 1;
    res.setHeader('X-RateLimit-Limit', String(max));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, max - entry.count)));
    if (entry.count > max) {
      return res.status(429).json({ error: 'Too many requests. Please try again shortly.' });
    }
    next();
  };
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/\//g, '&#x2F;');
}

function safeJsonForScript(obj) {
  return JSON.stringify(obj).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
}

function isSafeId(id) {
  return typeof id === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(id);
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, stored) {
  if (typeof stored !== 'string' || !stored.includes(':')) return false;
  const [salt, expectedHex] = stored.split(':');
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function parseCookies(req) {
  const header = req.headers.cookie;
  const out = {};
  if (!header || typeof header !== 'string') return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) out[key] = decodeURIComponent(val);
  }
  return out;
}

function validateForgeRequest(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, error: 'Request body must be a JSON object.' };
  }

  const mode = typeof body.mode === 'string' && body.mode.trim() ? body.mode.trim() : 'Website';
  if (!ALLOWED_MODES.has(mode)) {
    return { ok: false, error: 'Unsupported creation mode.' };
  }

  const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
  if (!prompt) {
    return { ok: false, error: 'Prompt is required.' };
  }
  if (prompt.length > 4000) {
    return { ok: false, error: 'Prompt exceeds maximum length of 4000 characters.' };
  }

  let option = null;
  if (MODE_OPTIONS[mode]) {
    const requested = typeof body.option === 'string' ? body.option.trim() : '';
    const allowed = MODE_OPTIONS[mode];
    if (requested && !allowed.has(requested)) {
      return { ok: false, error: `Invalid option "${requested}" for ${mode} mode.` };
    }
    option = requested || [...allowed][0];
  }

  let voiceStyle = '';
  if (mode === 'Text-to-Speech' && body.voiceStyle !== undefined) {
    if (typeof body.voiceStyle !== 'string') {
      return { ok: false, error: 'Voice style must be a string.' };
    }
    voiceStyle = body.voiceStyle.trim();
    if (voiceStyle.length > 200) {
      return { ok: false, error: 'Voice style exceeds maximum length of 200 characters.' };
    }
  }

  const attachments = [];
  if (body.attachments !== undefined) {
    if (!Array.isArray(body.attachments)) {
      return { ok: false, error: 'Attachments must be an array.' };
    }
    if (body.attachments.length > 5) {
      return { ok: false, error: 'Maximum 5 attachments allowed per request.' };
    }
    const allowedTypes = MODE_ATTACHMENTS[mode];
    for (const item of body.attachments) {
      if (!item || typeof item !== 'object') {
        return { ok: false, error: 'Invalid attachment item.' };
      }
      const type = typeof item.type === 'string' ? item.type.trim() : '';
      const name = typeof item.name === 'string' ? item.name.trim().slice(0, 120) : '';
      const size = typeof item.size === 'number' && Number.isFinite(item.size) ? item.size : 0;
      if (!allowedTypes.has(type)) {
        return { ok: false, error: `Attachment type "${type}" is not supported in ${mode} mode.` };
      }
      if (!name) {
        return { ok: false, error: 'Attachment name is required.' };
      }
      if (size < 0 || size > 512 * 1024) {
        return { ok: false, error: 'Attachment size exceeds 512 KB limit.' };
      }
      const contentPreview =
        typeof item.contentPreview === 'string' ? item.contentPreview.slice(0, 2000) : '';
      attachments.push({ type, name, size, contentPreview });
    }
  }

  return {
    ok: true,
    value: {
      mode,
      prompt,
      option,
      voiceStyle,
      attachments,
    },
  };
}

module.exports = {
  ALLOWED_MODES,
  MODE_OPTIONS,
  MODE_ATTACHMENTS,
  securityHeaders,
  createRateLimiter,
  escapeHtml,
  safeJsonForScript,
  isSafeId,
  hashPassword,
  verifyPassword,
  parseCookies,
  validateForgeRequest,
};
