"""Membina model konstabel polis 1950, peringkat demi peringkat. Setiap peringkat menyimpan hasilnya di binaan/model/kerja/.

    python alat/model/konstabel.py badan      badan, wajah dan rangka
    python alat/model/konstabel.py kain       simulasi baju dan seluar
    python alat/model/konstabel.py seragam    kolar, poket, tali pinggang, but, songkok dan lain-lain
    python alat/model/konstabel.py bakar      susun UV, bakar lipatan kain dan bayang sentuhan
    python alat/model/konstabel.py cat        lukis tekstur dan pasang bahan
    python alat/model/konstabel.py gerak      animasi, kemudian eksport binaan/model/konstabel.glb

Permainan kini memakai polis.glb (orang.py), jadi konstabel.glb tidak lagi disertakan. Badan dan seragam dari sini masih menjadi asas bagi orang.py dan tangan.py.
"""
import sys

import bpy
import bmesh  # selepas bpy
from mathutils import Vector

import badan
import butiran
import gerak
import jala
import pakaian
import tekstur

KERJA = badan.KERJA
PAKAIAN = ['songkok', 'lencana', 'baju', 'seluar', 'tali_pinggang', 'kantung_peluru', 'stoking', 'pembalut', 'but']
BAHAGIAN = ['kulit', 'mata', 'kening', 'bulu_mata', 'rambut', 'rambut_atas'] + PAKAIAN
LAIN = [n for n in PAKAIAN if n != 'baju']      # berkongsi satu helaian tekstur


def buka(nama):
    bpy.ops.wm.open_mainfile(filepath=str(KERJA / (nama + '.blend')))
    jala.TULANG.update(b.name for b in bpy.data.objects['rangka'].data.bones)
    return bpy.data.objects


def simpan(nama):
    bpy.ops.wm.save_as_mainfile(filepath=str(KERJA / (nama + '.blend')))


def peringkat_badan():
    badan.sedia()
    badan.bina()
    KERJA.mkdir(parents=True, exist_ok=True)
    simpan('badan')


def peringkat_kain():
    o = buka('badan')
    ketat = jala.objek('langgar', jala.kumpulan(o['badan'], 'helper-tights'))
    jala.pindah_berat(o['badan'], ketat)
    ketat.modifiers.new('rangka', 'ARMATURE').object = o['rangka']
    pokok = jala.bvh(ketat)
    pakaian.baju(o['badan'], o['rangka'], [ketat], pokok)
    pakaian.seluar(o['badan'], o['rangka'], [ketat], pokok)
    ketat.modifiers.clear()
    simpan('kain')


