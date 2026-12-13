export type Gender = 'male' | 'female';
export type ChildMethod = 'hulu' | 'hilir';

export type HeirId =
  | 'suami'
  | 'istri'
  | 'anakL'
  | 'anakP'
  | 'cucuL'
  | 'cucuP'
  | 'ayah'
  | 'ibu'
  | 'kakek'
  | 'nenek'
  | 'sdrKandungL'
  | 'sdrKandungP'
  | 'sdrSebapakL'
  | 'sdrSebapakP'
  | 'sdrSeibu'
  | 'keponakanKandung'
  | 'pamanKandung';

export type AssetId =
  | 'tabungan'
  | 'emas'
  | 'suratBerharga'
  | 'kendaraan'
  | 'kapalLaut'
  | 'pesawatPribadi'
  | 'rumahPribadi'
  | 'hotel'
  | 'homeStay'
  | 'restauran'
  | 'sawah'
  | 'perkebunan';

export type HeirsMap = Record<HeirId, number>;
export type AssetsMap = Record<AssetId, number>;

export interface FaraidState {
  gender: Gender;
  childMethod: ChildMethod;
  assets: AssetsMap;
  tirkah: number;
  tajhiz: number;
  utang: number;
  wasiat: number;
  wasiatIzin: boolean;
  ashabulFurudhInput: string;
  heirs: HeirsMap;
}

export interface ShareRow {
  id: string;
  name: string;
  count: number;
  type: string;
  frac: Frac;
}

export interface HijabItem {
  name: string;
  count: number;
  reason: string;
}

export type StatusType = 'normal' | 'aul' | 'radd' | 'special' | 'neutral';

export interface FaraidResult {
  empty: boolean;
  shares: ShareRow[];
  hijabs: HijabItem[];
  explanations: string[];
  status: string;
  statusType: StatusType;
  ashlulMasalah: number | '-';
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function lcm(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return Math.abs(a * b) / gcd(a, b);
}

export class Frac {
  public readonly n: number;
  public readonly d: number;

  constructor(n: number, d = 1) {
    if (d === 0) throw new Error('Denominator cannot be zero');
    let num = n;
    let den = d;
    if (den < 0) {
      num = -num;
      den = -den;
    }
    const g = gcd(num, den);
    this.n = num / g;
    this.d = den / g;
  }

  add(other: Frac): Frac {
    return new Frac(this.n * other.d + other.n * this.d, this.d * other.d);
  }

  sub(other: Frac): Frac {
    return new Frac(this.n * other.d - other.n * this.d, this.d * other.d);
  }

  mul(other: Frac): Frac {
    return new Frac(this.n * other.n, this.d * other.d);
  }

  div(other: Frac): Frac {
    return new Frac(this.n * other.d, this.d * other.n);
  }

  gt(other: Frac): boolean {
    return this.n * other.d > other.n * this.d;
  }

  gte(other: Frac): boolean {
    return this.n * other.d >= other.n * this.d;
  }

  lt(other: Frac): boolean {
    return this.n * other.d < other.n * this.d;
  }

  eq(other: Frac): boolean {
    return this.n === other.n && this.d === other.d;
  }

  val(): number {
    return this.n / this.d;
  }

