import { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  BookmarkPlus,
  ChevronDown,
  ChevronUp,
  Copy,
  ListOrdered,
  Printer,
  User,
  Users,
} from 'lucide-react';
import type {
  AssetId,
  FaraidResult,
  FaraidState,
  HeirId,
} from '../utils/faraidEngine';
import {
  ASSET_GROUPS,
  Frac,
  HEIR_GROUPS,
  PRESETS,
  computeAssetTotals,
  formatInputDisplay,
  formatRp,
  getNetEstate,
  parseCurrencyInput,
} from '../utils/faraidEngine';
import { DoughnutChart } from './DoughnutChart';

interface CalculatorViewProps {
  state: FaraidState;
  result: FaraidResult;
  onUpdateState: (updater: (prev: FaraidState) => FaraidState) => void;
  onApplyPreset: (presetKey: string) => void;
  onSaveCase: (title: string, notes: string) => void;
  onNotify: (msg: string) => void;
}

const STATUS_CLASSES: Record<FaraidResult['statusType'], string> = {
  normal: 'bg-emerald-100 text-emerald-900 border-emerald-200',
  aul: 'bg-amber-100 text-amber-900 border-amber-200',
  radd: 'bg-sky-100 text-sky-900 border-sky-200',
  special: 'bg-violet-100 text-violet-900 border-violet-200',
  neutral: 'bg-slate-100 text-slate-700 border-slate-200',
};

