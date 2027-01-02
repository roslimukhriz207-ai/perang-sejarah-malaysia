"""Membina tangan dan lengan bawah pemain yang memegang senjatanya, daripada badan yang sama seperti konstabel.

    python alat/model/tangan.py bentuk [set]    potong lengan, genggam senjata, susun UV, bakar bayang sentuhan
    python alat/model/tangan.py cat [set]       lukis kulit dan lengan baju, kemudian eksport binaan/model/<set>.glb

Satu set bagi setiap pasukan (lihat SET): `tangan` untuk Bukit Kepong, yang lain untuk kempen lain.

Perlu `konstabel.py badan` dahulu. Kerangka sama seperti raifel: asalan pada picu, +Y ke muncung, +Z ke atas.
"""
import math
import sys

import bpy
import bmesh  # selepas bpy
import numpy as np
from mathutils import Matrix, Vector, noise

import badan
import cat
import gerak
from gaya_tangan import GAYA
import jala
import konstabel
import tekstur as T

KERJA = badan.KERJA
V = Vector
# arah dari pergelangan ke siku, supaya lengan keluar dari bawah skrin; jauh: tangan kiri di hadapan picu
SIKU = {'r': V((0.36, -0.86, -0.28)), 'l': V((-0.42, -0.72, -0.55))}
JAUH = 0.28
# jari kanan ketika mencubit tombol bolt antara ibu jari dan telunjuk
TOMBOL = dict(jari=dict(index=(34, 70, 30), middle=(44, 66, 32), ring=(50, 64, 32), pinky=(52, 60, 30)), ibu=(52, 14), kembang=0)
# gaya pada Sten: tangan kanan di belakang kotak picu, tangan kiri pada sarung laras di hadapan lubang buang kelongsong.
# Hujung jari kiri berhenti di sisi kanan, supaya garis bidik (27.5 mm di atas paksi laras) tidak terhalang.
STEN = {'r': dict(pergelangan=(0.043, -0.138, 0.052), F=gerak.KANAN['F'], I=gerak.KANAN['I'], ibu=gerak.KANAN['ibu'], kembang=9,
                  jari=dict(index=(-19, 15, 60), middle=(56, 41, 73), ring=(72, 25, 73), pinky=(76, 5, 53))),
        'l': dict(pergelangan=(-0.0958, 0.2819, 0.0167), F=(0.93, 0.26, 0.12), I=(-0.26, 0.95, 0.0), ibu=(20, -22), kembang=0,
                  jari=dict(index=(0, 22, 58), middle=(0, 70, 22), ring=(24, 18, 58), pinky=(4, 18, 26)))}
# tangan kiri memegang kelopak Sten dari bawah ketika menukarnya
KELOPAK = dict(pergelangan=(-0.165, 0.154, 0.014), F=(0.202, 0.95, 0.220), I=(-0.95, 0.202, 0.0), ibu=(-85, 25), kembang=0,
               jari=dict(index=(40, 54, 10), middle=(40, 54, 34), ring=(28, 38, 30), pinky=(0, 10, 50)))


def lengan(o, s):
    """Lengan bawah dan tangan sahaja, dipotong di siku."""
    r = o['rangka'].data.bones
    siku, tangan = r['lowerarm_' + s].head_local, r['hand_' + s].head_local
    d, sisi = (tangan - siku).normalized(), 1 if s == 'l' else -1
    b = jala.kumpulan(o['badan'], 'body')
    bmesh.ops.delete(b, geom=[v for v in b.verts if v.co.x * sisi < 0.28 or v.co.z < 0.60], context='VERTS')
    jala.potong(b, siku + d * 0.012, -d)
    return jala.objek({'r': 'kanan', 'l': 'kiri'}[s], b)


def genggam(r, s, g, jauh=JAUH):
    """Kedudukan setiap tulang lengan apabila tangan memegang senjata; bahu diletakkan supaya siku berada di arah SIKU."""
    w = V(g['pergelangan']) + (V((0, jauh, 0)) if s == 'l' else V())
    a = r.asal
    panjang = (a['lowerarm_' + s] - a['upperarm_' + s]).length + (a['hand_' + s] - a['lowerarm_' + s]).length
    r.D, r.P = {}, {}
    r.D['upperarm_' + s], r.P['upperarm_' + s] = Matrix.Identity(3), w + SIKU[s].normalized() * panjang * 0.97
    r.pegang(s, w, V(g['F']), V(g['I']), V((0, 0, -1)), g['jari'], g['ibu'], g['kembang'])
    return r.D, r.P


