"""Animasi semua watak. Semuanya dikira, bukan rakaman gerakan.

Nombor ditulis untuk badan lelaki dewasa. Badan wanita dan kanak-kanak memakai nisbah kaki, tubuh, lengan dan kepalanya
sendiri, tetapi raifel kekal saiz sebenar.

Setiap tulang mempunyai putaran mutlak D (berbanding bentuk asal). Kaki dan lengan diselesaikan dengan IK dua tulang.
Raifel tidak dilukis di sini, tetapi tangan sentiasa memegang garis raifel yang sama; `soket_raifel` ialah kedudukan picunya.
Depan ialah -Y, atas +Z, kiri watak +X.
"""
import math

import bpy
from mathutils import Matrix, Quaternion, Vector

FPS = 30
JARI = ('index', 'middle', 'ring', 'pinky')
PANGKAL_IBU = 0.4
V = Vector


def rx(a):
    return Matrix.Rotation(math.radians(a), 3, 'X')


def ry(a):
    return Matrix.Rotation(math.radians(a), 3, 'Y')


def rz(a):
    return Matrix.Rotation(math.radians(a), 3, 'Z')


def bingkai(u, n):
    """Matriks putaran dengan paksi pertama u dan paksi kedua sehampir mungkin dengan n."""
    u = u.normalized()
    n = (n - u * n.dot(u)).normalized()
    w = u.cross(n)
    return Matrix((u, n, w)).transposed()


def landai(x, a=0.0, b=1.0):
    t = min(max((x - a) / (b - a), 0), 1)
    return t * t * (3 - 2 * t)


# Badan rujukan (lelaki dewasa): pangkal tulang tempat titik-titik di bawah diukur.
RUJUK = {'spine_03': V((0, 0.034, 1.089)), 'head': V((0, -0.045, 1.504))}


class Rangka:
    def __init__(self, o, gaya=None):
        self.o = o
        self.asal = {b.name: b.head_local.copy() for b in o.data.bones}
        a = self.asal
        nisbah = lambda x, n: 1.0 if abs(x / n - 1) < 0.02 else x / n
        self.sk = nisbah(a['thigh_l'].z - a['foot_l'].z, 0.786)       # kaki
        self.st = nisbah(a['neck_01'].z - a['pelvis'].z, 0.528)       # tubuh
        self.sl = nisbah((a['lowerarm_l'] - a['upperarm_l']).length + (a['hand_l'] - a['lowerarm_l']).length, 0.4847)     # lengan
        self.sh = 1.0                                                 # kepala
        self.mata = V(MATA)
        self.jalan, self.lari, self.tempoh_lari = 1.35, 3.3, 0.7      # meter sesaat; tempoh satu kitaran lari
        self.tapak = 0.0                                              # tebal tapak kasut dalam rangka; orang berkaki ayam diturunkan sebanyak ini
        self.sempit = 1.0                                             # kain sarung: kaki lebih rapat
        self.raifel = self.soket = None
        for k, v in (gaya or {}).items():
            setattr(self, k, v)
        self.rehat = {b.name: b.matrix_local.to_3x3() for b in o.data.bones}
        self.induk = {b.name: b.parent.name if b.parent else None for b in o.data.bones}
        self.urutan = [b.name for b in o.data.bones]     # induk sentiasa sebelum anak
        for p in o.pose.bones:
            p.rotation_mode = 'QUATERNION'
        # paksi tangan: F ke arah jari, I ke arah jari telunjuk, N keluar dari tapak tangan
        self.tangan = {}
        for s in 'lr':
            h = self.asal['hand_' + s]
            F = (self.asal['middle_01_' + s] - h).normalized()
            I = self.asal['index_01_' + s] - self.asal['pinky_01_' + s]
            I = (I - F * I.dot(F)).normalized()
            N = F.cross(I) if s == 'l' else I.cross(F)
            self.tangan[s] = (F, I, N)
        self.D, self.P = {}, {}

    def mula(self, pinggul, putar):
        self.D = {'Root': Matrix.Identity(3), 'pelvis': putar}
        self.P = {'Root': self.asal['Root'].copy(), 'pelvis': pinggul - V((0, 0, self.tapak))}

    def letak(self, nama, D=None):
        """Kira kedudukan tulang daripada induknya; D = putaran mutlak (lalai: ikut induk)."""
        i = self.induk[nama]
        self.P[nama] = self.P[i] + self.D[i] @ (self.asal[nama] - self.asal[i])
        self.D[nama] = self.D[i].copy() if D is None else D
        return self.P[nama]

    def titik(self, tulang, p):
        """Titik pada badan rujukan yang melekat pada satu tulang, diskalakan kepada badan ini."""
        return self.P[tulang] + self.D[tulang] @ ((V(p) - RUJUK[tulang]) * (self.sh if tulang == 'head' else self.st))

    def dua_tulang(self, atas, bawah, hujung, sasaran, kutub):
        """IK: letak `hujung` di sasaran; siku atau lutut menghala ke kutub."""
        A, B, C = self.asal[atas], self.asal[bawah], self.asal[hujung]
        S = self.P[atas]
        l1, l2 = (B - A).length, (C - B).length
        t = sasaran - S
        d = min(max(t.length, abs(l1 - l2) + 0.01), (l1 + l2) * 0.998)
        t.normalize()
        k = (l1 * l1 + d * d - l2 * l2) / (2 * d)
        k2 = math.sqrt(max(l1 * l1 - k * k, 0))
        p = kutub - t * kutub.dot(t)
        p.normalize()
        E, H = S + t * k + p * k2, S + t * d
        u0, f0, u, f = B - A, C - B, E - S, H - E
        n0, n = u0.cross(f0), u.cross(f)
        if n.length < 1e-6:
            n = t.cross(p)
        self.D[atas] = bingkai(u, n) @ bingkai(u0, n0).transposed()
        self.P[bawah] = E
        self.D[bawah] = bingkai(f, n) @ bingkai(f0, n0).transposed()
        self.P[hujung] = H
        return H

    def pegang(self, s, pergelangan, F, I, kutub, lengkung, ibu, kembang=0, longgar=False):
        """Tangan di kedudukan tertentu dengan arah jari F dan arah telunjuk I. lengkung: darjah bagi setiap ruas jari,
        ibu: darjah (melintang tapak tangan, melentur), kembang: darjah telunjuk menjauhi jari lain."""
        F0, I0, N0 = self.tangan[s]
        Dt = bingkai(F, I) @ bingkai(F0, I0).transposed()
        up, lo, h = 'upperarm_' + s, 'lowerarm_' + s, 'hand_' + s
        lengan = (self.asal[lo] - self.asal[up]).length + (self.asal[h] - self.asal[lo]).length
        if not longgar and (pergelangan - self.P[up]).length > lengan * 0.985:
            raise ValueError(f'tangan {s} tidak sampai ke raifel: {(pergelangan - self.P[up]).length / lengan:.3f} panjang lengan')
        self.dua_tulang(up, lo, h, pergelangan, kutub)
        # agihkan separuh pusingan pergelangan ke lengan bawah supaya kulit tidak terpulas
        paksi = (self.P[h] - self.P[lo]).normalized()
        q = (Dt @ self.D[lo].transposed()).to_quaternion()
        pulas = 2 * math.atan2(V((q.x, q.y, q.z)).dot(paksi), q.w)
        pulas = (pulas + math.pi) % (2 * math.pi) - math.pi
        self.D[lo] = Matrix.Rotation(pulas * 0.55, 3, paksi) @ self.D[lo]
        self.D[h] = Dt
        paksi_jari = Dt @ F0.cross(N0)
        buka = Matrix.Rotation(math.radians(kembang) * (1 if s == 'l' else -1), 3, Dt @ N0)
        for j in JARI:
            jum, asas = 0, buka @ Dt if j == 'index' else Dt
            for k in range(3):
                jum += lengkung[j][k]
                self.letak(f'{j}_0{k + 1}_{s}', Matrix.Rotation(math.radians(jum), 3, paksi_jari) @ asas)
        a = Dt @ F0
        for k in range(3):      # pangkal ibu jari berpusing kurang daripada hujungnya, supaya kulit tidak menembusi tapak tangan
            w = Matrix.Rotation(math.radians(ibu[0]) * (PANGKAL_IBU if k == 0 else 1) * (1 if s == 'l' else -1), 3, a) @ Dt
            self.letak(f'thumb_0{k + 1}_{s}', Matrix.Rotation(math.radians(ibu[1] * (k + 0.5)), 3, paksi_jari) @ w)

    def kunci(self, f):
        """Tukar kepada putaran tempatan dan simpan bingkai kunci."""
        for n in self.urutan:
            if n not in self.D:
                self.letak(n)
        for n in self.urutan:
            i, R, p = self.induk[n], self.rehat[n], self.o.pose.bones[n]
            Di = self.D[i] if i else Matrix.Identity(3)
            q = (R.transposed() @ Di.transposed() @ self.D[n] @ R).to_quaternion()
            if n in self.lalu and self.lalu[n].dot(q) < 0:
                q.negate()
            self.lalu[n] = q
            p.rotation_quaternion = q
            p.keyframe_insert('rotation_quaternion', frame=f, group=n)
            if n == 'pelvis':
                beza = self.P[n] - self.P[i] - Di @ (self.asal[n] - self.asal[i])
                p.location = R.transposed() @ Di.transposed() @ beza
                p.keyframe_insert('location', frame=f, group=n)


