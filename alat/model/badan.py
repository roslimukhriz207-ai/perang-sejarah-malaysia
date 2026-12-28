"""Badan dan wajah asas daripada MPFB2 (data CC0). Dipakai oleh konstabel.py dan tangan.py.

Semua ukuran dalam meter. Dalam Blender: depan ialah -Y, atas ialah +Z, kiri watak ialah +X.
"""
import os
import pathlib

AKAR = pathlib.Path(__file__).resolve().parents[2]
SUMBER = AKAR / 'binaan' / 'sumber'
KERJA = AKAR / 'binaan' / 'model' / 'kerja'
os.environ.setdefault('BLENDER_USER_RESOURCES', str(AKAR / 'binaan' / 'blender'))  # jangan sentuh tetapan Blender pengguna

import bpy  # noqa: E402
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


def sedia():
    """Fail kosong dengan MPFB2 dihidupkan."""
    folder = pathlib.Path(bpy.utils.user_resource('EXTENSIONS', path='user_default', create=True))
    if not (folder / 'mpfb').exists():
        os.symlink(SUMBER / 'mpfb2' / 'src' / 'mpfb', folder / 'mpfb')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    addon_utils.extensions_refresh()
    addon_utils.enable('bl_ext.user_default.mpfb', default_set=True)


def bina(resipi=RESIPI):
    """Pulangkan (badan, rangka, bahagian). `badan` masih mempunyai permukaan bantu 'helper-tights' untuk membuat pakaian."""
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
    bahagian = {}
    for nama, (fail, jenis) in BAHAGIAN_MUKA.items():
        o = HumanService.add_mhclo_asset(str(MH / (fail + '.mhclo')), badan, asset_type=jenis, subdiv_levels=0, material_type='NONE',
                                         set_up_rigging=False, interpolate_weights=False, import_subrig=False, import_weights=False)
        o.name = o.data.name = nama
        bahagian[nama] = o
    rangka = HumanService.add_builtin_rig(badan, 'game_engine')
    badan.name = badan.data.name = 'badan'
    rangka.name = 'rangka'
    for o in [badan, *bahagian.values()]:
        for m in list(o.modifiers):
            o.modifiers.remove(m)
        dunia = o.matrix_world.copy()
        o.parent = None
        o.data.transform(dunia)
        o.matrix_world.identity()
        o.data.transform(Matrix.Translation(Vector((0, 0, TAPAK))))
        o.data.materials.clear()
    rangka.data.transform(Matrix.Translation(Vector((0, 0, TAPAK))))
    return badan, rangka, bahagian


if __name__ == '__main__':
    sedia()
    b, r, bh = bina()
    KERJA.mkdir(parents=True, exist_ok=True)
    print('tinggi badan', round(max(v.co.z for v in b.data.vertices), 3), 'tulang', len(r.data.bones), {k: len(o.data.polygons) for k, o in bh.items()})
    bpy.ops.wm.save_as_mainfile(filepath=str(KERJA / 'badan.blend'), compress=False)
