"""Tiga karung pasir guni yang kembung, kendur dan ditindih, untuk kubu di Bukit Kepong.

Dua helai kain rata dijahit di tepi, diisi (tekanan dari dalam) dan dihimpit karung lain dari atas, bawah dan sisi.
Kedut di tepi jahitan terbentuk sendiri kerana kain tidak boleh meregang.
Jalankan: python alat/model/karung.py
"""
from multiprocessing import Pool

import bpy  # noqa: F401  mesti sebelum bmesh dalam modul lain
import numpy as np
from PIL import Image
from scipy import ndimage

import badan
import tekstur as T

P, L = 0.96, 0.73                 # kain rata sebelum diisi, meter
N = 4                             # kain simulasi N kali lebih halus daripada jala permainan
NU, NV = 22, 15                   # petak jala permainan setiap helai
SAIZ = (0.755, 0.325, 0.505)      # karung yang siap: panjang, tinggi, dalam
PETAK = 2.25                      # meter kain yang diliputi oleh satu gambar bentuk
GAMBAR = 1024
TEKANAN = 0.0009
LENTUR = 0.13
LENDUT = 0.035
LANGKAH = 130
TENUN = 0.21                      # meter bagi satu jubin tenunan guni


def simulasi(benih):
    """Kedudukan dua helai kain: [2, NU*N+1, NV*N+1, 3]. Paksi: x panjang, y ke atas, z dalam."""
    r = np.random.default_rng(benih)
    nu, nv = NU * N + 1, NV * N + 1
    du, dv = P / (nu - 1), L / (nv - 1)
    s, t = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(-1, 1, nv), indexing='ij')
    a, h, d = SAIZ[0] / 2, SAIZ[1] / 2, SAIZ[2] / 2
    # bentuk mula: karung yang sudah berisi; satu hujung lebih penuh, dan sisinya tidak betul-betul selari
    serong = r.uniform(-1, 1, 6)
    penuh = 1 + 0.10 * serong[0] * s + 0.06 * serong[1] * t
    X = np.zeros((2, nu, nv, 3))
    X[..., 0] = a * np.sign(s) * np.abs(s) ** 0.80 * (1 + 0.03 * serong[2] * t)
    X[..., 2] = d * np.sign(t) * np.abs(t) ** 0.72 * (1 + 0.05 * serong[3] * s)
    y = h * ((1 - np.abs(s) ** 5) * (1 - np.abs(t) ** 4)) ** 0.42 * penuh
    X[0, ..., 1], X[1, ..., 1] = y, -y
    # jahitan turun naik di sekeliling karung, lebih rendah di tengah kerana pasir mendap
    pinggir = [np.s_[0, :], np.s_[-1, :], np.s_[:, 0], np.s_[:, -1]]
    condong = ndimage.gaussian_filter(r.normal(size=(nu, nv)), 14) * 0.22 - 0.02
    bonjol = [ndimage.gaussian_filter(r.normal(size=(nu, nv)), 11) * 0.16 for _ in range(3)]      # ketulan pasir
    asal = X[0].copy()
    asal[..., 1] = condong
    X += (ndimage.gaussian_filter(r.normal(size=X.shape), (0, 2.5, 2.5, 0)) * 0.035) * np.array([0.3, 1, 0.3])
    lama = X.copy()
    regang = [((1, 0), du), ((0, 1), dv), ((1, 1), np.hypot(du, dv)), ((1, -1), np.hypot(du, dv))]
    for i in range(LANGKAH):
        cepat = (X - lama) * 0.85
        lama = X.copy()
        X = X + cepat
        n = np.cross(np.gradient(X, axis=2), np.gradient(X, axis=1))
        n[1] *= -1
        X += n / (du * dv) * TEKANAN * penuh[None, ..., None]
        X[..., 1] -= 0.00008
        for _ in range(8):
            for (iu, iv), panjang in regang:
                for warna in (0, 1):       # dua kumpulan supaya setiap titik hanya disentuh sekali serentak
                    q = _hiris(X, iu, iv, warna)
                    A, B = X[q[0]], X[q[1]]
                    e = B - A
                    j = np.linalg.norm(e, axis=-1, keepdims=True) + 1e-9
                    kuat = 0.5 if iu * iv == 0 else 0.10
                    f = kuat * (j - panjang) / j * e
                    X[q[0]] = A + f
                    X[q[1]] = B - f
            for paksi in (1, 2):           # kain guni tebal: lentur dilicinkan sedikit
                tengah = [slice(None)] * 3
                tengah[paksi] = slice(1, -1)
                X[tuple(tengah)] += LENTUR * (np.roll(X, 1, paksi) + np.roll(X, -1, paksi) - 2 * X)[tuple(tengah)]
            tepi = (X[0] + X[1]) / 2       # jahitan menyatukan dua helai, dan kekal hampir di tengah tinggi karung
            tepi += 0.02 * (asal - tepi)
            for q in pinggir:
                X[0][q] = X[1][q] = tepi[q]
            # karung jiran: setiap karung terletak di atas sambungan dua karung di bawahnya, jadi hujungnya melentur turun
            u = np.clip(X[..., 0] / a, -1, 1)
            X[..., 1] = np.clip(X[..., 1], -h - 0.022 + LENDUT * (1 - (1 - np.abs(u)) ** 2) + bonjol[1], h - LENDUT * u * u + bonjol[0])
            v = X[..., 1] / h
            lx, lz = a * (1 + 0.03 * serong[4] * X[..., 2] / d), d * (1.0 - 0.07 * v + 0.04 * serong[5] * u) + bonjol[2]
            jauh = (np.abs(X[..., 0] / lx) ** 5 + np.abs(X[..., 2] / lz) ** 5) ** 0.2
            X[..., [0, 2]] /= np.maximum(jauh, 1)[..., None]
    return X