# ---------- raifel ----------
GARIS = 0.045             # garis genggaman kayu di atas picu Lee-Enfield No. 4
PEMBIDIK = 0.0945         # garis bidik di atas picu
# Genggaman dalam bingkai raifel: x ke kanan, y ke muncung, z ke atas, asalan di picu. Sudut jari dipadankan dengan
# permukaan model raifel: setiap ruas dilentur sehingga kulitnya menyentuh kayu.
KANAN = dict(pergelangan=(0.045, -0.150, 0.066), F=(-0.12, 0.80, -0.58), I=(0.10, 0.58, 0.80), kembang=27, ibu=(75, 10),
             jari=dict(index=(-9, 9, 9), middle=(21, 72, 44), ring=(47, 53, 32), pinky=(37, 42, 25)))
KIRI = dict(pergelangan=(-0.060, -0.030, 0.026), F=(0.90, 0.42, 0.05), I=(-0.42, 1.0, 0.0), kembang=0, ibu=(-25, 0),
            jari=dict(index=(7, 26, 42), middle=(7, 69, 42), ring=(37, 42, 25), pinky=(31, 35, 21)))


def raifel(r, T, m, k=V((0, 0, 1)), siku_kanan=V((-0.75, 0.15, -0.65)), siku_kiri=V((0.25, 0.1, -1)), depan=0.30, tangan='rl'):
    """Letak kedua-dua tangan pada raifel. T: garis genggaman tepat di atas picu, m: arah muncung, k: arah atas raifel, depan: jarak tangan kiri."""
    m = m.normalized()
    k = (k - m * k.dot(m)).normalized()
    R = Matrix((m.cross(k), m, k)).transposed()
    picu = T - k * GARIS
    for s, g, siku in (('r', KANAN, siku_kanan), ('l', KIRI, siku_kiri)):
        if s not in tangan:
            continue
        F = V(g['F']).normalized()
        w = V(g['pergelangan']) + (V((0, depan * r.sl - (0.055 if r.sl < 1 else 0), 0)) if s == 'l' else V())     # lengan pendek memegang kayu lebih dekat
        r.pegang(s, picu + R @ w, R @ F, R @ V(g['I']), siku, g['jari'], g['ibu'], g['kembang'], longgar=tangan == 'r')
    r.raifel = (picu, m, k)
    r.soket = r.soket or _soket(r, picu, m, k)


def _soket(r, T, m, k):
    M = Matrix((m.cross(k), m, k)).transposed().to_4x4()
    M.translation = T
    tangan = Matrix.Translation(r.P['hand_r']) @ (r.D['hand_r'] @ r.rehat['hand_r']).to_4x4()
    return tangan.inverted() @ M


# ---------- kaki ----------
def kaki(r, s, x, y, tinggi=0.0, junam=0.0, hala=0.0, lutut=V((0, -1, 0)), jari=0.0):
    """Letak tapak kaki. y: kedudukan tumit-jari di lantai, junam: darjah jari ke bawah, hala: putaran keluar,
    jari: 0 = jari rata di lantai ketika tumit terangkat, 1 = jari lurus dengan tapak."""
    x, y, tinggi = x * r.sk * r.sempit, y * r.sk, tinggi * r.sk
    a, bola = r.asal['foot_' + s], r.asal['ball_' + s]
    pangsi = V((a.x, bola.y - 0.012 * r.sk, r.tapak)) if junam > 0 else V((a.x, a.y + 0.045 * r.sk, r.tapak))
    Dk = rz(hala) @ rx(junam)
    buku = V((x, y, tinggi)) + rz(hala) @ (V((0, pangsi.y - a.y, 0)) + rx(junam) @ (a - pangsi))
    r.letak('thigh_' + s)
    r.dua_tulang('thigh_' + s, 'calf_' + s, 'foot_' + s, buku, rz(hala * 0.8) @ lutut)
    r.D['foot_' + s] = Dk
    r.letak('ball_' + s, rz(hala) @ rx(junam if junam < 0 else junam * jari))


def badan(r, tulang, leher, kepala, bahu=(0, 0)):
    """tulang: tiga putaran mutlak spine; leher dan kepala: putaran mutlak; bahu: darjah angkat ke depan (kiri, kanan)."""
    for n, D in zip(('spine_01', 'spine_02', 'spine_03'), tulang):
        r.letak(n, D)
    r.letak('neck_01', leher)
    r.letak('head', kepala)
    for s, a, t in (('l', bahu[0], -1), ('r', bahu[1], 1)):
        r.letak('clavicle_' + s, rz(a * t) @ r.D['spine_03'])
        r.letak('upperarm_' + s)


MATA = (-0.032, -0.118, 1.545)     # mata kanan pada bentuk asal


# ---------- klip ----------
def diri(r, t):
    """Berjaga: raifel rendah merentang badan, nafas perlahan dan berat badan beralih sedikit."""
    n, g = math.sin(2 * math.pi * t / 2), math.sin(2 * math.pi * t / 4)
    r.mula(r.asal['pelvis'] + r.sk * V((0.012 * g, 0.004, -0.018 + 0.002 * n)), rz(-6) @ ry(0.8 * g))
    badan(r, [rz(-7) @ rx(1), rz(-8) @ rx(2 - 0.5 * n), rz(-9) @ rx(3 - 1.0 * n)], rz(-2 + 3 * g) @ rx(5), rz(4 * g) @ rx(4 + 0.6 * n), (4, 6))
    kaki(r, 'l', 0.155, -0.085, hala=8)
    kaki(r, 'r', -0.165, 0.055, hala=-22)
    T = r.titik('spine_03', (-0.150, -0.195, 1.085)) + V((0, 0, 0.003 * n))
    raifel(r, T, rz(1.2 * g) @ V((0.68, -0.58, -0.40)), V((0.1, -0.35, 1)), siku_kanan=V((-0.7, 0.7, -0.4)), depan=0.30)