def peringkat_seragam():
    o = buka('kain')
    ketat = o['langgar']
    kulit = jala.objek('kulit_penuh', jala.kumpulan(o['badan'], 'body'))
    pokok = jala.bvh(ketat, kulit)
    badan_licin = jala.bvh(ketat)
    # baju dan seluar: jala rendah untuk permainan, jala tinggi untuk lipatan
    bah_baju = butiran.baju(o['baju'], o['baju_tinggi'], o['seluar'], kulit)
    bah_seluar = butiran.seluar(o['seluar'], o['seluar_tinggi'])
    for rendah, bah in ((o['baju'], bah_baju), (o['seluar'], bah_seluar)):
        jala.pindah_berat(ketat, rendah, licin=10)
        for x in bah:
            jala.hadap_luar(x, badan_licin)
            jala.pindah_berat(rendah, x)
        jala.gabung(rendah.name, [rendah] + bah)
    W = butiran.Lilitan(o['seluar'], butiran.Z_PINGGANG)
    lain = {
        'tali_pinggang': butiran.tali_pinggang(W),
        'kantung_peluru': butiran.kantung(W, 0.78) + butiran.kantung(W, -0.78),
        'stoking': [butiran.stoking(pokok, s) for s in (1, -1)],
        'pembalut': [butiran.pembalut(pokok, s) for s in (1, -1)],
        'but': [x for s in (1, -1) for x in butiran.but(o['badan'], s)],
    }
    for nama, bah in lain.items():
        for x in bah:
            jala.hadap_luar(x, badan_licin)
        x = jala.gabung(nama, bah)
        jala.pindah_berat(ketat, x, licin=2)
    badan_licin_kepala = jala.bvh(o['kulit_penuh'])
    songkok = butiran.Songkok([o['rambut']])
    butiran.pangkas_rambut(o['rambut'], songkok, badan_licin_kepala)
    butiran.kulit_kepala(o['rambut_atas'], o['kulit_penuh'], songkok, tekstur.titik_legap(badan.MH / 'hair/short04/short04_diffuse.png'))
    tekstur.ringkas(o['kulit_kepala'], 0.45, lambda c: True)
    jala.gabung('rambut_atas', [o['rambut_atas'], o['kulit_kepala']])
    bpy.data.objects.remove(o['kulit_penuh'])
    for x in (songkok.jala(), songkok.lencana()):
        jala.tetap_berat(x, [{'head': 1.0}] * len(x.data.vertices))
    for x in o:
        if x.type == 'MESH':
            for p in x.data.polygons:
                p.use_smooth = True
    for nama in ('but', 'tali_pinggang', 'kantung_peluru', 'songkok'):
        o[nama].data.set_sharp_from_angle(angle=0.95)
    kulit = tekstur.potong_kulit(o['badan'], [o[n] for n in PAKAIAN if n not in ('songkok', 'lencana')], songkok)
    tekstur.ringkas(kulit, 0.68, lambda c: abs(c.x) > 0.40)
    # mata: buang separuh belakang dan lapisan kornea lut sinar, supaya bahannya boleh legap
    b = jala.baca(o['mata'])
    depan, uv = min(v.co.y for v in b.verts), b.loops.layers.uv.active
    alfa = tekstur.baca_gambar(badan.MH / 'eyes/materials/brown_eye.png', 'RGBA')[..., 3]

    def buang(f):
        q = sum((l[uv].uv for l in f.loops), Vector((0, 0))) / len(f.loops)
        return f.calc_center_median().y > depan + 0.014 or tekstur.ambil(alfa, tekstur.np.array([q.x]), tekstur.np.array([q.y]))[0] < 0.6
    bmesh.ops.delete(b, geom=[f for f in b.faces if buang(f)], context='FACES')
    b.to_mesh(o['mata'].data)
    b.free()
    for nama in ('mata', 'kening', 'bulu_mata', 'rambut', 'rambut_atas', 'kulit'):
        if nama != 'kulit':
            jala.tetap_berat(o[nama], [{'head': 1.0}] * len(o[nama].data.vertices))
        for p in o[nama].data.polygons:
            p.use_smooth = True
    segi = {n: sum(len(p.vertices) - 2 for p in o[n].data.polygons) for n in BAHAGIAN}
    print('segi tiga', sum(segi.values()), segi)
    simpan('seragam')


BERAT_LAIN = {'songkok': 1.0, 'lencana': 2.2, 'seluar': 1.0, 'tali_pinggang': 1.4, 'kantung_peluru': 1.3, 'stoking': 0.8, 'pembalut': 1.0, 'but': 1.25}
WARNA_KHAKI = (0.392, 0.301, 0.158)     # #a8956a; warna baju dan seluar boleh ditukar tanpa membina semula


def peringkat_bakar():
    """Susun UV, kemudian bakar lipatan kain dan bayang sentuhan (AO)."""
    o = buka('seragam')
    skala = {
        'kulit': tekstur.susun([o['kulit']], tekstur.berat_kulit),
        'baju': tekstur.susun([o['baju']]),
        'lain': tekstur.susun([o[n] for n in LAIN], lambda x, _: BERAT_LAIN[x.name]),
    }
    for x in bpy.data.objects:
        if x.type == 'MESH':
            x.hide_render = x.name not in BAHAGIAN or x.name in ('kening', 'bulu_mata', 'rambut', 'rambut_atas')      # kad lut sinar tidak boleh membayangi kulit
    tekstur.bakar('baju-n', [o['baju']], 2048, 'NORMAL', o['baju_tinggi'], 4)
    tekstur.bakar('lain-n', [o['seluar']], 2048, 'NORMAL', o['seluar_tinggi'], 4)
    tekstur.bakar('baju-ao', [o['baju']], 1024, 'AO')
    tekstur.bakar('lain-ao', [o[n] for n in LAIN], 1024, 'AO')
    tekstur.bakar('kulit-ao', [o['kulit']], 1024, 'AO')
    for k, v in skala.items():
        bpy.context.scene['skala_' + k] = v
    simpan('bakar')