def bentukkan(o, r, D, P):
    """Bucu objek selepas digerakkan oleh tulang (campuran linear, sama seperti dalam permainan)."""
    nama = {g.index: g.name for g in o.vertex_groups}
    keluar = []
    for v in o.data.vertices:
        berat = [(nama[g.group], g.weight) for g in v.groups if nama[g.group] in P]
        jum = sum(w for _, w in berat)
        keluar.append(sum(((P[n] + D[n] @ (v.co - r.asal[n])) * (w / jum) for n, w in berat), V()))
    return keluar


# Setiap set: senjatanya (yang pertama ialah bentuk asas), sama ada tangan kanan mencubit tombol, dan kain lengan bajunya jika berlengan panjang.
SET = {'tangan': dict(senjata=('raifel', 'sten'), tombol=True),
       'tangan_rejimen': dict(senjata=('smle', 'bren'), tombol=True),
       'tangan_lama': dict(senjata=('lantak', 'snider', 'istinggar', 'meriam_tangan'), tombol=True),
       'tangan_askar': dict(senjata=('slr', 'bren'), lengan='#495039'),
       'tangan_atm': dict(senjata=('m4', 'gpmg'), lengan=cat.belang_harimau)}


def gaya_set(r, nama, s):
    """Nama kekunci bentuk -> kedudukan tulang satu tangan. Kekunci pertama, `genggam`, ialah senjata pertama set itu."""
    asas, lain = SET[nama]['senjata'][0], SET[nama]['senjata'][1:]
    if nama == 'tangan':
        g = gerak.KANAN if s == 'r' else gerak.KIRI
        h = {'genggam': genggam(r, s, g)}
        if s == 'r':
            h['tombol'] = genggam(r, s, {**g, **TOMBOL})
        h['sten'] = genggam(r, s, STEN[s], 0)
        if s == 'l':
            h['kelopak'] = genggam(r, s, KELOPAK, 0)
        return h
    h = {'genggam': genggam(r, s, GAYA[asas][s], 0), **{n: genggam(r, s, GAYA[n][s], 0) for n in lain}}
    if s == 'r' and SET[nama].get('tombol'):
        h['tombol'] = genggam(r, s, {**gerak.KANAN, **TOMBOL})
    if s == 'l':
        h.update({n + '_isi': genggam(r, s, GAYA[n]['isi'], 0) for n in (asas, *lain) if 'isi' in GAYA[n]})
    return h


