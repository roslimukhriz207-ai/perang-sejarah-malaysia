"""Tiga rumpun rumput daripada bilah yang melengkung. Warnanya diambil daripada gambar tanah rumput supaya sepadan.

Jalankan: python alat/model/rumput.py
"""
import bpy
import numpy as np
from PIL import Image

import badan
import tekstur as T

# bilangan bilah, tinggi (m), jejari rumpun, lentur, bahagian bilah kering
RUMPUN = [(44, (0.12, 0.27), 0.22, 0.60, 0.10), (38, (0.18, 0.38), 0.18, 0.50, 0.14), (50, (0.07, 0.18), 0.27, 0.75, 0.20)]
RUAS = 3


def palet():
    """Hijau dan kering yang biasa dalam gambar sparse_grass (Poly Haven), linear."""
    a = np.asarray(Image.open(badan.AKAR / 'binaan/sumber/polyhaven/sparse_grass_diff.jpg').convert('RGB').resize((512, 512), Image.BOX)) / 255.0
    a = T.linear(a.reshape(-1, 3))
    hijau = a[a[:, 1] > a[:, 0] * 1.08]
    kering = a[(a[:, 0] > a[:, 1] * 1.05) & (a.sum(1) > np.percentile(a.sum(1), 85))]
    return np.percentile(hijau, 80, axis=0), np.percentile(kering, 60, axis=0)


def rumpun(benih, bil, tinggi, jejari, lentur, kering, warna_h, warna_k):
    r = np.random.default_rng(benih)
    titik, normal, warna, muka = [], [], [], []
    for _ in range(bil):
        a, d = r.uniform(0, 2 * np.pi), jejari * np.sqrt(r.uniform())
        kaki = np.array([np.cos(a) * d, -0.02, np.sin(a) * d])
        arah = a + r.normal(0, 0.7)                                   # bilah merebah keluar dari rumpun
        ke, sisi = np.array([np.cos(arah), 0, np.sin(arah)]), np.array([-np.sin(arah), 0, np.cos(arah)])
        t, lebar, condong = r.uniform(*tinggi), r.uniform(0.0050, 0.0095), lentur * r.uniform(0.35, 1.25)
        mati = r.uniform() < kering
        w = (warna_k * 1.5 if mati else warna_h * np.array([1.5, 2.1, 1.9])) * r.uniform(0.75, 1.3) * np.array([r.uniform(0.9, 1.15), 1, r.uniform(0.85, 1.1)])
        asas = len(titik)
        for i in range(RUAS + 1):
            u = i / RUAS
            p = kaki + ke * t * condong * u ** 1.8 + np.array([0, (t + 0.02) * u * (1 - 0.28 * condong * u), 0])
            n = np.array([0, 1, 0]) * 0.75 - ke * 0.4 * (1 - u) + ke * 0.15
            gelap = 0.42 + 0.78 * u                                   # pangkal gelap kerana terlindung oleh bilah lain
            for q in ((-1, 1) if i < RUAS else (0,)):
                titik.append(p + sisi * q * lebar * (1 - 0.55 * u ** 2))
                normal.append((n + sisi * q * 0.35) / np.linalg.norm(n + sisi * q * 0.35))
                warna.append(w * gelap)
        for i in range(RUAS - 1):
            b = asas + i * 2
            muka += [(b, b + 1, b + 3), (b, b + 3, b + 2)]
        b = asas + (RUAS - 1) * 2
        muka.append((b, b + 1, b + 2))
    return np.array(titik), np.array(normal), np.array(warna), muka


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    m = bpy.data.materials.new('rumput')
    m.use_nodes = True
    p, c = m.node_tree.nodes['Principled BSDF'], m.node_tree.nodes.new('ShaderNodeVertexColor')
    c.layer_name = 'Color'
    m.node_tree.links.new(c.outputs['Color'], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = 0.75
    hijau, kering = palet()
    print('warna', hijau.round(3), kering.round(3))
    ke = lambda q: np.stack([q[:, 0], -q[:, 2], q[:, 1]], -1)         # y ke atas menjadi z ke atas (Blender)
    for k, x in enumerate(RUMPUN):
        titik, normal, warna, muka = rumpun(40 + k, *x, hijau, kering)
        me = bpy.data.meshes.new(f'rumpun{k}')
        me.from_pydata(ke(titik).tolist(), [], muka)
        me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.c_[warna, np.ones(len(warna))].ravel())
        me.normals_split_custom_set_from_vertices(ke(normal).tolist())
        me.materials.append(m)
        o = bpy.data.objects.new(f'rumpun{k}', me)
        bpy.context.scene.collection.objects.link(o)
        o.select_set(True)
        print('rumpun', k, 'segi tiga', len(muka), 'tinggi', round(float(titik[:, 1].max()), 3))
    bpy.ops.export_scene.gltf(filepath=str(badan.KERJA.parent / 'rumput.glb'), export_format='GLB', use_selection=True, export_animations=False,
                              export_vertex_color='MATERIAL', export_tangents=False)
