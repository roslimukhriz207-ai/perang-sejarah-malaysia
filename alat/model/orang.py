"""Membina semua orang dalam misi Bukit Kepong, satu fail bagi setiap kumpulan dalam resipi.py.

    python alat/model/orang.py <kumpulan> <peringkat ...>

    wajah     kepala, mata, kening dan rambut setiap orang, dengan tekstur; hasilnya binaan/model/kerja/<kumpulan>-wajah.blend
    kepala    eksport kepala sahaja, untuk memeriksa wajah sebelum pakaian dibuat
    pakaian   jahit semua pakaian kumpulan itu (almari.py)
"""
import subprocess
import sys

import bpy
import bmesh  # selepas bpy
import numpy as np
from mathutils import Vector

import almari
import badan
import jala
import resipi
import tekstur

KERJA = badan.KERJA
N_KULIT = 1280      # kepatan sama seperti muka konstabel yang sudah diluluskan


def buka(nama):
    bpy.ops.wm.open_mainfile(filepath=str(KERJA / (nama + '.blend')))
    jala.TULANG.update(b.name for b in bpy.data.objects['rangka'].data.bones)
    return bpy.data.objects


def simpan(nama):
    KERJA.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(KERJA / (nama + '.blend')))


def _salin_vektor(o, nama, jenis, data):
    a = o.data.attributes.new(nama, jenis, 'POINT')
    a.data.foreach_set('vector' if jenis == 'FLOAT_VECTOR' else 'value', np.asarray(data, np.float32 if jenis == 'FLOAT_VECTOR' else np.int32).ravel())


def kulit_kepala_penuh(tubuh):
    """Jala kepala dan leher yang dikongsi oleh semua orang dalam fail: susunan bucu dan UV yang sama, hanya bentuknya berbeza.
    Dipotong di leher. Bahu dan dada tidak pernah wujud dalam jala ini, supaya tiada gambar kanak-kanak tanpa pakaian boleh dibuat."""
    b = jala.kumpulan(tubuh, 'body')
    asas = b.verts.layers.float_vector['asas']
    bmesh.ops.delete(b, geom=[v for v in b.verts if v[asas].z < 1.405 or abs(v[asas].x) > 0.12], context='VERTS')
    uv = b.loops.layers.uv.active
    for p in jala.pulau(b, uv):
        c = np.array([v[asas] for f in p for v in f.verts])
        dalam_mulut = len(p) < 600 and abs(c[:, 0]).max() < 0.05 and c[:, 2].min() > 1.40 and c[:, 2].max() < 1.53 and c[:, 1].max() < -0.02
        kantung_mata = len(p) < 400 and c[:, 2].min() > 1.50 and c[:, 2].max() < 1.60 and abs(c[:, 0]).max() < 0.06
        if kantung_mata:            # di belakang bola mata; tinggalkan jalur 4 mm di tepi kelopak
            depan = c[:, 1].min()
            bmesh.ops.delete(b, geom=[f for f in p if sum(v[asas].y for v in f.verts) / len(f.verts) > depan + 0.012], context='FACES')
        if dalam_mulut or len(p) < 12:
            bmesh.ops.delete(b, geom=p, context='FACES')
    bmesh.ops.delete(b, geom=[v for v in b.verts if not v.link_faces], context='VERTS')
    o = jala.objek('kulit', b)
    jala.pindah_berat(tubuh, o)
    return o