def _bidik(r, n, g, T_naik=0.0):
    """Bahagian atas badan ketika membidik: popor di bahu, pipi pada kayu, mata kanan di garis bidik."""
    badan(r, [rz(-23) @ rx(3), rz(-32) @ rx(6) @ ry(-1), rz(-41) @ rx(8 - 0.5 * n) @ ry(-3)],
          rz(-13) @ rx(15) @ ry(-19), rz(-4) @ rx(9) @ ry(-23), (24, 10))
    mata = r.titik('head', r.mata) if r.sh == 1 else r.P['head'] + r.D['head'] @ (r.mata - r.asal['head'])
    poket = r.titik('spine_03', (-0.108, -0.108, 1.335))
    T = V((mata.x - 0.004, poket.y - 0.325, mata.z - (PEMBIDIK - GARIS) + T_naik))
    raifel(r, T + V((0.0010 * g, 0, 0.0016 * n)), V((0.004 * g, -1, 0.004 * n)), siku_kanan=V((-0.9, 0.05, -0.42)), siku_kiri=V((0.30, 0.0, -1)), depan=0.28)
    return mata, poket


def diri_bidik(r, t):
    n, g = math.sin(2 * math.pi * t / 2), math.sin(2 * math.pi * t / 4)
    r.mula(r.asal['pelvis'] + r.sk * V((0.010 + 0.003 * g, -0.015, -0.040)), rz(-14) @ rx(2))
    _bidik(r, n, g)
    kaki(r, 'l', 0.120, -0.190, hala=6)
    kaki(r, 'r', -0.165, 0.150, hala=-38)


TEBAL_LUTUT = 0.058


def lutut_rata(r):
    """Tinggi pangkal paha apabila paha hampir tegak dan lutut di tanah."""
    return (r.asal['calf_l'] - r.asal['thigh_l']).length * 0.985 + TEBAL_LUTUT * r.sk


def melutut(r, s, x, hala=0.0):
    """Lutut di tanah di bawah atau di hadapan pinggul, tulang kering rata ke belakang, kaki terlunjur."""
    d = 1 if s == 'l' else -1
    h = r.letak('thigh_' + s)
    l1, l2 = (r.asal['calf_' + s] - r.asal['thigh_' + s]).length, (r.asal['foot_' + s] - r.asal['calf_' + s]).length
    z = TEBAL_LUTUT * r.sk
    k = V((h.x * 0.4 + x * 0.6, 0, z))
    k.y = h.y - math.sqrt(max(l1 ** 2 - (h.z - z) ** 2 - (h.x - k.x) ** 2, 0))
    a = k + V((-0.10 * d * r.sk, 1, 0)).normalized() * l2
    a.z = z - 0.004 * r.sk
    r.dua_tulang('thigh_' + s, 'calf_' + s, 'foot_' + s, a, k - (h + a) / 2)
    r.D['foot_' + s] = rz(-8 * d) @ rx(158)
    r.letak('ball_' + s)


def tunduk_bidik(r, t):
    """Lutut kanan di tanah, kaki kiri tapak rata di hadapan. Dalam kain sarung: kedua-dua lutut rapat di tanah."""
    n, g = math.sin(2 * math.pi * t / 2), math.sin(2 * math.pi * t / 4)
    if r.sempit < 1:
        r.mula(V((0.002 * g, 0.030, r.tapak + lutut_rata(r) + (r.asal['pelvis'].z - r.asal['thigh_l'].z))), rz(-10) @ rx(3))
        _bidik(r, n, g)
        for s, d in (('l', 1), ('r', -1)):
            melutut(r, s, 0.075 * d)
        return
    r.mula(r.sk * V((0.0 + 0.002 * g, 0.030, 0.447)), rz(-14) @ rx(2))
    _bidik(r, n, g)
    kaki(r, 'l', 0.130, -0.330, hala=8, lutut=V((0.12, -1, 0.6)))
    # kaki kanan: lutut di tanah, tulang kering ke belakang, bertumpu pada jari
    h = r.letak('thigh_r')
    l1 = (r.asal['calf_r'] - r.asal['thigh_r']).length
    z = 0.062 * r.sk
    mendatar = math.sqrt(max(l1 ** 2 - (h.z - z) ** 2, 0))
    arah = (rz(-10) @ V((-0.25, -1, 0))).normalized()
    lutut = V((h.x, h.y, z)) + arah * mendatar
    l2 = (r.asal['foot_r'] - r.asal['calf_r']).length
    buku = lutut + (V((-0.10, 1, 0)).normalized() * math.sqrt(l2 ** 2 - (0.108 * r.sk) ** 2)) + V((0, 0, 0.108 * r.sk))
    r.dua_tulang('thigh_r', 'calf_r', 'foot_r', buku, arah + V((0, 0, -0.8)))
    r.D['foot_r'] = rz(6) @ rx(72)
    r.letak('ball_r', rz(6) @ rx(8))


def _langkah(r, p, laju, tempoh, pijak, angkat, tolak, tumit, lebar):
    """Kedudukan kedua-dua kaki bagi satu kitaran. p: 0..1; kaki kiri mendarat pada p = 0."""
    panjang = laju * tempoh * pijak / r.sk      # kaki() mendarab semula dengan nisbah kaki
    for s, x, q in (('l', lebar, p % 1), ('r', -lebar, (p + 0.5) % 1)):
        if q < pijak:
            k = q / pijak
            y = -panjang * 0.52 + panjang * k
            junam = -tumit * (1 - landai(k, 0, 0.18)) + tolak * landai(k, 0.58, 1.0)
            kaki(r, s, x, y, 0.0, junam, hala=5 if s == 'l' else -5)
        else:
            k = (q - pijak) / (1 - pijak)
            e = landai(k)
            y = panjang * 0.48 - panjang * e
            junam = tolak * (1 - landai(k, 0.0, 0.55)) - tumit * landai(k, 0.55, 1.0)
            kaki(r, s, x, y, angkat * math.sin(math.pi * min(k * 1.12, 1)) ** 1.2, junam, hala=5 if s == 'l' else -5, jari=landai(k, 0.05, 0.35))


def _merentang(r, ayun, naik):
    """Raifel dibawa merentang dada, muncung ke atas sebelah kiri."""
    T = r.titik('spine_03', (-0.140, -0.215, 1.095)) + V((0, 0, naik))
    m = r.D['spine_03'] @ V((0.66, -0.30, 0.66))
    raifel(r, T, rz(ayun) @ m, r.D['spine_03'] @ V((-0.5, -0.55, 0.66)), siku_kanan=V((-0.8, 0.6, -0.4)), siku_kiri=V((0.75, 0.2, -0.75)), depan=0.30)