  toString(): string {
    if (this.n === 0) return '0';
    if (this.d === 1) return `${this.n}`;
    return `${this.n}/${this.d}`;
  }
}

export const ZERO = new Frac(0, 1);
export const ONE = new Frac(1, 1);

export interface HeirOption {
  id: HeirId;
  label: string;
  max: number;
  showWhen?: Gender;
  desc: string;
}

export interface HeirGroup {
  group: string;
  items: HeirOption[];
}

export const HEIR_GROUPS: HeirGroup[] = [
  {
    group: 'Pasangan',
    items: [
      { id: 'suami', label: 'Suami (Zauj)', max: 1, showWhen: 'female', desc: '1/2 atau 1/4' },
      { id: 'istri', label: 'Istri (Zaujah)', max: 4, showWhen: 'male', desc: '1/4 atau 1/8 (dibagi rata)' },
    ],
  },
  {
    group: "Keturunan (Furu')",
    items: [
      { id: 'anakL', label: 'Anak Laki-laki (Ibn)', max: 20, desc: 'Ashabah bin-Nafs / bil-Ghair (2:1)' },
      { id: 'anakP', label: 'Anak Perempuan (Bint)', max: 20, desc: '1/2 (tunggal), 2/3 (2+), atau Ashabah (2:1)' },
      { id: 'cucuL', label: 'Cucu Laki-laki (dari Anak L)', max: 20, desc: 'Ashabah (jika tdk terhijab Anak L)' },
      { id: 'cucuP', label: 'Cucu Perempuan (dari Anak L)', max: 20, desc: '1/2, 2/3, 1/6 (dgn 1 Anak P), atau Ashabah' },
    ],
  },
  {
    group: 'Leluhur (Ushul)',
    items: [
      { id: 'ayah', label: 'Ayah (Ab)', max: 1, desc: '1/6, 1/6+Sisa, atau Ashabah' },
      { id: 'ibu', label: 'Ibu (Umm)', max: 1, desc: '1/6, 1/3, atau 1/3 Sisa' },
      { id: 'kakek', label: 'Kakek Shahih (Ayah dari Ayah)', max: 1, desc: 'Kaidah Kakek & Saudara' },
      { id: 'nenek', label: 'Nenek Shahihah (Ibu dari Ibu/Ayah)', max: 2, desc: '1/6 (jika tdk terhijab)' },
    ],
  },
  {
    group: 'Saudara (Hawasyi)',
    items: [
      { id: 'sdrKandungL', label: 'Saudara Laki-laki Sekandung', max: 20, desc: 'Ashabah' },
      { id: 'sdrKandungP', label: 'Saudari Perempuan Sekandung', max: 20, desc: '1/2, 2/3, atau Ashabah' },
      { id: 'sdrSebapakL', label: 'Saudara Laki-laki Sebapak', max: 20, desc: 'Ashabah' },
      { id: 'sdrSebapakP', label: 'Saudari Perempuan Sebapak', max: 20, desc: '1/2, 2/3, 1/6, atau Ashabah' },
      { id: 'sdrSeibu', label: 'Saudara/i Seibu (L & P sama)', max: 20, desc: '1/6 atau 1/3 (dibagi rata)' },
    ],
  },
  {
    group: 'Kerabat Ashabah Lainnya (Opsional)',
    items: [
      { id: 'keponakanKandung', label: 'Keponakan Laki-laki (Anak Sdr L Sekandung)', max: 20, desc: 'Ashabah' },
      { id: 'pamanKandung', label: "Paman Sekandung ('Amm Syaqiq)", max: 20, desc: 'Ashabah' },
    ],
  },
];

export interface AssetGroup {
  category: 'bergerak' | 'tidak_bergerak';
  title: string;
  items: { id: AssetId; label: string }[];
}

export const ASSET_GROUPS: AssetGroup[] = [
  {
    category: 'bergerak',
    title: 'Harta Warisan Bergerak',
    items: [
      { id: 'tabungan', label: 'Tabungan' },
      { id: 'emas', label: 'Emas' },
      { id: 'suratBerharga', label: 'Surat Berharga' },
      { id: 'kendaraan', label: 'Kendaraan' },
      { id: 'kapalLaut', label: 'Kapal Laut' },
      { id: 'pesawatPribadi', label: 'Pesawat Pribadi' },
    ],
  },
  {
    category: 'tidak_bergerak',
    title: 'Harta Tidak Bergerak',
    items: [
      { id: 'rumahPribadi', label: 'Rumah Pribadi' },
      { id: 'hotel', label: 'Hotel' },
      { id: 'homeStay', label: 'Home Stay' },
      { id: 'restauran', label: 'Restauran' },
      { id: 'sawah', label: 'Sawah' },
      { id: 'perkebunan', label: 'Perkebunan' },
    ],
  },
];

export function createEmptyAssets(): AssetsMap {
  return {
    tabungan: 0,
    emas: 0,
    suratBerharga: 0,
    kendaraan: 0,
    kapalLaut: 0,
    pesawatPribadi: 0,
    rumahPribadi: 0,
    hotel: 0,
    homeStay: 0,
    restauran: 0,
    sawah: 0,
    perkebunan: 0,
  };
}

export function createEmptyHeirs(): HeirsMap {
  return {
    suami: 0,
    istri: 0,
    anakL: 0,
    anakP: 0,
    cucuL: 0,
    cucuP: 0,
    ayah: 0,
    ibu: 0,
    kakek: 0,
    nenek: 0,
    sdrKandungL: 0,
    sdrKandungP: 0,
    sdrSebapakL: 0,
    sdrSebapakP: 0,
    sdrSeibu: 0,
    keponakanKandung: 0,
    pamanKandung: 0,
  };
}

export function createDefaultState(): FaraidState {
  const assets = createEmptyAssets();
  assets.tabungan = 40000000;
  assets.rumahPribadi = 80000000;
  return {
    gender: 'male',
    childMethod: 'hulu',
    assets,
    tirkah: 120000000,
    tajhiz: 0,
    utang: 0,
    wasiat: 0,
    wasiatIzin: false,
    ashabulFurudhInput: '',
    heirs: {
      ...createEmptyHeirs(),
      istri: 1,
      anakL: 1,
      anakP: 1,
      ibu: 1,
    },
  };
}

export interface PresetDefinition {
  key: string;
  label: string;
  accent?: boolean;
  resetStyle?: boolean;
  gender: Gender;
  childMethod: ChildMethod;
  tirkah: number;
  tajhiz: number;
  utang: number;
  wasiat: number;
  wasiatIzin: boolean;
  heirs: HeirsMap;
}

export const PRESETS: PresetDefinition[] = [
  {
    key: 'pdf_hulu',
    label: 'Studi Kasus PDF',
    accent: true,
    gender: 'male',
    childMethod: 'hulu',
    tirkah: 250000000,
    tajhiz: 0,
    utang: 0,
    wasiat: 0,
    wasiatIzin: false,
    heirs: { ...createEmptyHeirs(), istri: 1, anakL: 2, anakP: 5 },
  },
  {
    key: 'umum',
    label: 'Keluarga Inti',
    gender: 'male',
    childMethod: 'hilir',
    tirkah: 240000000,
    tajhiz: 5000000,
    utang: 15000000,
    wasiat: 0,
    wasiatIzin: false,
    heirs: { ...createEmptyHeirs(), istri: 1, anakL: 2, anakP: 1, ibu: 1 },
  },
  {
    key: 'gharawain',
    label: 'Gharawain',
    gender: 'male',
    childMethod: 'hilir',
    tirkah: 120000000,
    tajhiz: 0,
    utang: 0,
    wasiat: 0,
    wasiatIzin: false,
    heirs: { ...createEmptyHeirs(), istri: 1, ayah: 1, ibu: 1 },
  },
  {
    key: 'aul',
    label: "'Aul",
    gender: 'female',
    childMethod: 'hilir',
    tirkah: 140000000,
    tajhiz: 0,
    utang: 0,
    wasiat: 0,
    wasiatIzin: false,
    heirs: { ...createEmptyHeirs(), suami: 1, sdrKandungP: 2 },
  },
  {
    key: 'kakek',
    label: 'Kakek & Saudara',
    gender: 'male',
    childMethod: 'hilir',
    tirkah: 180000000,
    tajhiz: 0,
    utang: 0,
    wasiat: 0,
    wasiatIzin: false,
    heirs: { ...createEmptyHeirs(), kakek: 1, sdrKandungL: 1, sdrKandungP: 1 },
  },
  {
    key: 'musytarakah',
    label: 'Musytarakah',
    gender: 'female',
    childMethod: 'hilir',
    tirkah: 180000000,
    tajhiz: 0,
    utang: 0,
    wasiat: 0,
    wasiatIzin: false,
    heirs: { ...createEmptyHeirs(), suami: 1, ibu: 1, sdrKandungL: 1, sdrSeibu: 2 },
  },
  {
    key: 'reset',
    label: 'Reset',
    resetStyle: true,
    gender: 'male',
    childMethod: 'hulu',
    tirkah: 100000000,
    tajhiz: 0,
    utang: 0,
    wasiat: 0,
    wasiatIzin: false,
    heirs: createEmptyHeirs(),
  },
];

export function buildStateFromPreset(key: string): FaraidState {
  const p = PRESETS.find((item) => item.key === key);
  if (!p) return createDefaultState();
  const assets = createEmptyAssets();
  if (key !== 'reset') {
    const bergerakVal = Math.floor(p.tirkah / 3);
    const tidakBergerakVal = p.tirkah - bergerakVal;
    assets.tabungan = bergerakVal;
    assets.rumahPribadi = tidakBergerakVal;
  } else {
    assets.tabungan = p.tirkah;
  }
  return {
    gender: p.gender,
    childMethod: p.childMethod,
    assets,
    tirkah: p.tirkah,
    tajhiz: p.tajhiz,
    utang: p.utang,
    wasiat: p.wasiat,
    wasiatIzin: p.wasiatIzin,
    ashabulFurudhInput: '',
    heirs: { ...p.heirs },
  };
}

export function computeAssetTotals(assets: AssetsMap): {
  bergerak: number;
  tidakBergerak: number;
  total: number;
} {
  let bergerak = 0;
  let tidakBergerak = 0;
  for (const grp of ASSET_GROUPS) {
    for (const item of grp.items) {
      const val = Math.max(0, Number(assets[item.id]) || 0);
      if (grp.category === 'bergerak') bergerak += val;
      else tidakBergerak += val;
    }
  }
  return {
    bergerak,
    tidakBergerak,
    total: bergerak + tidakBergerak,
  };
}

export function getNetEstate(s: Pick<FaraidState, 'tirkah' | 'tajhiz' | 'utang' | 'wasiat' | 'wasiatIzin'>): {
  afterDebt: number;
  maxWasiat: number;
  effectiveWasiat: number;
  net: number;
} {
  const afterDebt = Math.max(0, s.tirkah - s.tajhiz - s.utang);
  const maxWasiat = Math.floor(afterDebt / 3);
  const effectiveWasiat = s.wasiatIzin ? Math.min(s.wasiat, afterDebt) : Math.min(s.wasiat, maxWasiat);
  const net = Math.max(0, afterDebt - effectiveWasiat);
  return { afterDebt, maxWasiat, effectiveWasiat, net };
}

export function calculateShafiiFaraid(s: FaraidState): FaraidResult {
  const h: HeirsMap = { ...s.heirs };
  if (s.gender === 'male') h.suami = 0;
  else h.istri = 0;

  const totalPeople = Object.values(h).reduce((a, b) => a + b, 0);
  if (totalPeople === 0) {
    return {
      empty: true,
      shares: [],
      hijabs: [],
      explanations: [],
      status: 'Kosong',
      statusType: 'neutral',
      ashlulMasalah: '-',
    };
  }

  const shares: ShareRow[] = [];
  const hijabs: HijabItem[] = [];
  const explanations: string[] = [];

  const hasAnakL = h.anakL > 0;
  const hasAnakP = h.anakP > 0;
  const hasCucuL = h.cucuL > 0;
  const hasCucuP = h.cucuP > 0;
  const hasFuruL = hasAnakL || hasCucuL;
  const hasFuruP = hasAnakP || hasCucuP;
  const hasFuru = hasFuruL || hasFuruP;

  const hasAyah = h.ayah > 0;
  const hasIbu = h.ibu > 0;
  const hasKakek = h.kakek > 0;

  const totalSaudaraAll =
    h.sdrKandungL + h.sdrKandungP + h.sdrSebapakL + h.sdrSebapakP + h.sdrSeibu;

  // --- A. Hijab (Penghalangan) Dasar ---
  if (hasCucuL && hasAnakL) {
    hijabs.push({
      name: 'Cucu Laki-laki (dari Anak L)',
      count: h.cucuL,
      reason: 'Terhijab oleh Anak Laki-laki.',
    });
  }
  const effCucuL = hasCucuL && !hasAnakL ? h.cucuL : 0;

  let effCucuP = 0;
  if (hasCucuP) {
    if (hasAnakL) {
      hijabs.push({
        name: 'Cucu Perempuan (dari Anak L)',
        count: h.cucuP,
        reason: 'Terhijab oleh Anak Laki-laki.',
      });
    } else if (h.anakP >= 2 && effCucuL === 0) {
      hijabs.push({
        name: 'Cucu Perempuan (dari Anak L)',
        count: h.cucuP,
        reason: "Terhijab oleh 2+ Anak Perempuan karena tidak ada Cucu Laki-laki (mu'ashib).",
      });
    } else {
      effCucuP = h.cucuP;
    }
  }

  if (hasKakek && hasAyah) {
    hijabs.push({ name: 'Kakek Shahih', count: h.kakek, reason: 'Terhijab oleh Ayah.' });
  }
  const effKakek = hasKakek && !hasAyah ? 1 : 0;

  let effNenek = 0;
  if (h.nenek > 0) {
    if (hasIbu) {
      hijabs.push({ name: 'Nenek Shahihah', count: h.nenek, reason: 'Terhijab oleh Ibu.' });
    } else {
      effNenek = h.nenek;
    }
  }

  let effSdrSeibu = 0;
  if (h.sdrSeibu > 0) {
    if (hasFuru) {
      hijabs.push({
        name: 'Saudara/i Seibu',
        count: h.sdrSeibu,
        reason: 'Terhijab oleh adanya keturunan (Anak/Cucu).',
      });
    } else if (hasAyah || effKakek > 0) {
      hijabs.push({
        name: 'Saudara/i Seibu',
        count: h.sdrSeibu,
        reason: `Terhijab oleh ${hasAyah ? 'Ayah' : 'Kakek'}.`,
      });
    } else {
      effSdrSeibu = h.sdrSeibu;
    }
  }

  let effSdrKandungL = 0;
  let effSdrKandungP = 0;
  if (h.sdrKandungL > 0 || h.sdrKandungP > 0) {
    if (hasFuruL || hasAyah) {
      const reason = hasFuruL
        ? 'Terhijab oleh keturunan laki-laki (Anak L / Cucu L).'
        : 'Terhijab oleh Ayah.';
      if (h.sdrKandungL > 0)
        hijabs.push({ name: 'Saudara Laki-laki Sekandung', count: h.sdrKandungL, reason });
      if (h.sdrKandungP > 0)
        hijabs.push({ name: 'Saudari Perempuan Sekandung', count: h.sdrKandungP, reason });
    } else {
      effSdrKandungL = h.sdrKandungL;
      effSdrKandungP = h.sdrKandungP;
    }
  }

  let effSdrSebapakL = 0;
  let effSdrSebapakP = 0;
  const sdrKandungP_AMG =
    effSdrKandungP > 0 && effSdrKandungL === 0 && hasFuruP && effKakek === 0;
  if (h.sdrSebapakL > 0 || h.sdrSebapakP > 0) {
    if (hasFuruL || hasAyah) {
      const reason = hasFuruL
        ? 'Terhijab oleh keturunan laki-laki (Anak L / Cucu L).'
        : 'Terhijab oleh Ayah.';
      if (h.sdrSebapakL > 0)
        hijabs.push({ name: 'Saudara Laki-laki Sebapak', count: h.sdrSebapakL, reason });
      if (h.sdrSebapakP > 0)
        hijabs.push({ name: 'Saudari Perempuan Sebapak', count: h.sdrSebapakP, reason });
    } else if (effSdrKandungL > 0) {
      const reason = 'Terhijab oleh Saudara Laki-laki Sekandung.';
      if (h.sdrSebapakL > 0)
        hijabs.push({ name: 'Saudara Laki-laki Sebapak', count: h.sdrSebapakL, reason });
      if (h.sdrSebapakP > 0)
        hijabs.push({ name: 'Saudari Perempuan Sebapak', count: h.sdrSebapakP, reason });
    } else if (sdrKandungP_AMG) {
      const reason =
        "Terhijab oleh Saudari Sekandung yang menjadi Ashabah ma'al-Ghair (bersama keturunan perempuan).";
      if (h.sdrSebapakL > 0)
        hijabs.push({ name: 'Saudara Laki-laki Sebapak', count: h.sdrSebapakL, reason });
      if (h.sdrSebapakP > 0)
        hijabs.push({ name: 'Saudari Perempuan Sebapak', count: h.sdrSebapakP, reason });
    } else {
      effSdrSebapakL = h.sdrSebapakL;
      if (h.sdrSebapakP > 0) {
        if (effSdrKandungP >= 2 && effSdrSebapakL === 0 && effKakek === 0) {
          hijabs.push({
            name: 'Saudari Perempuan Sebapak',
            count: h.sdrSebapakP,
            reason:
              'Terhijab oleh 2+ Saudari Sekandung karena tidak ada Saudara Laki-laki Sebapak.',
          });
        } else {
          effSdrSebapakP = h.sdrSebapakP;
        }
      }
    }
  }

  let effKeponakan = 0;
  if (h.keponakanKandung > 0) {
    if (
      hasFuruL ||
      hasAyah ||
      effKakek > 0 ||
      effSdrKandungL > 0 ||
      effSdrSebapakL > 0 ||
      sdrKandungP_AMG ||
      (effSdrSebapakP > 0 && hasFuruP)
    ) {
      hijabs.push({
        name: 'Keponakan Laki-laki (Anak Sdr L Sekandung)',
        count: h.keponakanKandung,
        reason:
          'Terhijab oleh ahli waris laki-laki/ashabah yang lebih dekat (Anak/Cucu L, Ayah, Kakek, atau Saudara).',
      });
    } else {
      effKeponakan = h.keponakanKandung;
    }
  }
  let effPaman = 0;
  if (h.pamanKandung > 0) {
    if (
      hasFuruL ||
      hasAyah ||
      effKakek > 0 ||
      effSdrKandungL > 0 ||
      effSdrSebapakL > 0 ||
      sdrKandungP_AMG ||
      (effSdrSebapakP > 0 && hasFuruP) ||
      effKeponakan > 0
    ) {
      hijabs.push({
        name: 'Paman Sekandung',
        count: h.pamanKandung,
        reason: 'Terhijab oleh ahli waris laki-laki/ashabah yang lebih dekat.',
      });
    } else {
      effPaman = h.pamanKandung;
    }
  }

  // --- B. AKDARIYAH ---
  const isAkdariyah =
    h.suami === 1 &&
    hasIbu &&
    effKakek === 1 &&
    ((effSdrKandungP === 1 &&
      effSdrKandungL === 0 &&
      effSdrSebapakL === 0 &&
      effSdrSebapakP === 0) ||
      (effSdrSebapakP === 1 &&
        effSdrSebapakL === 0 &&
        effSdrKandungL === 0 &&
        effSdrKandungP === 0)) &&
    !hasFuru &&
    !hasAyah &&
    effNenek === 0 &&
    effSdrSeibu === 0 &&
    effKeponakan === 0 &&
    effPaman === 0;

  if (isAkdariyah) {
    const sdrLabel =
      effSdrKandungP === 1 ? 'Saudari Perempuan Sekandung' : 'Saudari Perempuan Sebapak';
    shares.push({
      id: 'suami',
      name: 'Suami',
      count: 1,
      type: "Fardh (1/2 -> 'Aul)",
      frac: new Frac(9, 27),
    });
    shares.push({
      id: 'ibu',
      name: 'Ibu',
      count: 1,
      type: "Fardh (1/3 -> 'Aul)",
      frac: new Frac(6, 27),
    });
    shares.push({
      id: 'kakek',
      name: 'Kakek Shahih',
      count: 1,
      type: 'Fardh + Muqasamah (Akdariyah)',
      frac: new Frac(8, 27),
    });
    shares.push({
      id: 'sdrP',
      name: sdrLabel,
      count: 1,
      type: 'Fardh + Muqasamah (Akdariyah)',
      frac: new Frac(4, 27),
    });
    explanations.push(
      "Masalah Akdariyah (Kaidah Khusus Mazhab Syafi'i): Terjadi ketika ahli waris terdiri dari Suami, Ibu, Kakek, dan 1 Saudari Sekandung/Sebapak."
    );
    explanations.push(
      "Bagian asal: Suami (1/2 = 3/6), Ibu (1/3 = 2/6), Kakek (1/6), Saudari (1/2 = 3/6) di-'aul-kan menjadi 9/6. Lalu bagian Kakek (1) dan Saudari (3) digabung (= 4) dan dibagi 2:1 antara Kakek dan Saudari, sehingga Asal Masalah dikali 3 menjadi 27 (Suami 9/27, Ibu 6/27, Kakek 8/27, Saudari 4/27)."
    );
    return {
      empty: false,
      shares,
      hijabs,
      explanations,
      status: "Akdariyah ('Aul 6 → 9 → 27)",
      statusType: 'special',
      ashlulMasalah: 27,
    };
  }

  // --- C. MUSYTARAKAH / HIMARIYAH ---
  const isMusytarakah =
    h.suami === 1 &&
    (hasIbu || effNenek > 0) &&
    effSdrSeibu >= 2 &&
    effSdrKandungL > 0 &&
    !hasFuru &&
    !hasAyah &&
    effKakek === 0;

  if (isMusytarakah) {
    shares.push({ id: 'suami', name: 'Suami', count: 1, type: 'Fardh (1/2)', frac: new Frac(1, 2) });
    if (hasIbu) {
      shares.push({ id: 'ibu', name: 'Ibu', count: 1, type: 'Fardh (1/6)', frac: new Frac(1, 6) });
    } else {
      shares.push({
        id: 'nenek',
        name: 'Nenek Shahihah',
        count: effNenek,
        type: 'Fardh (1/6)',
        frac: new Frac(1, 6),
      });
    }
    const totalMixedSdr = effSdrSeibu + effSdrKandungL + effSdrKandungP;
    const seibuShare = new Frac(1, 3).mul(new Frac(effSdrSeibu, totalMixedSdr));

    shares.push({
      id: 'sdrSeibu',
      name: 'Saudara/i Seibu',
      count: effSdrSeibu,
      type: 'Musytarakah (berbagi 1/3)',
      frac: seibuShare,
    });
    if (effSdrKandungL > 0) {
      shares.push({
        id: 'sdrKandungL',
        name: 'Saudara Laki-laki Sekandung',
        count: effSdrKandungL,
        type: 'Musytarakah (berbagi 1/3)',
        frac: new Frac(1, 3).mul(new Frac(effSdrKandungL, totalMixedSdr)),
      });
    }
    if (effSdrKandungP > 0) {
      shares.push({
        id: 'sdrKandungP',
        name: 'Saudari Perempuan Sekandung',
        count: effSdrKandungP,
        type: 'Musytarakah (berbagi 1/3)',
        frac: new Frac(1, 3).mul(new Frac(effSdrKandungP, totalMixedSdr)),
      });
    }
    explanations.push(
      "Masalah Musytarakah / Himariyah (Kaidah Khusus Mazhab Syafi'i): Suami (1/2), Ibu/Nenek (1/6), dan 2+ Saudara Seibu (1/3) telah menghabiskan seluruh harta (6/6), sehingga Saudara Sekandung tidak mendapat sisa."
    );
    explanations.push(
      "Dalam Mazhab Syafi'i, Saudara Sekandung (L/P) ikut berserikat dalam bagian 1/3 bersama Saudara Seibu dan dibagi sama rata per kepala (laki-laki dan perempuan sama besar) karena kesamaan nasab dari ibu."
    );
    const am = shares.reduce((acc, item) => lcm(acc, item.frac.d), 1);
    return {
      empty: false,
      shares,
      hijabs,
      explanations,
      status: 'Musytarakah (Himariyah)',
      statusType: 'special',
      ashlulMasalah: am,
    };
  }

  // --- D. Bagian Fardh Standar ---
  const fardhList: ShareRow[] = [];

  if (h.suami === 1) {
    const f = hasFuru ? new Frac(1, 4) : new Frac(1, 2);
    fardhList.push({ id: 'suami', name: 'Suami', count: 1, type: `Fardh (${f})`, frac: f });
    explanations.push(
      `Suami mendapat ${f} karena ${
        hasFuru ? 'pewaris memiliki keturunan (anak/cucu)' : 'pewaris tidak memiliki keturunan'
      }.`
    );
  }
  if (h.istri > 0) {
    const f = hasFuru ? new Frac(1, 8) : new Frac(1, 4);
    fardhList.push({ id: 'istri', name: 'Istri', count: h.istri, type: `Fardh (${f})`, frac: f });
    explanations.push(
      `Istri (${h.istri} orang) mendapat ${f}${h.istri > 1 ? ' (dibagi rata)' : ''} karena ${
        hasFuru ? 'pewaris memiliki keturunan' : 'pewaris tidak memiliki keturunan'
      }.`
    );
  }

  const isGharawain =
    (h.suami === 1 || h.istri > 0) &&
    hasIbu &&
    hasAyah &&
    !hasFuru &&
    totalSaudaraAll < 2 &&
    effKeponakan === 0 &&
    effPaman === 0;

  if (hasIbu) {
    if (isGharawain) {
      const spouseFrac = h.suami === 1 ? new Frac(1, 2) : new Frac(1, 4);
      const remAfterSpouse = ONE.sub(spouseFrac);
      const ibuFrac = remAfterSpouse.mul(new Frac(1, 3));
      fardhList.push({
        id: 'ibu',
        name: 'Ibu',
        count: 1,
        type: `Fardh (1/3 Sisa = ${ibuFrac})`,
        frac: ibuFrac,
      });
      explanations.push(
        `Masalah Gharawain (Umariyatain): Ahli waris hanya Pasangan, Ibu, dan Ayah. Ibu mendapat 1/3 dari sisa harta setelah bagian pasangan (yaitu ${ibuFrac}), agar bagian Ayah tetap dua kali lipat bagian Ibu.`
      );
    } else if (hasFuru || totalSaudaraAll >= 2) {
      fardhList.push({ id: 'ibu', name: 'Ibu', count: 1, type: 'Fardh (1/6)', frac: new Frac(1, 6) });
      explanations.push(
        `Ibu mendapat 1/6 karena adanya ${
          hasFuru ? 'keturunan (anak/cucu)' : '2 orang atau lebih saudara/i'
        }.`
      );
    } else {
      fardhList.push({ id: 'ibu', name: 'Ibu', count: 1, type: 'Fardh (1/3)', frac: new Frac(1, 3) });
      explanations.push('Ibu mendapat 1/3 karena tidak ada keturunan dan saudara kurang dari 2 orang.');
    }
  }

  if (effNenek > 0) {
    fardhList.push({
      id: 'nenek',
      name: 'Nenek Shahihah',
      count: effNenek,
      type: 'Fardh (1/6)',
      frac: new Frac(1, 6),
    });
    explanations.push(
      `Nenek mendapat 1/6${effNenek > 1 ? ' (dibagi rata)' : ''} karena Ibu tidak ada.`
    );
  }

  if (h.anakP > 0 && !hasAnakL) {
    const f = h.anakP === 1 ? new Frac(1, 2) : new Frac(2, 3);
    fardhList.push({
      id: 'anakP',
      name: 'Anak Perempuan',
      count: h.anakP,
      type: `Fardh (${f})`,
      frac: f,
    });
    explanations.push(
      `Anak Perempuan (${h.anakP} orang) mendapat ${f} karena tidak ada Anak Laki-laki.`
    );
  }

  if (effCucuP > 0 && effCucuL === 0) {
    let f: Frac;
    if (h.anakP === 1) {
      f = new Frac(1, 6);
      explanations.push(
        'Cucu Perempuan mendapat 1/6 sebagai penyempurna bagian 2/3 bersama 1 Anak Perempuan.'
      );
    } else {
      f = effCucuP === 1 ? new Frac(1, 2) : new Frac(2, 3);
      explanations.push(
        `Cucu Perempuan (${effCucuP} orang) mendapat ${f} karena tidak ada Anak dan tidak ada Cucu Laki-laki.`
      );
    }
    fardhList.push({
      id: 'cucuP',
      name: 'Cucu Perempuan (dari Anak L)',
      count: effCucuP,
      type: `Fardh (${f})`,
      frac: f,
    });
  }

  if (effSdrSeibu > 0) {
    const f = effSdrSeibu === 1 ? new Frac(1, 6) : new Frac(1, 3);
    fardhList.push({
      id: 'sdrSeibu',
      name: 'Saudara/i Seibu',
      count: effSdrSeibu,
      type: `Fardh (${f})`,
      frac: f,
    });
    explanations.push(
      `Saudara/i Seibu (${effSdrSeibu} orang) mendapat ${f}${
        effSdrSeibu > 1 ? ' dibagi rata (laki-laki dan perempuan sama)' : ''
      }.`
    );
  }

  if (hasAyah && hasFuru) {
    fardhList.push({
      id: 'ayah',
      name: 'Ayah',
      count: 1,
      type: hasFuruL ? 'Fardh (1/6)' : 'Fardh (1/6) + Sisa',
      frac: new Frac(1, 6),
    });
    if (hasFuruL) {
      explanations.push('Ayah mendapat 1/6 fardh murni karena ada keturunan laki-laki.');
    }
  }

  const hasAnySdrForKakek =
    effSdrKandungL + effSdrKandungP + effSdrSebapakL + effSdrSebapakP > 0;
  if (effKakek > 0 && hasFuruL) {
    fardhList.push({
      id: 'kakek',
      name: 'Kakek Shahih',
      count: 1,
      type: 'Fardh (1/6)',
      frac: new Frac(1, 6),
    });
    explanations.push('Kakek mendapat 1/6 karena ada keturunan laki-laki.');
  } else if (effKakek > 0 && !hasAnySdrForKakek && hasFuruP) {
    fardhList.push({
      id: 'kakek',
      name: 'Kakek Shahih',
      count: 1,
      type: 'Fardh (1/6) + Sisa',
      frac: new Frac(1, 6),
    });
  }

  if (effKakek === 0) {
    if (effSdrKandungP > 0 && effSdrKandungL === 0 && !hasFuruP) {
      const f = effSdrKandungP === 1 ? new Frac(1, 2) : new Frac(2, 3);
      fardhList.push({
        id: 'sdrKandungP',
        name: 'Saudari Perempuan Sekandung',
        count: effSdrKandungP,
        type: `Fardh (${f})`,
        frac: f,
      });
      explanations.push(
        `Saudari Sekandung (${effSdrKandungP} orang) mendapat ${f} karena tidak ada keturunan, tidak ada Ayah/Kakek, dan tidak ada Saudara Laki-laki Sekandung.`
      );
    }
    if (effSdrSebapakP > 0 && effSdrSebapakL === 0 && !hasFuruP) {
      let f: Frac;
      if (effSdrKandungP === 1) {
        f = new Frac(1, 6);
        explanations.push(
          'Saudari Sebapak mendapat 1/6 sebagai penyempurna bagian 2/3 bersama 1 Saudari Sekandung.'
        );
      } else {
        f = effSdrSebapakP === 1 ? new Frac(1, 2) : new Frac(2, 3);
        explanations.push(`Saudari Sebapak (${effSdrSebapakP} orang) mendapat ${f}.`);
      }
      fardhList.push({
        id: 'sdrSebapakP',
        name: 'Saudari Perempuan Sebapak',
        count: effSdrSebapakP,
        type: `Fardh (${f})`,
        frac: f,
      });
    }
  }

  // --- E. AL-JADD WAL-IKHWAH ---
  if (effKakek > 0 && !hasFuruL && hasAnySdrForKakek) {
    const sumOtherFardh = fardhList.reduce((acc, item) => acc.add(item.frac), ZERO);
    if (sumOtherFardh.gte(ONE)) {
      fardhList.push({
        id: 'kakek',
        name: 'Kakek Shahih',
        count: 1,
        type: "Fardh (1/6 -> 'Aul)",
        frac: new Frac(1, 6),
      });
      explanations.push(
        "Kakek bersama Saudara: Karena bagian Ashabul Furudh lain sudah mencapai/melebihi 1, Kakek mendapat 1/6 dan harta di-'aul-kan (Saudara tidak mendapat sisa)."
      );
    } else {
      const rem = ONE.sub(sumOtherFardh);
      const totalUnitsSdr =
        2 * effSdrKandungL + effSdrKandungP + 2 * effSdrSebapakL + effSdrSebapakP;
      const muqasamahFrac = rem.mul(new Frac(2, 2 + totalUnitsSdr));
      const thirdOfRem = rem.mul(new Frac(1, 3));
      const thirdOfAll = new Frac(1, 3);
      const sixthOfAll = new Frac(1, 6);

      let bestKakek: Frac;
      let methodLabel: string;
      if (sumOtherFardh.eq(ZERO)) {
        if (muqasamahFrac.gte(thirdOfAll)) {
          bestKakek = muqasamahFrac;
          methodLabel = 'Muqasamah (berbagi dengan saudara)';
        } else {
          bestKakek = thirdOfAll;
          methodLabel = '1/3 Seluruh Harta';
        }
      } else {
        bestKakek = muqasamahFrac;
        methodLabel = 'Muqasamah dari Sisa';
        if (thirdOfRem.gt(bestKakek)) {
          bestKakek = thirdOfRem;
          methodLabel = '1/3 dari Sisa';
        }
        if (sixthOfAll.gt(bestKakek)) {
          bestKakek = sixthOfAll;
          methodLabel = '1/6 Seluruh Harta';
        }
      }

      explanations.push(
        `Kaidah Kakek & Saudara (Al-Jadd wal-Ikhwah — Mazhab Syafi'i): Kakek tidak menghijab Saudara Sekandung/Sebapak. Kakek memilih bagian terbaik baginya, yaitu ${methodLabel} (${bestKakek}).`
      );

      if (bestKakek.gt(rem)) {
        fardhList.push({
          id: 'kakek',
          name: 'Kakek Shahih',
          count: 1,
          type: `Fardh (${bestKakek} -> 'Aul)`,
          frac: bestKakek,
        });
      } else {
        for (const f of fardhList) shares.push(f);
        shares.push({
          id: 'kakek',
          name: 'Kakek Shahih',
          count: 1,
          type: methodLabel,
          frac: bestKakek,
        });

        const remAfterKakek = rem.sub(bestKakek);
        if (remAfterKakek.gt(ZERO)) {
          if (effSdrKandungL > 0) {
            const units = 2 * effSdrKandungL + effSdrKandungP;
            shares.push({
              id: 'sdrKandungL',
              name: 'Saudara Laki-laki Sekandung',
              count: effSdrKandungL,
              type: 'Ashabah bersama Kakek',
              frac: remAfterKakek.mul(new Frac(2 * effSdrKandungL, units)),
            });
            if (effSdrKandungP > 0) {
              shares.push({
                id: 'sdrKandungP',
                name: 'Saudari Perempuan Sekandung',
                count: effSdrKandungP,
                type: 'Ashabah bersama Kakek (2:1)',
                frac: remAfterKakek.mul(new Frac(effSdrKandungP, units)),
              });
            }
          } else if (effSdrKandungP > 0) {
            if (effSdrSebapakL === 0 && effSdrSebapakP === 0) {
              shares.push({
                id: 'sdrKandungP',
                name: 'Saudari Perempuan Sekandung',
                count: effSdrKandungP,
                type: 'Sisa bersama Kakek',
                frac: remAfterKakek,
              });
            } else {
              const maxKandungP = effSdrKandungP === 1 ? new Frac(1, 2) : new Frac(2, 3);
              const kandungTake = remAfterKakek.gt(maxKandungP) ? maxKandungP : remAfterKakek;
              shares.push({
                id: 'sdrKandungP',
                name: 'Saudari Perempuan Sekandung',
                count: effSdrKandungP,
                type: "Bagian Mu'addah",
                frac: kandungTake,
              });
              const remSebapak = remAfterKakek.sub(kandungTake);
              if (remSebapak.gt(ZERO)) {
                const unitsB = 2 * effSdrSebapakL + effSdrSebapakP;
                if (effSdrSebapakL > 0) {
                  shares.push({
                    id: 'sdrSebapakL',
                    name: 'Saudara Laki-laki Sebapak',
                    count: effSdrSebapakL,
                    type: "Sisa Mu'addah",
                    frac: remSebapak.mul(new Frac(2 * effSdrSebapakL, unitsB)),
                  });
                }
                if (effSdrSebapakP > 0) {
                  shares.push({
                    id: 'sdrSebapakP',
                    name: 'Saudari Perempuan Sebapak',
                    count: effSdrSebapakP,
                    type: "Sisa Mu'addah",
                    frac: remSebapak.mul(new Frac(effSdrSebapakP, unitsB)),
                  });
                }
              }
            }
          } else {
            const unitsB = 2 * effSdrSebapakL + effSdrSebapakP;
            if (effSdrSebapakL > 0) {
              shares.push({
                id: 'sdrSebapakL',
                name: 'Saudara Laki-laki Sebapak',
                count: effSdrSebapakL,
                type: 'Ashabah bersama Kakek',
                frac: remAfterKakek.mul(new Frac(2 * effSdrSebapakL, unitsB)),
              });
            }
            if (effSdrSebapakP > 0) {
              shares.push({
                id: 'sdrSebapakP',
                name: 'Saudari Perempuan Sebapak',
                count: effSdrSebapakP,
                type: 'Sisa bersama Kakek',
                frac: remAfterKakek.mul(new Frac(effSdrSebapakP, unitsB)),
              });
            }
          }
        }
        const am = shares.reduce((acc, item) => lcm(acc, item.frac.d), 1);
        return {
          empty: false,
          shares,
          hijabs,
          explanations,
          status: 'Kakek & Saudara (Al-Jadd wal-Ikhwah)',
          statusType: 'special',
          ashlulMasalah: am,
        };
      }
    }
  }

  // --- F. Total Fardh & Sisa (Ashabah / 'Aul / Radd) ---
  const totalFardh = fardhList.reduce((acc, item) => acc.add(item.frac), ZERO);

  if (totalFardh.gt(ONE)) {
    const baseAM = fardhList.reduce((acc, item) => lcm(acc, item.frac.d), 1);
    const newAM = fardhList.reduce(
      (acc, item) => acc + item.frac.n * (baseAM / item.frac.d),
      0
    );
    for (const f of fardhList) {
      const aulFrac = f.frac.div(totalFardh);
      shares.push({ ...f, type: `${f.type} → 'Aul`, frac: aulFrac });
    }
    explanations.push(
      `Terjadi 'Aul (Asal Masalah ${baseAM} → ${newAM}): Jumlah seluruh bagian fardh (${totalFardh}) melebihi 1 harta utuh, sehingga penyebut dinaikkan agar semua Ashabul Furudh menerima secara proporsional.`
    );
    return {
      empty: false,
      shares,
      hijabs,
      explanations,
      status: `'Aul (${baseAM} → ${newAM})`,
      statusType: 'aul',
      ashlulMasalah: newAM,
    };
  }

  for (const f of fardhList) shares.push(f);
  const rem = ONE.sub(totalFardh);

  if (rem.gt(ZERO)) {
    let ashabahAssigned = false;

    if (hasAnakL) {
      if (hasAnakP) {
        if (s.childMethod === 'hulu') {
          const fracL = rem.mul(new Frac(2, 3));
          const fracP = rem.mul(new Frac(1, 3));
          shares.push({
            id: 'anakL',
            name: 'Anak Laki-laki',
            count: h.anakL,
            type: 'Metode Awal/Hulu (2/3 Sisa)',
            frac: fracL,
          });
          shares.push({
            id: 'anakP',
            name: 'Anak Perempuan',
            count: h.anakP,
            type: 'Metode Awal/Hulu (1/3 Sisa)',
            frac: fracP,
          });
          explanations.push(
            `Metode Pembagian di Awal (Hulu): Sisa harta (${rem}) dibagi 3 bagian di awal — 2/3 untuk kelompok Anak Laki-laki (${h.anakL} orang) dan 1/3 untuk kelompok Anak Perempuan (${h.anakP} orang), lalu masing-masing dibagi rata sesuai jumlahnya.`
          );
        } else {
          const units = 2 * h.anakL + h.anakP;
          shares.push({
            id: 'anakL',
            name: 'Anak Laki-laki',
            count: h.anakL,
            type: 'Metode Akhir/Hilir (2:1 per kepala)',
            frac: rem.mul(new Frac(2 * h.anakL, units)),
          });
          shares.push({
            id: 'anakP',
            name: 'Anak Perempuan',
            count: h.anakP,
            type: 'Metode Akhir/Hilir (2:1 per kepala)',
            frac: rem.mul(new Frac(h.anakP, units)),
          });
          explanations.push(
            `Metode Pembagian di Akhir (Hilir): Anak Laki-laki dan Anak Perempuan menjadi Ashabah bil-Ghair mengambil sisa (${rem}) dengan rasio 2:1 per kepala (total ${units} bagian).`
          );
        }
      } else {
        shares.push({
          id: 'anakL',
          name: 'Anak Laki-laki',
          count: h.anakL,
          type: 'Ashabah bin-Nafs',
          frac: rem,
        });
        explanations.push(`Anak Laki-laki menjadi Ashabah bin-Nafs mengambil seluruh sisa harta (${rem}).`);
      }
      ashabahAssigned = true;
    } else if (effCucuL > 0) {
      const units = 2 * effCucuL + effCucuP;
      shares.push({
        id: 'cucuL',
        name: 'Cucu Laki-laki (dari Anak L)',
        count: effCucuL,
        type: effCucuP > 0 ? 'Ashabah bil-Ghair (2:1)' : 'Ashabah bin-Nafs',
        frac: rem.mul(new Frac(2 * effCucuL, units)),
      });
      if (effCucuP > 0) {
        shares.push({
          id: 'cucuP',
          name: 'Cucu Perempuan (dari Anak L)',
          count: effCucuP,
          type: 'Ashabah bil-Ghair (2:1)',
          frac: rem.mul(new Frac(effCucuP, units)),
        });
      }
      explanations.push(
        `Cucu Laki-laki${effCucuP > 0 ? ' bersama Cucu Perempuan' : ''} mengambil sisa harta (${rem}) sebagai Ashabah.`
      );
      ashabahAssigned = true;
    } else if (hasAyah && !hasFuruL) {
      const existingAyah = shares.find((x) => x.id === 'ayah');
      if (existingAyah) {
        existingAyah.frac = existingAyah.frac.add(rem);
        explanations.push(
          `Ayah mendapat 1/6 + Sisa (${rem}) sebagai Ashabah karena tidak ada keturunan laki-laki.`
        );
      } else {
        shares.push({
          id: 'ayah',
          name: 'Ayah',
          count: 1,
          type: 'Ashabah bin-Nafs',
          frac: rem,
        });
        explanations.push(`Ayah menjadi Ashabah bin-Nafs mengambil seluruh sisa harta (${rem}).`);
      }
      ashabahAssigned = true;
    } else if (effKakek > 0 && !hasFuruL && !hasAnySdrForKakek) {
      const existingKakek = shares.find((x) => x.id === 'kakek');
      if (existingKakek) {
        existingKakek.frac = existingKakek.frac.add(rem);
        explanations.push(
          `Kakek mendapat 1/6 + Sisa (${rem}) karena tidak ada keturunan laki-laki dan tidak ada saudara.`
        );
      } else {
        shares.push({
          id: 'kakek',
          name: 'Kakek Shahih',
          count: 1,
          type: 'Ashabah bin-Nafs',
          frac: rem,
        });
        explanations.push(`Kakek menjadi Ashabah bin-Nafs mengambil seluruh sisa harta (${rem}).`);
      }
      ashabahAssigned = true;
    } else if (effSdrKandungL > 0) {
      const units = 2 * effSdrKandungL + effSdrKandungP;
      shares.push({
        id: 'sdrKandungL',
        name: 'Saudara Laki-laki Sekandung',
        count: effSdrKandungL,
        type: effSdrKandungP > 0 ? 'Ashabah bil-Ghair (2:1)' : 'Ashabah bin-Nafs',
        frac: rem.mul(new Frac(2 * effSdrKandungL, units)),
      });
      if (effSdrKandungP > 0) {
        shares.push({
          id: 'sdrKandungP',
          name: 'Saudari Perempuan Sekandung',
          count: effSdrKandungP,
          type: 'Ashabah bil-Ghair (2:1)',
          frac: rem.mul(new Frac(effSdrKandungP, units)),
        });
      }
      explanations.push(`Saudara Sekandung mengambil sisa harta (${rem}) sebagai Ashabah.`);
      ashabahAssigned = true;
    } else if (sdrKandungP_AMG) {
      shares.push({
        id: 'sdrKandungP',
        name: 'Saudari Perempuan Sekandung',
        count: effSdrKandungP,
        type: "Ashabah ma'al-Ghair",
        frac: rem,
      });
      explanations.push(
        `Saudari Perempuan Sekandung menjadi Ashabah ma'al-Ghair (bersama anak/cucu perempuan) dan mengambil sisa harta (${rem}).`
      );
      ashabahAssigned = true;
    } else if (effSdrSebapakL > 0) {
      const units = 2 * effSdrSebapakL + effSdrSebapakP;
      shares.push({
        id: 'sdrSebapakL',
        name: 'Saudara Laki-laki Sebapak',
        count: effSdrSebapakL,
        type: effSdrSebapakP > 0 ? 'Ashabah bil-Ghair (2:1)' : 'Ashabah bin-Nafs',
        frac: rem.mul(new Frac(2 * effSdrSebapakL, units)),
      });
      if (effSdrSebapakP > 0) {
        shares.push({
          id: 'sdrSebapakP',
          name: 'Saudari Perempuan Sebapak',
          count: effSdrSebapakP,
          type: 'Ashabah bil-Ghair (2:1)',
          frac: rem.mul(new Frac(effSdrSebapakP, units)),
        });
      }
      explanations.push(`Saudara Sebapak mengambil sisa harta (${rem}) sebagai Ashabah.`);
      ashabahAssigned = true;
    } else if (effSdrSebapakP > 0 && hasFuruP && effKakek === 0) {
      shares.push({
        id: 'sdrSebapakP',
        name: 'Saudari Perempuan Sebapak',
        count: effSdrSebapakP,
        type: "Ashabah ma'al-Ghair",
        frac: rem,
      });
      explanations.push(
        `Saudari Perempuan Sebapak menjadi Ashabah ma'al-Ghair (bersama anak/cucu perempuan) dan mengambil sisa harta (${rem}).`
      );
      ashabahAssigned = true;
    } else if (effKeponakan > 0) {
      shares.push({
        id: 'keponakanKandung',
        name: 'Keponakan Laki-laki (Anak Sdr L Sekandung)',
        count: effKeponakan,
        type: 'Ashabah bin-Nafs',
        frac: rem,
      });
      explanations.push(`Keponakan Laki-laki mengambil sisa harta (${rem}) sebagai Ashabah.`);
      ashabahAssigned = true;
    } else if (effPaman > 0) {
      shares.push({
        id: 'pamanKandung',
        name: 'Paman Sekandung',
        count: effPaman,
        type: 'Ashabah bin-Nafs',
        frac: rem,
      });
      explanations.push(`Paman Sekandung mengambil sisa harta (${rem}) sebagai Ashabah.`);
      ashabahAssigned = true;
    }

    if (!ashabahAssigned) {
      const nasabHeirs = shares.filter((x) => x.id !== 'suami' && x.id !== 'istri');
      if (nasabHeirs.length > 0) {
        const sumNasab = nasabHeirs.reduce((acc, item) => acc.add(item.frac), ZERO);
        for (const item of nasabHeirs) {
          const raddPart = rem.mul(item.frac.div(sumNasab));
          item.frac = item.frac.add(raddPart);
          item.type = `${item.type} + Radd`;
        }
        explanations.push(
          `Terjadi Radd (Pengembalian Sisa ${rem}): Tidak ada Ashabah yang mengambil sisa harta. Menurut pendapat ulama Syafi'iyah muta'akhkhirin (bila Baitul Mal tidak teratur), sisa harta dikembalikan secara proporsional kepada ahli waris nasab selain Suami/Istri.`
        );
        const am = shares.reduce((acc, item) => lcm(acc, item.frac.d), 1);
        return {
          empty: false,
          shares,
          hijabs,
          explanations,
          status: 'Radd (Pengembalian Sisa)',
          statusType: 'radd',
          ashlulMasalah: am,
        };
      } else {
        explanations.push(
          `Hanya Terdapat Pasangan (Suami/Istri): Dalam Mazhab Syafi'i, Suami/Istri hanya mengambil bagian fardh-nya (${totalFardh}) dan tidak menerima Radd; sisa harta (${rem}) diserahkan ke Baitul Mal / untuk kemaslahatan umat Islam.`
        );
        shares.push({
          id: 'baitulmal',
          name: 'Sisa Harta (Baitul Mal / Kemaslahatan)',
          count: 1,
          type: 'Sisa Non-Radd',
          frac: rem,
        });
        const am = shares.reduce((acc, item) => lcm(acc, item.frac.d), 1);
        return {
          empty: false,
          shares,
          hijabs,
          explanations,
          status: 'Sisa ke Baitul Mal',
          statusType: 'radd',
          ashlulMasalah: am,
        };
      }
    }
  }

  const am = shares.reduce((acc, item) => lcm(acc, item.frac.d), 1);
  return {
    empty: false,
    shares,
    hijabs,
    explanations,
    status: "Normal ('Adilah)",
    statusType: 'normal',
    ashlulMasalah: am,
  };
}

export function formatRp(num: number): string {
  return 'Rp ' + Math.round(num).toLocaleString('id-ID');
}

export function parseCurrencyInput(str: string): number {
  const cleaned = String(str).replace(/[^\d]/g, '');
  return cleaned ? parseInt(cleaned, 10) : 0;
}

export function formatInputDisplay(val: number): string {
  return Math.max(0, Math.round(val)).toLocaleString('id-ID');
}
