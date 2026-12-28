"""Badan dan wajah asas daripada MPFB2 (data CC0). Dipakai oleh orang.py, konstabel.py dan tangan.py.

Semua ukuran dalam meter. Dalam Blender: depan ialah -Y, atas ialah +Z, kiri watak ialah +X.
"""
import os
import pathlib

AKAR = pathlib.Path(__file__).resolve().parents[2]
SUMBER = AKAR / 'binaan' / 'sumber'
KERJA = AKAR / 'binaan' / 'model' / 'kerja'
os.environ.setdefault('BLENDER_USER_RESOURCES', str(AKAR / 'binaan' / 'blender'))  # jangan sentuh tetapan Blender pengguna

import bpy  # noqa: E402
import numpy as np  # noqa: E402
import addon_utils  # noqa: E402  (hanya ada selepas bpy)
from mathutils import Matrix, Vector  # noqa: E402

MH = SUMBER / 'makehuman'
SASARAN = SUMBER / 'mpfb2' / 'src' / 'mpfb' / 'data' / 'targets'
TAPAK = 0.024  # tebal tapak but; seluruh badan dinaikkan sebanyak ini

# Wajah rekaan. Tidak meniru sesiapa.
RESIPI = {
    'makro': dict(gender=1.0, age=0.55, muscle=0.62, weight=0.45, height=0.42, race=dict(asian=0.72, caucasian=0.10, african=0.18)),
    'sasaran': {
        'cheek/{s}-cheek-bones-incr': 0.35, 'eyes/{s}-eye-epicanthus-in': 0.2, 'eyes/{s}-eye-scale-incr': 0.2,
        'chin/chin-width-incr': 0.25,
    },
}
BAHAGIAN_MUKA = {
    'mata': ('eyes/high-poly/high-poly', 'Eyes'),
    'kening': ('eyebrows/eyebrow006/eyebrow006', 'Eyebrows'),
    'bulu_mata': ('eyelashes/eyelashes01/eyelashes01', 'Eyelashes'),
    'rambut': ('hair/short04/short04', 'Hair'),
}

# gaya rambut -> fail asal. 'sanggul' dan 'ekor' dibentuk semula daripada ponytail01 dalam orang.py.
RAMBUT = {'short01': 'short01', 'short02': 'short02', 'short04': 'short04', 'sanggul': 'ponytail01', 'ekor': 'ponytail01'}


def sedia():
    """Fail kosong dengan MPFB2 dihidupkan."""
    folder = pathlib.Path(bpy.utils.user_resource('EXTENSIONS', path='user_default', create=True))
    if not (folder / 'mpfb').exists():
        os.symlink(SUMBER / 'mpfb2' / 'src' / 'mpfb', folder / 'mpfb')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    addon_utils.extensions_refresh()
    addon_utils.enable('bl_ext.user_default.mpfb', default_set=True)


def manusia(resipi):
    """Badan MakeHuman mengikut resipi, dengan permukaan bantu. Belum ada rangka atau bahagian muka."""
    from bl_ext.user_default.mpfb.services.humanservice import HumanService
    from bl_ext.user_default.mpfb.services.targetservice import TargetService
    makro = TargetService.get_default_macro_info_dict()
    makro.update(resipi['makro'])
    badan = HumanService.create_human(macro_detail_dict=makro, feet_on_ground=True)
    for corak, berat in resipi['sasaran'].items():
        for s in ('l', 'r') if '{s}' in corak else ('',):
            fail = SASARAN / (corak.format(s=s) + '.target.gz')
            if not fail.is_file():
                raise FileNotFoundError(fail)
            TargetService.load_target(badan, str(fail), weight=berat)
    TargetService.bake_targets(badan)
    return badan


def koordinat(o):
    """Kedudukan semua bucu dalam meter, sama seperti dalam fail akhir."""
    a = np.empty(len(o.data.vertices) * 3, np.float64)
    o.data.vertices.foreach_get('co', a)
    m = np.array(o.matrix_world)
    return a.reshape(-1, 3) @ m[:3, :3].T + m[:3, 3] + (0, 0, TAPAK)