def kulit_badan(tubuh, had):
    """Leher bawah, lengan bawah, tangan dan (bagi yang perlu) kaki. Semua kawasan yang ditutup pakaian dibuang di sini, sebelum apa-apa disimpan."""
    b = jala.kumpulan(tubuh, 'body')
    asas = b.verts.layers.float_vector['asas']
    bahu, siku, tangan = Vector((0.177, -0.012, 1.312)), Vector((0.334, -0.011, 1.134)), Vector((0.458, -0.186, 1.016))

    def simpan(v):
        x, y, z = v[asas]
        p = Vector((abs(x), y, z))
        if p.x > 0.20 and z > 0.70:
            t = (p - bahu).dot((siku - bahu).normalized()) / (siku - bahu).length
            u = (p - siku).dot((tangan - siku).normalized()) / (tangan - siku).length
            return (t if t < 1 and u < 0.05 else 1 + max(u, 0)) > had['lengan']
        if z > 1.20:
            return had['leher'] < z < 1.432 and p.x < 0.12
        return bool(had['kaki']) and had['kaki'][0] <= z < had['kaki'][1]
    bmesh.ops.delete(b, geom=[v for v in b.verts if not simpan(v)], context='VERTS')
    bmesh.ops.delete(b, geom=[v for v in b.verts if not v.link_faces], context='VERTS')
    b.normal_update()
    for v in b.verts:       # di bawah tepi jala kepala supaya sambungannya tidak bercelah
        if 1.20 < v[asas].z:
            v.co -= v.normal * 0.0016 * min(max((v[asas].z - 1.385) / 0.02, 0), 1)
    o = jala.objek('kulit_badan', b)
    jala.pindah_berat(tubuh, o)
    return o


def luar_kulit(o, pokok, jarak=0.0022):
    """Tolak helai rambut yang tenggelam ke dalam kulit supaya sekurang-kurangnya `jarak` di luar."""
    for v in o.data.vertices:
        titik, n, _, _ = pokok.find_nearest(v.co)
        d = (v.co - titik).dot(n)
        if d < jarak and (v.co - titik).length < 0.03:
            v.co += n * (jarak - d)
    o.data.update()


def ikat_rambut(o, pokok, sanggul):
    """Rambut disikat ke belakang. sanggul: ekor diganti dengan sanggul bulat di belakang kepala. Jika tidak, ekor dipendekkan."""
    b = jala.baca(o)
    b.normal_update()
    ekor = [v for v in b.verts if (v.co - pokok.find_nearest(v.co)[0]).length > 0.021]
    titik = np.array([v.co for v in ekor])
    pangkal = titik[titik[:, 2] > np.percentile(titik[:, 2], 90)].mean(0)
    if not sanggul:
        hujung = pangkal[2] - 0.13
        for v in b.verts:
            if v.co.z < hujung + 0.06:      # mampatkan bahagian bawah, termasuk helai yang rapat di tengkuk
                v.co.z = hujung + 0.06 * float(np.exp((v.co.z - hujung - 0.06) / 0.06))
        b.to_mesh(o.data)
        b.free()
        return
    bmesh.ops.delete(b, geom=ekor, context='VERTS')
    b.to_mesh(o.data)
    b.free()
    # sanggul: helai dililit pada bulatan leper, rendah di belakang kepala
    kulit, n, _, _ = pokok.find_nearest(Vector((0, 0.20, pangkal[2] - 0.055)))
    paksi = n.normalized()
    kiri = Vector((1, 0, 0))
    atas = paksi.cross(kiri).normalized()
    pusat = kulit + paksi * 0.014
    ux, uy = tekstur.titik_legap(badan.MH / 'hair/ponytail01/ponytail01_diffuse.png')

    def f(u, v):
        a, t = 2 * np.pi * u, np.pi * 0.62 * v
        r = 0.036 * np.sin(max(t, 0.02)) * (1 + 0.035 * np.sin(9 * a + 5.5 * v))      # alur lilitan
        return pusat + kiri * (r * np.cos(a)) + atas * (r * 0.92 * np.sin(a)) + paksi * (0.026 * np.cos(t))
    s = jala.grid_objek('sanggul', f, 36, 9, 1, 1, True)
    for d in s.data.uv_layers.active.data:      # jalur sempit di kawasan paling legap, supaya helai melingkari sanggul
        d.uv = (ux + (d.uv.y - 0.5) * 0.030, uy + (abs(d.uv.x - 0.5) - 0.25) * 0.030)
    s.data.uv_layers.active.name = o.data.uv_layers.active.name
    jala.hadap_luar(s, pokok)
    jala.gabung(o.name, [o, s])