def jalan(r, t):
    p, w = t / 1.0, 2 * math.pi * t
    r.mula(r.asal['pelvis'] + r.sk * V((0.016 * math.sin(w - 0.4), 0.0, -0.032 - 0.014 * math.cos(2 * w - 0.5))), rz(-6 * math.cos(w)) @ rx(3) @ ry(-2.2 * math.sin(w)))
    a = 5 * math.cos(w)
    badan(r, [rz(-1 * math.cos(w)) @ rx(4), rz(a * 0.6) @ rx(4), rz(a) @ rx(4.5)], rz(a * 0.5) @ rx(4), rx(2 + 0.8 * math.cos(2 * w)), (6, 8))
    _langkah(r, p, r.jalan, 1.0, 0.60, 0.075, 34, 17, 0.095)
    _merentang(r, 1.6 * math.sin(w), 0.007 * math.cos(2 * w))


def lari(r, t):
    p, w = t / r.tempoh_lari, 2 * math.pi * t / r.tempoh_lari
    r.mula(r.asal['pelvis'] + r.sk * V((0.012 * math.sin(w - 0.5), -0.02, -0.058 - 0.036 * math.cos(2 * w - 1.9))), rz(-9 * math.cos(w)) @ rx(9) @ ry(-2.5 * math.sin(w)))
    a = 9 * math.cos(w)
    badan(r, [rz(-2 * math.cos(w)) @ rx(12), rz(a * 0.6) @ rx(14), rz(a) @ rx(15)], rz(a * 0.4) @ rx(9), rx(4 + 1.2 * math.cos(2 * w)), (8, 10))
    _langkah(r, p, r.lari, r.tempoh_lari, 0.36, 0.20, 44, 6, 0.075)
    _merentang(r, 3.5 * math.sin(w), 0.014 * math.cos(2 * w - 1.2))


# ---------- tangan kosong ----------
SANTAI = dict(index=(14, 20, 12), middle=(20, 26, 16), ring=(24, 30, 18), pinky=(26, 32, 18))
RATA = dict(index=(4, 8, 5), middle=(6, 10, 6), ring=(8, 12, 8), pinky=(10, 14, 8))


def tangan(r, s, pergelangan, F, I, siku, jari=SANTAI, ibu=(12, 8)):
    """Tangan tanpa senjata: F arah jari, I arah telunjuk, siku arah siku."""
    r.pegang(s, pergelangan, V(F).normalized(), V(I).normalized(), V(siku), jari, ibu, longgar=True)


def diri_kosong(r, t):
    """Berdiri dengan tangan di sisi, berat badan beralih sedikit."""
    n, g = math.sin(2 * math.pi * t / 2), math.sin(2 * math.pi * t / 4)
    r.mula(r.asal['pelvis'] + r.sk * V((0.012 * g, 0.0, -0.012 + 0.0015 * n)), ry(0.8 * g))
    badan(r, [rx(2), rx(3 - 0.5 * n), rx(4 - 1.0 * n)], rz(3 * g) @ rx(6), rz(6 * g) @ rx(4 + 0.6 * n))
    kaki(r, 'l', 0.105, -0.045, hala=9)
    kaki(r, 'r', -0.110, 0.030, hala=-12)
    for s, d in (('l', 1), ('r', -1)):
        w = r.P['upperarm_' + s] + r.sl * V((0.075 * d, -0.055 + 0.004 * n, -0.462))
        tangan(r, s, w, (-0.10 * d, -0.16, -1), (-0.10 * d, -1, 0.10), (0.35 * d, 1, 0))


def lari_kosong(r, t):
    """Lari menyelamatkan diri: badan condong, lengan mengayun rapat di sisi."""
    p, w = t / r.tempoh_lari, 2 * math.pi * t / r.tempoh_lari
    r.mula(r.asal['pelvis'] + r.sk * V((0.010 * math.sin(w - 0.5), -0.02, -0.050 - 0.030 * math.cos(2 * w - 1.9))), rz(-7 * math.cos(w)) @ rx(8) @ ry(-2 * math.sin(w)))
    a = 8 * math.cos(w)
    badan(r, [rz(-2 * math.cos(w)) @ rx(11), rz(a * 0.6) @ rx(13), rz(a) @ rx(15)], rz(a * 0.3) @ rx(11), rx(7 + 1.2 * math.cos(2 * w)))
    _langkah(r, p, r.lari, r.tempoh_lari, 0.38, 0.17, 42, 6, 0.070)
    for s, d, ayun in (('l', 1, math.cos(w - 0.25)), ('r', -1, -math.cos(w - 0.25))):      # lengan kiri ke belakang apabila kaki kiri di hadapan
        w_ = r.P['upperarm_' + s] + r.D['spine_03'] @ (r.sl * V((d * (0.050 - 0.035 * (0.5 - 0.5 * ayun)), -0.130 + 0.150 * ayun, -0.270 + 0.035 * ayun)))
        tangan(r, s, w_, (-0.32 * d, -1, 0.30 - 0.45 * ayun), (-0.25 * d, 0.25, 1), (0.35 * d, 1, -0.55), jari=dict(index=(35, 50, 30), middle=(40, 55, 32), ring=(44, 58, 34), pinky=(46, 60, 34)))


def cangkung_kosong(r, t):
    """Berlindung: mencangkung rendah, kepala tunduk, kedua-dua tangan melindungi kepala."""
    n, g = math.sin(2 * math.pi * t / 2), math.sin(2 * math.pi * t / 4)
    if r.sempit < 1:         # dalam kain sarung: duduk di atas tumit dengan lutut rapat, badan dilipat ke hadapan
        r.mula(r.sk * V((0.004 * g, 0.100, 0.262)), rx(30))
        badan(r, [rx(46), rx(56 - 0.4 * n), rx(64 - 0.8 * n)], rx(70), rx(64 + 0.8 * n))
        for s, d in (('l', 1), ('r', -1)):
            melutut(r, s, 0.070 * d)
    else:
        r.mula(r.sk * V((0.004 * g, 0.115, 0.268)), rx(24))
        badan(r, [rx(40), rx(50 - 0.4 * n), rx(58 - 0.8 * n)], rx(66), rx(62 + 0.8 * n))
        _tapak_cangkung(r)
    for s, d in (('l', 1), ('r', -1)):
        w_ = r.P['head'] + r.D['head'] @ (r.sh * V((d * 0.072, -0.003, 0.098)))
        tangan(r, s, w_, r.D['head'] @ V((-0.62 * d, 0.55, 0.42)), r.D['head'] @ V((-0.30 * d, -0.75, 0.55)), (d * 0.75, -0.8, -0.35), jari=RATA)


def _tapak_cangkung(r):
    kaki(r, 'l', 0.085, -0.030, junam=16, hala=9, lutut=V((0.16, -1, 0.55)))
    kaki(r, 'r', -0.085, 0.005, junam=20, hala=-9, lutut=V((-0.16, -1, 0.55)))


