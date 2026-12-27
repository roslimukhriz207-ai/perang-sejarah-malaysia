"""Membina tangan dan lengan bawah pemain yang memegang Lee-Enfield No. 4, daripada badan yang sama seperti konstabel.

    python alat/model/tangan.py bentuk    potong lengan, genggam raifel, susun UV, bakar bayang sentuhan
    python alat/model/tangan.py cat       lukis kulit, kemudian eksport binaan/model/tangan.glb

Perlu `konstabel.py badan` dan `raifel.py bentuk` dahulu. Kerangka sama seperti raifel: asalan pada picu, +Y ke muncung, +Z ke atas.
"""
import sys

import bpy
import bmesh  # selepas bpy
import numpy as np
from mathutils import Matrix, Vector

import badan
import gerak
import jala
import konstabel
import raifel
import tekstur as T

KERJA = badan.KERJA
V = Vector
# arah dari pergelangan ke siku, supaya lengan keluar dari bawah skrin; jauh: tangan kiri di hadapan picu
SIKU = {'r': V((0.36, -0.86, -0.28)), 'l': V((-0.42, -0.72, -0.55))}
JAUH = 0.28
# jari kanan ketika mencubit tombol bolt antara ibu jari dan telunjuk
TOMBOL = dict(jari=dict(index=(34, 70, 30), middle=(44, 66, 32), ring=(50, 64, 32), pinky=(52, 60, 30)), ibu=(52, 14), kembang=0)


def lengan(o, s):
    """Lengan bawah dan tangan sahaja, dipotong di siku."""
    r = o['rangka'].data.bones
    siku, tangan = r['lowerarm_' + s].head_local, r['hand_' + s].head_local
    d, sisi = (tangan - siku).normalized(), 1 if s == 'l' else -1
    b = jala.kumpulan(o['badan'], 'body')
    bmesh.ops.delete(b, geom=[v for v in b.verts if v.co.x * sisi < 0.28 or v.co.z < 0.60], context='VERTS')
    jala.potong(b, siku + d * 0.012, -d)
    return jala.objek({'r': 'kanan', 'l': 'kiri'}[s], b)


def genggam(r, s, g):
    """Kedudukan setiap tulang lengan apabila tangan memegang raifel; bahu diletakkan supaya siku berada di arah SIKU."""
    w = V(g['pergelangan']) + (V((0, JAUH, 0)) if s == 'l' else V())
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


def peringkat_bentuk():
    o = konstabel.buka('badan')
    r = gerak.Rangka(o['rangka'])
    siap = []
    for s, g in (('r', gerak.KANAN), ('l', gerak.KIRI)):
        x = lengan(o, s)
        jala.pindah_berat(o['badan'], x)
        gaya = [bentukkan(x, r, *genggam(r, s, g))]
        if s == 'r':
            gaya.append(bentukkan(x, r, *genggam(r, s, {**g, **TOMBOL})))
            # titik antara ibu jari dan telunjuk: tempat tombol bolt berada
            cengkam = bpy.data.objects.new('cengkam', None)
            cengkam.location = (r.P['index_02_r'] + r.P['index_03_r'] + r.P['thumb_03_r'] * 2) / 4
            bpy.context.scene.collection.objects.link(cengkam)
        x.shape_key_add(name='genggam')
        for nama, titik in zip(('genggam', 'tombol'), gaya):
            k = x.data.shape_keys.key_blocks['genggam'] if nama == 'genggam' else x.shape_key_add(name=nama, from_mix=False)
            for i, p in enumerate(titik):
                k.data[i].co = p
        x.vertex_groups.clear()
        siap.append(x)
    for x in siap:
        licinkan(x)
        for p in x.data.polygons:
            p.use_smooth = True
    for x in list(bpy.data.objects):
        if x not in siap and x.name != 'cengkam':
            bpy.data.objects.remove(x)
    n = {x.name: sum(len(p.vertices) - 2 for p in x.data.polygons) for x in siap}
    print('segi tiga', sum(n.values()), n)
    skala = T.susun(siap, lambda x, muka: 1.0, 0.004)
    luas = {x.name: sum(p.area for p in x.data.polygons) for x in siap}
    print('luas', luas, 'skala', skala)
    # raifel ada bersama ketika membakar, supaya bayang sentuhan jatuh di bawah jari
    with bpy.data.libraries.load(str(KERJA / 'raifel-bentuk.blend')) as (dari, ke):
        ke.objects = [n for n in dari.objects if n in raifel.BAHAGIAN]
    for x in ke.objects:
        bpy.context.scene.collection.objects.link(x)
    # tangan kanan bergerak ke bolt dan jarinya terbuka, jadi bayangnya dibakar tanpa raifel dalam kedua-dua gaya
    T.bakar('tangan-ao-kiri', siap[1:], 1024, 'AO', sampel=32, petak=siap)
    for x in ke.objects:
        bpy.data.objects.remove(x)
    siap[1].hide_render = True
    for nilai in (0, 1):
        siap[0].data.shape_keys.key_blocks['tombol'].value = nilai
        T.bakar(f'tangan-ao-kanan{nilai}', siap[:1], 1024, 'AO', sampel=24, petak=siap)
    siap[0].data.shape_keys.key_blocks['tombol'].value = 0
    siap[1].hide_render = False
    bpy.ops.wm.save_as_mainfile(filepath=str(KERJA / 'tangan-bentuk.blend'))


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
    for nama, y in hasil[1:]:
        x.shape_key_add(name='genggam')
        k = x.shape_key_add(name=nama, from_mix=False)
        for i, v in enumerate(y.data.vertices):
            k.data[i].co = v.co
    for _, y in hasil:
        bpy.data.objects.remove(y)


