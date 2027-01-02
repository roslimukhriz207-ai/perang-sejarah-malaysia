"""Membina semua orang dalam misi Bukit Kepong, satu fail bagi setiap kumpulan dalam resipi.py.

    python alat/model/orang.py <kumpulan> <peringkat ...>

    wajah     kepala, mata, kening dan rambut setiap orang, dengan tekstur; hasilnya binaan/model/kerja/<kumpulan>-wajah.blend
    kepala    eksport kepala sahaja, untuk memeriksa wajah sebelum pakaian dibuat
    pakaian   jahit semua pakaian kumpulan itu (almari.py)
    bakar     susun UV, bakar lipatan kain dan bayang sentuhan
    cat       lukis warna, normal dan ORM (cat.py), kemudian pasang bahan
    diam      eksport tanpa gerakan: binaan/model/<kumpulan>.glb
    gerak     pasang semua klip gerakan (gerak.py) dan eksport binaan/model/<kumpulan>.glb
"""
import subprocess
import sys

import bpy
import bmesh  # selepas bpy
import numpy as np
from mathutils import Vector
from mathutils.interpolate import poly_3d_calc
from mathutils.kdtree import KDTree

import almari
import badan
import busana
import cat
import gerak
import jala
import jauh
import resipi
import tekstur

KERJA = badan.KERJA
TINGGI_KEPALA = 0.152     # lelaki dewasa: pangkal tulang kepala ke puncak rambut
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
    bmesh.ops.delete(b, geom=[v for v in b.verts if v[asas].z < badan.LEHER or abs(v[asas].x) > 0.12], context='VERTS')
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
            return had['leher'] < z and p.x < 0.12
        return bool(had['kaki']) and had['kaki'][0] <= z < had['kaki'][1]
    if had.get('dada'):     # lelaki dewasa tidak berbaju: dada dan lengan atas ditanda, kemudian dipisahkan dalam peringkat cat
        tanda = b.faces.layers.int.new('dada')
        for f in b.faces:
            f[tanda] = not all(simpan(v) for v in f.verts)
        pinggang = lambda v: v[asas].z > 0.93
        bmesh.ops.delete(b, geom=[v for v in b.verts if not simpan(v) and not pinggang(v)], context='VERTS')
        bmesh.ops.delete(b, geom=[f for f in b.faces if f[tanda] and not all(pinggang(v) for v in f.verts)], context='FACES')
    else:
        bmesh.ops.delete(b, geom=[v for v in b.verts if not simpan(v)], context='VERTS')
    bmesh.ops.delete(b, geom=[v for v in b.verts if not v.link_faces], context='VERTS')
    # semua muka yang sudah ada dalam jala kepala dibuang, jadi kedua-dua jala berkongsi satu garis yang sama tepat di leher
    bmesh.ops.delete(b, geom=[f for f in b.faces if all(v[asas].z >= badan.LEHER and abs(v[asas].x) <= 0.12 for v in f.verts)], context='FACES')
    bmesh.ops.delete(b, geom=[v for v in b.verts if not v.link_faces], context='VERTS')
    tepi = [v[asas].z for v in b.verts if v.is_boundary and v[asas].z >= badan.LEHER]
    assert tepi and max(tepi) <= badan.LEHER + 0.026, max(tepi)
    o = jala.objek('kulit_badan', b)
    jala.pindah_berat(tubuh, o)
    return o