def potong_mata(o):
    """Buang separuh belakang bola mata dan kornea lut sinar, supaya bahannya boleh legap."""
    b = jala.baca(o)
    depan, uv = min(v.co.y for v in b.verts), b.loops.layers.uv.active
    alfa = tekstur.baca_gambar(badan.MH / 'eyes/materials/brown_eye.png', 'RGBA')[..., 3]

    def buang(f):
        q = sum((l[uv].uv for l in f.loops), Vector((0, 0))) / len(f.loops)
        return f.calc_center_median().y > depan + 0.014 or tekstur.ambil(alfa, np.array([q.x]), np.array([q.y]))[0] < 0.6
    bmesh.ops.delete(b, geom=[f for f in b.faces if buang(f)], context='FACES')
    b.to_mesh(o.data)
    b.free()


# ---------- warna gambar CC0 ----------
def hitam(a):
    a[..., :3] = 0.06
    return a


def warna_rambut(a):        # hitam pekat dengan sedikit variasi helaian
    k = a[..., :3].mean(-1, keepdims=True)
    a[..., :3] = 0.055 + (k - k.mean()) * 0.22
    return a


def warna_mata(a):          # putih mata tidak terlalu terang
    k = a[..., :3].max(-1) - a[..., :3].min(-1)
    iris = np.clip((k - 0.10) / 0.12, 0, 1)[..., None]
    kelabu = a[..., :3].mean(-1, keepdims=True)
    a[..., :3] = a[..., :3] * 0.84 * (1 - iris) + kelabu * np.array([1.55, 0.92, 0.55]) * iris
    return a


def kad_kening(k, wajah):
    """Satu gambar 1024 dengan empat petak: bulu mata, kemudian kening setiap jenis. Pulangkan (fail, petak bagi setiap nama)."""
    nama = ['bulu_mata'] + sorted({w['kening'] for w in wajah.values()})
    assert len(nama) <= 9
    sisi = 2 if len(nama) <= 4 else 3
    n = 1024 // sisi
    semua, petak = np.zeros((1024, 1024, 4), np.float32), {}
    semua[..., :3] = 0.06
    for i, x in enumerate(nama):
        fail = badan.MH / ('eyelashes/eyelashes01/eyelashes01.png' if x == 'bulu_mata' else f'eyebrows/{x}/{x}.png')
        a = hitam(np.asarray(tekstur.Image.open(fail).convert('RGBA').resize((n, n), tekstur.Image.LANCZOS), np.float32)[::-1] / 255)
        cx, cy = i % sisi, i // sisi
        semua[cy * n:(cy + 1) * n, cx * n:(cx + 1) * n] = a
        petak[x] = (cx * n / 1024, cy * n / 1024, n / 1024)
    tekstur.tulis(k + '-kad', semua)
    return tekstur.GAMBAR / (k + '-kad.png'), petak


def pindah_uv(o, petak):
    for d in o.data.uv_layers.active.data:
        d.uv = (petak[0] + min(max(d.uv.x, 0.002), 0.998) * petak[2], petak[1] + min(max(d.uv.y, 0.002), 0.998) * petak[2])


