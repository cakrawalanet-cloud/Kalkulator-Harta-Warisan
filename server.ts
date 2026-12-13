import 'dotenv/config';
import crypto from 'node:crypto';
import path from 'node:path';
import express from 'express';
import type { Request, Response } from 'express';
import cookieParser from 'cookie-parser';
import { createServer as createViteServer } from 'vite';
import {
  SESSION_COOKIE_NAME,
  STATE_COOKIE_NAME,
  consumeOAuthState,
  createOAuthState,
  deleteSessionToken,
  getRedirectUri,
  getSessionToken,
  isAllowedRequestOrigin,
  renderOAuthCallbackHtml,
  saveSessionToken,
} from './server/oauthHelpers.ts';
import { buildRepoReadmeMd, buildSyncWorkflowYaml } from './src/utils/repoTemplates.ts';

const GITHUB_AUTHORIZE_URL = 'https://github.com/login/oauth/authorize';
const GITHUB_TOKEN_URL = 'https://github.com/login/oauth/access_token';
const GITHUB_API_BASE = 'https://api.github.com';
const GITHUB_SCOPE = 'repo read:user';

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '2mb' }));
app.use(cookieParser());

const BASE_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
  path: '/',
};

const STATE_COOKIE_BASE = {
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
  path: '/auth/callback',
};

function requireOrigin(req: Request, res: Response): boolean {
  if (!isAllowedRequestOrigin(req.headers.origin)) {
    res.status(403).json({ error: 'Forbidden origin' });
    return false;
  }
  return true;
}

function requireGitHubToken(req: Request, res: Response): string | null {
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  const token = getSessionToken(sid);
  if (!token) {
    res.status(401).json({ error: 'Belum terhubung ke akun GitHub. Silakan hubungkan melalui GitHub OAuth.' });
    return null;
  }
  return token;
}

async function githubFetch(token: string, apiPath: string, init: RequestInit = {}) {
  const response = await fetch(`${GITHUB_API_BASE}${apiPath}`, {
    ...init,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'User-Agent': 'Faraid-Syafii-Cloud-Sync',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(init.headers || {}),
    },
  });
  return response;
}

function encodeContentPath(filePath: string): string {
  return filePath
    .split('/')
    .filter(Boolean)
    .map((seg) => encodeURIComponent(seg))
    .join('/');
}

async function upsertGitHubFile(params: {
  token: string;
  owner: string;
  repo: string;
  branch: string;
  filePath: string;
  contentUtf8: string;
  message: string;
  knownSha?: string;
}) {
  const { token, owner, repo, branch, filePath, contentUtf8, message, knownSha } = params;
  const encodedPath = encodeContentPath(filePath);
  const endpoint = `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodedPath}`;

  let sha = knownSha;
  if (!sha) {
    const getResp = await githubFetch(token, `${endpoint}?ref=${encodeURIComponent(branch)}`);
    if (getResp.ok) {
      const existing = (await getResp.json()) as { sha?: string };
      sha = existing.sha;
    }
  }

  const bodyPayload: Record<string, string> = {
    message,
    content: Buffer.from(contentUtf8, 'utf8').toString('base64'),
    branch,
  };
  if (sha) bodyPayload['sha'] = sha;

  const putResp = await githubFetch(token, endpoint, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(bodyPayload),
  });

  const data = (await putResp.json()) as {
    content?: { html_url?: string; sha?: string };
    commit?: { sha?: string; html_url?: string };
    message?: string;
  };
  if (!putResp.ok) {
    throw new Error(data.message || `GitHub API error (${putResp.status})`);
  }
  return {
    commitSha: data.commit?.sha || data.content?.sha || null,
    commitUrl: data.commit?.html_url || data.content?.html_url || null,
  };
}

// 1. OAuth Authorization URL
app.get('/api/auth/url', (_req, res) => {
  const clientId = process.env['GITHUB_CLIENT_ID'];
  if (!clientId) {
    res.status(500).json({
      error: 'GITHUB_CLIENT_ID belum dikonfigurasi pada Settings > Secrets.',
    });
    return;
  }

  const { state, nonce } = createOAuthState();
  res.cookie(STATE_COOKIE_NAME, nonce, {
    ...STATE_COOKIE_BASE,
    maxAge: 10 * 60 * 1000,
  });

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: getRedirectUri('/auth/callback'),
    response_type: 'code',
    scope: GITHUB_SCOPE,
    state,
  });
  res.json({ url: `${GITHUB_AUTHORIZE_URL}?${params.toString()}` });
});