def samakan_leher(badan_, muka):
    """Garis sambungan di leher tidak boleh kelihatan: bucu yang sama mendapat normal yang sama dalam kedua-dua jala."""
    def baca(o):
        b = jala.baca(o)
        n = {v.index: v.normal.copy() for v in b.verts}
        berat = {v.index: sum(f.calc_area() for f in v.link_faces) for v in b.verts}
        tepi = [v.index for v in b.verts if v.is_boundary]
        b.free()
        return n, berat, tepi
    data = {o: baca(o) for o in (badan_, *muka)}
    titik = KDTree(len(data[badan_][2]))
    for i in data[badan_][2]:
        titik.insert(badan_.data.vertices[i].co, i)
    titik.balance()
    jumlah, pasang = {}, {o: {} for o in muka}
    for i in data[badan_][2]:
        jumlah[i] = data[badan_][0][i] * data[badan_][1][i]
    for o in muka:
        n, berat, tepi = data[o]
        for i in tepi:
            _, j, d = titik.find(o.data.vertices[i].co)
            if d < 2e-5:
                pasang[o][i] = j
                jumlah[j] += n[i] * berat[i] / len(muka)
        print('sambungan leher', o.name, len(pasang[o]), 'bucu')
        assert len(pasang[o]) >= 20, o.name
    kena = {j for q in pasang.values() for j in q.values()}
    for o in (badan_, *muka):
        n = data[o][0]
        for i, j in ({j: j for j in kena} if o is badan_ else pasang[o]).items():
            n[i] = jumlah[j].normalized()
        o.data.normals_split_custom_set_from_vertices([n[i] for i in range(len(o.data.vertices))])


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
def warna_bulu(a, bulu):
    a[..., :3] = 0.06 if bulu == 'hitam' else np.array(tekstur.BULU[bulu]) * 0.80
    return a


def warna_rambut(a, bulu='hitam'):        # hitam pekat dengan sedikit variasi helaian, atau warna lain dengan variasi yang sama banyak
    k = a[..., :3].mean(-1, keepdims=True)
    a[..., :3] = 0.055 + (k - k.mean()) * 0.22 if bulu == 'hitam' else np.array(tekstur.BULU[bulu]) * (1 + (k - k.mean()) * 2.2)
    return a


# ---------- misai dan janggut ----------
JAMBANG = {'misai': ('../janggut/clothes/rehmanpolanski_moustache_viking/', 'rehmanpolanski_moustache_viking', 'MoustacheViking.png', (0.75, 0.25, 0.25)),
           'janggut': ('../janggut/clothes/rehmanpolanski_beard_viking/', 'rehmanpolanski_beard_viking', 'BeardViking.png', (0.75, 0.0, 0.25))}
PETAK_RAMBUT = 0.75     # orang berjambang: gambar rambut mengambil tiga suku gambar, janggut dan misai di sebelah kanannya