def peringkat_wajah(k):
    badan.sedia()
    wajah, tubuh = resipi.KUMPULAN[k], resipi.TUBUH[k]
    asas = badan.bentuk(badan.RESIPI)
    titik_tubuh = badan.bentuk(tubuh)
    bentuk = {n: badan.cantum_kepala(titik_tubuh, badan.bentuk(w), asas, tubuh['topi']) for n, w in wajah.items()}
    b, rangka, _ = badan.bina(tubuh, {})
    jala.TULANG.update(x.name for x in rangka.data.bones)
    _salin_vektor(b, 'asas', 'FLOAT_VECTOR', asas)
    _salin_vektor(b, 'nombor', 'INT', np.arange(len(asas)))
    kulit = kulit_kepala_penuh(b)
    kulit_badan(b, resipi.KULIT[k])
    skala = tekstur.susun([kulit])
    nombor = np.empty(len(kulit.data.vertices), np.int32)
    kulit.data.attributes['nombor'].data.foreach_get('value', nombor)
    fail_kad, petak = kad_kening(k, wajah)
    T, G, MH = tekstur, tekstur.GAMBAR, badan.MH
    bahan_kad = T.bahan('kening', fail_kad, kasar=1.0, alfa='BLEND')
    bahan_mata = T.bahan('mata', T.gambar_kecil(MH / 'eyes/materials/brown_eye.png', k + '-mata', 512, warna_mata), kasar=0.10)
    bahan_rambut = {r: T.bahan('rambut_' + r, T.gambar_kecil(MH / f'hair/{r}/{r}_diffuse.png', f'{k}-{r}', 1024, warna_rambut), kasar=0.62, alfa='MASK') for r in sorted({badan.RAMBUT[w['rambut']] for w in wajah.values()})}
    # nada muka konstabel, supaya cerah kulit setiap orang ditentukan oleh resipi dan bukan oleh gambar asalnya
    contoh = T.lukis([kulit], 320)
    rujuk = T.nada_kepala(contoh, T.nada_kulit(T.baca_gambar(T.gambar_kulit('young_asian_male')), contoh['asal'][..., 0], contoh['asal'][..., 1]), contoh['isi'] & (contoh['asas'][..., 2] > 1.40))
    kongsi = {}         # normal dan ORM dikongsi oleh wajah yang memakai gambar kulit yang sama, kerana UV semuanya sama
    for n, w in wajah.items():
        orang = badan.manusia(tubuh)
        bpy.context.view_layer.update()
        badan.letak(orang, bentuk[n])
        bah = badan.pasang(orang, {'mata': badan.BAHAGIAN_MUKA['mata'], 'kening': (f"eyebrows/{w['kening']}/{w['kening']}", 'Eyebrows'), 'bulu_mata': badan.BAHAGIAN_MUKA['bulu_mata'],
                                   'rambut': ('hair/{0}/{0}'.format(badan.RAMBUT[w['rambut']]), 'Hair')})
        bpy.context.view_layer.update()
        badan.tetapkan([orang, *bah.values()])
        bpy.data.objects.remove(orang)
        muka = kulit.copy()
        muka.data = kulit.data.copy()
        bpy.context.scene.collection.objects.link(muka)
        muka.name = muka.data.name = 'kulit_' + n
        muka.data.vertices.foreach_set('co', bentuk[n][nombor].astype(np.float32).ravel())
        muka.data.update()
        luar_kulit(bah['rambut'], jala.bvh(muka))
        if badan.RAMBUT[w['rambut']] == 'ponytail01':
            ikat_rambut(bah['rambut'], jala.bvh(muka), w['rambut'] == 'sanggul')
        p, kasar = T.tekstur_kulit(muka, bah['kening'], bah['bulu_mata'], bah['rambut'], N_KULIT, w, f'{k}-{n}', rujuk)
        if w['kulit'] not in kongsi:
            m = N_KULIT // 2
            kecil = T.ndimage.uniform_filter(T.sebar(kasar, p['isi']), 2)[1::2, 1::2]
            T.tulis(f'{k}-{n}-orm', np.stack([np.ones((m, m)), kecil, np.zeros((m, m))], -1))
            kongsi[w['kulit']] = n
        s = kongsi[w['kulit']]
        muka.data.materials.append(T.bahan('kulit_' + n, G / f'{k}-{n}-warna.png', None, G / f'{k}-{s}-orm.png', G / f'{k}-{s}-normal.png'))
        potong_mata(bah['mata'])
        pindah_uv(bah['kening'], petak[w['kening']])
        pindah_uv(bah['bulu_mata'], petak['bulu_mata'])
        kad = jala.gabung('kening_' + n, [bah['kening'], bah['bulu_mata']])
        for o, nama, bahan in ((bah['mata'], 'mata_', bahan_mata), (kad, 'kening_', bahan_kad), (bah['rambut'], 'rambut_', bahan_rambut[badan.RAMBUT[w['rambut']]])):
            o.name = o.data.name = nama + n
            jala.tetap_berat(o, [{'head': 1.0}] * len(o.data.vertices))
            o.data.materials.append(bahan)
        for o in (muka, bah['mata'], kad, bah['rambut']):
            for f in o.data.polygons:
                f.use_smooth = True
    bpy.data.objects.remove(kulit)
    # hanya kepala dan permukaan bantu untuk pakaian yang disimpan; permukaan badan dibuang
    x = jala.baca(b)
    d, i = x.verts.layers.deform.active, b.vertex_groups['helper-tights'].index
    bmesh.ops.delete(x, geom=[v for v in x.verts if i not in v[d]], context='VERTS')
    x.to_mesh(b.data)
    x.free()
    b.name = b.data.name = 'langgar'
    bpy.context.scene['skala_kulit'] = skala
    print('segi tiga', {o.name: sum(len(f.vertices) - 2 for f in o.data.polygons) for o in bpy.data.objects if o.type == 'MESH' and o.name != 'langgar'})
    simpan(k + '-wajah')