def lengan_baju(r, x, s, nu=40, nv=34, hujung=0.030, manset=0.055):
    """Lengan baju panjang di sekeliling lengan bawah: longgar di siku, berkedut, bermanset di pergelangan. Dibuat ketika tangan lurus, dan melekat
    pada satu tulang sahaja."""
    siku, tangan = r.asal['lowerarm_' + s], r.asal['hand_' + s]
    d, L = (tangan - siku).normalized(), (tangan - siku).length
    e1 = d.cross(V((0, 0, 1))).normalized()
    e2 = d.cross(e1)
    b = bmesh.new()
    b.from_mesh(x.data)
    pokok = jala.BVHTree.FromBMesh(b)
    b.free()
    y = np.r_[np.linspace(0.012, L - hujung - manset, nv - 9), np.linspace(L - hujung - manset + 0.002, L - hujung, 7)]
    sudut = np.arange(nu) * 2 * math.pi / nu
    R = np.zeros((len(y), nu))
    for i, t in enumerate(y):
        for j, a in enumerate(sudut):
            arah = e1 * math.cos(a) + e2 * math.sin(a)
            h = pokok.ray_cast(siku + d * t + arah * 0.2, -arah)[0]
            R[i, j] = (h - siku - d * t).length if h else 0.04
    F = np.fft.fft(R, axis=1)                # bulatkan keratan lengan
    F[:, 4:-3] = 0
    R = np.fft.ifft(F, axis=1).real
    bucu, muka = [], []
    for i, t in enumerate(y):
        di_manset = i >= nv - 9
        k = min(t / 0.10, 1)
        for j, a in enumerate(sudut):
            arah = e1 * math.cos(a) + e2 * math.sin(a)
            p = siku + d * t + arah * R[i, j]
            if di_manset:
                u = (i - (nv - 9)) / 6
                z = 0.0068 - 0.0016 * u + 0.0006 * math.sin(a * 2 + 1)
            else:
                lipat = 1 - abs(noise.noise(V((p.x * 9, p.y * 9, p.z * 9)) + d * t * 34))                 # lipatan melintang lengan
                u = t / (L - hujung - manset)
                z = 0.0155 - 0.0045 * u + 0.0060 * (lipat ** 2 - 0.6) * (1 - 0.35 * k) + 0.0040 * noise.noise(p * 26) + 0.0035 * math.exp(-((u - 0.94) / 0.05) ** 2)
            bucu.append(p + arah * max(z, 0.0035))
    for t, tebal in ((L - hujung + 0.0012, 0.0030), (L - hujung - 0.012, 0.0022)):                     # tepi manset dilipat ke dalam
        i = int(np.argmin(np.abs(y - min(t, L - hujung))))
        bucu += [siku + d * t + (e1 * math.cos(a) + e2 * math.sin(a)) * (R[i, j] + tebal) for j, a in enumerate(sudut)]
    n = len(y) + 2
    for i in range(n - 1):
        for j in range(nu):
            k = (j + 1) % nu
            muka.append((i * nu + j, i * nu + k, (i + 1) * nu + k, (i + 1) * nu + j))
    o = jala.objek({'r': 'lengan_kanan', 'l': 'lengan_kiri'}[s], (bucu, muka))
    uv = o.data.uv_layers.new(name='UVMap').data
    keliling = 2 * math.pi * 0.05
    ys = [*y, L - hujung + 0.004, L - hujung + 0.018]
    for m in range(len(muka)):
        i, j = divmod(m, nu)
        for l, (a, c) in zip(range(o.data.polygons[m].loop_start, o.data.polygons[m].loop_start + 4), ((i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j))):
            uv[l].uv = (c / nu * keliling, ys[a])
    q = o.data.attributes.new('asas', 'FLOAT_VECTOR', 'POINT')
    q.data.foreach_set('vector', np.array([tuple(v) for v in bucu], np.float32).ravel())
    b = jala.baca(o)
    bmesh.ops.recalc_face_normals(b, faces=b.faces)
    if sum((f.calc_center_median() - siku - d * (f.calc_center_median() - siku).dot(d)).dot(f.normal) for f in b.faces) < 0:
        bmesh.ops.reverse_faces(b, faces=b.faces)
    b.to_mesh(o.data)
    b.free()
    g = o.vertex_groups.new(name='lowerarm_' + s)
    g.add(range(len(bucu)), 1.0, 'REPLACE')
    return o


def peringkat_bentuk(nama='tangan'):
    o = konstabel.buka('badan')
    r = gerak.Rangka(o['rangka'])
    siap, kain = [], []
    for s in 'rl':
        x = lengan(o, s)
        jala.pindah_berat(o['badan'], x)
        semua = [x]
        if 'lengan' in SET[nama]:
            kain.append(lengan_baju(r, x, s))
            semua.append(kain[-1])
        gaya = gaya_set(r, nama, s)
        if s == 'r' and 'tombol' in gaya:
            # titik antara ibu jari dan telunjuk: tempat tombol bolt berada
            P = gaya['tombol'][1]
            cengkam = bpy.data.objects.new('cengkam', None)
            cengkam.location = (P['index_02_r'] + P['index_03_r'] + P['thumb_03_r'] * 2) / 4
            bpy.context.scene.collection.objects.link(cengkam)
        for y in semua:
            hasil = {n: bentukkan(y, r, *g) for n, g in gaya.items()}
            y.shape_key_add(name='genggam')
            for n, titik in hasil.items():
                k = y.data.shape_keys.key_blocks['genggam'] if n == 'genggam' else y.shape_key_add(name=n, from_mix=False)
                for i, p in enumerate(titik):
                    k.data[i].co = p
            for v, p in zip(y.data.vertices, hasil['genggam']):      # pengeksport membaca bucu jala, bukan kekunci asasnya
                v.co = p
            y.vertex_groups.clear()
        siap.append(x)
    for x in siap:
        licinkan(x)
    for x in siap + kain:
        for p in x.data.polygons:
            p.use_smooth = True
    for x in list(bpy.data.objects):
        if x not in siap + kain and x.name != 'cengkam':
            bpy.data.objects.remove(x)
    n = {x.name: sum(len(p.vertices) - 2 for p in x.data.polygons) for x in siap + kain}
    print('segi tiga', sum(n.values()), n)
    skala = T.susun(siap, lambda x, muka: 1.0, 0.004)
    print('skala', skala)
    if kain:
        T.susun(kain, lambda x, muka: 1.0, 0.006)
    # Tangan bertukar gaya, jadi bayang dibakar bagi setiap gaya tanpa senjata. Hanya bayang yang benar dalam semua gaya disimpan:
    # bayang ibu jari daripada satu gaya kelihatan seperti lebam pada tapak tangan dalam gaya yang lain.
    for i, (x, lain) in enumerate((siap, siap[::-1])):
        sama = [x] + kain[i:i + 1]
        for y in siap + kain:
            y.hide_render = y not in sama
        for y, petak in zip(sama, (siap, kain)):
            kunci = [z.data.shape_keys.key_blocks for z in sama]
            for g in range(len(kunci[0])):
                for z in kunci:
                    for j, k in enumerate(z[1:], 1):
                        k.value = float(j == g)
                T.bakar(f'{nama}-ao-{y.name}{g}', [y], 1024, 'AO', sampel=24, petak=petak)
            for z in kunci:
                for k in z[1:]:
                    k.value = 0
    for y in siap + kain:
        y.hide_render = False
    bpy.ops.wm.save_as_mainfile(filepath=str(KERJA / f'{nama}-bentuk.blend'))