# ---------- jatuh ----------
def luncur(t, *kunci):
    """Laluan licin melalui kunci (masa, nilai): kubik monoton, berhenti di kedua-dua hujung. Nilai: nombor, vektor atau kuaternion."""
    if t <= kunci[0][0]:
        return kunci[0][1]
    if t >= kunci[-1][0]:
        return kunci[-1][1]
    i = max(j for j in range(len(kunci) - 1) if kunci[j][0] <= t)
    nilai = lambda j: [kunci[j][1]] if isinstance(kunci[j][1], (int, float)) else list(kunci[j][1])
    keluar = []
    for e in range(len(nilai(0))):
        d = [(nilai(j + 1)[e] - nilai(j)[e]) / (kunci[j + 1][0] - kunci[j][0]) for j in range(len(kunci) - 1)]
        cerun = lambda j: 0 if j in (0, len(d)) or d[j - 1] * d[j] <= 0 else 2 * d[j - 1] * d[j] / (d[j - 1] + d[j])
        h = kunci[i + 1][0] - kunci[i][0]
        u = (t - kunci[i][0]) / h
        a, b = nilai(i)[e], nilai(i + 1)[e]
        keluar.append((2 * u ** 3 - 3 * u ** 2 + 1) * a + (u ** 3 - 2 * u ** 2 + u) * h * cerun(i) + (3 * u ** 2 - 2 * u ** 3) * b + (u ** 3 - u ** 2) * h * cerun(i + 1))
    return keluar[0] if len(keluar) == 1 else type(kunci[0][1])(keluar)


def pusing(t, *kunci):
    q = [(kunci[0][0], kunci[0][1].to_quaternion())]
    for m, D in kunci[1:]:
        b = D.to_quaternion()
        if q[-1][1].dot(b) < 0:
            b.negate()
        q.append((m, b))
    return luncur(t, *q).normalized().to_matrix()


def _mula_jatuh(r):
    """Kedudukan permulaan setiap jatuh ialah gaya membidik."""
    if not getattr(r, 'awal', None):
        diri_bidik(r, 0)
        r.awal = ({k: v.copy() for k, v in r.P.items()}, {k: v.copy() for k, v in r.D.items()}, r.raifel)
        r.D, r.P = {}, {}
    return r.awal


def _jatuh(r, t, pinggul, putar, tulang, leher, kepala, kaki_, senjata, kiri, siku=((-0.8, 0.3, -0.3), (0.8, 0.3, -0.3))):
    """Setiap laluan ialah senarai (masa, nilai) selepas kunci pertama, yang diambil daripada gaya membidik.
    tulang: putaran spine_01..03; kaki_: {sisi: (buku lali, putaran tapak, arah lutut)}; senjata: (picu, putaran raifel); kiri: (pergelangan, putaran tangan)."""
    P, D, (T, m, k) = _mula_jatuh(r)
    r.mula(luncur(t, (0, P['pelvis']), *pinggul), pusing(t, (0, D['pelvis']), *putar))
    badan(r, [pusing(t, (0, D[n]), *[(a, b[i]) for a, b in tulang]) for i, n in enumerate(('spine_01', 'spine_02', 'spine_03'))],
          pusing(t, (0, D['neck_01']), *leher), pusing(t, (0, D['head']), *kepala), (24 * (1 - landai(t, 0, 0.3)), 10 * (1 - landai(t, 0, 0.3))))
    for s, (buku, tapak, lutut) in kaki_.items():
        r.letak('thigh_' + s)
        r.dua_tulang('thigh_' + s, 'calf_' + s, 'foot_' + s, luncur(t, (0, P['foot_' + s]), *buku), luncur(t, (0, V((0, -1, 0))), *lutut))
        r.D['foot_' + s] = pusing(t, (0, D['foot_' + s]), *tapak)
        r.letak('ball_' + s)
    R = pusing(t, (0, Matrix((m.cross(k), m, k)).transposed()), *senjata[1])
    T = luncur(t, (0, T), *senjata[0])
    kendur = landai(t, 0.05, 0.35)
    raifel(r, T + R @ V((0, 0, GARIS)), R @ V((0, 1, 0)), R @ V((0, 0, 1)), siku_kanan=luncur(t, (0, V((-0.9, 0.05, -0.42))), (0.6, V(siku[0]))), tangan='r')
    F0, I0, _ = r.tangan['l']
    Dl = pusing(t, (0, D['hand_l']), *kiri[1])
    jari = {j: tuple(a + (b - a) * kendur for a, b in zip(KIRI['jari'][j], SANTAI[j])) for j in JARI}
    r.pegang('l', luncur(t, (0, P['hand_l']), *kiri[0]), Dl @ F0, Dl @ I0, luncur(t, (0, V((0.30, 0.0, -1))), (0.6, V(siku[1]))), jari, (-25 + 37 * kendur, 8 * kendur), longgar=True)


def arah_tangan(r, s, F, I):
    F0, I0, _ = r.tangan[s]
    return bingkai(V(F), V(I)) @ bingkai(F0, I0).transposed()


def arah_raifel(m, k):
    m, k = V(m).normalized(), V(k)
    k = (k - m * k.dot(m)).normalized()
    return Matrix((m.cross(k), m, k)).transposed()


def jatuh_belakang(r, t):
    """Lutut hilang tenaga, punggung ke tanah, kemudian belakang; muka berpaling ke kanan."""
    _jatuh(r, t,
           [(0.20, V((0.0, 0.05, 0.80))), (0.50, V((-0.01, 0.25, 0.46))), (0.72, V((-0.02, 0.40, 0.155))), (0.92, V((-0.02, 0.44, 0.118))), (1.04, V((-0.02, 0.445, 0.115)))],
           [(0.20, rz(-8) @ rx(-5)), (0.50, rx(-22)), (0.72, rx(-55)), (0.92, rx(-84)), (1.04, rx(-86))],
           [(0.20, (rz(-10) @ rx(-7), rz(-14) @ rx(-10), rz(-18) @ rx(-13))), (0.50, (rx(-22), rx(-20), rz(-4) @ rx(-18))), (0.72, (rx(-52), rx(-50), rx(-47))), (0.92, (rx(-84), rx(-85), rx(-86))), (1.04, (rx(-86), rx(-88), rx(-89)))],
           [(0.20, rz(-8) @ rx(2)), (0.50, rx(-4)), (0.72, rx(-30)), (0.92, rz(-10) @ rx(-100)), (1.04, rz(-14) @ rx(-112))],
           [(0.20, rx(12)), (0.50, rx(6)), (0.72, rx(-24)), (0.92, rx(-90) @ rz(-42)), (1.04, rx(-101) @ rz(-61))],
           {'l': ([(0.42, V((0.125, -0.19, 0.092))), (0.75, V((0.15, -0.30, 0.104))), (1.04, V((0.17, -0.345, 0.102)))], [(0.42, rz(6)), (0.75, rz(14) @ rx(-22)), (1.04, rz(34) @ rx(-48))], [(0.42, V((0.10, -1, 0.3))), (1.04, V((0.4, -0.2, 1)))]),
            'r': ([(0.42, V((-0.20, 0.13, 0.092))), (0.75, V((-0.24, 0.02, 0.092))), (0.92, V((-0.27, -0.11, 0.108))), (1.04, V((-0.27, -0.13, 0.106)))], [(0.42, rz(-34)), (0.75, rz(-40)), (1.04, rz(-52) @ ry(-52))], [(0.42, V((-0.25, -1, 0.5))), (0.75, V((-0.6, -0.5, 1))), (1.04, V((-1, -0.1, 0.10)))])},
           ([(0.25, V((-0.20, -0.30, 1.05))), (0.55, V((-0.42, 0.02, 0.62))), (0.80, V((-0.50, 0.34, 0.16))), (0.95, V((-0.52, 0.42, 0.040))), (1.04, V((-0.52, 0.425, 0.034)))],
            [(0.25, arah_raifel((0.15, -1, 0.35), (0.2, 0, 1))), (0.55, arah_raifel((-0.10, -1, 0.30), (0.5, 0, 1))), (0.80, arah_raifel((-0.20, -1, 0.10), (1, 0, 0.6))), (0.95, arah_raifel((-0.22, -1, 0.0), (1, 0, 0.12))), (1.04, arah_raifel((-0.22, -1, -0.005), (1, 0, 0.10)))]),
           ([(0.20, V((0.18, -0.50, 1.20))), (0.50, V((0.42, -0.10, 0.86))), (0.75, V((0.56, 0.38, 0.38))), (0.95, V((0.58, 0.64, 0.060))), (1.04, V((0.58, 0.66, 0.045)))],
            [(0.25, arah_tangan(r, 'l', (0.4, -1, 0.1), (-0.6, 0, 1))), (0.60, arah_tangan(r, 'l', (0.8, -0.5, 0.2), (0, -0.4, 1))), (0.95, arah_tangan(r, 'l', (1, -0.35, -0.05), (0.35, 1, 0.1))), (1.04, arah_tangan(r, 'l', (1, -0.38, -0.08), (0.38, 1, 0.05)))]),
           siku=((-0.9, 0.4, -0.1), (0.5, 0.8, -0.2)))