def tekstur_tangan(siap, n=2048):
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
    T.tulis('tangan-warna', T.srgb(T.sebar(w, isi, 10, rata)))
    halus = T.sebar(T.bising(n, 0.0011, 9, 2)(pos), isi)
    tinggi = (k - T.ndimage.gaussian_filter(k, 6)) * 11 + 0.16 * T.sebar(b2, isi) + 0.10 * halus
    xy = T.normal_drpd_tinggi(T.ndimage.gaussian_filter(tinggi, 0.8), 1.0)
    xy[~isi] = 0
    T.tulis('tangan-normal', T.cantum(xy))
    baca = lambda x: np.load(KERJA / f'tangan-ao-{x}.npy')[..., 0]
    ao = np.clip(np.minimum(np.maximum(baca('kanan0'), baca('kanan1')), baca('kiri')), 0.15, 1)
    kasar = T.ndimage.uniform_filter(T.sebar(0.60 + 0.05 * b2 + 0.08 * garis - 0.04 * b1, isi), 2)[1::2, 1::2]
    T.tulis('tangan-orm', np.stack([ao, kasar, np.zeros_like(ao)], -1))


def peringkat_cat():
    bpy.ops.wm.open_mainfile(filepath=str(KERJA / 'tangan-bentuk.blend'))
    siap = [bpy.data.objects[n] for n in ('kanan', 'kiri')]
    tekstur_tangan(siap)
    m = T.bahan('tangan', T.GAMBAR / 'tangan-warna.png', None, T.GAMBAR / 'tangan-orm.png', T.GAMBAR / 'tangan-normal.png')
    m.use_backface_culling = True
    for x in siap:
        x.data.materials.clear()
        x.data.materials.append(m)
        aktif = x.data.uv_layers.active.name
        for u in [u.name for u in x.data.uv_layers if u.name != aktif]:
            x.data.uv_layers.remove(x.data.uv_layers[u])
        for q in ('panel', 'putar'):
            if q in x.data.attributes:
                x.data.attributes.remove(x.data.attributes[q])
        x.select_set(True)
    bpy.data.objects['cengkam'].select_set(True)
    bpy.ops.wm.save_as_mainfile(filepath=str(KERJA / 'tangan.blend'))
    bpy.ops.export_scene.gltf(filepath=str(KERJA.parent / 'tangan.glb'), export_format='GLB', use_selection=True, export_animations=False, export_tangents=False, export_morph=True, export_morph_normal=True)


PERINGKAT = {'bentuk': peringkat_bentuk, 'cat': peringkat_cat}

if __name__ == '__main__':
    for nama in sys.argv[1:] or PERINGKAT:
        PERINGKAT[nama]()
        print('peringkat siap:', nama)
