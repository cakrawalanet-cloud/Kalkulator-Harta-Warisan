import { useState } from 'react';
import { Search } from 'lucide-react';
import { GLOSSARY_TERMS } from '../utils/glossaryData';

type CategoryFilter = 'all' | 'harta' | 'ahli_waris' | 'kaidah';

const CAT_LABELS: Record<'harta' | 'ahli_waris' | 'kaidah', string> = {
  harta: 'Harta & Kewajiban',
  ahli_waris: 'Ahli Waris & Nasab',
  kaidah: 'Kaidah & Perhitungan',
};

export function GlossaryView() {
  const [cat, setCat] = useState<CategoryFilter>('all');
  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();
  const filtered = GLOSSARY_TERMS.filter((item) => {
    const matchCat = cat === 'all' || item.cat === cat;
    const matchQuery =
      !q ||
      item.term.toLowerCase().includes(q) ||
      item.literal.toLowerCase().includes(q) ||
      item.meaning.toLowerCase().includes(q);
    return matchCat && matchQuery;
  });

  return (
    <div className="rounded-2xl bg-white border border-slate-200 p-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Keterangan (Glosarium Arab)</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Daftar istilah bahasa Arab dalam Ilmu Waris (Faraid) Mazhab Imam Syafi&apos;i beserta
            arti harfiyah dan maknanya.
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari istilah atau arti..."
            aria-label="Cari istilah glosarium"
            className="w-full rounded-xl border border-slate-300 bg-slate-50/75 py-2 pl-9 pr-3 text-xs text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Filter Kategori */}
      <div className="mt-4 flex flex-wrap gap-2">
        {(
          [
            { key: 'all', label: 'Semua' },
            { key: 'harta', label: 'Harta & Kewajiban' },
            { key: 'ahli_waris', label: 'Ahli Waris & Nasab' },
            { key: 'kaidah', label: 'Kaidah & Perhitungan' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setCat(tab.key)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              cat === tab.key
                ? 'bg-emerald-800 text-white font-semibold'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="mt-5 rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
          Tidak ada istilah yang cocok dengan pencarian Anda.
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filtered.map((item) => (
            <article
              key={item.term}
              className="rounded-xl border border-slate-200 bg-slate-50/55 p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{item.term}</h3>
                  <p className="mt-0.5 text-[11px] font-medium text-emerald-800">
                    {CAT_LABELS[item.cat]}
                  </p>
                </div>
                <div className="text-right text-lg font-semibold text-emerald-800 shrink-0" dir="rtl" lang="ar">
                  {item.arab}
                </div>
              </div>
              <div className="mt-3 space-y-1 text-xs leading-relaxed text-slate-600">
                <p>
                  <strong className="text-slate-900">Arti Harfiyah:</strong> {item.literal}
                </p>
                <p>
                  <strong className="text-slate-900">Makna Faraid:</strong> {item.meaning}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