def _hiris(X, iu, iv, warna):
    nu, nv = X.shape[1:3]
    if iu == 1 and iv == 0:
        a = np.s_[:, warna:nu - 1:2, :]
        return a, np.s_[:, warna + 1:nu:2, :]
    if iu == 0:
        return np.s_[:, :, warna:nv - 1:2], np.s_[:, :, warna + 1:nv:2]
    if iv == 1:
        return np.s_[:, warna:nu - 1:2, :nv - 1], np.s_[:, warna + 1:nu:2, 1:]
    return np.s_[:, warna:nu - 1:2, 1:], np.s_[:, warna + 1:nu:2, :nv - 1]


# ---------- jala permainan, gambar bentuk dan bahan ----------
def _petak(k, helai):
    """Sudut petak kain dalam gambar, meter: dua helai sebaris, satu baris bagi setiap karung."""
    return 0.08 + helai * 1.09, 0.008 + k * 0.7475


def _satuan(n):
    return n / (np.linalg.norm(n, axis=-1, keepdims=True) + 1e-12)


def _normal(X, helai):
    n = _satuan(np.cross(np.gradient(X, axis=1), np.gradient(X, axis=0)))
    return -n if helai else n


def _bucu(X, helai):
    """Kedudukan dan normal jala permainan: setiap titik ke-N kain simulasi, selepas dilicinkan."""
    halus = np.stack([ndimage.gaussian_filter(X[..., c], 1.4, mode='nearest') for c in range(3)], -1)
    for q in (np.s_[0, :], np.s_[-1, :], np.s_[:, 0], np.s_[:, -1]):
        halus[q] = X[q]                                    # dua helai mesti bertemu di jahitan
    n = _satuan(np.stack([ndimage.gaussian_filter(_normal(halus, helai)[..., c], 2.0, mode='nearest') for c in range(3)], -1))
    return halus[::N, ::N], n[::N, ::N]


