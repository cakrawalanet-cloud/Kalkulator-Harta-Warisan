import { useRef, useState } from 'react';
import {
  BookmarkPlus,
  Download,
  FolderOpen,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import type { FaraidResult, FaraidState } from '../utils/faraidEngine';
import { formatRp, getNetEstate } from '../utils/faraidEngine';
import type { SavedFaraidCase } from '../utils/offlineStorage';

interface SavedCasesViewProps {
  activeState: FaraidState;
  activeResult: FaraidResult;
  savedCases: SavedFaraidCase[];
  pendingSync: boolean;
  onSaveCurrent: (title: string, notes: string) => void;
  onLoadCase: (item: SavedFaraidCase) => void;
  onDeleteCase: (id: string) => void;
  onImportCases: (cases: SavedFaraidCase[]) => void;
  onNotify: (msg: string) => void;
}

export function SavedCasesView({
  activeState,
  activeResult,
  savedCases,
  pendingSync,
  onSaveCurrent,
  onLoadCase,
  onDeleteCase,
  onImportCases,
  onNotify,
}: SavedCasesViewProps) {
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [search, setSearch] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const { net } = getNetEstate(activeState);
  const filtered = savedCases.filter((item) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.notes.toLowerCase().includes(q) ||
      item.summary.status.toLowerCase().includes(q)
    );
  });

  const handleQuickSave = (e: React.FormEvent) => {
    e.preventDefault();
    const finalTitle =
      title.trim() ||
      `Kasus ${activeState.gender === 'male' ? 'Almarhum' : 'Almarhumah'} (${new Date().toLocaleDateString('id-ID')})`;
    onSaveCurrent(finalTitle, notes);
    setTitle('');
    setNotes('');
  };

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      source: "Kalkulator Waris Faraid Syafi'ie",
      savedCases,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `faraid-riwayat-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Berkas cadangan JSON berhasil diunduh');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as { savedCases?: SavedFaraidCase[] } | SavedFaraidCase[];
      const list = Array.isArray(parsed) ? parsed : parsed.savedCases;
      if (!Array.isArray(list)) {
        onNotify('Format berkas JSON tidak valid');
        return;
      }
      onImportCases(list);
      onNotify(`Berhasil mengimpor ${list.length} kasus waris`);
    } catch {
      onNotify('Gagal membaca berkas JSON');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      {/* Form Simpan Cepat */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4 mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Riwayat &amp; Penyimpanan Offline</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Semua kasus tersimpan secara lokal di perangkat Anda ·{' '}
              <span className={pendingSync ? 'text-amber-700 font-medium' : 'text-emerald-700 font-medium'}>
                {pendingSync ? 'Menunggu sinkronisasi GitHub' : 'Status lokal aman'}
              </span>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleImportFile}
              className="hidden"
              aria-label="Impor berkas JSON riwayat"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Impor JSON</span>
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              disabled={savedCases.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Ekspor JSON</span>
            </button>
          </div>
        </div>

        <form onSubmit={handleQuickSave} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-5">
            <label htmlFor="quick-save-title" className="block text-xs font-medium text-slate-700 mb-1">
              Simpan Kasus Aktif ({formatRp(net)} · {activeResult.status})
            </label>
            <input
              id="quick-save-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Warisan Keluarga H. Ahmad"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
            />
          </div>
          <div className="md:col-span-4">
            <label htmlFor="quick-save-notes" className="block text-xs font-medium text-slate-700 mb-1">
              Catatan Ringkas
            </label>
            <input
              id="quick-save-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Opsional (misal: disetujui musyawarah)"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
            />
          </div>
          <div className="md:col-span-3">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-800 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-900 transition-colors"
            >
              <BookmarkPlus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Simpan Kasus Baru</span>
            </button>
          </div>
        </form>
      </div>

      {/* Daftar Kasus Tersimpan */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <h3 className="text-sm font-semibold text-slate-900 tabular-nums">
            Daftar Kasus Tersimpan ({savedCases.length})
          </h3>
          <div className="relative w-full sm:w-72">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari judul atau catatan kasus..."
              aria-label="Cari kasus tersimpan"
              className="w-full rounded-lg border border-slate-300 bg-slate-50/70 py-1.5 pl-8 pr-3 text-xs text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center text-xs text-slate-500">
            {savedCases.length === 0
              ? 'Belum ada kasus waris yang disimpan. Gunakan tombol "Simpan Kasus" untuk menyimpannya secara offline.'
              : 'Tidak ada kasus yang cocok dengan kata kunci pencarian.'}
          </div>
        ) : (
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-white hover:bg-slate-50/75"
              >
                <div className="min-w-0">
                  <h4 className="text-sm font-bold text-slate-900 truncate">{item.title}</h4>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 tabular-nums">
                    <span className="font-semibold text-emerald-800">
                      {formatRp(item.summary.netEstate)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{item.summary.totalHeirs} ahli waris</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.summary.status}</span>
                    <span aria-hidden="true">·</span>
                    <span>{new Date(item.updatedAt).toLocaleString('id-ID')}</span>
                  </div>
                  {item.notes && <p className="mt-1 text-xs text-slate-600">{item.notes}</p>}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onLoadCase(item)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                  >
                    <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Muat</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteCase(item.id)}
                    aria-label={`Hapus kasus '${item.title}'`}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 hover:border-rose-200"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Hapus</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