export function CalculatorView({
  state,
  result,
  onUpdateState,
  onApplyPreset,
  onSaveCase,
  onNotify,
}: CalculatorViewProps) {
  const [showFurudhRef, setShowFurudhRef] = useState(true);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [caseTitle, setCaseTitle] = useState('');
  const [caseNotes, setCaseNotes] = useState('');

  const assetTotals = computeAssetTotals(state.assets);
  const { maxWasiat, effectiveWasiat, net } = getNetEstate(state);
  const showWasiatWarning = state.wasiat > maxWasiat && !state.wasiatIzin;

  const activeHeirsCount = Object.entries(state.heirs).reduce((acc, [k, v]) => {
    if (state.gender === 'male' && k === 'suami') return acc;
    if (state.gender === 'female' && k === 'istri') return acc;
    return acc + v;
  }, 0);

  const handleAssetChange = (assetId: AssetId, raw: string) => {
    const val = parseCurrencyInput(raw);
    onUpdateState((prev) => {
      const nextAssets = { ...prev.assets, [assetId]: val };
      const totals = computeAssetTotals(nextAssets);
      return {
        ...prev,
        assets: nextAssets,
        tirkah: totals.total,
      };
    });
  };

  const handleStepHeir = (heirId: HeirId, delta: number, max: number) => {
    onUpdateState((prev) => {
      const curr = prev.heirs[heirId] || 0;
      const nextVal = Math.max(0, Math.min(max, curr + delta));
      return {
        ...prev,
        heirs: {
          ...prev.heirs,
          [heirId]: nextVal,
        },
      };
    });
  };

  const handleCopySummary = async () => {
    if (result.empty) {
      onNotify('Tambahkan ahli waris terlebih dahulu');
      return;
    }
    const lines = [
      "HASIL PEMBAGIAN WARIS (MAZHAB IMAM SYAFI'I)",
      `Pewaris: ${state.gender === 'male' ? 'Laki-laki' : 'Perempuan'}`,
      `Total Tirkah: ${formatRp(state.tirkah)}`,
      `Harta Bersih: ${formatRp(net)}`,
      ...(state.ashabulFurudhInput.trim()
        ? [`Ashabul Furudh: ${state.ashabulFurudhInput.trim()}`]
        : []),
      `Status: ${result.status} | Asal Masalah: ${result.ashlulMasalah}`,
      '----------------------------------------',
      ...result.shares.map((s) => {
        const rp = net * s.frac.val();
        const per = s.count > 1 ? ` (per orang: ${formatRp(rp / s.count)})` : '';
        return `- ${s.name} (${s.count} org): ${s.frac.toString()} (${(
          s.frac.val() * 100
        ).toFixed(2)}%) = ${formatRp(rp)}${per}`;
      }),
    ];
    const text = lines.join('\n');
    try {
      await navigator.clipboard.writeText(text);
      onNotify('Ringkasan tersalin ke papan klip');
    } catch {
      onNotify('Gagal menyalin ringkasan ke papan klip');
    }
  };

  const handleOpenSaveModal = () => {
    setCaseTitle(
      `Waris ${state.gender === 'male' ? 'Almarhum' : 'Almarhumah'} (${activeHeirsCount} Ahli Waris)`
    );
    setCaseNotes(state.ashabulFurudhInput || '');
    setShowSaveModal(true);
  };

  const handleConfirmSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveCase(caseTitle, caseNotes);
    setShowSaveModal(false);
  };

  let sumPct = 0;
  let sumRp = 0;
  for (const row of result.shares) {
    const val = row.frac.val();
    sumPct += val * 100;
    sumRp += net * val;
  }

  return (
    <div>
      {/* Print-Only Header */}
      <div className="hidden print-only mb-4 pb-3 border-b-2 border-emerald-800">
        <div className="flex items-center gap-3">
          <img
            src="/icon.svg"
            alt="Logo Faraid"
            className="w-12 h-12 rounded-xl border border-emerald-700"
          />
          <div>
            <h2 className="text-lg font-bold text-emerald-950">
              Laporan Pembagian Harta Warisan (Faraid — Mazhab Imam Syafi&apos;ie)
            </h2>
            <p className="text-xs text-slate-700 mt-0.5 tabular-nums">
              Pewaris: {state.gender === 'male' ? 'Laki-laki' : 'Perempuan'} · Total Tirkah:{' '}
              {formatRp(state.tirkah)} · Tajhiz: {formatRp(state.tajhiz)} · Utang:{' '}
              {formatRp(state.utang)} · Wasiat: {formatRp(effectiveWasiat)} · Harta Bersih:{' '}
              {formatRp(net)}
              {state.ashabulFurudhInput.trim()
                ? ` · Ashabul Furudh: ${state.ashabulFurudhInput.trim()}`
                : ''}
            </p>
          </div>
        </div>
      </div>

      {/* Workspace Toolbar: Contoh Kasus */}
      <div className="no-print mb-5 rounded-xl bg-white border border-slate-200 px-4 py-3 flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-slate-500 mr-1">Contoh Kasus:</span>
        {PRESETS.map((preset) => (
          <button
            key={preset.key}
            type="button"
            onClick={() => onApplyPreset(preset.key)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              preset.accent
                ? 'bg-emerald-800 text-white hover:bg-emerald-900'
                : preset.resetStyle
                ? 'bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {preset.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Kolom Kiri: Input Data */}
        <section className="lg:col-span-5 flex flex-col gap-5 no-print">
          {/* Langkah 1: Pewaris & Harta Peninggalan */}
          <div className="rounded-2xl bg-white border border-slate-200 p-5">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3 mb-4">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 text-xs font-bold shrink-0">
                1
              </span>
              <h2 className="text-base font-semibold text-slate-900">
                Pewaris &amp; Harta Peninggalan (Tirkah)
              </h2>
            </div>

            {/* Jenis Kelamin Pewaris */}
            <div className="mb-4">
              <span className="block text-xs font-medium text-slate-600 mb-1.5">
                Jenis Kelamin Pewaris (Al-Muwarrits)
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateState((p) => ({ ...p, gender: 'male' }))}
                  aria-pressed={state.gender === 'male'}
                  className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                    state.gender === 'male'
                      ? 'border border-emerald-600 bg-emerald-50 text-emerald-900'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <User className="w-4 h-4" aria-hidden="true" />
                  <span>Laki-laki</span>
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateState((p) => ({ ...p, gender: 'female' }))}
                  aria-pressed={state.gender === 'female'}
                  className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                    state.gender === 'female'
                      ? 'border border-emerald-600 bg-emerald-50 text-emerald-900'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <User className="w-4 h-4" aria-hidden="true" />
                  <span>Perempuan</span>
                </button>
              </div>
            </div>

            {/* Inventarisir Harta Peninggalan */}
            <div className="border-t border-slate-100 pt-4 mb-4">
              <div className="mb-2.5">
                <h3 className="text-xs font-semibold text-slate-800">
                  Inventarisir Harta Peninggalan
                </h3>
                <p className="text-[11px] text-slate-500">
                  Isi nilai harta bergerak dan tidak bergerak di bawah ini
                </p>
              </div>

              <div className="space-y-3">
                {ASSET_GROUPS.map((grp) => (
                  <div
                    key={grp.category}
                    className="rounded-xl border border-slate-200 bg-slate-50/50 overflow-hidden"
                  >
                    <div className="bg-slate-100/90 px-3 py-1.5 text-[11px] font-semibold text-slate-600 border-b border-slate-200">
                      {grp.title}
                    </div>
                    <div className="divide-y divide-slate-100 bg-white">
                      {grp.items.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-2 px-3 py-2"
                        >
                          <label
                            htmlFor={`asset-${item.id}`}
                            className="text-xs font-medium text-slate-700"
                          >
                            {item.label}
                          </label>
                          <div className="relative w-40 sm:w-44 shrink-0">
                            <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] font-medium text-slate-400">
                              Rp
                            </span>
                            <input
                              id={`asset-${item.id}`}
                              type="text"
                              inputMode="numeric"
                              value={formatInputDisplay(state.assets[item.id] || 0)}
                              onChange={(e) => handleAssetChange(item.id, e.target.value)}
                              className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-2.5 text-right text-xs font-semibold text-slate-900 tabular-nums focus:border-emerald-600 focus:outline-none"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2">
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px]">
                  <span className="block text-slate-500">Subtotal Harta Bergerak</span>
                  <span className="font-bold text-emerald-800 tabular-nums">
                    {formatRp(assetTotals.bergerak)}
                  </span>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px]">
                  <span className="block text-slate-500">Subtotal Tidak Bergerak</span>
                  <span className="font-bold text-emerald-800 tabular-nums">
                    {formatRp(assetTotals.tidakBergerak)}
                  </span>
                </div>
              </div>
            </div>

            {/* Total Harta */}
            <div className="mb-4">
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="input-tirkah" className="text-xs font-medium text-slate-700">
                  Total Harta Peninggalan (Rp)
                </label>
                <span className="text-[11px] font-medium text-emerald-700">
                  Otomatis dari inventaris
                </span>
              </div>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-400">
                  Rp
                </span>
                <input
                  id="input-tirkah"
                  type="text"
                  readOnly
                  value={formatInputDisplay(state.tirkah)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-100 py-2.5 pl-9 pr-3 text-sm font-bold text-slate-900 tabular-nums focus:outline-none"
                />
              </div>
            </div>

            {/* Pengurang Wajib (Huquq Tirkah) */}
            <div className="border-t border-slate-100 pt-4 mb-4">
              <h3 className="text-xs font-semibold text-slate-800 mb-2.5">
                Kewajiban Sebelum Pembagian (Huquq Tirkah)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                <div>
                  <label htmlFor="input-tajhiz" className="block text-xs font-medium text-slate-600 mb-1">
                    Biaya Jenazah (Tajhiz)
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] font-medium text-slate-400">
                      Rp
                    </span>
                    <input
                      id="input-tajhiz"
                      type="text"
                      inputMode="numeric"
                      value={formatInputDisplay(state.tajhiz)}
                      onChange={(e) =>
                        onUpdateState((p) => ({ ...p, tajhiz: parseCurrencyInput(e.target.value) }))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-2.5 text-right text-xs font-medium text-slate-800 tabular-nums focus:border-emerald-600 focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="input-utang" className="block text-xs font-medium text-slate-600 mb-1">
                    Utang Pewaris (Duyun)
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] font-medium text-slate-400">
                      Rp
                    </span>
                    <input
                      id="input-utang"
                      type="text"
                      inputMode="numeric"
                      value={formatInputDisplay(state.utang)}
                      onChange={(e) =>
                        onUpdateState((p) => ({ ...p, utang: parseCurrencyInput(e.target.value) }))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-2.5 text-right text-xs font-medium text-slate-800 tabular-nums focus:border-emerald-600 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="input-wasiat" className="text-xs font-medium text-slate-600">
                    Wasiat (Maks. 1/3 sisa harta)
                  </label>
                  <span className="text-[11px] text-slate-500 tabular-nums">
                    Maks: {formatRp(maxWasiat)}
                  </span>
                </div>
                <div className="relative">
                  <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] font-medium text-slate-400">
                    Rp
                  </span>
                  <input
                    id="input-wasiat"
                    type="text"
                    inputMode="numeric"
                    value={formatInputDisplay(state.wasiat)}
                    onChange={(e) =>
                      onUpdateState((p) => ({ ...p, wasiat: parseCurrencyInput(e.target.value) }))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-2.5 text-right text-xs font-medium text-slate-800 tabular-nums focus:border-emerald-600 focus:outline-none"
                  />
                </div>

                <label className="mt-2 flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={state.wasiatIzin}
                    onChange={(e) =>
                      onUpdateState((p) => ({ ...p, wasiatIzin: e.target.checked }))
                    }
                    className="h-3.5 w-3.5 accent-emerald-700"
                  />
                  <span>Izinkan wasiat &gt; 1/3 (disetujui seluruh ahli waris)</span>
                </label>

                {showWasiatWarning && (
                  <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-800">
                    Wasiat melebihi 1/3 sisa harta ({formatRp(maxWasiat)}). Perhitungan otomatis
                    membatasi wasiat hingga 1/3 sesuai kaidah Syafi&apos;i.
                  </p>
                )}
              </div>
            </div>

            {/* Harta Bersih */}
            <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3">
              <span className="text-xs font-semibold text-emerald-950">
                Harta Bersih Siap Dibagi
              </span>
              <span
                data-testid="net-estate-display"
                className="text-base font-bold text-emerald-800 tabular-nums"
              >
                {formatRp(net)}
              </span>
            </div>

            {/* Catatan Ashabul Furudh */}
            <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
              <label
                htmlFor="input-ashabul-furudh"
                className="text-xs font-semibold text-slate-800 whitespace-nowrap"
              >
                Ashabul Furudh :
              </label>
              <input
                id="input-ashabul-furudh"
                type="text"
                placeholder="Masukkan bagian / catatan Ashabul Furudh..."
                value={state.ashabulFurudhInput}
                onChange={(e) =>
                  onUpdateState((p) => ({ ...p, ashabulFurudhInput: e.target.value }))
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-emerald-600 focus:outline-none"
              />
            </div>
          </div>

          {/* Langkah 2: Daftar Ahli Waris */}
          <div className="rounded-2xl bg-white border border-slate-200 p-5">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3 mb-4">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 text-xs font-bold shrink-0">
                  2
                </span>
                <h2 className="text-base font-semibold text-slate-900">
                  Daftar Ahli Waris (Al-Waritsun)
                </h2>
              </div>
              <span data-testid="total-heirs-count" className="text-xs font-semibold text-slate-600 tabular-nums">
                {activeHeirsCount} orang
              </span>
            </div>

            {/* Metode Pembagian Hak Anak */}
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 mb-4">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-semibold text-emerald-950">
                  Metode Pembagian Hak Anak (L &amp; P)
                </span>
                <span className="text-[11px] font-medium text-emerald-700">Ref. Faraid</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateState((p) => ({ ...p, childMethod: 'hulu' }))}
                  aria-pressed={state.childMethod === 'hulu'}
                  className={`rounded-lg p-2.5 text-left transition-colors ${
                    state.childMethod === 'hulu'
                      ? 'border border-emerald-600 bg-white text-emerald-950'
                      : 'border border-slate-200 bg-white/70 text-slate-600 hover:bg-white'
                  }`}
                >
                  <div className="text-xs font-semibold">Di Awal (Hulu)</div>
                  <div className="text-[11px] text-slate-500">2/3 kelompok L, 1/3 kelompok P</div>
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateState((p) => ({ ...p, childMethod: 'hilir' }))}
                  aria-pressed={state.childMethod === 'hilir'}
                  className={`rounded-lg p-2.5 text-left transition-colors ${
                    state.childMethod === 'hilir'
                      ? 'border border-emerald-600 bg-white text-emerald-950'
                      : 'border border-slate-200 bg-white/70 text-slate-600 hover:bg-white'
                  }`}
                >
                  <div className="text-xs font-semibold">Di Akhir (Hilir)</div>
                  <div className="text-[11px] text-slate-500">Per kepala rasio 2 : 1</div>
                </button>
              </div>
            </div>

            {/* Daftar Kelompok Ahli Waris */}
            <div className="space-y-4">
              {HEIR_GROUPS.map((grp) => {
                const visibleItems = grp.items.filter(
                  (item) => !item.showWhen || item.showWhen === state.gender
                );
                if (visibleItems.length === 0) return null;

                return (
                  <div key={grp.group}>
                    <h3 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      {grp.group}
                    </h3>
                    <div className="rounded-xl border border-slate-200 divide-y divide-slate-100 overflow-hidden bg-white">
                      {visibleItems.map((item) => {
                        const count = state.heirs[item.id] || 0;
                        return (
                          <div
                            key={item.id}
                            className={`flex items-center justify-between gap-2.5 px-3.5 py-2.5 transition-colors ${
                              count > 0 ? 'bg-emerald-50/70' : 'bg-white'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-slate-800">{item.label}</div>
                              <div className="text-[11px] text-slate-500">{item.desc}</div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleStepHeir(item.id, -1, item.max)}
                                disabled={count <= 0}
                                aria-label={`Kurangi ${item.label}`}
                                className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-300 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed"
                              >
                                -
                              </button>
                              <span
                                className={`w-7 text-center text-xs font-bold tabular-nums ${
                                  count > 0 ? 'text-emerald-800' : 'text-slate-400'
                                }`}
                              >
                                {count}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleStepHeir(item.id, 1, item.max)}
                                disabled={count >= item.max}
                                aria-label={`Tambah ${item.label}`}
                                className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-300 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed"
                              >
                                +
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Kolom Kanan: Hasil Perhitungan */}
        <section className="lg:col-span-7 flex flex-col gap-5">
          {/* Ringkasan & Tabel Hasil */}
          <div className="rounded-2xl bg-white border border-slate-200 p-5 print-break-inside-avoid">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Hasil Pembagian Warisan</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Sesuai kaidah Faraid Mazhab Imam Syafi&apos;i
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 no-print">
                <button
                  type="button"
                  onClick={handleOpenSaveModal}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors whitespace-nowrap shrink-0"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Simpan Kasus</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopySummary}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                >
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Salin Hasil</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3 py-2 text-xs font-medium text-white hover:bg-emerald-900 transition-colors whitespace-nowrap shrink-0"
                >
                  <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Cetak / PDF</span>
                </button>
              </div>
            </div>

            {/* Metrics */}
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Status Perhitungan
                </p>
                <div className="mt-1.5">
                  <span
                    data-testid="faraid-status-badge"
                    className={`inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-semibold ${
                      STATUS_CLASSES[result.statusType]
                    }`}
                  >
                    {result.status}
                  </span>
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Asal Masalah (Penyebut)
                </p>
                <p
                  data-testid="asal-masalah-display"
                  className="mt-1.5 text-lg font-bold text-slate-900 tabular-nums"
                >
                  {result.ashlulMasalah}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Harta Bersih Dibagi
                </p>
                <p className="mt-1.5 text-lg font-bold text-emerald-800 tabular-nums">
                  {formatRp(net)}
                </p>
              </div>
            </div>

            {result.empty ? (
              <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50/75 px-4 py-8 text-center text-slate-500">
                <Users className="mx-auto w-9 h-9 text-slate-400" aria-hidden="true" />
                <p className="mt-2 text-sm font-semibold text-slate-700">
                  Belum ada ahli waris yang dipilih
                </p>
                <p className="mt-1 text-xs">
                  Tambahkan minimal satu ahli waris di sebelah kiri atau pilih salah satu Contoh
                  Kasus di atas.
                </p>
              </div>
            ) : (
              <div className="mt-5 overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      <th className="py-2.5 pr-2">Ahli Waris</th>
                      <th className="py-2.5 px-2 text-center">Jml</th>
                      <th className="py-2.5 px-2">Bagian (Fardh / Ashabah)</th>
                      <th className="py-2.5 px-2 text-right">Persentase</th>
                      <th className="py-2.5 px-2 text-right">Total Kelompok</th>
                      <th className="py-2.5 pl-2 text-right">Per Kepala</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {result.shares.map((row) => {
                      const pct = row.frac.val() * 100;
                      const rp = net * row.frac.val();
                      const perPersonRp = rp / row.count;
                      const perHeadFrac = row.frac.div(new Frac(row.count, 1));
                      return (
                        <tr key={row.id} className="hover:bg-slate-50/75">
                          <td className="py-2.5 pr-2 font-semibold text-slate-900">{row.name}</td>
                          <td className="py-2.5 px-2 text-center font-medium text-slate-700 tabular-nums">
                            {row.count}
                          </td>
                          <td className="py-2.5 px-2">
                            <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                              {row.type}
                            </span>
                          </td>
                          <td className="py-2.5 px-2 text-right font-medium text-slate-700 tabular-nums">
                            <div>{pct.toFixed(2)}%</div>
                            <div className="text-[11px] text-slate-400">({row.frac.toString()})</div>
                          </td>
                          <td className="py-2.5 px-2 text-right font-semibold text-slate-800 tabular-nums">
                            {formatRp(rp)}
                          </td>
                          <td className="py-2.5 pl-2 text-right tabular-nums">
                            <div className="font-bold text-emerald-800">{formatRp(perPersonRp)}</div>
                            <div className="text-[11px] text-slate-400">
                              {row.count > 1 ? `(${perHeadFrac.toString()} / org)` : 'tunggal'}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot className="border-t-2 border-slate-200 bg-slate-50/80 text-xs font-bold text-slate-900 tabular-nums">
                    <tr>
                      <td className="py-2.5 pr-2">Total Terbagi</td>
                      <td className="py-2.5 px-2 text-center">-</td>
                      <td className="py-2.5 px-2">100% Harta Bersih</td>
                      <td className="py-2.5 px-2 text-right">{sumPct.toFixed(2)}%</td>
                      <td className="py-2.5 px-2 text-right text-emerald-900">
                        {formatRp(sumRp)}
                      </td>
                      <td className="py-2.5 pl-2 text-right text-slate-500">-</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>

          {/* Chart & Hijab */}
          {!result.empty && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 print-break-inside-avoid">
              <div className="rounded-2xl bg-white border border-slate-200 p-5">
                <h3 className="text-sm font-semibold text-slate-900 mb-3">Proporsi Pembagian</h3>
                <DoughnutChart shares={result.shares} netEstate={net} />
              </div>

              <div className="rounded-2xl bg-white border border-slate-200 p-5">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 mb-3">
                  <AlertTriangle className="w-4 h-4 text-amber-600" aria-hidden="true" />
                  <span>Ahli Waris Terhijab (Mahjub)</span>
                </h3>
                {result.hijabs.length === 0 ? (
                  <p className="text-xs italic text-slate-400">
                    Tidak ada ahli waris yang terhijab (mahjub).
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {result.hijabs.map((item, idx) => (
                      <div
                        key={`${item.name}_${idx}`}
                        className="rounded-xl border border-amber-200 bg-amber-50/75 p-2.5 text-xs"
                      >
                        <div className="font-semibold text-amber-950">
                          {item.name} ({item.count} orang) —{' '}
                          <span className="text-amber-700">Mahjub</span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-amber-800">{item.reason}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Penjelasan Kaidah & Dalil */}
          <div className="rounded-2xl bg-white border border-slate-200 p-5 print-break-inside-avoid">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 mb-3">
              <BookOpen className="w-4 h-4 text-emerald-700" aria-hidden="true" />
              <span>Penjelasan Kaidah &amp; Alasan Fikih (Mazhab Syafi&apos;i)</span>
            </h3>
            {result.empty ? (
              <p className="text-xs italic text-slate-400">
                Tambahkan ahli waris untuk melihat analisis hukum waris.
              </p>
            ) : (
              <ul className="space-y-2 text-xs leading-relaxed text-slate-600">
                {result.explanations.map((txt, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-emerald-600 shrink-0" />
                    <span>{txt}</span>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/85 p-3.5 text-[11px] leading-relaxed text-amber-900">
              <strong>Catatan Penting:</strong> Kalkulator ini disusun berdasarkan kaidah standar
              Ilmu Faraid dalam Mazhab Imam Syafi&apos;i (seperti aturan <em>Gharawain</em>,{' '}
              <em>Musytarakah</em>, <em>Akdariyah</em>, dan <em>Al-Jadd wal-Ikhwah</em>). Untuk
              penetapan hukum resmi atau sengketa waris yang kompleks, silakan berkonsultasi dengan
              ulama/ahli faraid atau Pengadilan Agama/Mahkamah Syar&apos;iyah setempat.
            </div>
          </div>

          {/* Referensi Ashabul Furudh */}
          <div className="rounded-2xl bg-white border border-slate-200 p-5 print-break-inside-avoid">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <ListOrdered className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                <span>Ketentuan Ashabul Furudh / Hirarki Kadar Warisan (Mazhab Syafi&apos;i)</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowFurudhRef((v) => !v)}
                aria-expanded={showFurudhRef}
                className="no-print inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800 whitespace-nowrap shrink-0"
              >
                <span>{showFurudhRef ? 'Sembunyikan' : 'Tampilkan'}</span>
                {showFurudhRef ? (
                  <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>
            </div>

            {showFurudhRef && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px] text-slate-600">
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                  <h4 className="font-bold text-emerald-800 mb-1.5 text-xs">1. Bagian 1/2 (Setengah)</h4>
                  <ul className="list-disc pl-4 space-y-1">
                    <li>Suami, apabila istri tidak mempunyai anak/cucu (<em>far&apos;ul warits</em>).</li>
                    <li>Anak perempuan tunggal dan tidak ada anak laki-laki (<em>mu&apos;ashib</em>).</li>
                    <li>Cucu perempuan tunggal dari anak laki-laki, tanpa anak P dan tanpa anak/cucu L.</li>
                    <li>Saudari perempuan sekandung tunggal, tanpa anak/cucu, ayah, kakek, atau sdr L sekandung.</li>
                    <li>Saudari perempuan sebapak tunggal, tanpa saudari sekandung dan penghalang di atas.</li>
                  </ul>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                  <h4 className="font-bold text-emerald-800 mb-1.5 text-xs">2. Bagian 1/4 (Seperempat)</h4>
                  <ul className="list-disc pl-4 space-y-1">
                    <li>Suami, apabila ada anak atau cucu dari anak laki-laki.</li>
                    <li>Istri (1–4 orang berbagi rata), apabila tidak ada anak atau cucu.</li>
                  </ul>
                  <h4 className="font-bold text-emerald-800 mt-3 mb-1.5 text-xs">
                    4. Bagian 1/8 (Seperdelapan)
                  </h4>
                  <ul className="list-disc pl-4 space-y-1">
                    <li>Istri (1–4 orang berbagi rata), apabila almarhum memiliki anak atau cucu.</li>
                  </ul>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                  <h4 className="font-bold text-emerald-800 mb-1.5 text-xs">3. Bagian 1/6 (Seperenam)</h4>
                  <ul className="list-disc pl-4 space-y-1">
                    <li>Ayah, apabila ada anak atau cucu (ditambah sisa jika hanya ada keturunan P).</li>
                    <li>Kakek, apabila tidak ada ayah dan ada anak atau cucu.</li>
                    <li>Ibu, apabila ada anak/cucu atau ada 2 orang/lebih saudara-saudari.</li>
                    <li>Nenek shahihah, apabila tidak ada ibu.</li>
                    <li>Saudara/i seibu tunggal apabila tidak terhijab.</li>
                    <li>Cucu P bersama 1 anak P, atau saudari sebapak bersama 1 saudari sekandung.</li>
                  </ul>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                  <h4 className="font-bold text-emerald-800 mb-1.5 text-xs">5. Bagian 1/3 (Sepertiga)</h4>
                  <ul className="list-disc pl-4 space-y-1">
                    <li>Ibu, apabila tidak ada anak/cucu dan saudara &lt; 2 (bukan kasus <em>Gharawain</em>).</li>
                    <li>Dua orang atau lebih saudara/i seibu (dibagi rata, laki-laki dan perempuan sama).</li>
                  </ul>
                  <h4 className="font-bold text-emerald-800 mt-3 mb-1.5 text-xs">
                    6. Bagian 2/3 (Dua Pertiga)
                  </h4>
                  <ul className="list-disc pl-4 space-y-1">
                    <li>Dua anak perempuan atau lebih (tanpa anak laki-laki).</li>
                    <li>Dua cucu perempuan atau lebih (tanpa anak dan cucu laki-laki).</li>
                    <li>Dua saudari sekandung/sebapak atau lebih tanpa penghalang.</li>
                  </ul>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Modal Simpan Kasus Offline */}
      {showSaveModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 no-print"
          role="dialog"
          aria-modal="true"
          aria-labelledby="save-case-title"
        >
          <form
            onSubmit={handleConfirmSave}
            className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-6 shadow-xl"
          >
            <h3 id="save-case-title" className="text-base font-bold text-slate-900">
              Simpan Kasus Waris (Offline &amp; Cloud Sync)
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Kasus disimpan langsung di perangkat dan otomatis ikut tersinkronisasi jika terhubung
              ke GitHub.
            </p>
            <div className="mt-4 space-y-3">
              <div>
                <label htmlFor="modal-case-title" className="block text-xs font-medium text-slate-700 mb-1">
                  Judul Kasus
                </label>
                <input
                  id="modal-case-title"
                  type="text"
                  required
                  value={caseTitle}
                  onChange={(e) => setCaseTitle(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="modal-case-notes" className="block text-xs font-medium text-slate-700 mb-1">
                  Catatan Tambahan (Opsional)
                </label>
                <textarea
                  id="modal-case-notes"
                  rows={3}
                  value={caseNotes}
                  onChange={(e) => setCaseNotes(e.target.value)}
                  placeholder="Contoh: Harta warisan keluarga besar, disepakati pembagian metode hulu..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-emerald-600 focus:outline-none"
                />
              </div>
            </div>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowSaveModal(false)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-lg bg-emerald-800 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-900"
              >
                Simpan Sekarang
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
