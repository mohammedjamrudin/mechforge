# MechForge

A local AI creation & multi-model comparison studio inspired by `intelligence.ai`, built with Node.js, Express, and zero external build steps.

## Features

- **12 Creation Modes:** Website (`Fast`/`Pro`/`Max`), Mobile App (`Auto`/`React Native`/`Android`), Code Art, Code to Video, PDF, Spreadsheet, Image (`Auto`, `1:1`, `3:2`, `2:3`, `16:9`, `9:16`), Game, Text-to-Speech (with optional voice style), Slides, 3D Asset (`Fast`/`Max`), and SVG.
- **Mode-aware attachments** (`Image`, `Video`, `Spreadsheet`, `PDF`, `Code`, plus `Add from Library`).
- **Leaderboards** (`DesignArena` & `Human Intelligence` views across `Code`, `Office`, `Image`, `Video`, and `Audio`).
- **Models Catalog** with search, arena/license filters, and side-by-side comparison.
- **Project Library & Search** backed by local JSON storage (`data/store.json`).
- **Local Sign In / Sign Up** with `scrypt` password hashing and `HttpOnly; SameSite=Strict` sessions.
- **13-language UI switcher** and cookie preferences dialog.

## Quick Start

Requires **Node.js 22+**.

```bash
npm install
npm start
```

Open `http://127.0.0.1:3456/` in your browser.

## Tests & Security Checks

```bash
npm test
```

Runs both functional tests (`tests/app.test.js`) and security tests (`tests/security.test.js`):
- Strict CSP (`script-src 'self'`, `frame-ancestors 'none'`), `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`
- Sandboxed HTML previews (`sandbox="allow-scripts"`) served from `/api/projects/:id/preview` with isolated `default-src 'none'` CSP
- HTML/SVG XSS escaping on generated outputs
- Path traversal and malformed ID blocking
- Allowlist validation for modes, options, attachments, and payload sizes (1 MB limit)
- Password policy, `HttpOnly; SameSite=Strict` cookie flags, and API rate limiting
