"""Pelita tangan di tangga balai: model Lantern_01 daripada Poly Haven (Rajil Jose Macatangay, CC0), diringankan.

Tingginya 0.29 m, asalnya di tapaknya. Kacanya diberi nama `Lantern_01_glass` supaya permainan boleh menyalakannya.
Jalankan: python alat/model/pelita.py
"""
import bpy

import badan

SEGI = 3600

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(badan.KERJA.parent.parent / 'sumber/polyhaven/Lantern_01/Lantern_01_1k.gltf'))
jala = [o for o in bpy.data.objects if o.type == 'MESH']
jumlah = 0
for o in jala:
    print('asal', o.name, len(o.data.polygons), [m.name for m in o.data.materials], [round(x, 3) for x in o.dimensions])
    jumlah += sum(len(p.vertices) - 2 for p in o.data.polygons)
for o in jala:
    bpy.context.view_layer.objects.active = o
    m = o.modifiers.new('ringan', 'DECIMATE')
    m.ratio, m.use_collapse_triangulate = SEGI / jumlah, True
    bpy.ops.object.modifier_apply(modifier=m.name)
for g in bpy.data.images:
    if g.size[0] > 512:
        g.scale(512, 512)
bpy.ops.export_scene.gltf(filepath=str(badan.KERJA.parent / 'pelita.glb'), export_format='GLB', export_image_format='AUTO')
print('pelita', sum(len(o.data.polygons) for o in jala))