// 2. OAuth Callback (with and without trailing slash)
app.get(['/auth/callback', '/auth/callback/'], async (req, res) => {
  const error = typeof req.query['error'] === 'string' ? req.query['error'] : undefined;
  const code = typeof req.query['code'] === 'string' ? req.query['code'] : undefined;
  const state = typeof req.query['state'] === 'string' ? req.query['state'] : undefined;
  const stateNonce = req.cookies?.[STATE_COOKIE_NAME] as string | undefined;

  res.clearCookie(STATE_COOKIE_NAME, STATE_COOKIE_BASE);

  if (error || !code || !consumeOAuthState(state, stateNonce)) {
    res.status(400).type('html').send(renderOAuthCallbackHtml(false, error || 'Invalid OAuth state'));
    return;
  }

  try {
    const tokenResp = await fetch(GITHUB_TOKEN_URL, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        client_id: process.env['GITHUB_CLIENT_ID'] || '',
        client_secret: process.env['GITHUB_CLIENT_SECRET'] || '',
        code,
        redirect_uri: getRedirectUri('/auth/callback'),
      }),
    });

    const tokenData = (await tokenResp.json()) as {
      access_token?: string;
      error?: string;
      error_description?: string;
    };
    if (!tokenResp.ok || !tokenData.access_token) {
      throw new Error(tokenData.error_description || tokenData.error || 'Token exchange failed');
    }

    const sessionId = crypto.randomBytes(32).toString('hex');
    saveSessionToken(sessionId, tokenData.access_token);
    res.cookie(SESSION_COOKIE_NAME, sessionId, {
      ...BASE_COOKIE_OPTIONS,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    res.type('html').send(renderOAuthCallbackHtml(true));
  } catch (err) {
    console.error('GitHub OAuth callback error:', err);
    res.status(500).type('html').send(renderOAuthCallbackHtml(false, 'Penukaran token GitHub gagal'));
  }
});

// 3. OAuth Connection Status
app.get('/api/auth/status', (req, res) => {
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  const oauthConfigured = Boolean(
    process.env['GITHUB_CLIENT_ID'] && process.env['GITHUB_CLIENT_SECRET']
  );
  res.json({
    connected: Boolean(getSessionToken(sid)),
    oauthConfigured,
    callbackUrl: process.env['APP_URL'] ? getRedirectUri('/auth/callback') : null,
  });
});

// 4. Logout (CSRF origin protected)
app.post('/api/auth/logout', (req, res) => {
  if (!requireOrigin(req, res)) return;
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  deleteSessionToken(sid);
  res.clearCookie(SESSION_COOKIE_NAME, BASE_COOKIE_OPTIONS);
  res.json({ ok: true });
});

// 5. GitHub Authenticated User Profile
app.get('/api/github/user', async (req, res) => {
  const token = requireGitHubToken(req, res);
  if (!token) return;
  try {
    const resp = await githubFetch(token, '/user');
    const data = (await resp.json()) as {
      login?: string;
      name?: string;
      avatar_url?: string;
      html_url?: string;
      message?: string;
    };
    if (!resp.ok) {
      res.status(resp.status).json({ error: data.message || 'Gagal mengambil profil GitHub' });
      return;
    }
    res.json({
      login: data.login,
      name: data.name || data.login,
      avatarUrl: data.avatar_url,
      htmlUrl: data.html_url,
    });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'GitHub error' });
  }
});

// 6. List User Repositories
app.get('/api/github/repos', async (req, res) => {
  const token = requireGitHubToken(req, res);
  if (!token) return;
  try {
    const resp = await githubFetch(token, '/user/repos?sort=updated&per_page=50&affiliation=owner,collaborator');
    const data = (await resp.json()) as Array<{
      id: number;
      name: string;
      full_name: string;
      private: boolean;
      default_branch: string;
      html_url: string;
      owner: { login: string };
    }>;
    if (!resp.ok) {
      res.status(resp.status).json({ error: 'Gagal memuat daftar repository GitHub' });
      return;
    }
    res.json({
      repos: data.map((r) => ({
        id: r.id,
        name: r.name,
        fullName: r.full_name,
        owner: r.owner.login,
        isPrivate: r.private,
        defaultBranch: r.default_branch || 'main',
        htmlUrl: r.html_url,
      })),
    });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'GitHub error' });
  }
});

