"""Membina model Sten Mk II. Asalan pada picu, muncung ke +Y dan atas ke +Z (menjadi -Z dan +Y dalam glTF).

    python alat/model/sten.py bentuk      jala, pecahan UV dan bayang sentuhan
    python alat/model/sten.py cat         tekstur, bahan dan nod kosong
    python alat/model/sten.py jauh        versi jauh, kemudian eksport binaan/model/sten.glb

Ukuran: panjang 762 mm dan laras 197 mm (spesifikasi yang diterbitkan). Bentuk sisi diukur daripada gambar REL/08300 dan REL/04834,
Australian War Memorial, dan keterangan REL C238777. Gambar itu hanya untuk perbandingan dan tidak digunakan dalam permainan.
Ciri Mk II: buntut rangka paip, kelopak 32 butir mendatar di kiri, sarung laras berlubang, tiada kayu. Tiada tanda pembuat.
Mk II atau Mk V masih belum disahkan (docs/rujukan/bukit-kepong.md); Mk V ialah fail baharu yang memakai nama nod yang sama.
"""
import math
import sys

import bpy
from mathutils import Vector as V

import jala
import raifel
import senapang as S
from raifel import kotak, larik, licin, lof, prisma, sapu
from senapang import B0, BESI, KELULI, LUBANG, titik

BAHAGIAN = ['besi', 'bolt', 'kelopak', 'picu', 'pembidik_plat']
BIDIK = 0.0275                               # garis bidik di atas paksi laras
ASAL = {'bolt': (0, 0, B0), 'kelopak': (-0.012, 0.222, B0), 'picu': (0, 0.002, B0 - 0.056)}
KOSONG = {'hujung': (0, 0.4455, B0), 'pejera': (0, 0.2715, B0 + BIDIK), 'pembidik': (0, -0.0240, B0 + BIDIK),
          'genggam_kanan': (0, -0.062, B0 - 0.046), 'genggam_kiri': (0, 0.312, B0 - 0.0178)}
SUDUT = math.radians(27)                     # alur pemegang bolt, dari sisi kanan ke atas


def paip(nama, profil_luar, r_dalam, n=32):
    """Paip berongga dengan kedua-dua hujung terbuka."""
    y0, y1 = profil_luar[0][0], profil_luar[-1][0]
    p = [(y0, r_dalam)] + profil_luar + [(y1, r_dalam), (y0, r_dalam)]
    d = larik(nama, p, (0, 0, B0), BESI, n=n)
    # larik menutup hujung dengan muka; bagi paip, kedua-dua gelang hujung ialah gelang yang sama
    import bmesh
    b = jala.baca(d)
    tutup = [f for f in b.faces if len(f.verts) == n]
    bmesh.ops.delete(b, geom=tutup, context='FACES_ONLY')
    bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(b, faces=list(b.faces))
    b.to_mesh(d.data)
    b.free()
    return d


def alur_slot():
    """Pemotong untuk alur pemegang bolt di sebelah kanan."""
    o = kotak('alur', (0.008, 0.030), (0.010, 0.156), (-0.0050, 0.0050), LUBANG, 0)
    for v in o.data.vertices:
        x, z = v.co.x, v.co.z - B0
        v.co.x, v.co.z = x * math.cos(SUDUT) - z * math.sin(SUDUT), x * math.sin(SUDUT) + z * math.cos(SUDUT) + B0
    return o