def peringkat_cat():
    """Lukis tekstur akhir dan pasang bahan."""
    o = buka('bakar')
    skala = lambda k: bpy.context.scene['skala_' + k]
    p, kasar = tekstur.tekstur_kulit(o['kulit'], o['kening'], o['bulu_mata'], o['rambut'])
    n = p['isi'].shape[0]
    ao = tekstur.np.load(KERJA / 'kulit-ao.npy')
    kecil = tekstur.ndimage.uniform_filter(tekstur.sebar(kasar, p['isi']), 2)[1::2, 1::2]
    tekstur.tulis('kulit-orm', tekstur.np.stack([ao[..., 0], kecil, tekstur.np.zeros((n // 2, n // 2))], -1))
    tekstur.tekstur_baju(o['baju'], skala('baju'))
    tekstur.tekstur_lain([o[x] for x in LAIN], BERAT_LAIN, skala('lain'))
    G, MH = tekstur.GAMBAR, badan.MH
    b = tekstur.bahan

    def rambut(a):          # hitam pekat dengan sedikit variasi helaian
        k = a[..., :3].mean(-1, keepdims=True)
        a[..., :3] = 0.055 + (k - k.mean()) * 0.22
        return a

    def hitam(a):
        a[..., :3] = 0.06
        return a

    def mata(a):            # putih mata tidak terlalu terang
        k = a[..., :3].max(-1) - a[..., :3].min(-1)
        iris = tekstur.np.clip((k - 0.10) / 0.12, 0, 1)[..., None]
        kelabu = a[..., :3].mean(-1, keepdims=True)
        a[..., :3] = a[..., :3] * 0.84 * (1 - iris) + kelabu * tekstur.np.array([1.55, 0.92, 0.55]) * iris
        return a
    bahan = {
        'kulit': b('kulit', G / 'kulit-warna.png', None, G / 'kulit-orm.png', G / 'kulit-normal.png'),
        'baju': b('baju', G / 'baju-warna.png', WARNA_KHAKI, G / 'baju-orm.png', G / 'baju-normal.png'),
        'seluar': b('seluar', G / 'lain-warna.png', WARNA_KHAKI, G / 'lain-orm.png', G / 'lain-normal.png'),
        'mata': b('mata', tekstur.gambar_kecil(MH / 'eyes/materials/brown_eye.png', 'mata', 512, mata), kasar=0.10),
        'kening': b('kening', tekstur.gambar_kecil(MH / 'eyebrows/eyebrow006/eyebrow006.png', 'kening', 512, hitam), kasar=1.0, alfa='BLEND'),
        'bulu_mata': b('bulu_mata', tekstur.gambar_kecil(MH / 'eyelashes/eyelashes01/eyelashes01.png', 'bulu_mata', 256, hitam), kasar=1.0, alfa='BLEND'),
        'rambut': b('rambut', tekstur.gambar_kecil(MH / 'hair/short04/short04_diffuse.png', 'rambut', 1024, rambut), kasar=0.62, alfa='MASK'),
    }
    bahan['rambut_atas'] = bahan['rambut']
    for x in LAIN:
        if x != 'seluar':
            bahan[x] = b(x, G / 'lain-warna.png', None, G / 'lain-orm.png', G / 'lain-normal.png')
    for x in BAHAGIAN:
        o[x].data.materials.clear()
        o[x].data.materials.append(bahan[x])
        for lapis in [u.name for u in o[x].data.uv_layers if u.name == 'asal']:
            o[x].data.uv_layers.remove(o[x].data.uv_layers[lapis])
        for nama in ('panel', 'putar'):
            if nama in o[x].data.attributes:
                o[x].data.attributes.remove(o[x].data.attributes[nama])
    simpan('cat')


def eksport(fail, animasi):
    for x in bpy.data.objects:
        x.hide_set(False)
        x.select_set(x.name in BAHAGIAN or x.name in ('rangka', 'soket_raifel'))
    for n in BAHAGIAN:
        x = bpy.data.objects[n]
        x.parent = bpy.data.objects['rangka']
        if not x.modifiers:
            x.modifiers.new('rangka', 'ARMATURE').object = bpy.data.objects['rangka']
    bpy.ops.export_scene.gltf(filepath=str(fail), export_format='GLB', use_selection=True, export_skins=True, export_animations=animasi, export_tangents=False,
                              export_animation_mode='ACTIONS', export_force_sampling=True, export_frame_step=1, export_optimize_animation_size=True, export_def_bones=False)


def peringkat_diam():
    """Eksport tanpa animasi, untuk menyemak rupa sahaja."""
    buka('cat')
    eksport(KERJA / 'diam.glb', False)


def peringkat_gerak():
    o = buka('cat')
    gerak.bina(o['rangka'], 'polis')
    simpan('gerak')
    eksport(KERJA.parent / 'konstabel.glb', True)


PERINGKAT = {'badan': peringkat_badan, 'kain': peringkat_kain, 'seragam': peringkat_seragam, 'bakar': peringkat_bakar, 'cat': peringkat_cat, 'gerak': peringkat_gerak, 'diam': peringkat_diam}

if __name__ == '__main__':
    for nama in sys.argv[1:] or [n for n in PERINGKAT if n != 'diam']:
        PERINGKAT[nama]()
        print('peringkat siap:', nama)
