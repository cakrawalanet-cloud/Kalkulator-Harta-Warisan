import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  BookMarked,
  Calculator,
  CheckCircle2,
  Cloud,
  CloudOff,
  RefreshCw,
} from 'lucide-react';
import { CalculatorView } from './components/CalculatorView';
import { GitHubCloudView } from './components/GitHubCloudView';
import { GlossaryView } from './components/GlossaryView';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { SavedCasesView } from './components/SavedCasesView';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import type { FaraidState } from './utils/faraidEngine';
import { buildStateFromPreset, calculateShafiiFaraid } from './utils/faraidEngine';
import type {
  GitHubSyncConfig,
  LocalWorkspaceStore,
  SavedFaraidCase,
} from './utils/offlineStorage';
import {
  buildSavedCase,
  loadWorkspace,
  mergeWorkspaceFromCloud,
  saveWorkspace,
} from './utils/offlineStorage';

type ActiveTab = 'kalkulator' | 'riwayat' | 'cloud' | 'glosarium';

export default function App() {
  const [workspace, setWorkspace] = useState<LocalWorkspaceStore>(() => loadWorkspace());
  const [activeTab, setActiveTab] = useState<ActiveTab>('kalkulator');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<{
    connected: boolean;
    oauthConfigured: boolean;
    callbackUrl?: string | null;
  }>({
    connected: false,
    oauthConfigured: false,
    callbackUrl: null,
  });
  const [syncing, setSyncing] = useState(false);

  const isOnline = useOnlineStatus();
  const toastTimerRef = useRef<number | null>(null);
  const syncTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 2800);
  }, []);

  const result = useMemo(
    () => calculateShafiiFaraid(workspace.activeState),
    [workspace.activeState]
  );

  // Persist locally whenever workspace changes
  useEffect(() => {
    saveWorkspace(workspace);
  }, [workspace]);

  // Check GitHub OAuth session status when online
  const refreshAuthStatus = useCallback(async () => {
    if (!navigator.onLine) return;
    try {
      const resp = await fetch('/api/auth/status', { credentials: 'include' });
      if (resp.ok) {
        const data = (await resp.json()) as {
          connected: boolean;
          oauthConfigured: boolean;
          callbackUrl?: string | null;
        };
        setAuthStatus(data);
      }
    } catch {
      // Offline or server unreachable; local workspace remains functional
    }
  }, []);

  useEffect(() => {
    refreshAuthStatus();
  }, [refreshAuthStatus]);

  useEffect(() => {
    if (isOnline) {
      refreshAuthStatus();
    }
  }, [isOnline, refreshAuthStatus]);

  const buildCloudPayload = useCallback((ws: LocalWorkspaceStore) => {
    return {
      schemaVersion: 1,
      app: "Kalkulator Waris Faraid [Mazhab Imam Syafi'ie]",
      updatedAt: ws.updatedAt,
      activeState: ws.activeState,
      savedCases: ws.savedCases,
    };
  }, []);

  const pushToGitHub = useCallback(
    async (ws: LocalWorkspaceStore, silent = false) => {
      const { owner, repo, branch, filePath } = ws.syncConfig;
      if (!owner.trim() || !repo.trim()) {
        if (!silent) showToast('Lengkapi Owner dan Nama Repository di tab Cloud GitHub');
        return;
      }
      setSyncing(true);
      try {
        const resp = await fetch('/api/github/sync', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            owner: owner.trim(),
            repo: repo.trim(),
            branch: branch.trim() || 'main',
            filePath: filePath.trim() || 'data/faraid-sync.json',
            payload: buildCloudPayload(ws),
          }),
        });
        const data = (await resp.json()) as {
          ok?: boolean;
          commitSha?: string | null;
          commitUrl?: string | null;
          syncedAt?: string;
          error?: string;
        };
        if (!resp.ok || !data.ok) {
          throw new Error(data.error || 'Gagal mengunggah data ke GitHub');
        }
        setWorkspace((prev) => ({
          ...prev,
          pendingSync: false,
          syncConfig: {
            ...prev.syncConfig,
            lastSyncedAt: data.syncedAt || new Date().toISOString(),
            lastCommitSha: data.commitSha || null,
            lastCommitUrl: data.commitUrl || null,
          },
        }));
        if (!silent) showToast('Data berhasil disinkronkan ke repository GitHub');
      } catch (err) {
        if (!silent) {
          showToast(err instanceof Error ? err.message : 'Sinkronisasi ke GitHub gagal');
        }
      } finally {
        setSyncing(false);
      }
    },
    [buildCloudPayload, showToast]
  );

  const pullFromGitHub = useCallback(async () => {
    const { owner, repo, branch, filePath } = workspace.syncConfig;
    if (!owner.trim() || !repo.trim()) {
      showToast('Lengkapi Owner dan Nama Repository terlebih dahulu');
      return;
    }
    setSyncing(true);
    try {
      const qs = new URLSearchParams({
        owner: owner.trim(),
        repo: repo.trim(),
        branch: branch.trim() || 'main',
        path: filePath.trim() || 'data/faraid-sync.json',
      });
      const resp = await fetch(`/api/github/sync?${qs.toString()}`, {
        credentials: 'include',
      });
      const data = (await resp.json()) as {
        exists?: boolean;
        payload?: {
          updatedAt?: string;
          activeState?: FaraidState;
          savedCases?: SavedFaraidCase[];
        };
        error?: string;
      };
      if (!resp.ok) {
        throw new Error(data.error || 'Gagal menarik data dari GitHub');
      }
      if (!data.exists || !data.payload) {
        showToast('Berkas data belum ada di repository. Gunakan Push atau Siapkan Workflow.');
        return;
      }
      setWorkspace((prev) => {
        const merged = mergeWorkspaceFromCloud(prev, data.payload!);
        return {
          ...merged,
          syncConfig: {
            ...merged.syncConfig,
            lastSyncedAt: new Date().toISOString(),
          },
        };
      });
      showToast('Data berhasil ditarik dan digabungkan dari GitHub');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menarik data dari GitHub');
    } finally {
      setSyncing(false);
    }
  }, [workspace.syncConfig, showToast]);

  const bootstrapGitHubRepo = useCallback(async () => {
    const { owner, repo, branch, filePath } = workspace.syncConfig;
    if (!owner.trim() || !repo.trim()) {
      showToast('Lengkapi Owner dan Nama Repository terlebih dahulu');
      return;
    }
    setSyncing(true);
    try {
      const resp = await fetch('/api/github/bootstrap-repo', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          owner: owner.trim(),
          repo: repo.trim(),
          branch: branch.trim() || 'main',
          filePath: filePath.trim() || 'data/faraid-sync.json',
          payload: buildCloudPayload(workspace),
        }),
      });
      const data = (await resp.json()) as {
        ok?: boolean;
        commitSha?: string | null;
        commitUrl?: string | null;
        syncedAt?: string;
        error?: string;
      };
      if (!resp.ok || !data.ok) {
        throw new Error(data.error || 'Gagal menyiapkan workflow repository');
      }
      setWorkspace((prev) => ({
        ...prev,
        pendingSync: false,
        syncConfig: {
          ...prev.syncConfig,
          lastSyncedAt: data.syncedAt || new Date().toISOString(),
          lastCommitSha: data.commitSha || null,
          lastCommitUrl: data.commitUrl || null,
        },
      }));
      showToast('Workflow otomatis & data awal berhasil dikirim ke GitHub');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyiapkan repository');
    } finally {
      setSyncing(false);
    }
  }, [workspace, buildCloudPayload, showToast]);

  // Automatic debounced sync when pending changes exist & GitHub is connected & online
  useEffect(() => {
    if (
      !workspace.pendingSync ||
      !workspace.syncConfig.autoSync ||
      !authStatus.connected ||
      !isOnline ||
      !workspace.syncConfig.owner.trim() ||
      !workspace.syncConfig.repo.trim()
    ) {
      return;
    }

    if (syncTimerRef.current !== null) {
      window.clearTimeout(syncTimerRef.current);
    }

    syncTimerRef.current = window.setTimeout(() => {
      pushToGitHub(workspace, true);
    }, 2000);

    return () => {
      if (syncTimerRef.current !== null) {
        window.clearTimeout(syncTimerRef.current);
      }
    };
  }, [workspace, authStatus.connected, isOnline, pushToGitHub]);

  const handleUpdateState = useCallback((updater: (prev: FaraidState) => FaraidState) => {
    setWorkspace((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      activeState: updater(prev.activeState),
      pendingSync: true,
    }));
  }, []);

  const handleApplyPreset = useCallback((presetKey: string) => {
    const next = buildStateFromPreset(presetKey);
    setWorkspace((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      activeState: next,
      pendingSync: true,
    }));
    setActiveTab('kalkulator');
  }, []);

  const handleSaveCase = useCallback(
    (title: string, notes: string) => {
      const entry = buildSavedCase(title, notes, workspace.activeState, result.status);
      setWorkspace((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        savedCases: [entry, ...prev.savedCases],
        pendingSync: true,
      }));
      showToast(`Kasus "${entry.title}" disimpan secara lokal`);
    },
    [workspace.activeState, result.status, showToast]
  );

  const handleLoadCase = useCallback(
    (item: SavedFaraidCase) => {
      setWorkspace((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        activeState: JSON.parse(JSON.stringify(item.state)) as FaraidState,
      }));
      setActiveTab('kalkulator');
      showToast(`Memuat kasus "${item.title}"`);
    },
    [showToast]
  );

  const handleDeleteCase = useCallback(
    (id: string) => {
      setWorkspace((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        savedCases: prev.savedCases.filter((c) => c.id !== id),
        pendingSync: true,
      }));
      showToast('Kasus dihapus dari riwayat');
    },
    [showToast]
  );

  const handleImportCases = useCallback((imported: SavedFaraidCase[]) => {
    setWorkspace((prev) => {
      const merged = mergeWorkspaceFromCloud(prev, {
        updatedAt: new Date().toISOString(),
        savedCases: imported,
      });
      return {
        ...merged,
        pendingSync: true,
      };
    });
  }, []);

  const handleUpdateSyncConfig = useCallback((patch: Partial<GitHubSyncConfig>) => {
    setWorkspace((prev) => ({
      ...prev,
      syncConfig: {
        ...prev.syncConfig,
        ...patch,
      },
    }));
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Toast Notification */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-xs font-medium text-white shadow-lg no-print"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Offline Banner */}
      <OfflineIndicator />

      {/* Top Navigation Bar */}
      <header className="no-print bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-900 text-white border-b border-emerald-800/70">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 lg:gap-4">
          {/* Row 1 on mobile: Brand Mark + Status Action (desktop splits into Zone 1 + Zone 3 via order) */}
          <div className="flex items-center justify-between gap-2 w-full lg:w-auto lg:contents">
            {/* Zone 1: Brand Mark */}
            <div className="flex items-center gap-2.5 shrink-0 lg:order-1">
              <img
                src="/icon.svg"
                alt="Logo Kalkulator Faraid"
                className="h-8 w-8 sm:h-9 sm:w-9 rounded-lg border border-amber-300/60 bg-emerald-950 shrink-0"
              />
              <h1 className="text-sm sm:text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0">
                Faraid Mazhab Syafi&apos;ie
              </h1>
            </div>

            {/* Zone 3: Primary Action */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 lg:order-3">
              <PWAInstallButton />
              <button
                type="button"
                onClick={() => setActiveTab('cloud')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/35 bg-emerald-950/50 px-2.5 sm:px-3 py-1.5 sm:py-2 text-[11px] sm:text-xs font-medium text-emerald-50 hover:bg-emerald-950/80 transition-colors whitespace-nowrap shrink-0"
              >
                {authStatus.connected ? (
                  <span>
                    {syncing
                      ? 'Menyinkronkan...'
                      : workspace.pendingSync
                      ? 'Antrean Sync'
                      : 'GitHub Terhubung'}
                  </span>
                ) : (
                  <span>Mode Offline Lokal</span>
                )}
              </button>
            </div>
          </div>

          {/* Zone 2: Navigation Links */}
          <nav
            aria-label="Navigasi Utama"
            className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 w-full lg:w-auto lg:order-2"
          >
            <button
              type="button"
              onClick={() => setActiveTab('kalkulator')}
              className={`inline-flex items-center justify-center sm:justify-start gap-1.5 rounded-lg px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'kalkulator'
                  ? 'bg-white text-emerald-950 font-semibold'
                  : 'text-emerald-100 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Calculator className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Kalkulator Waris</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('riwayat')}
              className={`inline-flex items-center justify-center sm:justify-start gap-1.5 rounded-lg px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'riwayat'
                  ? 'bg-white text-emerald-950 font-semibold'
                  : 'text-emerald-100 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="tabular-nums">
                Riwayat ({workspace.savedCases.length})
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('cloud')}
              className={`inline-flex items-center justify-center sm:justify-start gap-1.5 rounded-lg px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'cloud'
                  ? 'bg-white text-emerald-950 font-semibold'
                  : 'text-emerald-100 hover:bg-white/10 hover:text-white'
              }`}
            >
              {syncing ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
              ) : isOnline ? (
                <Cloud className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <CloudOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>Cloud GitHub</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('glosarium')}
              className={`inline-flex items-center justify-center sm:justify-start gap-1.5 rounded-lg px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'glosarium'
                  ? 'bg-white text-emerald-950 font-semibold'
                  : 'text-emerald-100 hover:bg-white/10 hover:text-white'
              }`}
            >
              <BookMarked className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Glosarium Arab</span>
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === 'kalkulator' && (
          <CalculatorView
            state={workspace.activeState}
            result={result}
            onUpdateState={handleUpdateState}
            onApplyPreset={handleApplyPreset}
            onSaveCase={handleSaveCase}
            onNotify={showToast}
          />
        )}

        {activeTab === 'riwayat' && (
          <SavedCasesView
            activeState={workspace.activeState}
            activeResult={result}
            savedCases={workspace.savedCases}
            pendingSync={workspace.pendingSync}
            onSaveCurrent={handleSaveCase}
            onLoadCase={handleLoadCase}
            onDeleteCase={handleDeleteCase}
            onImportCases={handleImportCases}
            onNotify={showToast}
          />
        )}

        {activeTab === 'cloud' && (
          <GitHubCloudView
            isOnline={isOnline}
            connected={authStatus.connected}
            oauthConfigured={authStatus.oauthConfigured}
            serverCallbackUrl={authStatus.callbackUrl}
            syncConfig={workspace.syncConfig}
            pendingSync={workspace.pendingSync}
            syncing={syncing}
            onAuthChange={(connected) => setAuthStatus((p) => ({ ...p, connected }))}
            onUpdateSyncConfig={handleUpdateSyncConfig}
            onManualPush={() => pushToGitHub(workspace, false)}
            onManualPull={pullFromGitHub}
            onBootstrapRepo={bootstrapGitHubRepo}
            onNotify={showToast}
          />
        )}

        {activeTab === 'glosarium' && <GlossaryView />}
      </main>

      {/* Footer */}
      <footer className="no-print border-t border-slate-200 bg-white py-4 text-xs text-slate-500">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
          <span>
            Kalkulator Harta Warisan Faraid Mazhab Imam Syafi&apos;ie · Oleh{' '}
            <strong className="text-slate-700">BARONA</strong>
          </span>
          <span>Penyimpanan Offline PWA · Sinkronisasi Cloud GitHub</span>
        </div>
      </footer>
    </div>
  );
}