def besi():
    o = []
    a = o.append
    # badan paip dengan alur, penutup belakang
    a(S.tolak(paip('badan', [(-0.036, 0.0180), (-0.035, 0.0185), (0.190, 0.0185)], 0.0168), alur_slot(), BESI))
    a(larik('penutup', [(-0.0445, 0.0), (-0.0445, 0.0098), (-0.0435, 0.0108), (-0.0380, 0.0108), (-0.0378, 0.0185), (-0.0368, 0.0196), (-0.0105, 0.0196), (-0.0095, 0.0186)], (0, 0, B0), BESI, n=28))
    # sarung kelopak: gelang tebal dengan lubang buang kelongsong di kanan, dan kotak yang memegang kelopak di kiri
    ruang = paip('ruang', [(0.1880, 0.0196), (0.1890, 0.0206), (0.2740, 0.0206), (0.2752, 0.0194)], 0.0165)
    a(S.tolak(ruang, kotak('buang', (0.008, 0.030), (0.1975, 0.2545), (-0.0125, 0.0105), LUBANG, 0), BESI))
    rumah = kotak('rumah', (-0.0680, -0.0170), (0.1990, 0.2450), (-0.0150, 0.0150), BESI, 0.0016)
    a(S.tolak(rumah, kotak('rongga', (-0.0800, -0.0195), (0.2035, 0.2405), (-0.0122, 0.0122), LUBANG, 0), BESI))
    bibir = kotak('bibir', (-0.0690, -0.0640), (0.1970, 0.2470), (-0.0168, 0.0168), BESI, 0.0008)
    a(S.tolak(bibir, kotak('rongga', (-0.0800, -0.0500), (0.2035, 0.2405), (-0.0122, 0.0122), LUBANG, 0), BESI))
    a(kotak('kancing', (-0.0640, -0.0290), (0.1905, 0.1985), (-0.0058, 0.0058), BESI, 0.0012))       # kancing kelopak
    a(kotak('ibu_kancing', (-0.0700, -0.0580), (0.1845, 0.1985), (-0.0072, 0.0072), BESI, 0.0016))
    # pejera pada sarung depan
    a(prisma('tapak_pejera', [(0.2655, 0.0190), (0.2755, 0.0190), (0.2745, 0.0222), (0.2670, 0.0222)], -0.0040, 0.0040, BESI, 0.0006))
    a(prisma('bilah_pejera', [(0.2675, 0.0205), (0.2752, 0.0205), (0.2730, BIDIK), (0.2700, BIDIK)], -0.0011, 0.0011, BESI, 0.0))
    # tapak pembidik di belakang
    a(kotak('tapak_pembidik', (-0.0088, 0.0088), (-0.0290, -0.0150), (0.0165, 0.0208), BESI, 0.0008))
    # sarung laras berlubang, dan laras
    nat = paip('nat', [(0.2752, 0.0180), (0.2760, 0.0192), (0.2835, 0.0192), (0.2845, 0.0176), (0.3490, 0.0176), (0.3520, 0.0160)], 0.0140, 36)
    lubang = []
    for j in range(3):
        for i in range(6):
            q = math.pi * 2 * (i + 0.5 * (j % 2)) / 6 + math.pi / 6
            c, s = math.cos(q), math.sin(q)
            y = 0.2985 + 0.0185 * j
            lubang.append(S.silinder(f'l{i}{j}', 0.0044, (c * 0.0110, y, s * 0.0110 + B0), (c * 0.0230, y, s * 0.0230 + B0), 10))
    a(S.tolak(nat, jala.gabung('lubang', lubang), BESI))
    a(larik('laras', [(0.2560, 0.0), (0.2560, 0.0090), (0.3440, 0.0090), (0.3445, 0.0142), (0.3500, 0.0142), (0.3505, 0.0084), (0.4445, 0.0079), (0.4455, 0.0070), (0.4455, 0.0047), (0.4300, 0.0045)], (0, 0, B0), BESI, n=22))
    a(larik('lubang_laras', [(0.4301, 0.0), (0.4302, 0.0046)], (0, 0, B0), LUBANG, n=22))
    # kotak picu daripada kepingan keluli, butang pemilih tembakan dan pin
    a(prisma('kotak_picu', [(-0.0310, -0.0120), (-0.0310, -0.0565), (0.0340, -0.0565), (0.0440, -0.0630), (0.0550, -0.0672), (0.0660, -0.0680), (0.0770, -0.0655), (0.0880, -0.0600), (0.1720, -0.0175), (0.1720, -0.0120)], -0.0138, 0.0138, BESI, 0.0022))
    for s in (-1, 1):
        a(larik('butang', [(0.0132, 0.0078), (0.0166, 0.0078), (0.0174, 0.0070), (0.0174, 0.0)], (0, 0.0510, B0 - 0.0290), BESI, (s, 0, 0), 18))
        a(larik('pin', [(0.0132, 0.0032), (0.0146, 0.0032), (0.0150, 0.0026), (0.0150, 0.0)], (0, 0.1090, B0 - 0.0320), BESI, (s, 0, 0), 12))
        a(kotak('timbul', sorted((s * 0.0134, s * 0.0148)), (0.0815, 0.0905), (-0.0300, -0.0200), BESI, 0.0012))
        a(sapu('kimpal', titik([(-0.030, -0.0128), (0.030, -0.0128), (0.090, -0.0128), (0.168, -0.0128)], s * 0.0136), (0.0014, 0.0014), BESI, n=6))
    a(sapu('pengadang', titik(S.bengkok([(0.0338, -0.0560), (0.0338, -0.0930), (-0.0193, -0.0930), (-0.0193, -0.0560)], 0.010, 5)), (0.0056, 0.0011), BESI, eks=3.6, n=8))
    # buntut rangka: plat sambungan dan paip yang dibengkokkan
    a(kotak('sambungan', (-0.0095, 0.0095), (-0.0480, -0.0300), (-0.0630, -0.0140), BESI, 0.0014))
    a(kotak('kunci_buntut', (-0.0120, 0.0120), (-0.0385, -0.0300), (-0.0655, -0.0560), BESI, 0.0012))
    rangka = [(-0.0440, -0.0200), (-0.0560, -0.0200), (-0.1080, -0.0565), (-0.1220, -0.0565), (-0.1540, -0.0445), (-0.3120, -0.0675), (-0.2905, -0.1780), (-0.0560, -0.0650), (-0.0440, -0.0590)]
    a(sapu('buntut', titik(S.bengkok(rangka, 0.016, 5)), (0.0057, 0.0050), BESI, n=10))
    return jala.gabung('besi', o)


