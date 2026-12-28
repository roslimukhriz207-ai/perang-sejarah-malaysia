"""Animasi konstabel: diri, diri_bidik, tunduk_bidik, jalan, lari. Semuanya dikira, bukan rakaman gerakan.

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


class Rangka:
    def __init__(self, o):
        self.o = o
        self.asal = {b.name: b.head_local.copy() for b in o.data.bones}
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
        self.P = {'Root': self.asal['Root'].copy(), 'pelvis': pinggul.copy()}

    def letak(self, nama, D=None):
        """Kira kedudukan tulang daripada induknya; D = putaran mutlak (lalai: ikut induk)."""
        i = self.induk[nama]
        self.P[nama] = self.P[i] + self.D[i] @ (self.asal[nama] - self.asal[i])
        self.D[nama] = self.D[i].copy() if D is None else D
        return self.P[nama]

    def titik(self, tulang, p):
        """Titik pada bentuk asal yang melekat pada satu tulang."""
        return self.P[tulang] + self.D[tulang] @ (V(p) - self.asal[tulang])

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

    def pegang(self, s, pergelangan, F, I, kutub, lengkung, ibu, kembang=0):
        """Tangan di kedudukan tertentu dengan arah jari F dan arah telunjuk I. lengkung: darjah bagi setiap ruas jari,
        ibu: darjah (melintang tapak tangan, melentur), kembang: darjah telunjuk menjauhi jari lain."""
        F0, I0, N0 = self.tangan[s]
        Dt = bingkai(F, I) @ bingkai(F0, I0).transposed()
        up, lo, h = 'upperarm_' + s, 'lowerarm_' + s, 'hand_' + s
        lengan = (self.asal[lo] - self.asal[up]).length + (self.asal[h] - self.asal[lo]).length
        if (pergelangan - self.P[up]).length > lengan * 0.985:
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


def raifel(r, T, m, k=V((0, 0, 1)), siku_kanan=V((-0.75, 0.15, -0.65)), siku_kiri=V((0.25, 0.1, -1)), depan=0.30):
    """Letak kedua-dua tangan pada raifel. T: garis genggaman tepat di atas picu, m: arah muncung, k: arah atas raifel, depan: jarak tangan kiri."""
    m = m.normalized()
    k = (k - m * k.dot(m)).normalized()
    R = Matrix((m.cross(k), m, k)).transposed()
    picu = T - k * GARIS
    for s, g, siku in (('r', KANAN, siku_kanan), ('l', KIRI, siku_kiri)):
        F = V(g['F']).normalized()
        w = V(g['pergelangan']) + (V((0, depan, 0)) if s == 'l' else V())
        r.pegang(s, picu + R @ w, R @ F, R @ V(g['I']), siku, g['jari'], g['ibu'], g['kembang'])
    r.raifel = (picu, m, k)


# ---------- kaki ----------
def kaki(r, s, x, y, tinggi=0.0, junam=0.0, hala=0.0, lutut=V((0, -1, 0)), jari_rata=True):
    """Letak tapak kaki. y: kedudukan tumit-jari di lantai, junam: darjah jari ke bawah, hala: putaran keluar."""
    a, bola = r.asal['foot_' + s], r.asal['ball_' + s]
    pangsi = V((a.x, bola.y - 0.012, 0)) if junam > 0 else V((a.x, a.y + 0.045, 0))
    Dk = rz(hala) @ rx(junam)
    buku = V((x, y, tinggi)) + rz(hala) @ (V((0, pangsi.y - a.y, 0)) + rx(junam) @ (a - pangsi))
    r.letak('thigh_' + s)
    r.dua_tulang('thigh_' + s, 'calf_' + s, 'foot_' + s, buku, rz(hala * 0.8) @ lutut)
    r.D['foot_' + s] = Dk
    r.letak('ball_' + s, rz(hala) @ rx(min(junam, 0) if jari_rata else junam))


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
    r.mula(r.asal['pelvis'] + V((0.012 * g, 0.004, -0.018 + 0.002 * n)), rz(-6) @ ry(0.8 * g))
    badan(r, [rz(-7) @ rx(1), rz(-8) @ rx(2 - 0.5 * n), rz(-9) @ rx(3 - 1.0 * n)], rz(-2 + 3 * g) @ rx(5), rz(4 * g) @ rx(4 + 0.6 * n), (4, 6))
    kaki(r, 'l', 0.155, -0.085, hala=8)
    kaki(r, 'r', -0.165, 0.055, hala=-22)
    T = r.titik('spine_03', (-0.150, -0.195, 1.085)) + V((0, 0, 0.003 * n))
    raifel(r, T, rz(1.2 * g) @ V((0.68, -0.58, -0.40)), V((0.1, -0.35, 1)), siku_kanan=V((-0.7, 0.7, -0.4)), depan=0.30)


def _bidik(r, n, g, T_naik=0.0):
    """Bahagian atas badan ketika membidik: popor di bahu, pipi pada kayu, mata kanan di garis bidik."""
    badan(r, [rz(-23) @ rx(3), rz(-32) @ rx(6) @ ry(-1), rz(-41) @ rx(8 - 0.5 * n) @ ry(-3)],
          rz(-13) @ rx(15) @ ry(-19), rz(-4) @ rx(9) @ ry(-23), (24, 10))
    mata = r.titik('head', MATA)
    poket = r.titik('spine_03', (-0.108, -0.108, 1.335))
    T = V((mata.x - 0.004, poket.y - 0.325, mata.z - (PEMBIDIK - GARIS) + T_naik))
    raifel(r, T + V((0.0010 * g, 0, 0.0016 * n)), V((0.004 * g, -1, 0.004 * n)), siku_kanan=V((-0.9, 0.05, -0.42)), siku_kiri=V((0.30, 0.0, -1)), depan=0.28)
    return mata, poket


def diri_bidik(r, t):
    n, g = math.sin(2 * math.pi * t / 2), math.sin(2 * math.pi * t / 4)
    r.mula(r.asal['pelvis'] + V((0.010 + 0.003 * g, -0.015, -0.040)), rz(-14) @ rx(2))
    _bidik(r, n, g)
    kaki(r, 'l', 0.120, -0.190, hala=6)
    kaki(r, 'r', -0.165, 0.150, hala=-38)


def tunduk_bidik(r, t):
    """Lutut kanan di tanah, kaki kiri tapak rata di hadapan."""
    n, g = math.sin(2 * math.pi * t / 2), math.sin(2 * math.pi * t / 4)
    r.mula(V((0.0 + 0.002 * g, 0.030, 0.447)), rz(-14) @ rx(2))
    _bidik(r, n, g)
    kaki(r, 'l', 0.130, -0.330, hala=8, lutut=V((0.12, -1, 0.6)))
    # kaki kanan: lutut di tanah, tulang kering ke belakang, bertumpu pada jari
    h = r.letak('thigh_r')
    l1 = (r.asal['calf_r'] - r.asal['thigh_r']).length
    z = 0.062
    mendatar = math.sqrt(max(l1 ** 2 - (h.z - z) ** 2, 0))
    arah = (rz(-10) @ V((-0.25, -1, 0))).normalized()
    lutut = V((h.x, h.y, z)) + arah * mendatar
    l2 = (r.asal['foot_r'] - r.asal['calf_r']).length
    buku = lutut + (V((-0.10, 1, 0)).normalized() * math.sqrt(l2 ** 2 - 0.075 ** 2)) + V((0, 0, 0.075))
    r.dua_tulang('thigh_r', 'calf_r', 'foot_r', buku, arah + V((0, 0, -0.8)))
    r.D['foot_r'] = rz(6) @ rx(72)
    r.letak('ball_r', rz(6) @ rx(8))


def _langkah(r, p, laju, tempoh, pijak, angkat, tolak, tumit, lebar):
    """Kedudukan kedua-dua kaki bagi satu kitaran. p: 0..1; kaki kiri mendarat pada p = 0."""
    panjang = laju * tempoh * pijak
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
            kaki(r, s, x, y, angkat * math.sin(math.pi * min(k * 1.12, 1)) ** 1.2, junam, hala=5 if s == 'l' else -5, jari_rata=False)


def _merentang(r, ayun, naik):
    """Raifel dibawa merentang dada, muncung ke atas sebelah kiri."""
    T = r.titik('spine_03', (-0.140, -0.215, 1.095)) + V((0, 0, naik))
    m = r.D['spine_03'] @ V((0.66, -0.30, 0.66))
    raifel(r, T, rz(ayun) @ m, r.D['spine_03'] @ V((-0.5, -0.55, 0.66)), siku_kanan=V((-0.8, 0.6, -0.4)), siku_kiri=V((0.75, 0.2, -0.75)), depan=0.30)


def jalan(r, t):
    p, w = t / 1.0, 2 * math.pi * t
    r.mula(r.asal['pelvis'] + V((0.016 * math.sin(w - 0.4), 0.0, -0.032 - 0.014 * math.cos(2 * w - 0.5))), rz(-6 * math.cos(w)) @ rx(3) @ ry(-2.2 * math.sin(w)))
    a = 5 * math.cos(w)
    badan(r, [rz(-1 * math.cos(w)) @ rx(4), rz(a * 0.6) @ rx(4), rz(a) @ rx(4.5)], rz(a * 0.5) @ rx(4), rx(2 + 0.8 * math.cos(2 * w)), (6, 8))
    _langkah(r, p, 1.35, 1.0, 0.60, 0.075, 34, 17, 0.095)
    _merentang(r, 1.6 * math.sin(w), 0.007 * math.cos(2 * w))


def lari(r, t):
    p, w = t / 0.7, 2 * math.pi * t / 0.7
    r.mula(r.asal['pelvis'] + V((0.012 * math.sin(w - 0.5), -0.02, -0.058 - 0.036 * math.cos(2 * w - 1.9))), rz(-9 * math.cos(w)) @ rx(9) @ ry(-2.5 * math.sin(w)))
    a = 9 * math.cos(w)
    badan(r, [rz(-2 * math.cos(w)) @ rx(12), rz(a * 0.6) @ rx(14), rz(a) @ rx(15)], rz(a * 0.4) @ rx(9), rx(4 + 1.2 * math.cos(2 * w)), (8, 10))
    _langkah(r, p, 3.3, 0.7, 0.36, 0.20, 44, 6, 0.075)
    _merentang(r, 3.5 * math.sin(w), 0.014 * math.cos(2 * w - 1.2))


KLIP = {'diri': (diri, 4.0), 'diri_bidik': (diri_bidik, 4.0), 'tunduk_bidik': (tunduk_bidik, 4.0), 'jalan': (jalan, 1.0), 'lari': (lari, 0.7)}


def soket(r):
    """Nod kosong pada hand_r: +Y ke muncung dan +Z ke atas (menjadi -Z dan +Y dalam glTF), di picu."""
    T, m, k = r.raifel
    M = Matrix((m.cross(k), m, k)).transposed().to_4x4()
    M.translation = T
    tangan = Matrix.Translation(r.P['hand_r']) @ (r.D['hand_r'] @ r.rehat['hand_r']).to_4x4()
    setempat = tangan.inverted() @ M
    e = bpy.data.objects.new('soket_raifel', None)
    e.empty_display_size = 0.05
    bpy.context.scene.collection.objects.link(e)
    e.parent, e.parent_type, e.parent_bone = r.o, 'BONE', 'hand_r'
    e.matrix_parent_inverse = Matrix.Identity(4)
    e.matrix_basis = Matrix.Translation((0, -r.o.data.bones['hand_r'].length, 0)) @ setempat    # induk tulang bermula di hujung tulang
    return e


def bina(rangka, klip=None):
    sc = bpy.context.scene
    sc.render.fps = FPS
    r = Rangka(rangka)
    rangka.animation_data_clear()
    rangka.animation_data_create()
    for nama in klip or KLIP:
        fungsi, tempoh = KLIP[nama]
        aksi = bpy.data.actions.new(nama)
        aksi.use_fake_user = True
        rangka.animation_data.action = aksi
        r.lalu = {}
        n = round(tempoh * FPS)
        for f in range(n + 1):
            r.D, r.P = {}, {}
            fungsi(r, (f % n) / FPS)
            r.kunci(f)
    soket(r)
    return r