def licinkan(x):
    """Bahagi setiap muka kepada empat (Catmull-Clark) bagi setiap gaya, kemudian satukan semula sebagai kekunci bentuk."""
    kunci = [(k.name, [p.co.copy() for p in k.data]) for k in x.data.shape_keys.key_blocks]
    x.shape_key_clear()
    hasil = []
    for nama, titik in kunci:
        y = x.copy()
        y.data = x.data.copy()
        bpy.context.scene.collection.objects.link(y)
        for v, p in zip(y.data.vertices, titik):
            v.co = p
        m = y.modifiers.new('licin', 'SUBSURF')
        m.levels = m.render_levels = 1
        bpy.context.view_layer.objects.active = y
        bpy.ops.object.modifier_apply(modifier=m.name)
        hasil.append((nama, y))
    asas = hasil[0][1].data
    x.data = asas
    x.shape_key_add(name='genggam')
    for nama, y in hasil[1:]:
        k = x.shape_key_add(name=nama, from_mix=False)
        k.value = 0  # nilai ini dieksport, dan permainan bermula dengannya
        for i, v in enumerate(y.data.vertices):
            k.data[i].co = v.co
    for _, y in hasil:
        bpy.data.objects.remove(y)


def baca_ao(nama, objek):
    # di luar petak sendiri setiap bakaran putih, jadi yang paling gelap antara dua tangan ialah tangan yang betul
    baca = lambda x: np.max([np.load(KERJA / f'{nama}-ao-{x.name}{i}.npy')[..., 0] for i in range(len(x.data.shape_keys.key_blocks))], axis=0)
    return np.clip(np.minimum(*(baca(x) for x in objek)), 0.15, 1)


