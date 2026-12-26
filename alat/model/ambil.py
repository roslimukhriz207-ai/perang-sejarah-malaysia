"""Memuat turun semua sumber dalam sumber.json ke binaan/sumber/ dan memeriksa setiap fail.

Jalankan: python3 -I alat/model/ambil.py
Fail yang sudah ada dan betul tidak dimuat turun semula.
"""
import concurrent.futures
import hashlib
import io
import json
import pathlib
import subprocess
import urllib.request
import zipfile

AKAR = pathlib.Path(__file__).resolve().parents[2]
KELUAR = AKAR / 'binaan' / 'sumber'
KEPALA = {'User-Agent': 'asset-lookup/1.0'}
BLOK = 1 << 19


def sha(data):
    return hashlib.sha256(data).hexdigest()


def minta(url, julat=None):
    kepala = dict(KEPALA, Range=f'bytes={julat[0]}-{julat[1]}') if julat else KEPALA
    with urllib.request.urlopen(urllib.request.Request(url, headers=kepala), timeout=60) as r:
        return r.read()


def laluan_selamat(asas, nama):
    p = pathlib.PurePosixPath(nama)
    if p.is_absolute() or '..' in p.parts:
        raise ValueError(f'laluan tidak selamat: {nama}')
    return asas / p


def betul(fail, jangka):
    return fail.is_file() and sha(fail.read_bytes()) == jangka


def simpan(fail, data, jangka):
    if sha(data) != jangka:
        raise ValueError(f'SHA-256 tidak sepadan: {fail.name}')
    fail.parent.mkdir(parents=True, exist_ok=True)
    fail.write_bytes(data)


class ZipJauh(io.RawIOBase):
    """Membaca sebahagian fail zip dari internet, kerana pek penuh bersaiz 281 MB dan pelayannya perlahan."""

    def __init__(self, url, saiz):
        self.url, self.saiz, self.pos, self.blok = url, saiz, 0, {}

    def seekable(self):
        return True

    def readable(self):
        return True

    def tell(self):
        return self.pos

    def seek(self, jarak, dari=0):
        self.pos = {0: jarak, 1: self.pos + jarak, 2: self.saiz + jarak}[dari]
        return self.pos

    def readinto(self, b):
        n = min(len(b), self.saiz - self.pos)
        if n <= 0:
            return 0
        k, mula = divmod(self.pos, BLOK)
        if k not in self.blok:
            self.blok[k] = minta(self.url, (k * BLOK, min(self.saiz, (k + 1) * BLOK) - 1))
        d = self.blok[k][mula:mula + n]
        b[:len(d)] = d
        self.pos += len(d)
        return len(d)


def ambil_fail(s):
    f = laluan_selamat(KELUAR, s['ke'])
    if not betul(f, s['sha256']):
        simpan(f, minta(s['url']), s['sha256'])
    return s['ke']


def ambil_zip(s):
    asas = KELUAR / s['ke']
    kurang = [i for i in s['isi'] if not betul(laluan_selamat(asas, i['laluan']), i['sha256'])]
    if kurang:
        with zipfile.ZipFile(io.BufferedReader(ZipJauh(s['url'], s['saiz']), BLOK)) as z:
            for i in kurang:
                simpan(laluan_selamat(asas, i['laluan']), z.read(i['laluan']), i['sha256'])
    return s['ke']


def ambil_deb(s):
    asas = KELUAR / s['ke']
    pakej = asas.with_suffix('.deb')
    if not betul(pakej, s['sha256']):
        simpan(pakej, minta(s['url']), s['sha256'])
    if not (asas / 'usr').is_dir():
        subprocess.run(['dpkg-deb', '-x', str(pakej), str(asas)], check=True)
    return s['ke']


def ambil_git(s):
    asas = KELUAR / s['ke']
    git = lambda *a: subprocess.run(['git', '-C', str(asas), *a], check=True, capture_output=True, text=True).stdout.strip()
    if not (asas / '.git').is_dir():
        asas.mkdir(parents=True, exist_ok=True)
        git('init', '-q')
        git('fetch', '-q', '--depth', '1', s['url'], s['komit'])
        git('checkout', '-q', 'FETCH_HEAD')
    if git('rev-parse', 'HEAD') != s['komit']:
        raise ValueError(f"komit tidak sepadan: {s['ke']}")
    return s['ke']


def utama():
    d = json.loads((AKAR / 'alat/model/sumber.json').read_text('utf8'))
    kerja = [(ambil_git, s) for s in d['git']] + [(ambil_zip, s) for s in d['zip']] + [(ambil_deb, s) for s in d['deb']] + [(ambil_fail, s) for s in d['fail']]
    with concurrent.futures.ThreadPoolExecutor(8) as x:
        for nama in x.map(lambda k: k[0](k[1]), kerja):
            print('ok', nama)


if __name__ == '__main__':
    utama()