def jatuh_depan(r, t):
    """Jatuh ke lutut, kemudian ke hadapan; muka ke tanah, berpaling ke kiri."""
    _jatuh(r, t,
           [(0.18, V((0.0, 0.0, 0.79))), (0.45, V((0.0, -0.07, 0.465))), (0.66, V((0.0, -0.33, 0.420))), (0.82, V((0.0, -0.52, 0.270))), (0.92, V((0.0, -0.55, 0.165))), (1.04, V((0.0, -0.55, 0.158)))],
           [(0.18, rz(-10) @ rx(8)), (0.45, rx(6)), (0.68, rx(34)), (0.90, rx(82)), (1.04, rx(86))],
           [(0.18, (rz(-14) @ rx(14), rz(-18) @ rx(19), rz(-22) @ rx(24))), (0.45, (rx(14), rx(20), rz(-6) @ rx(26))), (0.68, (rx(45), rx(52), rx(58))), (0.90, (rx(84), rx(85), rx(86))), (1.04, (rx(87), rx(89), rx(90)))],
           [(0.18, rx(26)), (0.45, rx(34)), (0.68, rx(60)), (0.90, rx(84) @ rz(14)), (1.04, rx(88) @ rz(22))],
           [(0.18, rx(30)), (0.45, rx(40)), (0.68, rx(54)), (0.90, rx(82) @ rz(40)), (1.04, rx(88) @ rz(58))],
           {'l': ([(0.20, V((0.125, -0.17, 0.118))), (0.32, V((0.128, -0.02, 0.200))), (0.45, V((0.13, 0.16, 0.215))), (0.68, V((0.14, 0.21, 0.170))), (0.86, V((0.16, 0.235, 0.135))), (1.04, V((0.17, 0.24, 0.112)))], [(0.20, rz(6) @ rx(10)), (0.45, rz(4) @ rx(76)), (0.68, rz(4) @ rx(100)), (1.04, rz(-14) @ rx(142))], [(0.45, V((0.10, -1, -0.6))), (1.04, V((0.25, -0.2, -1)))]),
            'r': ([(0.20, V((-0.18, 0.17, 0.152))), (0.32, V((-0.16, 0.20, 0.200))), (0.45, V((-0.15, 0.20, 0.215))), (0.68, V((-0.16, 0.21, 0.172))), (0.86, V((-0.20, 0.225, 0.135))), (1.04, V((-0.22, 0.23, 0.112)))], [(0.20, rz(-22) @ rx(22)), (0.45, rz(-6) @ rx(78)), (0.68, rz(-6) @ rx(102)), (1.04, rz(18) @ rx(142))], [(0.45, V((-0.12, -1, -0.6))), (1.04, V((-0.4, -0.2, -1)))])},
           ([(0.25, V((-0.18, -0.42, 0.98))), (0.50, V((-0.24, -0.58, 0.62))), (0.72, V((-0.34, -1.02, 0.27))), (0.90, V((-0.40, -1.22, 0.042))), (1.04, V((-0.40, -1.235, 0.036)))],
            [(0.25, arah_raifel((0.20, -1, -0.15), (0.1, 0, 1))), (0.50, arah_raifel((0.28, -1, -0.22), (0.5, 0, 1))), (0.72, arah_raifel((0.30, -1, -0.12), (1, 0, 0.6))), (0.90, arah_raifel((0.30, -1, 0), (1, 0.3, 0.12))), (1.04, arah_raifel((0.30, -1, -0.005), (1, 0.3, 0.10)))]),
           ([(0.20, V((0.18, -0.52, 1.05))), (0.50, V((0.26, -0.55, 0.62))), (0.70, V((0.34, -0.98, 0.26))), (0.88, V((0.38, -1.18, 0.080))), (1.04, V((0.38, -1.20, 0.062)))],
            [(0.25, arah_tangan(r, 'l', (0.1, -1, -0.3), (-1, 0, 0.3))), (0.55, arah_tangan(r, 'l', (0.05, -1, 0.1), (-1, -0.1, 0))), (0.90, arah_tangan(r, 'l', (-0.15, -1, 0.02), (-1, 0.15, 0))), (1.04, arah_tangan(r, 'l', (-0.15, -1, 0.02), (-1, 0.15, 0)))]),
           siku=((-1, 0.5, 0.25), (1, 0.5, 0.20)))