def gambar_bentuk(semua):
    """R = bayang, G dan B = arah permukaan (kedut, kelim dan jahitan) sepanjang u dan v glTF."""
    px = GAMBAR / PETAK
    hasil = np.zeros((GAMBAR, GAMBAR, 3))
    hasil[...] = (1, 0.5, 0.5)
    for k, X in enumerate(semua):
        for helai in (0, 1):
            x0, y0 = _petak(k, helai)
            kolum, baris = np.arange(int(x0 * px) - 3, int((x0 + P) * px) + 4), np.arange(int(y0 * px) - 2, int((y0 + L) * px) + 3)
            s = np.clip(((kolum + 0.5) / px - x0) / P, 0, 1)
            t = np.clip(((baris + 0.5) / px - y0) / L, 0, 1)
            S_, T_ = np.meshgrid(s, t, indexing='ij')
            ambil = lambda A, order=1: np.stack([ndimage.map_coordinates(A[..., c], [S_ * (A.shape[0] - 1), T_ * (A.shape[1] - 1)], order=order, mode='nearest') for c in range(3)], -1)
            tinggi, (_, n_kasar) = ambil(X[helai], 3), _bucu(X[helai], helai)
            nh, nl = _normal(tinggi, helai), _satuan(ambil(n_kasar))
            tu = np.gradient(ambil(_bucu(X[helai], helai)[0], 1), axis=0)
            tu = _satuan(tu - nl * (tu * nl).sum(-1, keepdims=True))
            tv = np.cross(nl, tu) * (1 if helai else -1)   # arah v dalam gambar
            nz = np.maximum((nh * nl).sum(-1), 0.35)
            gx, gy = (nh * tu).sum(-1) / nz, (nh * tv).sum(-1) / nz
            # butiran yang terlalu kecil untuk simulasi: kelim 14 mm, jahitan, dan kedut halus tegak pada sisi
            r = np.random.default_rng(90 + k * 2 + helai)
            tepi = np.minimum(np.minimum(S_, 1 - S_) * P, np.minimum(T_, 1 - T_) * L) * 1000
            sepanjang = np.where(np.minimum(S_, 1 - S_) * P < np.minimum(T_, 1 - T_) * L, T_ * L, S_ * P) * 1000
            kelim = 1.6 / (1 + np.exp((tepi - 14) * 1.2))
            jahit = 1.3 * np.exp(-((tepi - 9) / 1.6) ** 2) * (0.5 + 0.5 * np.tanh(4 * np.sin(sepanjang * 2 * np.pi / 11)))
            sisi = np.clip(1 - np.abs(nl[..., 1]), 0, 1) ** 1.5
            kedut = ndimage.gaussian_filter(r.normal(size=S_.shape), (5, 26)) * 30 * 1.5 * sisi + ndimage.gaussian_filter(r.normal(size=S_.shape), (9, 8)) * 28 * 1.6
            h = (kelim - jahit + kedut) / 1000 * px
            gx -= np.gradient(h, axis=0)
            gy -= np.gradient(h, axis=1)
            n = _satuan(np.stack([gx, gy, np.ones_like(gx)], -1))
            # lekuk antara kedut gelap; bahagian bawah tertutup oleh karung lain
            lekuk = np.stack([ndimage.gaussian_filter(tinggi[..., c], 7, mode='nearest') for c in range(3)], -1) - tinggi
            ao = 1 - np.clip((lekuk * nh).sum(-1) * 130, 0, 0.75) - 0.35 * np.clip(jahit, 0, 1)
            bawah = np.clip((tinggi[..., 1] + SAIZ[1] / 2 + 0.03) / 0.11, 0, 1)
            ao = np.clip(ao, 0, 1) * (0.42 + 0.58 * bawah * bawah * (3 - 2 * bawah))
            hasil[np.ix_(baris, kolum)] = np.stack([ao, 0.5 + 0.5 * n[..., 0], 0.5 - 0.5 * n[..., 1]], -1).transpose(1, 0, 2)
    T.tulis('karung-bentuk', hasil)


