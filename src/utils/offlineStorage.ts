import type { FaraidState } from './faraidEngine';
import { createDefaultState, getNetEstate } from './faraidEngine';

export interface SavedFaraidCase {
  id: string;
  title: string;
  notes: string;
  updatedAt: string;
  createdAt: string;
  state: FaraidState;
  summary: {
    netEstate: number;
    totalHeirs: number;
    status: string;
  };
}

export interface GitHubSyncConfig {
  owner: string;
  repo: string;
  branch: string;
  filePath: string;
  autoSync: boolean;
  lastSyncedAt: string | null;
  lastCommitSha: string | null;
  lastCommitUrl: string | null;
}

export interface LocalWorkspaceStore {
  version: number;
  updatedAt: string;
  activeState: FaraidState;
  savedCases: SavedFaraidCase[];
  pendingSync: boolean;
  syncConfig: GitHubSyncConfig;
}

const STORAGE_KEY = 'faraid_syafii_workspace_v1';

export const DEFAULT_SYNC_CONFIG: GitHubSyncConfig = {
  owner: '',
  repo: 'faraid-waris-data',
  branch: 'main',
  filePath: 'data/faraid-sync.json',
  autoSync: true,
  lastSyncedAt: null,
  lastCommitSha: null,
  lastCommitUrl: null,
};

export function createDefaultWorkspace(): LocalWorkspaceStore {
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    activeState: createDefaultState(),
    savedCases: [],
    pendingSync: false,
    syncConfig: { ...DEFAULT_SYNC_CONFIG },
  };
}

export function loadWorkspace(): LocalWorkspaceStore {
  if (typeof window === 'undefined') return createDefaultWorkspace();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultWorkspace();
    const parsed = JSON.parse(raw) as Partial<LocalWorkspaceStore>;
    const base = createDefaultWorkspace();
    return {
      version: 1,
      updatedAt: parsed.updatedAt || base.updatedAt,
      activeState: parsed.activeState ? { ...base.activeState, ...parsed.activeState } : base.activeState,
      savedCases: Array.isArray(parsed.savedCases) ? parsed.savedCases : [],
      pendingSync: Boolean(parsed.pendingSync),
      syncConfig: { ...DEFAULT_SYNC_CONFIG, ...(parsed.syncConfig || {}) },
    };
  } catch {
    return createDefaultWorkspace();
  }
}

export function saveWorkspace(store: LocalWorkspaceStore): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore quota errors cleanly
  }
}

export function buildSavedCase(
  title: string,
  notes: string,
  state: FaraidState,
  status: string,
  existingId?: string
): SavedFaraidCase {
  const now = new Date().toISOString();
  const { net } = getNetEstate(state);
  const totalHeirs = Object.entries(state.heirs).reduce((acc, [k, v]) => {
    if (state.gender === 'male' && k === 'suami') return acc;
    if (state.gender === 'female' && k === 'istri') return acc;
    return acc + v;
  }, 0);

  return {
    id: existingId || `case_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    title: title.trim() || 'Kasus Waris Tanpa Judul',
    notes: notes.trim(),
    createdAt: now,
    updatedAt: now,
    state: JSON.parse(JSON.stringify(state)) as FaraidState,
    summary: {
      netEstate: net,
      totalHeirs,
      status,
    },
  };
}

export function mergeWorkspaceFromCloud(
  local: LocalWorkspaceStore,
  remotePayload: { updatedAt?: string; activeState?: FaraidState; savedCases?: SavedFaraidCase[] }
): LocalWorkspaceStore {
  const map = new Map<string, SavedFaraidCase>();
  for (const item of remotePayload.savedCases || []) {
    map.set(item.id, item);
  }
  for (const item of local.savedCases) {
    const existing = map.get(item.id);
    if (!existing || new Date(item.updatedAt).getTime() >= new Date(existing.updatedAt).getTime()) {
      map.set(item.id, item);
    }
  }
  const mergedCases = Array.from(map.values()).sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );

  const remoteTime = remotePayload.updatedAt ? new Date(remotePayload.updatedAt).getTime() : 0;
  const localTime = new Date(local.updatedAt).getTime();
  const useRemoteActive = !local.pendingSync && remotePayload.activeState && remoteTime > localTime;

  return {
    ...local,
    updatedAt: new Date(Math.max(remoteTime, localTime)).toISOString(),
    activeState: useRemoteActive && remotePayload.activeState ? remotePayload.activeState : local.activeState,
    savedCases: mergedCases,
    pendingSync: false,
  };
}
