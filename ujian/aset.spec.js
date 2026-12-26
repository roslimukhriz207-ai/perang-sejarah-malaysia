// Pemeriksaan fail grafik tanpa pelayar: lesen, senarai fail, saiz muat turun.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { test, expect } = require('@playwright/test');

const AKAR = path.join(__dirname, '..');
const ASET = path.join(AKAR, 'percubaan/aset');
const BINAAN = path.join(AKAR, 'binaan/percubaan');
const semuaFail = (d) => fs.readdirSync(d, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => path.join(f.parentPath, f.name));
const senarai = () => JSON.parse(fs.readFileSync(path.join(ASET, 'senarai.json'), 'utf8'));

test('setiap fail aset ada dalam docs/ASET.md dengan sumber, pencipta dan lesen', () => {
  // baris jadual: | `fail` | Kegunaan | Sumber | Pencipta | Lesen |
  const baris = {};
  for (const b of fs.readFileSync(path.join(AKAR, 'docs/ASET.md'), 'utf8').split('\n')) {
    const s = b.split('|').slice(1, -1).map((x) => x.trim());
    if (s.length === 5 && /^`.+`$/.test(s[0])) baris[s[0].slice(1, -1)] = s;
  }
  const perlu = semuaFail(ASET).map((f) => path.relative(ASET, f)).filter((f) => f !== 'senarai.json')
    .concat(['three', 'n8ao', 'postprocessing', 'meshoptimizer', 'basis_transcoder.wasm', 'basis_transcoder.js']);
  expect(perlu.length).toBeGreaterThan(6);
  for (const f of perlu) {
    expect(Object.keys(baris), 'docs/ASET.md').toContain(f);
    for (const s of baris[f]) expect(s, f).not.toBe('');
  }
});

test('senarai.json sepadan dengan saiz dan SHA-256 setiap fail', () => {
  const s = senarai();
  expect(Object.values(s).map((a) => a.fail).sort()).toEqual(semuaFail(ASET).map((f) => path.relative(ASET, f)).filter((f) => f !== 'senarai.json').sort());
  for (const [nama, a] of Object.entries(s)) {
    const isi = fs.readFileSync(path.join(ASET, a.fail));
    expect(a, nama).toEqual({ fail: a.fail, bait: isi.length, sha: crypto.createHash('sha256').update(isi).digest('hex'), jenis: path.extname(a.fail).slice(1) });
  }
});

test('muat turun percubaan tidak melebihi 40 MB', () => {
  const jumlah = semuaFail(BINAAN).reduce((n, f) => n + fs.statSync(f).size, 0);
  expect(jumlah).toBeLessThanOrEqual(40 * 1024 * 1024);
});