def _ikat(sudut, arah, r):
    """Hujung sudut yang diikat dengan tali guni: kain yang mengembang keluar dari leher yang dicekik, dan tali di lehernya."""
    ke = arah / np.linalg.norm(arah)
    sisi = np.cross(ke, (0, 1, 0))
    sisi /= np.linalg.norm(sisi)
    naik = np.cross(sisi, ke)
    bucu, muka, warna = [], [], []

    def tiub(jarak, jejari, segi, goyang, w):
        asas = len(bucu)
        for j, q in zip(jarak, jejari):
            for i in range(segi):
                a = 2 * np.pi * i / segi
                g = q * (1 + goyang * r.uniform(-1, 1) * (j > 0.02))
                bucu.append(sudut + ke * (j + goyang * r.uniform(-0.008, 0.008) * (j > 0.02)) + (sisi * np.cos(a) + naik * np.sin(a) * 0.8) * g)
                warna.append(w * (0.55 if j == jarak[-1] else 1))
        for b in range(len(jarak) - 1):
            for i in range(segi):
                p, q = asas + b * segi + i, asas + b * segi + (i + 1) % segi
                muka.extend([(p, q, q + segi), (p, q + segi, p + segi)])
    tiub([-0.030, 0.008, 0.030, 0.052], [0.034, 0.012, 0.021, 0.027], 7, 0.35, np.array([0.80, 0.74, 0.66]))
    tiub([0.001, 0.008, 0.015], [0.012, 0.0175, 0.012], 7, 0, np.array([1.25, 1.15, 0.95]))
    return np.array(bucu), muka, np.array(warna)