def tekstur_lengan(nama, kain, warna, n=1024):
    """Kain dril lengan baju: tenunan, kedut dan warna yang pudar tidak sekata. warna: heks, atau fungsi corak seperti dalam cat.py."""
    p = T.lukis(kain, n)
    p = {**p, 'kedudukan': p['asas']}
    pos, isi = p['kedudukan'], p['isi']
    b1, b2 = T.bising(n, 0.05, 61)(pos), T.bising(n, 0.010, 62, 3)(pos)
    arm = T._tile('denim_fabric_03', p, 0.60, 'arm')
    benang = arm[..., 0] - T.ndimage.gaussian_filter(arm[..., 0], 6)
    ao = baca_ao(nama, kain)
    besar = np.repeat(np.repeat(ao, n // ao.shape[0], 0), n // ao.shape[1], 1)
    w = warna(p, isi) if callable(warna) else np.broadcast_to(T.heks(warna), (n, n, 3))
    w = w * (1.0 + 0.07 * b1 + 0.035 * b2 + 0.30 * benang)[..., None] * (0.72 + 0.28 * besar)[..., None]
    lipat = (1 - np.abs(np.clip(T.bising(n, 0.030, 63, 2)(pos * np.array([1.0, 1.0, 0.7])), -1, 1))) ** 3
    xy = T.normal_drpd_tinggi(T.ndimage.gaussian_filter(lipat * isi, 2.0), 3.0) + T._tile('denim_fabric_03', p, 0.60, 'nor_gl') * 0.5
    T.siap(nama + '-lengan', p, w, xy, 0.88 + 0.05 * b1, np.zeros((n, n)), ao[..., None], np.median(w[isi], 0))


def tekstur_tangan(siap, n=2048, nama='tangan'):
    p = T.lukis(siap, n)
    isi, pos, u, v = p['isi'], p['kedudukan'], p['asal'][..., 0], p['asal'][..., 1]
    sumber = T.baca_gambar(badan.MH / 'skins/young_asian_male/young_lightskinned_male_diffuse3.png')
    w = T.nada_kulit(sumber, u, v)
    b1, b2 = T.bising(n, 0.022, 5)(pos), T.bising(n, 0.0032, 6, 3)(pos)
    w *= (1 + 0.05 * b1 + 0.035 * b2)[..., None]
    # garis halus dan lipatan sendi jari: bahagian yang lebih gelap daripada sekelilingnya pada gambar kulit
    k = T.sebar(T.ambil(sumber, u, v, order=1) @ T.LUM, isi)
    garis = np.clip((T.ndimage.gaussian_filter(k, 9) - k) * 10, 0, 1)
    w *= (1 - 0.22 * garis)[..., None]
    rata = np.median(w[isi], 0)
    T.tulis(nama + '-warna', T.srgb(T.sebar(w, isi, 10, rata)))
    halus = T.sebar(T.bising(n, 0.0011, 9, 2)(pos), isi)
    tinggi = (k - T.ndimage.gaussian_filter(k, 6)) * 11 + 0.16 * T.sebar(b2, isi) + 0.10 * halus
    xy = T.normal_drpd_tinggi(T.ndimage.gaussian_filter(tinggi, 0.8), 1.0)
    xy[~isi] = 0
    T.tulis(nama + '-normal', T.cantum(xy))
    ao = baca_ao(nama, siap)
    kasar = T.ndimage.uniform_filter(T.sebar(0.60 + 0.05 * b2 + 0.08 * garis - 0.04 * b1, isi), 2)[1::2, 1::2]
    T.tulis(nama + '-orm', np.stack([ao, kasar, np.zeros_like(ao)], -1))


def peringkat_cat(nama='tangan'):
    bpy.ops.wm.open_mainfile(filepath=str(KERJA / f'{nama}-bentuk.blend'))
    O, G = bpy.data.objects, T.GAMBAR
    siap, kain = [O[n] for n in ('kanan', 'kiri')], [O[n] for n in ('lengan_kanan', 'lengan_kiri') if n in O]
    tekstur_tangan(siap, nama=nama)
    bahan = [T.bahan('tangan', G / f'{nama}-warna.png', None, G / f'{nama}-orm.png', G / f'{nama}-normal.png')]
    if kain:
        tekstur_lengan(nama, kain, SET[nama]['lengan'])
        bahan.append(T.bahan('lengan', G / f'{nama}-lengan-warna.png', None, G / f'{nama}-lengan-orm.png', G / f'{nama}-lengan-normal.png'))
    for senarai, m in zip((siap, kain), bahan):
        m.use_backface_culling = True
        for x in senarai:
            x.data.materials.clear()
            x.data.materials.append(m)
            aktif = x.data.uv_layers.active.name
            for u in [u.name for u in x.data.uv_layers if u.name != aktif]:
                x.data.uv_layers.remove(x.data.uv_layers[u])
            for q in ('panel', 'putar', 'asas'):
                if q in x.data.attributes:
                    x.data.attributes.remove(x.data.attributes[q])
            x.select_set(True)
    if 'cengkam' in O:
        O['cengkam'].select_set(True)
    bpy.ops.wm.save_as_mainfile(filepath=str(KERJA / f'{nama}.blend'))
    bpy.ops.export_scene.gltf(filepath=str(KERJA.parent / f'{nama}.glb'), export_format='GLB', use_selection=True, export_animations=False, export_tangents=False, export_morph=True, export_morph_normal=True)


PERINGKAT = {'bentuk': peringkat_bentuk, 'cat': peringkat_cat}

if __name__ == '__main__':
    minta = sys.argv[1:]
    nama = [minta.pop()] if minta and minta[-1] in SET else ['tangan']
    for peringkat in minta or PERINGKAT:
        PERINGKAT[peringkat](*nama)
        print('peringkat siap:', peringkat, *nama)