def jatuh_sisi(r, t):
    """Lutut kiri lipat dahulu; rebah ke sisi kiri dan sedikit ke hadapan, muka ke tanah."""
    akhir = lambda a: rx(24) @ ry(a)
    _jatuh(r, t,
           [(0.20, V((0.06, 0.0, 0.79))), (0.48, V((0.17, 0.02, 0.50))), (0.72, V((0.32, 0.03, 0.225))), (0.90, V((0.38, 0.03, 0.195))), (1.04, V((0.385, 0.03, 0.188)))],
           [(0.20, rz(-8) @ ry(6)), (0.48, rz(-6) @ ry(24) @ rx(6)), (0.72, rx(12) @ ry(58)), (0.90, akhir(82)), (1.04, akhir(84))],
           [(0.20, (rz(-12) @ ry(9), rz(-16) @ ry(13) @ rx(4), rz(-20) @ ry(17) @ rx(6))), (0.48, (ry(26) @ rx(8), ry(27) @ rx(12), ry(28) @ rx(15))), (0.72, (rx(12) @ ry(56), rx(14) @ ry(55), rx(16) @ ry(56))), (0.90, (akhir(80), rx(26) @ ry(79), rx(28) @ ry(80))), (1.04, (akhir(82), rx(26) @ ry(82), rx(29) @ ry(84)))],
           [(0.20, ry(10) @ rx(14)), (0.48, ry(20) @ rx(20)), (0.72, rx(16) @ ry(44)), (0.90, rx(30) @ ry(98)), (1.04, rx(33) @ ry(110))],
           [(0.20, ry(6) @ rx(18)), (0.48, ry(12) @ rx(24)), (0.72, rx(20) @ ry(38)), (0.90, rx(38) @ ry(102)), (1.04, rx(44) @ ry(116))],
           {'l': ([(0.30, V((0.13, -0.185, 0.092))), (0.60, V((0.06, -0.12, 0.122))), (0.90, V((-0.20, -0.16, 0.112))), (1.04, V((-0.22, -0.165, 0.105)))], [(0.30, rz(8)), (0.60, rz(10) @ ry(30)), (0.90, rx(24) @ ry(84)), (1.04, rx(24) @ ry(86))], [(0.30, V((0.15, -1, 0.2))), (0.60, V((0.5, -1, 0.1))), (1.04, V((0.25, -1, 0.05)))]),
            'r': ([(0.30, V((-0.19, 0.14, 0.092))), (0.60, V((-0.21, 0.10, 0.108))), (0.90, V((-0.34, 0.06, 0.190))), (1.04, V((-0.36, 0.06, 0.165)))], [(0.30, rz(-34)), (0.60, rz(-30) @ ry(20)), (0.90, rx(40) @ ry(74)), (1.04, rx(46) @ ry(78))], [(0.30, V((-0.2, -1, 0.3))), (0.60, V((0, -1, 0.6))), (1.04, V((0.2, -1, 0.1)))])},
           ([(0.25, V((-0.10, -0.40, 1.02))), (0.50, V((0.08, -0.48, 0.66))), (0.74, V((0.42, -0.48, 0.24))), (0.92, V((0.62, -0.46, 0.040))), (1.04, V((0.63, -0.46, 0.034)))],
            [(0.25, arah_raifel((0.25, -1, -0.05), (0.2, 0, 1))), (0.50, arah_raifel((0.40, -1, -0.15), (0.6, 0, 1))), (0.74, arah_raifel((0.45, -1, -0.12), (1, 0.4, 0.5))), (0.92, arah_raifel((0.35, -1, 0), (1, 0.35, 0.12))), (1.04, arah_raifel((0.35, -1, -0.005), (1, 0.35, 0.10)))]),
           ([(0.20, V((0.22, -0.50, 1.10))), (0.48, V((0.50, -0.34, 0.62))), (0.72, V((0.86, -0.30, 0.18))), (0.90, V((1.00, -0.34, 0.085))), (1.04, V((1.02, -0.34, 0.068)))],
            [(0.25, arah_tangan(r, 'l', (0.4, -1, -0.2), (-1, 0, 0.3))), (0.55, arah_tangan(r, 'l', (0.8, -0.7, -0.1), (-0.5, -1, 0.1))), (0.90, arah_tangan(r, 'l', (0.8, -0.6, -0.02), (-0.6, -0.8, 0))), (1.04, arah_tangan(r, 'l', (0.8, -0.6, -0.06), (-0.6, -0.8, 0)))]),
           siku=((0.1, -0.4, 1), (0.1, -1, 0.25)))


# ---------- meniarap ----------
BREN = V((-0.058, -0.855, 0.236))          # picu Bren apabila kaki penyangganya berdiri di tanah, berbanding pinggul


def _tiarap(r, T, tulang, leher, kepala, kaki_, naik=0.0):
    """Meniarap di belakang Bren: siku kanan di tanah, tangan kiri di bawah buntut. Klip ini dibuat untuk Bren, bukan raifel.
    kaki_: {sisi: (buku lali, arah lutut, putaran tapak)}"""
    r.mula(V((0.045, 0.0, 0.128 + naik)), rz(-5) @ rx(82))
    badan(r, tulang, leher, kepala, (10, 16))
    for s, (buku, lutut, tapak) in kaki_.items():
        r.letak('thigh_' + s)
        r.dua_tulang('thigh_' + s, 'calf_' + s, 'foot_' + s, V(buku), V(lutut))
        r.D['foot_' + s] = tapak
        r.letak('ball_' + s)
    raifel(r, T + V((0, 0, GARIS)), V((0, -1, 0)), siku_kanan=V((-0.45, 0.10, -1)), tangan='r')
    tangan(r, 'l', T + V((0.055, 0.215, 0.006)), (-0.88, -0.45, 0.02), (0.42, -0.90, 0.10), (0.85, -0.25, -0.65), jari=dict(index=(18, 48, 30), middle=(20, 52, 32), ring=(22, 54, 34), pinky=(24, 56, 34)), ibu=(-20, 6))


def tiarap_bren(r, t):
    n, g = math.sin(2 * math.pi * t / 2), math.sin(2 * math.pi * t / 4)
    _tiarap(r, BREN, [rz(-5) @ rx(79), rz(-4) @ rx(73 - 0.3 * n), rz(-3) @ rx(66 - 0.5 * n)], rx(46), rz(1.5 * g) @ ry(-4) @ rx(12), {
        'l': (V((0.265, 0.803, 0.058)), V((0.8, 0.0, -0.45)), rz(38) @ rx(158)),
        'r': (V((-0.225, 0.818, 0.058)), V((-0.8, 0.0, -0.45)), rz(-38) @ rx(158))})


def rangkak_bren(r, t):
    """Merangkak ke hadapan dengan perut di tanah sambil menolak Bren: lutut bergilir ke sisi."""
    w = 2 * math.pi * t / 1.2
    kaki_ = {}
    for s, d, u in (('l', 1, 0.5 - 0.5 * math.cos(w)), ('r', -1, 0.5 + 0.5 * math.cos(w))):
        kaki_[s] = (V((d * (0.20 + 0.13 * u), 0.80 - 0.30 * u, 0.060 + 0.012 * u)), V((d, -0.2 * u, -0.40 + 0.46 * u)), rz(d * (30 + 30 * u)) @ rx(158))
    goyang = 5 * math.cos(w)
    _tiarap(r, BREN + V((0, 0.030 * math.sin(w), 0.010)), [ry(goyang) @ rx(80), ry(goyang * 0.6) @ rx(76), ry(-goyang * 0.3) @ rx(70)], rx(54), rz(-goyang * 0.5) @ rx(16), kaki_, 0.012)


# ---------- sampan ----------
DUDUK = 0.335            # atas papan duduk di atas dasar sampan
GENGGAM = dict(index=(48, 72, 42), middle=(54, 78, 44), ring=(56, 80, 44), pinky=(58, 80, 42))


def genggam(r, s, titik, F, I, siku):
    """Genggaman penuh pada batang bulat: titik ialah tengah genggaman, batang selari dengan I."""
    F0, I0, N0 = r.tangan[s]
    Dt = arah_tangan(r, s, F, I)
    r.pegang(s, V(titik) - Dt @ (F0 * 0.082 + N0 * 0.030), Dt @ F0, Dt @ I0, V(siku), GENGGAM, (52, 34), longgar=True)
    if s == 'r':        # soket: +Y sepanjang batang ke arah telunjuk
        m, k = (Dt @ I0).normalized(), (Dt @ N0).normalized()
        r.raifel = (V(titik), m, k)
        r.soket = r.soket or _soket(r, *r.raifel)


def _duduk(r, condong, goyang=0.0, pusing_=0.0):
    r.mula(V((0.0, 0.06, DUDUK + 0.085)), rx(-6 + condong * 0.3))
    badan(r, [rx(condong * 0.6), rz(pusing_ * 0.5) @ rx(condong * 0.9), rz(pusing_) @ rx(condong)], rz(pusing_ * 0.3) @ rx(condong * 0.6 + 4), rz(goyang) @ rx(4))
    kaki(r, 'l', 0.075, -0.440, hala=8, lutut=V((0.05, -1, 1.2)))
    kaki(r, 'r', -0.075, -0.405, hala=-8, lutut=V((-0.05, -1, 1.2)))