def licin_yz(yz, n):
    return [(p.y, p.z) for p in licin([(0, y, z) for y, z in yz], n)]


def bolt():
    """Bolt terbuka: tertahan di belakang, bersedia. Digerakkan ke depan (+Y) sejauh 0.110 m apabila menembak."""
    o = [larik('batang', [(0.0220, 0.0), (0.0220, 0.0148), (0.0232, 0.0162), (0.1280, 0.0162), (0.1290, 0.0150), (0.1330, 0.0150), (0.1330, 0.0)], (0, 0, B0), KELULI, n=22)]
    arah = V((math.cos(SUDUT), 0, math.sin(SUDUT)))
    o.append(larik('pemegang', [(0.0120, 0.0046), (0.0290, 0.0046), (0.0300, 0.0062), (0.0440, 0.0066), (0.0462, 0.0056), (0.0468, 0.0)], (0, 0.0300, B0), KELULI, arah, 14))
    # gegelung pegas di belakang bolt, kelihatan melalui alur
    lingkar = [(0.0128 * math.cos(q), -0.030 + 0.050 * q / (math.pi * 10), 0.0128 * math.sin(q) + B0) for q in [math.pi * 10 * i / 50 for i in range(51)]]
    o.append(sapu('pegas', lingkar, (0.0011, 0.0011), KELULI, (0, 1, 0), n=4))
    return jala.gabung('bolt', o)


def kelopak():
    o = [kotak('kotak', (-0.2540, -0.0120), (0.2045, 0.2395), (-0.0112, 0.0112), BESI, 0.0022),
         kotak('tapak', (-0.2580, -0.2520), (0.2032, 0.2408), (-0.0124, 0.0124), BESI, 0.0010),
         kotak('penahan', (-0.0900, -0.0740), (0.2010, 0.2050), (-0.0050, 0.0050), BESI, 0.0008)]
    return jala.gabung('kelopak', o)


def picu():
    return sapu('picu', titik(licin_yz([(0.0030, -0.0530), (0.0000, -0.0600), (-0.0036, -0.0690), (-0.0040, -0.0770), (-0.0010, -0.0850)], 4)), lambda u: (0.0034 - 0.0006 * u, 0.0028 - 0.0013 * u), BESI, eks=2.8, n=10)


def pembidik_plat():
    """Plat berlubang yang dikimpal pada penutup belakang. Berasingan, supaya boleh dikaburkan apabila mata pemain sangat dekat."""
    return raifel.plat_lubang('pembidik_plat', -0.0252, -0.0228, 0.0082, 0.0190, 0.0345, BIDIK, 0.0024, BESI)


def rusuk(pos):
    """Alur panjang yang ditekan pada kedua-dua sisi kelopak."""
    import numpy as np
    return -np.clip(1.5 - np.abs(pos[..., 1] - 0.222) / 0.0030, 0, 1) * (pos[..., 0] < -0.078) * (pos[..., 0] > -0.246) * 0.5


def peringkat_bentuk():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    S.peringkat_bentuk('sten', [besi(), bolt(), kelopak(), picu(), pembidik_plat()], {'bolt': 0.7})


def peringkat_cat():
    S.peringkat_cat('sten', BAHAGIAN, ASAL, KOSONG, 2048, [(0.315, 0.035, 0.9), (-0.06, 0.035, 0.8)], rusuk=rusuk)


def peringkat_jauh():
    S.peringkat_jauh('sten', BAHAGIAN, KOSONG, {'besi': 620, 'bolt': 60, 'kelopak': 40})


if __name__ == '__main__':
    S.jalan(sys.argv[1:], {'bentuk': peringkat_bentuk, 'cat': peringkat_cat, 'jauh': peringkat_jauh})