def letak(o, titik):
    """Songsang koordinat(): gerakkan bucu ke kedudukan dalam meter."""
    m = np.linalg.inv(np.array(o.matrix_world))
    o.data.vertices.foreach_set('co', ((titik - (0, 0, TAPAK)) @ m[:3, :3].T + m[:3, 3]).astype(np.float32).ravel())
    o.data.update()


def bentuk(resipi):
    """Kedudukan bucu satu resipi sahaja; badannya dibuang serta-merta."""
    bpy.context.view_layer.update()
    o = manusia(resipi)
    bpy.context.view_layer.update()
    titik = koordinat(o)
    bpy.data.objects.remove(o)
    return titik


def _halus(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


LEHER = 1.392       # garis (pada badan konstabel) di mana jala kepala bertemu jala leher; bentuk wajah hanya bermula di atasnya


def cantum_kepala(tubuh, wajah, asas, topi):
    """Kepala `wajah` di atas `tubuh`. Topologi semua badan sama, jadi bucu yang sama nombor ialah titik yang sama.
    asas: badan konstabel, tempat garis leher dan kening diukur. topi: tempurung mengikut tubuh supaya topi yang sama muat."""
    z = asas[:, 2]
    w = _halus(z, LEHER + 0.026, 1.458) * (np.abs(asas[:, 0]) < 0.16)
    if topi:
        w = w * (1 - _halus(z, 1.575, 1.615))
    d = np.average(tubuh - wajah, axis=0, weights=w * w)
    return tubuh + (wajah + d - tubuh) * w[:, None]


def pasang(badan, senarai):
    """Pasang mata, kening, bulu mata dan rambut pada bentuk muka semasa."""
    from bl_ext.user_default.mpfb.services.humanservice import HumanService
    bahagian = {}
    for nama, (fail, jenis) in senarai.items():
        o = HumanService.add_mhclo_asset(str(MH / (fail + '.mhclo')), badan, asset_type=jenis, subdiv_levels=0, material_type='NONE',
                                         set_up_rigging=False, interpolate_weights=False, import_subrig=False, import_weights=False)
        o.name = o.data.name = nama
        bahagian[nama] = o
    return bahagian


def tetapkan(objek):
    """Buang modifier dan bahan, dan jadikan kedudukan bucu dalam meter di atas tapak but."""
    for o in objek:
        for m in list(o.modifiers):
            o.modifiers.remove(m)
        dunia = o.matrix_world.copy()
        o.parent = None
        o.data.transform(dunia)
        o.matrix_world.identity()
        o.data.transform(Matrix.Translation(Vector((0, 0, TAPAK))))
        o.data.materials.clear()


def bina(resipi=RESIPI, senarai=BAHAGIAN_MUKA):
    """Pulangkan (badan, rangka, bahagian). `badan` masih mempunyai permukaan bantu 'helper-tights' untuk membuat pakaian."""
    from bl_ext.user_default.mpfb.services.humanservice import HumanService
    badan = manusia(resipi)
    bahagian = pasang(badan, senarai)
    rangka = HumanService.add_builtin_rig(badan, 'game_engine')
    badan.name = badan.data.name = 'badan'
    rangka.name = 'rangka'
    tetapkan([badan, *bahagian.values()])
    rangka.data.transform(Matrix.Translation(Vector((0, 0, TAPAK))))
    return badan, rangka, bahagian


if __name__ == '__main__':
    sedia()
    b, r, bh = bina()
    KERJA.mkdir(parents=True, exist_ok=True)
    print('tinggi badan', round(max(v.co.z for v in b.data.vertices), 3), 'tulang', len(r.data.bones), {k: len(o.data.polygons) for k, o in bh.items()})
    bpy.ops.wm.save_as_mainfile(filepath=str(KERJA / 'badan.blend'), compress=False)
