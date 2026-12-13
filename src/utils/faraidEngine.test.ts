import test from 'node:test';
import assert from 'node:assert/strict';
import {
  Frac,
  ONE,
  ZERO,
  buildStateFromPreset,
  calculateShafiiFaraid,
  createDefaultState,
  createEmptyHeirs,
  getNetEstate,
} from './faraidEngine';

function sumShares(shares: { frac: Frac }[]): Frac {
  return shares.reduce((acc, s) => acc.add(s.frac), ZERO);
}

test('default case distributes 100% of estate accurately', () => {
  const state = createDefaultState();
  const res = calculateShafiiFaraid(state);
  assert.equal(res.empty, false);
  assert.equal(res.statusType, 'normal');
  assert.equal(sumShares(res.shares).eq(ONE), true);

  const istri = res.shares.find((s) => s.id === 'istri');
  const ibu = res.shares.find((s) => s.id === 'ibu');
  assert.equal(istri?.frac.toString(), '1/8');
  assert.equal(ibu?.frac.toString(), '1/6');
});

test('Studi Kasus PDF Hulu vs Hilir child distribution', () => {
  const huluState = buildStateFromPreset('pdf_hulu');
  const huluRes = calculateShafiiFaraid(huluState);
  assert.equal(sumShares(huluRes.shares).eq(ONE), true);
  const huluAnakL = huluRes.shares.find((s) => s.id === 'anakL');
  const huluAnakP = huluRes.shares.find((s) => s.id === 'anakP');
  // Sisa = 7/8; Hulu: L gets 2/3 of 7/8 = 7/12, P gets 1/3 of 7/8 = 7/24
  assert.equal(huluAnakL?.frac.toString(), '7/12');
  assert.equal(huluAnakP?.frac.toString(), '7/24');

  const hilirState = { ...huluState, childMethod: 'hilir' as const };
  const hilirRes = calculateShafiiFaraid(hilirState);
  assert.equal(sumShares(hilirRes.shares).eq(ONE), true);
  // 2 Anak L (4 units) + 5 Anak P (5 units) = 9 units
  const hilirAnakL = hilirRes.shares.find((s) => s.id === 'anakL');
  const hilirAnakP = hilirRes.shares.find((s) => s.id === 'anakP');
  assert.equal(hilirAnakL?.frac.toString(), '7/18');
  assert.equal(hilirAnakP?.frac.toString(), '35/72');
});

test("Gharawain gives Mother 1/3 of remainder after spouse", () => {
  const state = buildStateFromPreset('gharawain');
  const res = calculateShafiiFaraid(state);
  assert.equal(sumShares(res.shares).eq(ONE), true);
  const istri = res.shares.find((s) => s.id === 'istri');
  const ibu = res.shares.find((s) => s.id === 'ibu');
  const ayah = res.shares.find((s) => s.id === 'ayah');
  assert.equal(istri?.frac.toString(), '1/4');
  assert.equal(ibu?.frac.toString(), '1/4');
  assert.equal(ayah?.frac.toString(), '1/2');
});

test("'Aul raises Asal Masalah from 6 to 7 for Suami + 2 Saudari Sekandung", () => {
  const state = buildStateFromPreset('aul');
  const res = calculateShafiiFaraid(state);
  assert.equal(res.statusType, 'aul');
  assert.equal(res.ashlulMasalah, 7);
  assert.equal(sumShares(res.shares).eq(ONE), true);
  assert.equal(res.shares.find((s) => s.id === 'suami')?.frac.toString(), '3/7');
  assert.equal(res.shares.find((s) => s.id === 'sdrKandungP')?.frac.toString(), '4/7');
});

test('Akdariyah computes Asal Masalah 27 accurately', () => {
  const state = createDefaultState();
  state.gender = 'female';
  state.heirs = { ...createEmptyHeirs(), suami: 1, ibu: 1, kakek: 1, sdrKandungP: 1 };
  const res = calculateShafiiFaraid(state);
  assert.equal(res.statusType, 'special');
  assert.equal(res.ashlulMasalah, 27);
  assert.equal(sumShares(res.shares).eq(ONE), true);
  assert.equal(res.shares.find((s) => s.id === 'suami')?.frac.toString(), '9/27'.replace('9/27', '1/3'));
  assert.equal(res.shares.find((s) => s.id === 'kakek')?.frac.toString(), '8/27');
  assert.equal(res.shares.find((s) => s.id === 'sdrP')?.frac.toString(), '4/27');
});

test('Musytarakah shares 1/3 equally among Saudara Seibu and Sekandung', () => {
  const state = buildStateFromPreset('musytarakah');
  const res = calculateShafiiFaraid(state);
  assert.equal(res.statusType, 'special');
  assert.equal(sumShares(res.shares).eq(ONE), true);
  assert.equal(res.shares.find((s) => s.id === 'sdrSeibu')?.frac.toString(), '2/9');
  assert.equal(res.shares.find((s) => s.id === 'sdrKandungL')?.frac.toString(), '1/9');
});

test('Kakek & Saudara (Al-Jadd wal-Ikhwah) selects best option for Grandfather', () => {
  const state = buildStateFromPreset('kakek');
  const res = calculateShafiiFaraid(state);
  assert.equal(res.statusType, 'special');
  assert.equal(sumShares(res.shares).eq(ONE), true);
  // Kakek (2 units) + Sdr L (2 units) + Sdr P (1 unit) = 5 units -> Muqasamah 2/5 > 1/3
  assert.equal(res.shares.find((s) => s.id === 'kakek')?.frac.toString(), '2/5');
});

test('Radd returns remainder to nasab heirs excluding spouse, and Baitul Mal when only spouse', () => {
  const state = createDefaultState();
  state.gender = 'male';
  state.heirs = { ...createEmptyHeirs(), istri: 1, anakP: 1 };
  const res = calculateShafiiFaraid(state);
  assert.equal(res.statusType, 'radd');
  assert.equal(res.shares.find((s) => s.id === 'istri')?.frac.toString(), '1/8');
  assert.equal(res.shares.find((s) => s.id === 'anakP')?.frac.toString(), '7/8');

  const onlySpouse = { ...state, heirs: { ...createEmptyHeirs(), istri: 1 } };
  const resSpouse = calculateShafiiFaraid(onlySpouse);
  assert.equal(resSpouse.shares.find((s) => s.id === 'baitulmal')?.frac.toString(), '3/4');
});

test('getNetEstate caps wasiat at 1/3 unless permitted', () => {
  const capRes = getNetEstate({
    tirkah: 120000000,
    tajhiz: 10000000,
    utang: 20000000,
    wasiat: 50000000,
    wasiatIzin: false,
  });
  assert.equal(capRes.afterDebt, 90000000);
  assert.equal(capRes.maxWasiat, 30000000);
  assert.equal(capRes.effectiveWasiat, 30000000);
  assert.equal(capRes.net, 60000000);

  const permittedRes = getNetEstate({
    tirkah: 120000000,
    tajhiz: 10000000,
    utang: 20000000,
    wasiat: 50000000,
    wasiatIzin: true,
  });
  assert.equal(permittedRes.effectiveWasiat, 50000000);
  assert.equal(permittedRes.net, 40000000);
});