def gambar_rambut(k, gaya, bulu, jambang):
    """Gambar rambut mengikut warna. jambang: satu gambar untuk rambut, janggut dan misai supaya semuanya satu bahan."""
    asal = badan.MH / f'hair/{gaya}/{gaya}_diffuse.png'
    nama = f'{k}-{gaya}' + ('' if bulu == 'hitam' else '-' + bulu) + ('-j' if jambang else '')
    if not jambang:
        return tekstur.gambar_kecil(asal, nama, 1024, lambda a: warna_rambut(a, bulu))
    def baca(fail, n):
        a = np.asarray(tekstur.Image.open(fail).convert('RGBA').resize((n, n), tekstur.Image.LANCZOS), np.float32) / 255
        return a.copy()
    semua, n = np.zeros((1024, 1024, 4), np.float32), int(1024 * PETAK_RAMBUT)
    semua[-n:, :n] = warna_rambut(baca(asal, n), bulu)
    for folder, _, fail, (x, y, s) in JAMBANG.values():
        a, m = baca(badan.MH / (folder + fail), int(1024 * s)), int(1024 * s)
        c = a[..., :3].mean(-1, keepdims=True)
        asas = np.array(tekstur.BULU[bulu]) if bulu != 'hitam' else np.array([0.062, 0.055, 0.052])
        a[..., :3] = asas * (0.60 + 0.80 * c)
        a0 = 1024 - int(1024 * y)
        semua[a0 - m:a0, int(1024 * x):int(1024 * x) + m] = a
    tekstur.GAMBAR.mkdir(parents=True, exist_ok=True)
    keluar = tekstur.GAMBAR / (nama + '.png')
    tekstur.Image.fromarray((np.clip(semua, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA').save(keluar)
    return keluar


def bentuk_jambang(o, nama, muka, pokok, j):
    """Jarangkan helai dan pendekkan ke arah dagu (janggut) atau ke arah hidung (misai), kemudian pastikan semuanya di luar kulit."""
    b = jala.baca(o)
    if nama == 'janggut':
        pulau = sorted(jala.pulau(b, b.loops.layers.uv.active), key=len)
        rawak = np.random.default_rng(7)
        bmesh.ops.delete(b, geom=[f for p in pulau[:-1] if rawak.random() > j.get('lebat', 0.55) for f in p], context='FACES')
        bmesh.ops.delete(b, geom=[v for v in b.verts if not v.link_faces], context='VERTS')
        z0, kali = min(v.co.z for v in muka.data.vertices if v.co.y < -0.085 and v.co.z > 1.41), j['janggut']
        for v in b.verts:
            if v.co.z < z0:
                v.co.z = z0 - (z0 - v.co.z) * kali
    else:
        z0, kali = max(v.co.z for v in b.verts), j['misai']
        rawak = np.random.default_rng(5)        # misai pendek juga lebih jarang dan lebih rapat ke bibir
        bmesh.ops.delete(b, geom=[f for p in jala.pulau(b, b.loops.layers.uv.active) if rawak.random() > 0.35 + 0.65 * kali for f in p], context='FACES')
        bmesh.ops.delete(b, geom=[v for v in b.verts if not v.link_faces], context='VERTS')
        for v in b.verts:
            v.co.z = z0 - (z0 - v.co.z) * (0.35 + 0.65 * kali)
            v.co.x *= 0.80 + 0.20 * kali
    b.to_mesh(o.data)
    b.free()
    if j[nama] < 1:      # yang pendek juga rapat ke muka
        rapat, tebal = (0.75, 0.004) if nama == 'janggut' else (1.15, 0.0022)
        for v in o.data.vertices:
            t, n, _, _ = pokok.find_nearest(v.co)
            d = (v.co - t).dot(n)
            if d > tebal:
                v.co -= n * (d - tebal) * min((1 - j[nama]) * rapat, 0.85)
    luar_kulit(o, pokok, 0.0015)


def warna_mata(a):          # putih mata tidak terlalu terang
    k = a[..., :3].max(-1) - a[..., :3].min(-1)
    iris = np.clip((k - 0.10) / 0.12, 0, 1)[..., None]
    kelabu = a[..., :3].mean(-1, keepdims=True)
    a[..., :3] = a[..., :3] * 0.84 * (1 - iris) + kelabu * np.array([1.55, 0.92, 0.55]) * iris
    return a


def warna_mata_cerah(a):       # biru, kelabu atau coklat muda: kekalkan warna gambar asal
    kelabu = a[..., :3].mean(-1, keepdims=True)
    a[..., :3] = (kelabu + (a[..., :3] - kelabu) * 0.55) * 0.78
    return a


def kad_kening(k, wajah):
    """Satu gambar 1024 dengan empat petak: bulu mata, kemudian kening setiap jenis. Pulangkan (fail, petak bagi setiap nama)."""
    nama = ['bulu_mata'] + sorted({(w['kening'], w.get('bulu', 'hitam')) for w in wajah.values()})
    assert len(nama) <= 9
    sisi = 2 if len(nama) <= 4 else 3
    n = 1024 // sisi
    semua, petak = np.zeros((1024, 1024, 4), np.float32), {}
    semua[..., :3] = 0.06
    for i, x in enumerate(nama):
        fail, bulu = (badan.MH / 'eyelashes/eyelashes01/eyelashes01.png', 'hitam') if x == 'bulu_mata' else (badan.MH / f'eyebrows/{x[0]}/{x[0]}.png', x[1])
        a = warna_bulu(np.asarray(tekstur.Image.open(fail).convert('RGBA').resize((n, n), tekstur.Image.LANCZOS), np.float32)[::-1] / 255, bulu)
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
    bahan_mata = {m: T.bahan('mata' + ('_' + m if m else ''), T.gambar_kecil(MH / f"eyes/materials/{m or 'brown_eye'}.png", k + '-mata' + ('-' + m if m else ''), 512, warna_mata if not m else warna_mata_cerah), kasar=0.10) for m in sorted({w.get('mata') for w in wajah.values()}, key=str)}
    kunci_rambut = lambda w: (badan.RAMBUT[w['rambut']], w.get('bulu', 'hitam'), bool(w.get('jambang')))
    bahan_rambut = {r: T.bahan('_'.join(['rambut', r[0], *([] if r[1:] == ('hitam', False) else [r[1], str(int(r[2]))])]), gambar_rambut(k, *r), kasar=0.62, alfa='MASK') for r in sorted({kunci_rambut(w) for w in wajah.values()})}
    # nada muka konstabel, supaya cerah kulit setiap orang ditentukan oleh resipi dan bukan oleh gambar asalnya
    contoh = T.lukis([kulit], 320)
    rujuk = T.nada_kepala(contoh, T.nada_kulit(T.baca_gambar(T.gambar_kulit('young_asian_male')), contoh['asal'][..., 0], contoh['asal'][..., 1]), contoh['isi'] & (contoh['asas'][..., 2] > 1.40))
    kongsi = {}         # normal dan ORM dikongsi oleh wajah yang memakai gambar kulit yang sama, kerana UV semuanya sama
    for n, w in wajah.items():
        orang = badan.manusia(tubuh)
        bpy.context.view_layer.update()
        badan.letak(orang, bentuk[n])
        bah = badan.pasang(orang, {'mata': badan.BAHAGIAN_MUKA['mata'], 'kening': (f"eyebrows/{w['kening']}/{w['kening']}", 'Eyebrows'), 'bulu_mata': badan.BAHAGIAN_MUKA['bulu_mata'],
                                   'rambut': ('hair/{0}/{0}'.format(badan.RAMBUT[w['rambut']]), 'Hair'), **{x: (JAMBANG[x][0] + JAMBANG[x][1], 'Hair') for x in JAMBANG if (w.get('jambang') or {}).get(x)}})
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
        bulu_muka = [x for x in JAMBANG if x in bah]
        for x in bulu_muka:
            bentuk_jambang(bah[x], x, muka, jala.bvh(muka), w['jambang'])
        p, kasar = T.tekstur_kulit(muka, bah['kening'], bah['bulu_mata'], bah['rambut'], N_KULIT, w, f'{k}-{n}', rujuk, [bah[x] for x in bulu_muka])
        if w['kulit'] not in kongsi:
            m = N_KULIT // 2
            kecil = T.ndimage.uniform_filter(T.sebar(kasar, p['isi']), 2)[1::2, 1::2]
            T.tulis(f'{k}-{n}-orm', np.stack([np.ones((m, m)), kecil, np.zeros((m, m))], -1))
            kongsi[w['kulit']] = n
        s = kongsi[w['kulit']]
        muka.data.materials.append(T.bahan('kulit_' + n, G / f'{k}-{n}-warna.png', None, G / f'{k}-{s}-orm.png', G / f'{k}-{s}-normal.png'))
        potong_mata(bah['mata'])
        pindah_uv(bah['kening'], petak[w['kening'], w.get('bulu', 'hitam')])
        pindah_uv(bah['bulu_mata'], petak['bulu_mata'])
        kad = jala.gabung('kening_' + n, [bah['kening'], bah['bulu_mata']])
        senarai = [(bah['mata'], 'mata_', bahan_mata[w.get('mata')]), (kad, 'kening_', bahan_kad), (bah['rambut'], 'rambut_', bahan_rambut[kunci_rambut(w)])]
        if bulu_muka:       # dicantum ke dalam rambut_<nama> selepas topi dipasang (almari.py)
            pindah_uv(bah['rambut'], (0, 0, PETAK_RAMBUT))
            bah['rambut']['petak_rambut'] = PETAK_RAMBUT
            for x in bulu_muka:
                pindah_uv(bah[x], JAMBANG[x][3])
            lapis = bah['rambut'].data.uv_layers.active.name
            for x in bulu_muka:
                bah[x].data.uv_layers.active.name = lapis
            senarai.append((jala.gabung('janggut_' + n, [bah[x] for x in bulu_muka]), 'janggut_', bahan_rambut[kunci_rambut(w)]))
        for o, nama, bahan in senarai:
            o.name = o.data.name = nama + n
            jala.tetap_berat(o, [{'head': 1.0}] * len(o.data.vertices))
            o.data.materials.append(bahan)
        for o in [muka] + [x[0] for x in senarai]:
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
    if k in almari.SELEPAS:
        simpan(k + '-pakaian')      # kain terakhir boleh dicuba semula tanpa menjahit semuanya
        almari.SELEPAS[k](bpy.data.objects, almari.S.Ukuran(bpy.data.objects['rangka']), resipi.KUMPULAN[k])
        almari.licinkan()
    almari.kira()
    simpan(k + '-pakaian')


def peringkat_set(k, i):
    buka(k + '-wajah')
    almari.jahit(k, resipi.KUMPULAN[k], i)
    simpan(f'{k}-set{i}')


def peringkat_bakar(k):
    o = buka(k + '-pakaian')
    berat = lambda x, _: cat.BERAT.get(x.name, 1.0)
    for nama, n, isi in cat.GAMBAR[k]:
        bpy.context.scene['skala_' + nama] = tekstur.susun([o[x] for x in isi], berat)
    tekstur.susun([o['kulit_badan']])
    for x in o:
        x.hide_render = True
    for nama, n, isi in cat.GAMBAR[k]:
        petak = [o[x] for x in isi]
        for x in isi:
            if x + '_tinggi' in o:
                tekstur.bakar(f'{k}-{x}-n', [o[x]], n, 'NORMAL', o[x + '_tinggi'], 4, petak)
        ao, sudah = np.ones((n // 2, n // 2, 3), np.float32), set()
        for set_ in cat.SET[k]:         # hanya pakaian yang dipakai bersama boleh membayangi satu sama lain
            baru = [o[x] for x in isi if x in set_ and x not in sudah]
            if not baru:
                continue
            for x in o:
                x.hide_render = x.name not in set_ and x.name != 'kulit_badan'
            tekstur.bakar(f'{k}-ao', baru, n // 2, 'AO', None, 32, petak)
            ao = np.minimum(ao, np.load(KERJA / f'{k}-ao.npy'))
            sudah |= {x.name for x in baru}
        assert sudah == set(isi), set(isi) - sudah
        np.save(KERJA / f'{k}-{nama}-ao.npy', ao)
    for x in o:
        x.hide_render = x.name not in cat.SET[k][0] and x.name != 'kulit_badan'
    tekstur.bakar(f'{k}-badan-ao', [o['kulit_badan']], cat.SAIZ_KULIT[k] // 2, 'AO', None, 32)
    (KERJA / f'{k}-ao.npy').unlink()
    simpan(k + '-bakar')


def peringkat_cat(k):
    o = buka(k + '-bakar')
    uk, G, T = almari.S.Ukuran(o['rangka']), tekstur.GAMBAR, tekstur
    for nama, n, isi in cat.GAMBAR[k]:
        rata = {x: np.load(f) for x in isi if (f := KERJA / f'{k}-{x}-n.npy').exists()}
        cat.lukis(k, nama, n, [o[x] for x in isi], uk, bpy.context.scene['skala_' + nama], rata, np.load(KERJA / f'{k}-{nama}-ao.npy'))
        for x in isi:
            warna = cat.GAYA[k].get(x, {}).get('faktor')
            o[x].data.materials.clear()
            o[x].data.materials.append(T.bahan(x, G / f'{k}-{nama}-warna.png', None if warna is None else tuple(T.heks(warna)), G / f'{k}-{nama}-orm.png', G / f'{k}-{nama}-normal.png'))
    wajah = resipi.KUMPULAN[k]
    satu = next(iter(wajah))
    cat.kulit_badan(k, wajah[satu], o['kulit_badan'], o['kulit_' + satu], np.load(KERJA / f'{k}-badan-ao.npy'))
    o['kulit_badan'].data.materials.clear()
    o['kulit_badan'].data.materials.append(T.bahan('kulit_badan', G / f'{k}-badan-warna.png', None, G / f'{k}-badan-orm.png', G / f'{k}-badan-normal.png'))
    for n, w in wajah.items():
        o['kulit_' + n]['nada'] = [float(x) for x in w['nada']]
    if 'dada' in o['kulit_badan'].data.attributes:      # kulit_penuh: lelaki tidak berbaju. kulit_badan: bahagian yang sama tanpa dada. Gambar dan UV dikongsi.
        penuh = o['kulit_badan'].copy()
        penuh.data = penuh.data.copy()
        bpy.context.scene.collection.objects.link(penuh)
        penuh.name = penuh.data.name = 'kulit_penuh'
        b = jala.baca(o['kulit_badan'])
        bmesh.ops.delete(b, geom=[f for f in b.faces if f[b.faces.layers.int['dada']]], context='FACES')
        bmesh.ops.delete(b, geom=[v for v in b.verts if not v.link_faces], context='VERTS')
        b.to_mesh(o['kulit_badan'].data)
        b.free()
        samakan_leher(penuh, [o['kulit_' + n] for n in wajah])
    samakan_leher(o['kulit_badan'], [o['kulit_' + n] for n in wajah])
    simpan(k + '-cat')


def bahagian_wajah(k):
    return [b + n for n in resipi.KUMPULAN[k] for b in ('kulit_', 'mata_', 'kening_', 'rambut_', 'janggut_') if b != 'janggut_' or b + n in bpy.data.objects]


def bahagian_penuh(k):
    return bahagian_wajah(k) + ['rambut_atas_' + n for n in resipi.KUMPULAN[k] if 'rambut_atas_' + n in bpy.data.objects] + almari.bahagian() + [n for n in ('kulit_badan', 'kulit_penuh') if n in bpy.data.objects]


def peringkat_diam(k):
    buka(k + '-cat')
    eksport(k, bahagian_penuh(k), False)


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
        for a in ('panel', 'putar', 'asas', 'nombor', 'dada'):
            if a in o[n].data.attributes:
                o[n].data.attributes.remove(o[n].data.attributes[a])
    bpy.ops.export_scene.gltf(filepath=str(KERJA.parent / (k + '.glb')), export_format='GLB', use_selection=True, export_skins=True, export_animations=animasi, export_tangents=False, export_extras=True,
                              export_animation_mode='ACTIONS', export_force_sampling=True, export_frame_step=1, export_optimize_animation_size=True, export_def_bones=False)


def gaya_badan(k):
    """Saiz kepala dan tempat mata sebenar kumpulan ini, untuk animasi."""
    if k not in ('wanita', 'budak_l', 'budak_p'):      # lelaki dewasa bersaiz sama seperti badan rujukan
        return None
    w = next(iter(resipi.KUMPULAN[k]))
    titik = lambda n: np.array([v.co for v in bpy.data.objects[n].data.vertices])
    pangkal = bpy.data.objects['rangka'].data.bones['head'].head_local
    m = titik('mata_' + w)
    return dict(sh=float((titik('rambut_' + w)[:, 2].max() - pangkal.z) / TINGGI_KEPALA), mata=Vector(m[m[:, 0] < 0].mean(0)))


LUAR_DALAM = {'wanita': [('kebaya', 'sarung_b'), ('baju_kurung', 'sarung')], 'budak_l': [('baju', 'seluar_pendek')], 'kampung': [('baju_melayu', 'sarung'), ('baju_melayu', 'seluar')], 'penyerang': [('baju_kampung', 'seluar_kampung')],
              'british': [('jaket', 'seluar')], 'portugis': [('jaket', 'seluar')]}


def samakan_berat(k):
    """Kain di bawah baju bergerak bersama baju itu, supaya tidak menembusinya apabila badan membongkok."""
    for luar, dalam in LUAR_DALAM.get(k, []):
        a, b = bpy.data.objects[luar], bpy.data.objects[dalam]
        nama = lambda o: [g.name for g in o.vertex_groups]
        na, nb = nama(a), nama(b)
        pokok = KDTree(len(a.data.vertices))
        for v in a.data.vertices:
            pokok.insert(v.co, v.index)
        pokok.balance()
        kelim = min(v.co.z for v in a.data.vertices)
        for v in b.data.vertices:
            t = min(max((v.co.z - kelim + 0.03) / 0.05, 0), 1)       # penuh dari 2 cm di atas kelim baju, hilang 3 cm di bawahnya
            if t == 0:
                continue
            w = {nb[e.group]: e.weight * (1 - t) for e in v.groups}
            dekat = pokok.find_n(v.co, 4)
            jum = sum(1 / (j + 1e-4) for _, _, j in dekat)
            for _, i, j in dekat:
                for e in a.data.vertices[i].groups:
                    w[na[e.group]] = w.get(na[e.group], 0) + t * e.weight / (j + 1e-4) / jum
            for g in b.vertex_groups:
                g.remove([v.index])
            for n, x in w.items():
                if x > 1e-3 and n in jala.TULANG:
                    (b.vertex_groups.get(n) or b.vertex_groups.new(name=n)).add([v.index], x, 'REPLACE')


def rapatkan(luar, dalam, simpan=0.04, masuk=0.02):
    """Baju labuh: paha yang dihayun meregangkan kain di antara dua kaki, jadi berat yang hampir sama pun tidak mencukupi.
    Kain di bawahnya mengikut tepat tempat terdekat pada baju itu, dirapatkan ke badan, dan dipotong `simpan` meter di atas kelim baju."""
    a, b = bpy.data.objects[luar], bpy.data.objects[dalam]
    kelim = min(v.co.z for v in a.data.vertices)
    busana.buang_atas([b], kelim + simpan)
    na, nb = ([g.name for g in o.vertex_groups] for o in (a, b))
    pokok = jala.bvh(a)
    arah = [v.normal.copy() for v in b.data.vertices]
    for v in b.data.vertices:
        t = min(max((v.co.z - kelim + 0.03) / 0.03, 0), 1)       # penuh dari kelim baju, hilang 3 cm di bawahnya
        if t == 0:
            continue
        w = {nb[e.group]: e.weight * (1 - t) for e in v.groups}
        titik, _, i, _ = pokok.find_nearest(v.co)
        muka = a.data.polygons[i].vertices
        for j, x in zip(muka, poly_3d_calc([a.data.vertices[j].co for j in muka], titik)):
            for e in a.data.vertices[j].groups:
                w[na[e.group]] = w.get(na[e.group], 0) + t * e.weight * x
        for g in b.vertex_groups:
            g.remove([v.index])
        for n, x in w.items():
            if x > 1e-3 and n in jala.TULANG:
                (b.vertex_groups.get(n) or b.vertex_groups.new(name=n)).add([v.index], x, 'REPLACE')
        v.co -= arah[v.index] * masuk * min(max((v.co.z - kelim) / 0.04, 0), 1)


def berat_duduk(o, lutut):
    """Kampung sentiasa duduk: kain di bawah lutut mengikut betis sepenuhnya supaya kelim depan jatuh ke buku lali, tidak terangkat oleh paha."""
    for v in o.data.vertices:
        t = min(max((lutut + 0.05 - v.co.z) / 0.12, 0), 1)
        for s in 'lr':
            a, b = o.vertex_groups['thigh_' + s], o.vertex_groups['calf_' + s]
            w = {e.group: e.weight for e in v.groups}
            x = w.get(a.index, 0)
            if x * t > 0:
                a.add([v.index], x * (1 - t), 'REPLACE')
                b.add([v.index], w.get(b.index, 0) + x * t, 'REPLACE')


def peringkat_gerak(k):
    buka(k + '-cat')
    samakan_berat(k)
    if k == 'wanita':
        rapatkan('baju_kurung', 'sarung')
    if k == 'kampung':
        berat_duduk(bpy.data.objects['sarung'], bpy.data.objects['rangka'].data.bones['calf_l'].head_local.z)
    gerak.bina(bpy.data.objects['rangka'], k, gaya=gaya_badan(k))
    simpan(k + '-gerak')


def peringkat_jauh(k):
    buka(k + '-gerak')
    n = bahagian_penuh(k)
    eksport(k, n + jauh.bina(k, n, LUAR_DALAM.get(k, [])), True)


def peringkat_kepala(k):
    buka(k + '-wajah')
    eksport(k, bahagian_wajah(k), False)


PERINGKAT = {'wajah': peringkat_wajah, 'pakaian': peringkat_pakaian, 'bakar': peringkat_bakar, 'cat': peringkat_cat, 'diam': peringkat_diam, 'gerak': peringkat_gerak, 'jauh': peringkat_jauh, 'kepala': peringkat_kepala}

if __name__ == '__main__':
    for nama in sys.argv[2:] or PERINGKAT:
        if nama.startswith('set'):
            peringkat_set(sys.argv[1], int(nama[3:]))
        else:
            PERINGKAT[nama](sys.argv[1])
        print('peringkat siap:', sys.argv[1], nama)