// 7. Create New Sync Repository
app.post('/api/github/repos', async (req, res) => {
  if (!requireOrigin(req, res)) return;
  const token = requireGitHubToken(req, res);
  if (!token) return;

  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const isPrivate = req.body?.isPrivate !== false;
  if (!name || !/^[a-zA-Z0-9._-]+$/.test(name)) {
    res.status(400).json({ error: 'Nama repository tidak valid (gunakan huruf, angka, titik, atau strip).' });
    return;
  }

  try {
    const resp = await githubFetch(token, '/user/repos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        private: isPrivate,
        description: "Cloud sync data untuk Kalkulator Waris Faraid [Mazhab Imam Syafi'ie]",
        auto_init: true,
      }),
    });
    const data = (await resp.json()) as {
      id?: number;
      name?: string;
      full_name?: string;
      private?: boolean;
      default_branch?: string;
      html_url?: string;
      owner?: { login: string };
      message?: string;
    };
    if (!resp.ok || !data.name || !data.owner) {
      res.status(resp.status).json({ error: data.message || 'Gagal membuat repository GitHub' });
      return;
    }
    res.json({
      repo: {
        id: data.id,
        name: data.name,
        fullName: data.full_name,
        owner: data.owner.login,
        isPrivate: Boolean(data.private),
        defaultBranch: data.default_branch || 'main',
        htmlUrl: data.html_url,
      },
    });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'GitHub error' });
  }
});

// 8. Pull Data from GitHub Repository
app.get('/api/github/sync', async (req, res) => {
  const token = requireGitHubToken(req, res);
  if (!token) return;

  const owner = typeof req.query['owner'] === 'string' ? req.query['owner'].trim() : '';
  const repo = typeof req.query['repo'] === 'string' ? req.query['repo'].trim() : '';
  const branch = typeof req.query['branch'] === 'string' && req.query['branch'].trim() ? req.query['branch'].trim() : 'main';
  const filePath = typeof req.query['path'] === 'string' && req.query['path'].trim() ? req.query['path'].trim() : 'data/faraid-sync.json';

  if (!owner || !repo) {
    res.status(400).json({ error: 'Parameter owner dan repo wajib diisi.' });
    return;
  }

  try {
    const encodedPath = encodeContentPath(filePath);
    const resp = await githubFetch(
      token,
      `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodedPath}?ref=${encodeURIComponent(branch)}`
    );

    if (resp.status === 404) {
      res.json({ exists: false, sha: null, payload: null });
      return;
    }

    const data = (await resp.json()) as {
      sha?: string;
      content?: string;
      html_url?: string;
      message?: string;
    };
    if (!resp.ok || !data.content) {
      res.status(resp.status).json({ error: data.message || 'Gagal membaca data dari GitHub' });
      return;
    }

    const decoded = Buffer.from(data.content.replace(/\n/g, ''), 'base64').toString('utf8');
    const payload = JSON.parse(decoded) as unknown;
    res.json({
      exists: true,
      sha: data.sha || null,
      htmlUrl: data.html_url || null,
      payload,
    });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Gagal parse data JSON dari GitHub' });
  }
});

// 9. Push Data to GitHub Repository
app.post('/api/github/sync', async (req, res) => {
  if (!requireOrigin(req, res)) return;
  const token = requireGitHubToken(req, res);
  if (!token) return;

  const owner = typeof req.body?.owner === 'string' ? req.body.owner.trim() : '';
  const repo = typeof req.body?.repo === 'string' ? req.body.repo.trim() : '';
  const branch = typeof req.body?.branch === 'string' && req.body.branch.trim() ? req.body.branch.trim() : 'main';
  const filePath = typeof req.body?.filePath === 'string' && req.body.filePath.trim() ? req.body.filePath.trim() : 'data/faraid-sync.json';
  const payload = req.body?.payload;

  if (!owner || !repo || !payload) {
    res.status(400).json({ error: 'Data owner, repo, dan payload sinkronisasi wajib diisi.' });
    return;
  }

  try {
    const contentUtf8 = JSON.stringify(payload, null, 2) + '\n';
    const result = await upsertGitHubFile({
      token,
      owner,
      repo,
      branch,
      filePath,
      contentUtf8,
      message: `sync: perbarui data waris faraid (${new Date().toISOString()})`,
    });
    res.json({
      ok: true,
      commitSha: result.commitSha,
      commitUrl: result.commitUrl,
      syncedAt: new Date().toISOString(),
    });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Gagal menyinkronkan data ke GitHub' });
  }
});

