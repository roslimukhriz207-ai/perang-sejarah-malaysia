"""Pakaian seragam konstabel mengikut docs/rujukan/bukit-kepong.md. Bentuk asas: permukaan bantu 'helper-tights' MPFB2 (CC0)."""
import math

import bmesh
import bpy
import numpy as np
from mathutils import Vector

import jala
from badan import TAPAK

Z_PINGGANG = 1.004      # garis tengah tali pinggang
Z_CEKAK = 1.036         # tepi atas seluar, sedikit di atas tali pinggang
BAHU, SIKU = Vector((0.177, -0.012, 1.288 + TAPAK)), Vector((0.334, -0.011, 1.110 + TAPAK))
LEHER_V = 1.302         # hujung bawah bukaan kolar


def _berat_lengan(badan, b, s):
    d = b.verts.layers.deform.active
    idx = [badan.vertex_groups[n + s].index for n in ('upperarm_', 'lowerarm_', 'hand_')]
    return lambda f: all(sum(v[d].get(i, 0) for i in idx) > 0.5 for v in f.verts)


def _paksi(p, s):
    """(jarak sepanjang lengan atas dari bahu, vektor dari paksi) untuk sisi s = +1 atau -1."""
    a, c = Vector((BAHU.x * s, BAHU.y, BAHU.z)), Vector((SIKU.x * s, SIKU.y, SIKU.z))
    u = (c - a).normalized()
    t = (p - a).dot(u)
    return t, p - (a + u * t)


def _halus(x, a, b):
    k = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)
    return k * k * (3 - 2 * k)


def _bising(co, skala, kuat, benih):
    """Ganggu simetri sedikit supaya lipatan kiri dan kanan berlainan."""
    from mathutils import noise
    return np.array([noise.noise(Vector(c) * skala + Vector((benih, 0, 0))) * kuat for c in co])


def _cekak(co, pokok, z, arah_z, jarak):
    """Kedudukan akhir kain pada pinggang: rapat ke badan, seperti ditekan tali pinggang."""
    keluar = co.copy()
    for i, c in enumerate(co):
        if abs(c[2] - z) < 0.09:
            t, n, _, _ = pokok.find_nearest(Vector(c))
            keluar[i, :2] = (t + n * jarak)[:2]
    keluar[:, 2] += arah_z
    return keluar


def baju(badan, rangka, pelanggar, pokok, kembang=0.03, lenturan=3.0, lengan=None, segi=4900):
    """lengan: None untuk lengan pendek, atau (titik, arah) hujung lengan panjang di sebelah kiri (+X)."""
    b = jala.kumpulan(badan, 'helper-tights')
    jala.potong(b, (0, 0, 0.925), (0, 0, -1))
    hujung = (SIKU - BAHU).length - 0.05   # lima sentimeter di atas siku
    satah = []
    for s, n in ((1, 'l'), (-1, 'r')):
        a, c = Vector((BAHU.x * s, BAHU.y, BAHU.z)), Vector((SIKU.x * s, SIKU.y, SIKU.z))
        u = (c - a).normalized()
        titik = a + u * hujung
        if lengan:
            titik, u = Vector((lengan[0].x * s, *lengan[0].yz)), Vector((lengan[1].x * s, *lengan[1].yz))
        jala.potong(b, titik + u * 0.06, u, _berat_lengan(badan, b, n))
        satah.append((titik, u, s))
    jala.terbesar(b)
    # garis leher: condong, tinggi di belakang
    nl = Vector((0, -0.42, 1)).normalized()
    jala.potong(b, (0, 0.0, 1.398), nl, lambda f: abs(f.calc_center_median().x) < 0.12 and f.calc_center_median().z > 1.3)
    jala.lembut(b, 3, 0.5)
    b = jala.seragam(b, segi)
    for titik, u, s in satah:
        jala.pangkas(b, titik, u, lambda v: v.co.x * s > 0.19)
    jala.terbesar(b)
    # longgar: lebih lebar di pinggang dan hujung lengan
    jala.lembut(b, 10, 0.5)
    b.normal_update()
    for v in b.verts:
        s = 1 if v.co.x > 0 else -1
        t, r = _paksi(v.co, s)
        k = float(_halus(abs(v.co.x), 0.15, 0.20) * _halus(t, -0.02, 0.05))
        longgar = 0.012 + 0.024 * float(_halus(1.24 - v.co.z, 0, 0.18))
        v.co += v.normal * (longgar * (1 - k) + (0.012 + 0.020 * float(_halus(t, 0, 0.16))) * k)
    b = jala.padat(b)
    rendah = b.copy()
    jala.subbahagi(b, 1, 0.3)
    tinggi = jala.objek('baju_tinggi', b)
    co = np.array([v.co for v in tinggi.data.vertices])
    pin = 1 - _halus(co[:, 2], 0.950, 0.985)
    dekat_leher = np.array([(Vector(c) - Vector((0, 0, 1.398))).dot(nl) for c in co])
    pin = np.maximum(pin, _halus(dekat_leher, -0.02, -0.004) * (np.abs(co[:, 0]) < 0.12) * (co[:, 2] > 1.3))
    sasaran = np.where((co[:, 2] < 1.0)[:, None], _cekak(co, pokok, 0.94, 0.022, 0.003), co)
    mula = co + np.array([v.normal for v in tinggi.data.vertices]) * _bising(co, 14, 0.004, 3)[:, None] * (1 - pin)[:, None]
    tinggi.data.vertices.foreach_set('co', mula.ravel())
    # lengan turun ke hadapan semasa kain mendap, kerana itulah kedudukan memegang raifel
    for s, n in ((1, 'l'), (-1, 'r')):
        jala.arah_tulang(rangka, 'upperarm_' + n, (0.34 * s, -0.34 if s > 0 else -0.16, -0.90), 22)
    jala.kain(tinggi, pelanggar, pin, 44, lenturan=lenturan, tegang=22, kembang=kembang, sasaran=sasaran)
    jala.pindah_berat(pelanggar[0], tinggi, licin=14, asal=co)
    jala.lepas_pose(tinggi, rangka, 44)
    jala.lembut_objek(tinggi, 2)
    b = jala.baca(tinggi)      # hujung lengan ada kelim berjahit, jadi tidak bergulung
    dekat = lambda v: abs(v.co.x) > 0.19 and max((v.co - t).dot(u) for t, u, _ in satah) > -0.045
    for _ in range(25):
        jala.lembut(b, 1, 0.5, lambda v: not dekat(v))
    b.to_mesh(tinggi.data)
    b.free()
    for p in rangka.pose.bones:
        p.rotation_quaternion = (1, 0, 0, 0)
    rangka.animation_data_clear()
    for i, v in enumerate(rendah.verts):
        v.co = tinggi.data.vertices[i].co
    return tinggi, jala.objek('baju', rendah)