def peringkat_pakaian(k):
    """Setiap set pakaian dijahit serentak dalam proses sendiri, kemudian dikumpulkan ke dalam satu fail."""
    lain = {i: subprocess.Popen([sys.executable, __file__, k, f'set{i}']) for i in range(1, len(almari.KUMPULAN[k]))}
    buka(k + '-wajah')
    almari.jahit(k, resipi.KUMPULAN[k])
    ada = set(bpy.data.objects.keys())
    for i, p in lain.items():
        if p.wait():
            raise SystemExit(f'set {i} gagal')
        fail = KERJA / f'{k}-set{i}.blend'
        with bpy.data.libraries.load(str(fail)) as (dari, ke):
            ke.objects = [n for n in dari.objects if n not in ada]
        for o in ke.objects:
            bpy.context.scene.collection.objects.link(o)
        fail.unlink()
    almari.kira()
    simpan(k + '-pakaian')


def peringkat_set(k, i):
    buka(k + '-wajah')
    almari.jahit(k, resipi.KUMPULAN[k], i)
    simpan(f'{k}-set{i}')


def bahagian_wajah(k):
    return [b + n for n in resipi.KUMPULAN[k] for b in ('kulit_', 'mata_', 'kening_', 'rambut_')]


def eksport(k, nama, animasi):
    o = bpy.data.objects
    for x in o:
        x.hide_set(False)
        x.select_set(x.name in nama or x.name in ('rangka', 'soket_raifel'))
    for n in nama:
        o[n].parent = o['rangka']
        if not o[n].modifiers:
            o[n].modifiers.new('rangka', 'ARMATURE').object = o['rangka']
        for lapis in [u.name for u in o[n].data.uv_layers if u.name == 'asal']:
            o[n].data.uv_layers.remove(o[n].data.uv_layers[lapis])
        for a in ('panel', 'putar', 'asas', 'nombor'):
            if a in o[n].data.attributes:
                o[n].data.attributes.remove(o[n].data.attributes[a])
    bpy.ops.export_scene.gltf(filepath=str(KERJA.parent / (k + '.glb')), export_format='GLB', use_selection=True, export_skins=True, export_animations=animasi, export_tangents=False,
                              export_animation_mode='ACTIONS', export_force_sampling=True, export_frame_step=1, export_optimize_animation_size=True, export_def_bones=False)


def peringkat_kepala(k):
    buka(k + '-wajah')
    eksport(k, bahagian_wajah(k), False)


PERINGKAT = {'wajah': peringkat_wajah, 'pakaian': peringkat_pakaian, 'kepala': peringkat_kepala}

if __name__ == '__main__':
    for nama in sys.argv[2:] or PERINGKAT:
        if nama.startswith('set'):
            peringkat_set(sys.argv[1], int(nama[3:]))
        else:
            PERINGKAT[nama](sys.argv[1])
        print('peringkat siap:', sys.argv[1], nama)