// 10. Bootstrap Repository Automation Files (GitHub Actions + README + Initial JSON)
app.post('/api/github/bootstrap-repo', async (req, res) => {
  if (!requireOrigin(req, res)) return;
  const token = requireGitHubToken(req, res);
  if (!token) return;

  const owner = typeof req.body?.owner === 'string' ? req.body.owner.trim() : '';
  const repo = typeof req.body?.repo === 'string' ? req.body.repo.trim() : '';
  const branch = typeof req.body?.branch === 'string' && req.body.branch.trim() ? req.body.branch.trim() : 'main';
  const filePath = typeof req.body?.filePath === 'string' && req.body.filePath.trim() ? req.body.filePath.trim() : 'data/faraid-sync.json';
  const payload = req.body?.payload;

  if (!owner || !repo) {
    res.status(400).json({ error: 'Parameter owner dan repo wajib diisi.' });
    return;
  }

  try {
    const workflowResult = await upsertGitHubFile({
      token,
      owner,
      repo,
      branch,
      filePath: '.github/workflows/faraid-auto-sync.yml',
      contentUtf8: buildSyncWorkflowYaml(filePath, branch),
      message: 'ci: tambahkan workflow sinkronisasi & validasi otomatis faraid',
    });

    await upsertGitHubFile({
      token,
      owner,
      repo,
      branch,
      filePath: 'README.md',
      contentUtf8: buildRepoReadmeMd(repo, filePath),
      message: 'docs: tambahkan panduan struktur repository sinkronisasi faraid',
    });

    let dataResult: { commitSha: string | null; commitUrl: string | null } | null = null;
    if (payload) {
      dataResult = await upsertGitHubFile({
        token,
        owner,
        repo,
        branch,
        filePath,
        contentUtf8: JSON.stringify(payload, null, 2) + '\n',
        message: 'sync: inisialisasi data sinkronisasi waris faraid',
      });
    }

    res.json({
      ok: true,
      commitSha: dataResult?.commitSha || workflowResult.commitSha,
      commitUrl: dataResult?.commitUrl || workflowResult.commitUrl,
      syncedAt: new Date().toISOString(),
    });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Gagal menyiapkan repository otomatis' });
  }
});

async function startServer() {
  const port = Number(process.env['PORT'] || 3000);
  if (process.env['NODE_ENV'] !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });

    // In AI Studio preview (HMR disabled, port 24678 not exposed), Vite's default
    // /@vite/client still tries to open a WebSocket to :24678 and throws
    // "WebSocket closed without opened.". Provide the exact client module exports
    // (updateStyle, removeStyle, createHotContext, injectQuery, ErrorOverlay)
    // without opening any HMR WebSocket.
    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript').send(`
import "/node_modules/vite/dist/client/env.mjs";

const sheetsMap = new Map();
const linkSheetsMap = new Map();
if ("document" in globalThis) {
  document.querySelectorAll("style[data-vite-dev-id]").forEach((el) => {
    sheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
  document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id]').forEach((el) => {
    linkSheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
}
let lastInsertedStyle;
function updateStyle(id, content) {
  if (linkSheetsMap.has(id)) return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement("style");
    style.setAttribute("type", "text/css");
    style.setAttribute("data-vite-dev-id", id);
    style.textContent = content;
    if (!lastInsertedStyle) {
      document.head.appendChild(style);
      setTimeout(() => { lastInsertedStyle = undefined; }, 0);
    } else {
      lastInsertedStyle.insertAdjacentElement("afterend", style);
    }
    lastInsertedStyle = style;
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
function removeStyle(id) {
  if (linkSheetsMap.has(id)) {
    document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id="' + CSS.escape(id) + '"]').forEach((el) => el.remove());
    linkSheetsMap.delete(id);
  }
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
function injectQuery(url, queryToInject) {
  if (url[0] !== "." && url[0] !== "/") return url;
  const pathname = url.replace(/[?#].*$/, "");
  const { search, hash } = new URL(url, "http://vite.dev");
  return pathname + "?" + queryToInject + (search ? "&" + search.slice(1) : "") + (hash || "");
}
class ErrorOverlay extends HTMLElement {
  close() { this.parentNode?.removeChild(this); }
}
export { ErrorOverlay, createHotContext, injectQuery, removeStyle, updateStyle };
`);
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve('dist');
    app.use(express.static(distPath));
    app.get(/.*/, (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