def seluar(badan, rangka, pelanggar, pokok, kembang=0.0, lenturan=6.0):
    lutut = 0.510
    b = jala.kumpulan(badan, 'helper-tights')
    jala.potong(b, (0, 0, Z_CEKAK), (0, 0, 1), lambda f: abs(f.calc_center_median().x) < 0.25)
    jala.potong(b, (0, 0, lutut), (0, 0, -1))
    jala.terbesar(b)
    jala.lembut(b, 3, 0.5)
    b = jala.seragam(b, 2600)
    jala.lembut(b, 4, 0.5)
    jala.cembung(b, lambda v: float(_halus(v.co.z, 0.80, 0.875)), 0.03)
    jala.lembut(b, 12, 0.5)
    b.normal_update()
    pangkal, hujung = Vector((0.104, 0.012, 0.853 + TAPAK)), Vector((0.145, -0.021, 0.473 + TAPAK))
    for v in b.verts:
        s = 1 if v.co.x > 0 else -1
        k = float(_halus(0.90 - v.co.z, 0, 0.12))    # 0 di pinggul, 1 di paha
        t = (pangkal.z - v.co.z) / (pangkal.z - hujung.z)
        paksi = pangkal.lerp(hujung, t)
        paksi.x = paksi.x * s + 0.004 * s * k
        r = Vector((v.co.x - paksi.x, v.co.y - paksi.y, 0))
        u = float(_halus(t, 0, 0.9))
        lebar = max((r.length + 0.014) * (1 - u) + 0.106 * u, r.length + 0.010)   # makin lebar ke bawah
        paha = Vector((paksi.x, paksi.y, v.co.z)) + r.normalized() * lebar
        if paha.x * s < 0.004:
            paha.x = 0.004 * s
        pinggul = v.co + v.normal * (0.020 - 0.006 * float(_halus(v.co.z, 0.98, 1.03)))
        v.co = pinggul.lerp(paha, k)
    jala.lembut(b, 2, 0.4)
    b = jala.padat(b)
    rendah = b.copy()
    jala.subbahagi(b, 1, 0.3)
    tinggi = jala.objek('seluar_tinggi', b)
    co = np.array([v.co for v in tinggi.data.vertices])
    pin = _halus(co[:, 2], 0.975, 0.992)
    mula = co + np.array([v.normal for v in tinggi.data.vertices]) * _bising(co, 9, 0.006, 8)[:, None] * (1 - pin)[:, None]
    tinggi.data.vertices.foreach_set('co', mula.ravel())
    sasaran = _cekak(co, pokok, 1.0, 0.0, 0.007)
    jala.kain(tinggi, pelanggar, pin, 40, lenturan=lenturan, tegang=30, kembang=kembang, sasaran=sasaran)
    bpy.context.scene.frame_set(1)
    jala.lembut_objek(tinggi, 2)
    # hadapan dan belakang di tengah dibuat rata, seperti seluar berkanji
    b = jala.baca(tinggi)
    for _ in range(60):
        jala.lembut(b, 1, 0.5, lambda v: not (abs(v.co.x) < 0.075 and 0.775 < v.co.z < 0.93))
    b.to_mesh(tinggi.data)
    b.free()
    for i, v in enumerate(rendah.verts):
        v.co = tinggi.data.vertices[i].co
    return tinggi, jala.objek('seluar', rendah)