def bina(semua):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    m = bpy.data.materials.new('karung')
    m.use_nodes = m.use_backface_culling = True
    n, sambung = m.node_tree.nodes, m.node_tree.links
    p = n['Principled BSDF']
    p.inputs['Roughness'].default_value, p.inputs['Metallic'].default_value = 0.95, 0

    def gambar(fail, jenis, ulang=None):
        t = n.new('ShaderNodeTexImage')
        t.image = bpy.data.images.load(str(fail))
        t.image.colorspace_settings.name = jenis
        if ulang:
            k, uv = n.new('ShaderNodeMapping'), n.new('ShaderNodeUVMap')
            k.inputs['Scale'].default_value = (ulang, ulang, 1)
            uv.uv_map = 'UVMap'
            sambung.new(uv.outputs['UV'], k.inputs['Vector'])
            sambung.new(k.outputs['Vector'], t.inputs['Vector'])
        return t.outputs['Color']
    warna = n.new('ShaderNodeMix')
    warna.data_type, warna.blend_type = 'RGBA', 'MULTIPLY'
    warna.inputs['Factor'].default_value = 1
    masuk = [q for q in warna.inputs if q.type == 'RGBA']
    bucu_warna = n.new('ShaderNodeVertexColor')
    bucu_warna.layer_name = 'Color'
    sambung.new(gambar(T.GAMBAR / 'karung-tenun.jpg', 'sRGB', PETAK / TENUN), masuk[0])
    sambung.new(bucu_warna.outputs['Color'], masuk[1])
    sambung.new(next(q for q in warna.outputs if q.type == 'RGBA'), p.inputs['Base Color'])
    k = n.new('ShaderNodeNormalMap')
    sambung.new(gambar(T.GAMBAR / 'karung-tenun-n.jpg', 'Non-Color', PETAK / TENUN), k.inputs['Color'])
    sambung.new(k.outputs['Normal'], p.inputs['Normal'])
    kump = bpy.data.node_groups.new('glTF Material Output', 'ShaderNodeTree')
    kump.interface.new_socket('Occlusion', in_out='INPUT', socket_type='NodeSocketFloat')
    g = n.new('ShaderNodeGroup')
    g.node_tree = kump
    pisah = n.new('ShaderNodeSeparateColor')
    sambung.new(gambar(T.GAMBAR / 'karung-bentuk.png', 'Non-Color'), pisah.inputs['Color'])
    sambung.new(pisah.outputs['Red'], g.inputs['Occlusion'])

    for k, X in enumerate(semua):
        r = np.random.default_rng(300 + k)
        titik, normal, uv, muka, warna = [], [], [], [], []
        for helai in (0, 1):
            pos, nor = _bucu(X[helai], helai)
            asas = len(titik) and sum(len(t) for t in titik)
            x0, y0 = _petak(k, helai)
            s, t = np.meshgrid(np.linspace(0, 1, NU + 1), np.linspace(0, 1, NV + 1), indexing='ij')
            titik.append(pos.reshape(-1, 3))
            normal.append(nor.reshape(-1, 3))
            uv.append(np.stack([(x0 + s * P) / PETAK, (y0 + t * L) / PETAK], -1).reshape(-1, 2))
            # kotoran: lebih gelap dan lebih merah di bawah, bertompok di tempat lain
            kotor = np.clip(0.55 - pos[..., 1] / SAIZ[1] * 0.9 + ndimage.gaussian_filter(r.normal(size=s.shape), 2.2) * 1.6, 0, 1)[..., None]
            warna.append(((1 - kotor) * np.array([1.0, 0.98, 0.93]) + kotor * np.array([0.60, 0.47, 0.36])).reshape(-1, 3))
            for i in range(NU):
                for j in range(NV):
                    a, b, c, d = (asas + (i + u) * (NV + 1) + j + v for u, v in ((0, 0), (1, 0), (1, 1), (0, 1)))
                    muka += [(a, d, c), (a, c, b)] if helai == 0 else [(a, b, c), (a, c, d)]
        sudut = X[0][-1, -1]
        b, f, w = _ikat(sudut, np.array([sudut[0], -0.10, sudut[2] * 1.5]), r)
        asas = sum(len(t) for t in titik)
        x0, y0 = _petak(k, 0)
        pusat = b.mean(0)
        titik.append(b)
        normal.append(_satuan(b - pusat - np.outer((b - pusat) @ _satuan(sudut), _satuan(sudut))))
        uv.append((np.array([x0 + P * 0.5, y0 + L * 0.5]) + (b - pusat)[:, :2]) / PETAK)
        warna.append(w)
        muka += [tuple(asas + i for i in q) for q in f]
        titik, normal, uv, warna = (np.concatenate(q) for q in (titik, normal, uv, warna))
        ke = lambda q: np.stack([q[:, 0], -q[:, 2], q[:, 1]], -1)     # y ke atas menjadi z ke atas (Blender)
        me = bpy.data.meshes.new(f'karung{k}')
        me.from_pydata(ke(titik).tolist(), [], muka)
        lapis = me.uv_layers.new(name='UVMap')
        gelung = np.empty(len(me.loops), np.int32)
        me.loops.foreach_get('vertex_index', gelung)
        lapis.data.foreach_set('uv', uv[gelung].ravel())
        c = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
        c.data.foreach_set('color', np.c_[warna, np.ones(len(warna))].ravel())
        me.normals_split_custom_set_from_vertices(ke(normal).tolist())
        me.materials.append(m)
        o = bpy.data.objects.new(f'karung{k}', me)
        bpy.context.scene.collection.objects.link(o)
        o.select_set(True)
        print('karung', k, 'segi tiga', len(muka), 'saiz', np.ptp(titik, axis=0).round(3))
    bpy.ops.export_scene.gltf(filepath=str(badan.KERJA.parent / 'karung.glb'), export_format='GLB', use_selection=True, export_animations=False,
                              export_vertex_color='MATERIAL', export_tangents=False)


if __name__ == '__main__':
    badan.KERJA.mkdir(parents=True, exist_ok=True)
    T.GAMBAR.mkdir(parents=True, exist_ok=True)
    for asal, siap in (('hessian_230_diff', 'karung-tenun'), ('hessian_230_nor_gl', 'karung-tenun-n')):
        Image.open(badan.AKAR / f'binaan/sumber/polyhaven/{asal}.jpg').convert('RGB').resize((1024, 1024), Image.LANCZOS).save(T.GAMBAR / f'{siap}.jpg', quality=95)
    with Pool(3) as kolam:
        semua = kolam.map(simulasi, (11, 12, 13))
    gambar_bentuk(semua)
    bina(semua)
