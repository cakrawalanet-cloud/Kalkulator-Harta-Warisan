import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  CloudDownload,
  CloudUpload,
  Copy,
  Download,
  ExternalLink,
  FolderGit2,
  GitBranch,
  LogOut,
  Plus,
  RefreshCw,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import type { GitHubSyncConfig } from '../utils/offlineStorage';
import {
  DEPLOY_PAGES_WORKFLOW_YAML,
  buildRepoReadmeMd,
  buildSyncWorkflowYaml,
} from '../utils/repoTemplates';

export interface GitHubUser {
  login: string;
  name: string;
  avatarUrl: string;
  htmlUrl: string;
}

export interface GitHubRepoSummary {
  id: number;
  name: string;
  fullName: string;
  owner: string;
  isPrivate: boolean;
  defaultBranch: string;
  htmlUrl: string;
}

interface GitHubCloudViewProps {
  isOnline: boolean;
  connected: boolean;
  oauthConfigured: boolean;
  serverCallbackUrl?: string | null;
  syncConfig: GitHubSyncConfig;
  pendingSync: boolean;
  syncing: boolean;
  onAuthChange: (connected: boolean) => void;
  onUpdateSyncConfig: (patch: Partial<GitHubSyncConfig>) => void;
  onManualPush: () => Promise<void>;
  onManualPull: () => Promise<void>;
  onBootstrapRepo: () => Promise<void>;
  onNotify: (msg: string) => void;
}

type TemplateTab = 'sync_workflow' | 'pages_workflow' | 'readme';

