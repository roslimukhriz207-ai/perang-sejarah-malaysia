"""Membina model konstabel polis 1950, peringkat demi peringkat. Setiap peringkat menyimpan hasilnya di binaan/model/kerja/.

    python alat/model/konstabel.py badan      badan, wajah dan rangka
    python alat/model/konstabel.py kain       simulasi baju dan seluar
    python alat/model/konstabel.py seragam    kolar, poket, tali pinggang, but, songkok dan lain-lain
    python alat/model/konstabel.py bakar      potong kulit yang tertutup, UV, tekstur
    python alat/model/konstabel.py gerak      animasi, kemudian eksport binaan/model/konstabel.glb
"""
import sys

import bpy

import badan
import butiran
import jala
import pakaian

KERJA = badan.KERJA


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
    pokok = jala.bvh(ketat)
    # baju dan seluar: jala rendah untuk permainan, jala tinggi untuk lipatan
    kulit = jala.objek('kulit_penuh', jala.kumpulan(o['badan'], 'body'))
    bah_baju = butiran.baju(o['baju'], o['baju_tinggi'], o['seluar'], kulit)
    bpy.data.objects.remove(kulit)
    bah_seluar = butiran.seluar(o['seluar'], o['seluar_tinggi'])
    for rendah, bah in ((o['baju'], bah_baju), (o['seluar'], bah_seluar)):
        jala.pindah_berat(ketat, rendah, licin=10)
        for x in bah:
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
        x = jala.gabung(nama, bah)
        jala.pindah_berat(ketat, x, licin=2)
    songkok = butiran.Songkok([o['rambut']])
    butiran.pangkas_rambut(o['rambut'], songkok)
    for x in (songkok.jala(), songkok.lencana()):
        jala.tetap_berat(x, [{'head': 1.0}] * len(x.data.vertices))
    for x in o:
        if x.type == 'MESH':
            for p in x.data.polygons:
                p.use_smooth = True
    print({x.name: sum(len(p.vertices) - 2 for p in x.data.polygons) for x in o if x.type == 'MESH' and x.name not in ('badan', 'langgar')})
    simpan('seragam')


PERINGKAT = {'badan': peringkat_badan, 'kain': peringkat_kain, 'seragam': peringkat_seragam}

if __name__ == '__main__':
    for nama in sys.argv[1:] or PERINGKAT:
        PERINGKAT[nama]()
        print('peringkat siap:', nama)