def duduk_pelita(r, t):
    """Duduk di haluan sampan sambil mengangkat pelita dengan tangan kanan."""
    n, g = math.sin(2 * math.pi * t / 2), math.sin(2 * math.pi * t / 4)
    _duduk(r, 7 - 0.6 * n, goyang=-7 + 5 * g)
    bahu = r.P['upperarm_r']
    genggam(r, 'r', bahu + V((-0.10 + 0.006 * g, -0.375, 0.215 + 0.008 * n)), (0.10, -1, 0.45), (1, 0.10, 0.0), (-0.6, -0.1, -1))
    tangan(r, 'l', r.P['calf_l'] + V((0.012, 0.075, 0.095)), (-0.12, -1, -0.32), (-1, 0.10, 0.05), (0.8, 0.5, -0.4), jari=SANTAI)


def duduk_diam(r, t):
    """Duduk dengan kedua-dua tangan di atas lutut: penumpang perahu dan penunggang gajah."""
    n, g = math.sin(2 * math.pi * t / 2), math.sin(2 * math.pi * t / 4)
    _duduk(r, 9 - 0.6 * n, goyang=6 * g)
    for s, k in (('l', 1), ('r', -1)):
        tangan(r, s, r.P['calf_' + s] + V((0.012 * k, 0.075, 0.095)), (-0.12 * k, -1, -0.32), (-k, 0.10, 0.05), (0.8 * k, 0.5, -0.4), jari=SANTAI)


def duduk_dayung(r, t):
    """Mendayung di sebelah kanan: kayuh ke belakang dalam air, kemudian angkat dan bawa ke hadapan."""
    p = (t / 2.0) % 1
    kayuh = 0.55                       # pecahan masa bilah di dalam air
    depan, belakang = -0.40, 0.06
    if p < kayuh:
        u = landai(p / kayuh); y, naik = depan + (belakang - depan) * u, 0.0
    else:
        u = landai((p - kayuh) / (1 - kayuh)); y, naik = belakang + (depan - belakang) * u, math.sin(math.pi * u)
    maju = (belakang - y) / (belakang - depan)           # 1: di hadapan, 0: di belakang
    _duduk(r, 7 + 15 * maju, pusing_=12 - 20 * maju)
    bawah = V((-0.45, y, 0.53 + 0.09 * naik))                     # tangan kanan pada batang, di luar bibir sampan
    atas = V((-0.20 + 0.03 * naik, y * 0.60 - 0.20, 0.86 + 0.03 * naik))      # tangan kiri di hujung dayung
    b = (bawah - atas).normalized()
    genggam(r, 'r', bawah, V((-0.25, -1, 0)) - b * V((-0.25, -1, 0)).dot(b), -b, (-0.35, 0.9, -1))
    genggam(r, 'l', atas, V((-1, -0.25, 0)) - b * V((-1, -0.25, 0)).dot(b), -b, (0.8, 0.3, -0.9))


SENAPANG = {'diri': (diri, 4.0), 'diri_bidik': (diri_bidik, 4.0), 'tunduk_bidik': (tunduk_bidik, 4.0), 'jalan': (jalan, 1.0), 'lari': (lari, None)}
KOSONG = {'diri_kosong': (diri_kosong, 4.0), 'lari_kosong': (lari_kosong, None), 'cangkung_kosong': (cangkung_kosong, 4.0)}
TIARAP = {'tiarap_bren': (tiarap_bren, 4.0), 'rangkak_bren': (rangkak_bren, 1.2)}
JATUH = {'jatuh_belakang': (jatuh_belakang, 1.1), 'jatuh_depan': (jatuh_depan, 1.1), 'jatuh_sisi': (jatuh_sisi, 1.1)}
DUDUK_SAMPAN = {'duduk_pelita': (duduk_pelita, 4.0), 'duduk_dayung': (duduk_dayung, 2.0)}
KLIP = {'polis': {**SENAPANG, **TIARAP}, 'tambahan': SENAPANG, 'penyerang': {**SENAPANG, **JATUH}, 'wanita': {**SENAPANG, **KOSONG}, 'budak_l': KOSONG, 'budak_p': KOSONG, 'kampung': DUDUK_SAMPAN,
        # lima kempen lain: yang boleh ditumpaskan mempunyai gerakan jatuh; rejimen dan askar mempunyai penembak mesingan
        **{k: {**SENAPANG, **TIARAP} for k in ('rejimen', 'askar')}, 'atm': SENAPANG, 'pahlawan': {**SENAPANG, 'duduk_diam': (duduk_diam, 4.0)},
        **{k: {**SENAPANG, **JATUH} for k in ('jepun', 'penceroboh')},
        **{k: {**SENAPANG, **JATUH, 'duduk_diam': (duduk_diam, 4.0), 'duduk_dayung': (duduk_dayung, 2.0)} for k in ('british', 'portugis')}}
# Cara bergerak yang berbeza daripada lelaki dewasa. Kain sarung menghadkan langkah.
AYAM = 0.024
GAYA = {'wanita': dict(jalan=1.0, lari=2.5, tempoh_lari=0.6, sempit=0.80, tapak=AYAM), 'budak_l': dict(lari=2.6, tempoh_lari=0.5, tapak=AYAM), 'budak_p': dict(lari=2.2, tempoh_lari=14 / FPS, tapak=AYAM), 'kampung': dict(tapak=AYAM)}


def pasang_soket(r):
    """Nod kosong pada hand_r: +Y ke muncung dan +Z ke atas (menjadi -Z dan +Y dalam glTF), di picu."""
    e = bpy.data.objects.new('soket_raifel', None)
    e.empty_display_size = 0.05
    bpy.context.scene.collection.objects.link(e)
    e.parent, e.parent_type, e.parent_bone = r.o, 'BONE', 'hand_r'
    e.matrix_parent_inverse = Matrix.Identity(4)
    e.matrix_basis = Matrix.Translation((0, -r.o.data.bones['hand_r'].length, 0)) @ r.soket    # induk tulang bermula di hujung tulang
    return e


def bina(rangka, kumpulan='polis', klip=None, gaya=None):
    """gaya: sh (nisbah kepala) dan mata (mata kanan pada bentuk asal) bagi badan yang bukan lelaki dewasa."""
    sc = bpy.context.scene
    sc.render.fps = FPS
    r = Rangka(rangka, {**GAYA.get(kumpulan, {}), **(gaya or {})})
    rangka.animation_data_clear()
    rangka.animation_data_create()
    for nama in klip or KLIP[kumpulan]:
        fungsi, tempoh = KLIP[kumpulan][nama]
        tempoh = tempoh or r.tempoh_lari
        aksi = bpy.data.actions.new(nama)
        aksi.use_fake_user = True
        rangka.animation_data.action = aksi
        r.lalu = {}
        n = round(tempoh * FPS)
        ulang = fungsi not in [f for f, _ in JATUH.values()]
        for f in range(n + 1):
            r.D, r.P = {}, {}
            if not ulang:
                _mula_jatuh(r)
            fungsi(r, (f % n if ulang else f) / n * tempoh)
            r.kunci(f)
    if r.soket:
        pasang_soket(r)
    # kelajuan asal klip, supaya tapak kaki tidak menggelongsor pada kelajuan lain
    rangka['laju_jalan'], rangka['laju_lari'] = r.jalan, r.lari
    return r