export function GitHubCloudView({
  isOnline,
  connected,
  oauthConfigured,
  serverCallbackUrl,
  syncConfig,
  pendingSync,
  syncing,
  onAuthChange,
  onUpdateSyncConfig,
  onManualPush,
  onManualPull,
  onBootstrapRepo,
  onNotify,
}: GitHubCloudViewProps) {
  const [connecting, setConnecting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [user, setUser] = useState<GitHubUser | null>(null);
  const [repos, setRepos] = useState<GitHubRepoSummary[]>([]);
  const [loadingRepos, setLoadingRepos] = useState(false);
  const [newRepoName, setNewRepoName] = useState('faraid-waris-data');
  const [newRepoPrivate, setNewRepoPrivate] = useState(true);
  const [creatingRepo, setCreatingRepo] = useState(false);
  const [templateTab, setTemplateTab] = useState<TemplateTab>('sync_workflow');

  const popupRef = useRef<Window | null>(null);
  const pollTimerRef = useRef<number | null>(null);

  const callbackUrl =
    serverCallbackUrl ||
    (typeof window !== 'undefined' ? `${window.location.origin}/auth/callback` : '/auth/callback');

  const stopPolling = () => {
    if (pollTimerRef.current !== null) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  };

  const loadGitHubProfileAndRepos = async () => {
    setLoadingRepos(true);
    try {
      const [userRes, reposRes] = await Promise.all([
        fetch('/api/github/user', { credentials: 'include' }),
        fetch('/api/github/repos', { credentials: 'include' }),
      ]);
      if (userRes.ok) {
        const u = (await userRes.json()) as GitHubUser;
        setUser(u);
        if (!syncConfig.owner && u.login) {
          onUpdateSyncConfig({ owner: u.login });
        }
      }
      if (reposRes.ok) {
        const r = (await reposRes.json()) as { repos: GitHubRepoSummary[] };
        setRepos(r.repos || []);
      }
    } catch {
      // Ignore transient offline error
    } finally {
      setLoadingRepos(false);
    }
  };

  useEffect(() => {
    if (connected && isOnline) {
      loadGitHubProfileAndRepos();
    } else if (!connected) {
      setUser(null);
      setRepos([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connected, isOnline]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (!popupRef.current || event.source !== popupRef.current) return;
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        stopPolling();
        popupRef.current = null;
        setConnecting(false);
        setAuthError(null);
        onAuthChange(true);
        onNotify('Berhasil terhubung dengan akun GitHub');
      } else if (event.data?.type === 'OAUTH_AUTH_ERROR') {
        stopPolling();
        popupRef.current = null;
        setConnecting(false);
        setAuthError(event.data.error || 'Autentikasi GitHub gagal');
      }
    };
    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
      stopPolling();
    };
  }, [onAuthChange, onNotify]);

  const handleConnectGitHub = async () => {
    if (!isOnline) {
      setAuthError('Koneksi internet diperlukan untuk autentikasi GitHub OAuth.');
      return;
    }
    setAuthError(null);
    setConnecting(true);
    try {
      const resp = await fetch('/api/auth/url', { credentials: 'include' });
      const data = (await resp.json()) as { url?: string; error?: string };
      if (!resp.ok || !data.url) {
        throw new Error(data.error || 'Gagal mendapatkan URL otorisasi GitHub');
      }
      const popup = window.open(data.url, 'oauth_popup', 'width=600,height=700');
      if (!popup) {
        setConnecting(false);
        setAuthError('Pop-up diblokir browser. Izinkan pop-up untuk menghubungkan GitHub.');
        return;
      }
      popupRef.current = popup;
      stopPolling();
      pollTimerRef.current = window.setInterval(async () => {
        if (!popup.closed) return;
        stopPolling();
        popupRef.current = null;
        setConnecting(false);
        try {
          const statusRes = await fetch('/api/auth/status', { credentials: 'include' });
          if (statusRes.ok) {
            const st = (await statusRes.json()) as { connected: boolean };
            if (st.connected) {
              onAuthChange(true);
              onNotify('Berhasil terhubung dengan akun GitHub');
            }
          }
        } catch {
          // Ignore transient status error on manual close
        }
      }, 500);
    } catch (err) {
      setConnecting(false);
      setAuthError(err instanceof Error ? err.message : 'Gagal menghubungkan GitHub');
    }
  };

  const handleDisconnect = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
      onAuthChange(false);
      onNotify('Koneksi GitHub diputuskan');
    } catch {
      onNotify('Gagal memutuskan koneksi');
    }
  };

  const handleCreateRepo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRepoName.trim()) return;
    setCreatingRepo(true);
    try {
      const resp = await fetch('/api/github/repos', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newRepoName.trim(), isPrivate: newRepoPrivate }),
      });
      const data = (await resp.json()) as { repo?: GitHubRepoSummary; error?: string };
      if (!resp.ok || !data.repo) {
        throw new Error(data.error || 'Gagal membuat repository');
      }
      const created = data.repo;
      setRepos((prev) => [created, ...prev]);
      onUpdateSyncConfig({
        owner: created.owner,
        repo: created.name,
        branch: created.defaultBranch,
      });
      onNotify(`Repository ${created.fullName} berhasil dibuat`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal membuat repository');
    } finally {
      setCreatingRepo(false);
    }
  };

  const copyText = async (txt: string, label: string) => {
    try {
      await navigator.clipboard.writeText(txt);
      onNotify(`${label} disalin ke papan klip`);
    } catch {
      onNotify('Gagal menyalin teks');
    }
  };

  const downloadFile = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const activeTemplateContent =
    templateTab === 'sync_workflow'
      ? buildSyncWorkflowYaml(syncConfig.filePath || 'data/faraid-sync.json', syncConfig.branch || 'main')
      : templateTab === 'pages_workflow'
      ? DEPLOY_PAGES_WORKFLOW_YAML
      : buildRepoReadmeMd(syncConfig.repo || 'faraid-waris-data', syncConfig.filePath || 'data/faraid-sync.json');

  const activeTemplateFilename =
    templateTab === 'sync_workflow'
      ? 'faraid-auto-sync.yml'
      : templateTab === 'pages_workflow'
      ? 'deploy-pages.yml'
      : 'README.md';

  return (
    <div className="space-y-6">
      {/* Bagian 1: Koneksi GitHub OAuth & Sinkronisasi Cloud */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Panel Kiri: Status OAuth & Akun */}
        <section className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-5">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3 mb-4">
            <Cloud className="w-5 h-5 text-emerald-700" aria-hidden="true" />
            <div>
              <h2 className="text-base font-bold text-slate-900">Koneksi Cloud GitHub</h2>
              <p className="text-xs text-slate-500">
                Autentikasi aman melalui GitHub OAuth 2.0
              </p>
            </div>
          </div>

          {!oauthConfigured && !connected && (
            <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 leading-relaxed">
              <strong>Konfigurasi OAuth Belum Aktif:</strong> Untuk mengaktifkan tombol masuk GitHub
              pada server ini, tambahkan <code>GITHUB_CLIENT_ID</code> dan{' '}
              <code>GITHUB_CLIENT_SECRET</code> pada menu <strong>Settings &gt; Secrets</strong>{' '}
              dengan Callback URL di bawah.
            </div>
          )}

          {connected ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
                <div className="flex items-center gap-3 min-w-0">
                  {user?.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.name || user.login}
                      className="h-10 w-10 rounded-full border border-emerald-300 shrink-0"
                    />
                  ) : (
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-800 text-white text-sm font-bold shrink-0">
                      GH
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-emerald-950 truncate">
                      {user?.name || 'Akun GitHub Terhubung'}
                    </div>
                    <div className="text-[11px] text-emerald-700 truncate">
                      @{user?.login || syncConfig.owner || 'github-user'}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleDisconnect}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Putuskan</span>
                </button>
              </div>

              {/* Status Sinkronisasi */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Status Jaringan</span>
                  <span className={isOnline ? 'font-semibold text-emerald-700' : 'font-semibold text-amber-700'}>
                    {isOnline ? 'Online' : 'Offline (Antrean Lokal Aktif)'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Status Antrean Data</span>
                  <span className={pendingSync ? 'font-semibold text-amber-700' : 'font-semibold text-emerald-700'}>
                    {syncing
                      ? 'Sedang menyinkronkan...'
                      : pendingSync
                      ? 'Ada perubahan belum diunggah'
                      : 'Tersinkronisasi'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Sinkronisasi Terakhir</span>
                  <span className="font-medium text-slate-700 tabular-nums">
                    {syncConfig.lastSyncedAt
                      ? new Date(syncConfig.lastSyncedAt).toLocaleString('id-ID')
                      : 'Belum pernah'}
                  </span>
                </div>
                {syncConfig.lastCommitUrl && (
                  <div className="pt-1 flex justify-end">
                    <a
                      href={syncConfig.lastCommitUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:underline"
                    >
                      <span>Lihat Commit Terakhir</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <button
                type="button"
                onClick={handleConnectGitHub}
                disabled={connecting || !oauthConfigured}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors"
              >
                <FolderGit2 className="w-4 h-4" aria-hidden="true" />
                <span>
                  {!oauthConfigured
                    ? 'Isi Secrets OAuth untuk Mengaktifkan'
                    : connecting
                    ? 'Menghubungkan GitHub...'
                    : 'Hubungkan Akun GitHub (OAuth)'}
                </span>
              </button>
              {authError && (
                <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                  {authError}
                </p>
              )}
            </div>
          )}

          {/* Callback URL Exact */}
          <div className="mt-4 border-t border-slate-100 pt-4">
            <span className="block text-[11px] font-semibold text-slate-700 mb-1">
              OAuth Callback URL Aplikasi Ini:
            </span>
            <div className="flex items-center gap-2">
              <code className="flex-1 truncate rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-mono-tabular text-slate-800">
                {callbackUrl}
              </code>
              <button
                type="button"
                onClick={() => copyText(callbackUrl, 'Callback URL')}
                aria-label="Salin OAuth Callback URL"
                className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 shrink-0"
              >
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>

        {/* Panel Kanan: Konfigurasi Target Repository & Auto-Sync */}
        <section className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-5">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3 mb-4">
            <div className="flex items-center gap-2.5">
              <GitBranch className="w-5 h-5 text-emerald-700" aria-hidden="true" />
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Pengaturan Repository &amp; Sinkronisasi Otomatis
                </h2>
                <p className="text-xs text-slate-500">
                  Pilih atau buat repository target untuk menyimpan data Faraid Anda
                </p>
              </div>
            </div>
            {connected && (
              <button
                type="button"
                onClick={loadGitHubProfileAndRepos}
                disabled={loadingRepos}
                aria-label="Muat ulang daftar repository"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingRepos ? 'animate-spin' : ''}`} aria-hidden="true" />
                <span>Muat Ulang</span>
              </button>
            )}
          </div>

          {/* Pilih Repository Existing */}
          {connected && repos.length > 0 && (
            <div className="mb-4">
              <label htmlFor="select-github-repo" className="block text-xs font-medium text-slate-700 mb-1">
                Pilih Repository GitHub Anda
              </label>
              <select
                id="select-github-repo"
                value={syncConfig.owner && syncConfig.repo ? `${syncConfig.owner}/${syncConfig.repo}` : ''}
                onChange={(e) => {
                  const chosen = repos.find((r) => r.fullName === e.target.value);
                  if (chosen) {
                    onUpdateSyncConfig({
                      owner: chosen.owner,
                      repo: chosen.name,
                      branch: chosen.defaultBranch,
                    });
                  }
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
              >
                <option value="">-- Pilih repository atau isi manual di bawah --</option>
                {repos.map((r) => (
                  <option key={r.id} value={r.fullName}>
                    {r.fullName} ({r.isPrivate ? 'Privat' : 'Publik'} · {r.defaultBranch})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Buat Repository Baru Otomatis */}
          {connected && (
            <form
              onSubmit={handleCreateRepo}
              className="mb-4 rounded-xl border border-slate-200 bg-slate-50/75 p-3.5"
            >
              <div className="text-xs font-semibold text-slate-800 mb-2">
                Atau Buat Repository Cloud Baru Secara Otomatis
              </div>
              <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
                <input
                  type="text"
                  value={newRepoName}
                  onChange={(e) => setNewRepoName(e.target.value)}
                  placeholder="Nama repository (misal: faraid-waris-data)"
                  aria-label="Nama repository baru"
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
                />
                <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 px-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newRepoPrivate}
                    onChange={(e) => setNewRepoPrivate(e.target.checked)}
                    className="h-3.5 w-3.5 accent-emerald-700"
                  />
                  <span>Repository Privat</span>
                </label>
                <button
                  type="submit"
                  disabled={creatingRepo}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-900 disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{creatingRepo ? 'Membuat...' : 'Buat Repository'}</span>
                </button>
              </div>
            </form>
          )}

          {/* Konfigurasi Path & Branch */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
            <div>
              <label htmlFor="cfg-owner" className="block text-xs font-medium text-slate-700 mb-1">
                Pemilik Akun / Organisasi (Owner)
              </label>
              <input
                id="cfg-owner"
                type="text"
                value={syncConfig.owner}
                onChange={(e) => onUpdateSyncConfig({ owner: e.target.value })}
                placeholder="username-github"
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="cfg-repo" className="block text-xs font-medium text-slate-700 mb-1">
                Nama Repository
              </label>
              <input
                id="cfg-repo"
                type="text"
                value={syncConfig.repo}
                onChange={(e) => onUpdateSyncConfig({ repo: e.target.value })}
                placeholder="faraid-waris-data"
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="cfg-branch" className="block text-xs font-medium text-slate-700 mb-1">
                Branch Target
              </label>
              <input
                id="cfg-branch"
                type="text"
                value={syncConfig.branch}
                onChange={(e) => onUpdateSyncConfig({ branch: e.target.value })}
                placeholder="main"
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="cfg-path" className="block text-xs font-medium text-slate-700 mb-1">
                Lokasi Berkas Data JSON
              </label>
              <input
                id="cfg-path"
                type="text"
                value={syncConfig.filePath}
                onChange={(e) => onUpdateSyncConfig({ filePath: e.target.value })}
                placeholder="data/faraid-sync.json"
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-slate-700 mb-4 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={syncConfig.autoSync}
              onChange={(e) => onUpdateSyncConfig({ autoSync: e.target.checked })}
              className="h-4 w-4 accent-emerald-700"
            />
            <span>
              Aktifkan sinkronisasi otomatis ke GitHub saat online (jeda 2 detik setelah perubahan)
            </span>
          </label>

          {/* Aksi Sinkronisasi */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onManualPush}
              disabled={!connected || !isOnline || syncing}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-900 disabled:opacity-40 transition-colors"
            >
              <CloudUpload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Kirim ke GitHub (Push)</span>
            </button>
            <button
              type="button"
              onClick={onManualPull}
              disabled={!connected || !isOnline || syncing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition-colors"
            >
              <CloudDownload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Tarik dari GitHub (Pull)</span>
            </button>
            <button
              type="button"
              onClick={onBootstrapRepo}
              disabled={!connected || !isOnline || syncing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 disabled:opacity-40 transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Siapkan Workflow Otomatis di Repo</span>
            </button>
          </div>
        </section>
      </div>

      {/* Bagian 2: Instruksi Lengkap Repository & Sinkronisasi Otomatis */}
      <section className="rounded-2xl bg-white border border-slate-200 p-5">
        <div className="border-b border-slate-100 pb-4 mb-5">
          <h2 className="text-lg font-bold text-slate-900">
            Instruksi Lengkap Repository untuk Sinkronisasi Data Otomatis
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Panduan langkah demi langkah menyiapkan repository GitHub, OAuth App, dan workflow
            GitHub Actions agar data offline tersinkronisasi dan tervalidasi otomatis.
          </p>
        </div>

        {/* 4 Langkah Persiapan */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
            <h3 className="text-sm font-bold text-emerald-900 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700" aria-hidden="true" />
              <span>01. Buat GitHub OAuth App</span>
            </h3>
            <ol className="mt-2.5 list-decimal pl-4 space-y-1.5 text-xs text-slate-600 leading-relaxed">
              <li>
                Buka{' '}
                <a
                  href="https://github.com/settings/developers"
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-emerald-700 underline"
                >
                  GitHub Developer Settings &gt; OAuth Apps
                </a>{' '}
                lalu klik <strong>New OAuth App</strong>.
              </li>
              <li>
                Isi <strong>Application name</strong> (misal: <code>Faraid Syafi&apos;ie Sync</code>
                ) dan <strong>Homepage URL</strong> dengan alamat aplikasi ini.
              </li>
              <li>
                Pada <strong>Authorization callback URL</strong>, tempelkan URL persis ini:{' '}
                <code className="bg-white px-1.5 py-0.5 rounded border border-slate-200 text-slate-900">
                  {callbackUrl}
                </code>
              </li>
              <li>
                Salin <strong>Client ID</strong> dan <strong>Client Secret</strong> lalu masukkan ke
                variabel <code>GITHUB_CLIENT_ID</code> dan <code>GITHUB_CLIENT_SECRET</code> pada
                pengaturan Secrets aplikasi.
              </li>
            </ol>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
            <h3 className="text-sm font-bold text-emerald-900 flex items-center gap-2">
              <Terminal className="w-4 h-4 text-emerald-700" aria-hidden="true" />
              <span>02. Struktur Repository &amp; Alur Offline-Sync</span>
            </h3>
            <ol className="mt-2.5 list-decimal pl-4 space-y-1.5 text-xs text-slate-600 leading-relaxed">
              <li>
                Buat repository baru (disarankan <strong>Private</strong>) bernama{' '}
                <code>{syncConfig.repo || 'faraid-waris-data'}</code> — dapat langsung melalui
                tombol <strong>Buat Repository</strong> di atas atau secara manual di GitHub.
              </li>
              <li>
                Klik <strong>Siapkan Workflow Otomatis di Repo</strong> agar aplikasi otomatis
                membuat berkas <code>.github/workflows/faraid-auto-sync.yml</code>,{' '}
                <code>README.md</code>, dan <code>{syncConfig.filePath}</code>.
              </li>
              <li>
                Saat offline, setiap perubahan dan riwayat kasus tersimpan di browser dan ditandai
                sebagai antrean sinkronisasi.
              </li>
              <li>
                Begitu koneksi internet kembali aktif, aplikasi otomatis mengirim commit ke GitHub
                dan GitHub Actions memvalidasi struktur JSON serta membuat arsip mingguan.
              </li>
            </ol>
          </div>
        </div>

        {/* Viewer Template Berkas Repository */}
        <div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setTemplateTab('sync_workflow')}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  templateTab === 'sync_workflow'
                    ? 'bg-emerald-800 text-white font-semibold'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                .github/workflows/faraid-auto-sync.yml
              </button>
              <button
                type="button"
                onClick={() => setTemplateTab('pages_workflow')}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  templateTab === 'pages_workflow'
                    ? 'bg-emerald-800 text-white font-semibold'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                .github/workflows/deploy-pages.yml
              </button>
              <button
                type="button"
                onClick={() => setTemplateTab('readme')}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  templateTab === 'readme'
                    ? 'bg-emerald-800 text-white font-semibold'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                README.md
              </button>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => copyText(activeTemplateContent, activeTemplateFilename)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Salin Kode</span>
              </button>
              <button
                type="button"
                onClick={() => downloadFile(activeTemplateFilename, activeTemplateContent)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Unduh Berkas</span>
              </button>
            </div>
          </div>

          <pre className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950 p-4 text-xs leading-relaxed text-emerald-100 font-mono-tabular">
            <code>{activeTemplateContent}</code>
          </pre>
        </div>
      </section>
    </div>
  );
}
