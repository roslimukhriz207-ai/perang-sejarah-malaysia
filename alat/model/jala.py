"""Alat kecil untuk jala: potong kawasan, subbahagi, lembutkan, tampal, simulasi kain, pindah berat tulang."""
import math

import bpy
import bmesh  # selepas bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
from mathutils.interpolate import poly_3d_calc


def objek(nama, data):
    """Objek baharu daripada BMesh atau (bucu, muka)."""
    me = bpy.data.meshes.new(nama)
    if isinstance(data, bmesh.types.BMesh):
        # berat lama merujuk kumpulan objek asal; jika dibawa bersama, kumpulan baharu seperti 'pin' akan mewarisinya
        for lapis in list(data.verts.layers.deform.values()):
            data.verts.layers.deform.remove(lapis)
        data.to_mesh(me)
        data.free()
    else:
        me.from_pydata([tuple(v) for v in data[0]], [], data[1])
    me.update()
    o = bpy.data.objects.new(nama, me)
    bpy.context.scene.collection.objects.link(o)
    return o


def baca(o):
    b = bmesh.new()
    b.from_mesh(o.data)
    b.verts.ensure_lookup_table()
    return b


def kumpulan(badan, nama):
    """BMesh yang mengandungi bucu satu kumpulan sahaja (berat tulang dikekalkan)."""
    b = baca(badan)
    i, d = badan.vertex_groups[nama].index, b.verts.layers.deform.active
    bmesh.ops.delete(b, geom=[v for v in b.verts if i not in v[d]], context='VERTS')
    b.verts.ensure_lookup_table()
    return b


def potong(b, titik, normal, bila=lambda f: True):
    """Buang bahagian di sebelah normal, hanya antara muka yang dipilih."""
    muka = [f for f in b.faces if bila(f)]
    geom = list({v for f in muka for v in f.verts}) + list({e for f in muka for e in f.edges}) + muka
    bmesh.ops.bisect_plane(b, geom=geom, plane_co=titik, plane_no=normal, clear_outer=True, dist=1e-5)
    bmesh.ops.delete(b, geom=[v for v in b.verts if not v.link_faces], context='VERTS')
    b.verts.ensure_lookup_table()


def pangkas(b, titik, normal, bila=lambda v: True):
    """Seperti potong, tetapi mengekalkan segi empat: buang muka di luar satah, kemudian luruskan tepinya pada satah."""
    titik, normal = Vector(titik), Vector(normal).normalized()
    luar = [f for f in b.faces if (f.calc_center_median() - titik).dot(normal) > 0 and all(bila(v) for v in f.verts)]
    tepi = {v for f in luar for v in f.verts}
    bmesh.ops.delete(b, geom=luar, context='FACES')
    for v in tepi:
        if v.is_valid and v.is_boundary:
            v.co -= normal * (v.co - titik).dot(normal)
    b.verts.ensure_lookup_table()


def terbesar(b):
    """Buang semua serpihan kecuali komponen yang paling besar."""
    belum, komponen = set(b.verts), []
    while belum:
        baris, ini = [belum.pop()], []
        while baris:
            v = baris.pop()
            ini.append(v)
            for e in v.link_edges:
                j = e.other_vert(v)
                if j in belum:
                    belum.remove(j)
                    baris.append(j)
        komponen.append(ini)
    komponen.sort(key=len)
    bmesh.ops.delete(b, geom=[v for k in komponen[:-1] for v in k], context='VERTS')
    b.verts.ensure_lookup_table()


def lembut(b, kali, kuat=0.5, tetap=lambda v: False):
    """Pelembutan Laplace. Bucu di tepi hanya mengikut jiran tepinya."""
    for _ in range(kali):
        baru = {}
        for v in b.verts:
            if tetap(v):
                continue
            jiran = [e.other_vert(v) for e in v.link_edges if e.is_boundary or not v.is_boundary]
            if jiran:
                baru[v] = v.co.lerp(sum((j.co for j in jiran), Vector()) / len(jiran), kuat)
        for v, c in baru.items():
            v.co = c


def cembung(b, pilih, langkah=0.015):
    """Tarik setiap bucu terpilih ke selubung cembung keratan rentangnya, seperti kain yang merentangi lekuk. pilih(v) -> 0..1."""
    titik = [(v, pilih(v)) for v in b.verts]
    titik = [(v, k) for v, k in titik if k > 0]
    asal = [(v.co.copy()) for v, _ in titik]
    baru = []
    for (v, k), c in zip(titik, asal):
        p2 = sorted({(round(a.x, 5), round(a.y, 5)) for a in asal if abs(a.z - c.z) < langkah})
        if len(p2) < 6:
            continue
        silang = lambda o, a, d: (a[0] - o[0]) * (d[1] - o[1]) - (a[1] - o[1]) * (d[0] - o[0])
        hull = []
        for urutan in (p2, p2[::-1]):
            h = []
            for q in urutan:
                while len(h) > 1 and silang(h[-2], h[-1], q) <= 0:
                    h.pop()
                h.append(q)
            hull += h[:-1]
        tx, ty = sum(q[0] for q in hull) / len(hull), sum(q[1] for q in hull) / len(hull)
        dx, dy = c.x - tx, c.y - ty
        jauh = 0
        for i, a in enumerate(hull):
            d = hull[(i + 1) % len(hull)]
            ex, ey = d[0] - a[0], d[1] - a[1]
            det = dx * ey - dy * ex
            if abs(det) > 1e-12:
                t = ((a[0] - tx) * ey - (a[1] - ty) * ex) / det
                u = ((a[0] - tx) * dy - (a[1] - ty) * dx) / det
                if t > 0 and -1e-6 <= u <= 1 + 1e-6:
                    jauh = max(jauh, t)
        if jauh:
            baru.append((v, c.lerp(Vector((tx + dx * jauh, ty + dy * jauh, c.z)), k)))
    for v, c in baru:
        v.co = c


def padat(b):
    """Salinan tanpa slot kosong. Selepas ini, bucu asal kekal di hadapan senarai walaupun jala disubbahagi."""
    me = bpy.data.meshes.new('padat')
    b.to_mesh(me)
    b.free()
    keluar = bmesh.new()
    keluar.from_mesh(me)
    bpy.data.meshes.remove(me)
    keluar.verts.ensure_lookup_table()
    keluar.normal_update()
    return keluar


def lembut_objek(o, kali, kuat=0.5):
    b = baca(o)
    lembut(b, kali, kuat)
    b.to_mesh(o.data)
    b.free()


def subbahagi(b, kali=1, licin=0.0):
    for _ in range(kali):
        bmesh.ops.subdivide_edges(b, edges=list(b.edges), cuts=1, use_grid_fill=True, smooth=licin)
    b.normal_update()
    b.verts.ensure_lookup_table()


def seragam(b, bilangan):
    """Jala segi empat yang sama besar, supaya kain melipat sekata. Permukaan asal dikekalkan."""
    bmesh.ops.triangulate(b, faces=list(b.faces))
    bmesh.ops.subdivide_edges(b, edges=[e for e in b.edges if e.calc_length() > 0.02], cuts=1)
    bmesh.ops.triangulate(b, faces=list(b.faces))
    o = objek('seragam', b)
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.quadriflow_remesh(target_faces=bilangan, use_preserve_boundary=True, use_mesh_symmetry=False, seed=1)
    hasil = baca(o)
    bpy.data.objects.remove(o)
    print('seragam', bilangan, '->', len(hasil.faces), 'segi empat', sum(len(f.verts) == 4 for f in hasil.faces), 'sempadan', sum(e.is_boundary for e in hasil.edges))
    return hasil


def bvh(*objek_):
    v, f = [], []
    for o in objek_:
        n = len(v)
        v += [tuple(x.co) for x in o.data.vertices]
        f += [tuple(n + i for i in p.vertices) for p in o.data.polygons]
    return BVHTree.FromPolygons(v, f)


def tampal(pokok, asal, arah, timbul):
    """Unjurkan satu titik ke permukaan dan timbulkan sedikit. None jika tidak kena."""
    kena, normal, _, _ = pokok.ray_cast(Vector(asal), Vector(arah))
    if kena is None:
        return None
    return kena + (normal if normal.dot(Vector(arah)) < 0 else -normal) * timbul


def grid(fungsi, nu, nv, tutup_u=False):
    """Bucu dan muka daripada fungsi(u, v), u dan v antara 0 dan 1."""
    lu = nu if tutup_u else nu + 1
    bucu = [fungsi(i / nu, j / nv) for i in range(lu) for j in range(nv + 1)]
    muka = []
    for i in range(nu):
        for j in range(nv):
            a, c = i * (nv + 1) + j, ((i + 1) % lu) * (nv + 1) + j
            muka.append((a, c, c + 1, a + 1))
    return bucu, muka


KUALITI = 6     # langkah simulasi setiap bingkai


def betulkan_duri(co, mula, tepi, had=2.2):
    """Bucu yang tercampak keluar oleh simulasi (tepinya jauh lebih panjang daripada asal) diletakkan semula di antara jiran yang elok."""
    a, b = tepi[:, 0], tepi[:, 1]
    asal = np.linalg.norm(mula[a] - mula[b], axis=1)
    buruk = np.zeros(len(co), bool)
    regang = np.linalg.norm(co[a] - co[b], axis=1) > had * np.maximum(asal, np.median(asal) * 0.6)
    buruk[a[regang]] = buruk[b[regang]] = True
    if not buruk.any():
        return co, 0
    jiran = np.bincount(np.r_[a, b], minlength=len(co)).astype(float)
    gerak = co - mula       # sebarkan anjakan jiran yang elok, supaya bentuk asal kain dikekalkan
    gerak[buruk] = np.median(gerak[~buruk], axis=0)
    for _ in range(400):
        jum = np.stack([np.bincount(a, gerak[b, k], len(co)) + np.bincount(b, gerak[a, k], len(co)) for k in range(3)], 1)
        gerak[buruk] = (jum / jiran[:, None])[buruk]
    return mula + gerak, int(buruk.sum())


def kain(o, pelanggar, pin, bingkai=40, lenturan=0.6, tegang=18.0, jisim=0.25, jarak=0.0015, kembang=0.0, sasaran=None, geseran=8.0):
    """Simulasi kain. pin: berat setiap bucu. kembang: lebihan kain (0.05 = 5%) yang menjadi lipatan. sasaran: kedudukan akhir bucu yang dipin (digerakkan sepanjang separuh pertama)."""
    sc = bpy.context.scene
    mula_ = np.array([v.co for v in o.data.vertices])
    g = o.vertex_groups.new(name='pin')
    for i, w in enumerate(pin):
        if w > 0:
            g.add([i], float(w), 'REPLACE')
    if sasaran is not None:
        o.shape_key_add(name='asas')
        k = o.shape_key_add(name='gerak')
        for i, c in enumerate(sasaran):
            k.data[i].co = c
        k.value = 0
        k.keyframe_insert('value', frame=1)
        k.value = 1
        k.keyframe_insert('value', frame=bingkai // 2)
    for p in pelanggar:
        if not any(m.type == 'COLLISION' for m in p.modifiers):
            p.modifiers.new('langgar', 'COLLISION')
        p.collision.thickness_outer = jarak
        p.collision.cloth_friction = geseran
    m = o.modifiers.new('kain', 'CLOTH')
    s = m.settings
    s.quality, s.mass = KUALITI, jisim
    s.tension_stiffness = s.compression_stiffness = tegang
    s.shear_stiffness, s.bending_stiffness = tegang * 0.4, lenturan
    s.air_damping = 2
    s.vertex_group_mass = 'pin'
    s.shrink_min = -kembang
    m.collision_settings.distance_min = jarak
    m.collision_settings.collision_quality = 3
    m.collision_settings.use_self_collision = False
    m.point_cache.frame_start, m.point_cache.frame_end = 1, bingkai
    sc.frame_start, sc.frame_end = 1, bingkai
    for f in range(1, bingkai + 1):
        sc.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get()
    hasil = o.evaluated_get(dg).data
    co = np.empty(len(hasil.vertices) * 3)
    hasil.vertices.foreach_get('co', co)
    o.modifiers.remove(m)
    if o.data.shape_keys:
        o.shape_key_clear()
    tepi = np.empty(len(o.data.edges) * 2, int)
    o.data.edges.foreach_get('vertices', tepi)
    co, duri = betulkan_duri(co.reshape(-1, 3), mula_, tepi.reshape(-1, 2))
    if duri:
        print('duri dibetulkan', o.name, duri, 'daripada', len(co))
    if duri > 0.03 * len(co):
        raise RuntimeError(f'{o.name}: simulasi kain gagal')
    o.data.vertices.foreach_set('co', co.ravel())
    o.data.update()
    o.vertex_groups.remove(g)
    return co


def arah_tulang(rangka, tulang, arah, bingkai):
    """Putar satu tulang supaya menghala ke `arah` (ruang dunia) pada bingkai yang diberi, dari kedudukan asal pada bingkai 1."""
    p = rangka.pose.bones[tulang]
    p.rotation_mode = 'QUATERNION'
    p.rotation_quaternion = (1, 0, 0, 0)
    p.keyframe_insert('rotation_quaternion', frame=1)
    rehat = p.bone.matrix_local.to_3x3()
    putar = rehat.col[1].rotation_difference(Vector(arah).normalized())
    p.rotation_quaternion = (rehat.inverted() @ putar.to_matrix() @ rehat).to_quaternion()
    p.keyframe_insert('rotation_quaternion', frame=bingkai)


def lepas_pose(o, rangka, bingkai):
    """Songsangkan pergerakan tulang: tukar bentuk yang disimulasi dalam pose kepada bentuk asal, memakai berat tulang o."""
    bpy.context.scene.frame_set(bingkai)
    m = {b.name: rangka.pose.bones[b.name].matrix @ b.matrix_local.inverted() for b in rangka.data.bones}
    nama = {g.index: g.name for g in o.vertex_groups}
    for v in o.data.vertices:
        campur = sum((m[nama[e.group]] * e.weight for e in v.groups), Matrix.Diagonal((0, 0, 0, 0)))
        if v.groups:
            v.co = campur.inverted() @ v.co
    o.data.update()
    bpy.context.scene.frame_set(1)


def pindah_berat(sumber, sasaran, tapis=None, licin=0, had=4, asal=None):
    """Salin berat tulang daripada titik terdekat pada permukaan badan. tapis(nama tulang, titik) boleh menolak tulang.
    asal: kedudukan bucu untuk mencari titik terdekat, jika bentuk semasa sudah digerakkan."""
    me = sumber.data
    pokok = BVHTree.FromPolygons([tuple(v.co) for v in me.vertices], [tuple(p.vertices) for p in me.polygons])
    nama = {g.index: g.name for g in sumber.vertex_groups}
    berat = []
    for v in sasaran.data.vertices:
        c = v.co if asal is None else Vector(asal[v.index])
        titik, _, i, _ = pokok.find_nearest(c)
        p = me.polygons[i]
        w = poly_3d_calc([me.vertices[k].co for k in p.vertices], titik)
        jum = {}
        for k, a in zip(p.vertices, w):
            for e in me.vertices[k].groups:
                n = nama[e.group]
                if n in TULANG and (tapis is None or tapis(n, c)):
                    jum[n] = jum.get(n, 0) + a * e.weight
        berat.append(jum)
    jiran = [[] for _ in berat]
    for e in sasaran.data.edges:
        a, b = e.vertices
        jiran[a].append(b)
        jiran[b].append(a)
    for _ in range(licin):
        baru = []
        for i, w in enumerate(berat):
            j = {}
            for k in jiran[i]:
                for n, x in berat[k].items():
                    j[n] = j.get(n, 0) + x / len(jiran[i])
            baru.append({n: 0.5 * w.get(n, 0) + 0.5 * j.get(n, 0) for n in set(w) | set(j)} if j else w)
        berat = baru
    tetap_berat(sasaran, berat, had)


def tetap_berat(o, berat, had=4):
    o.vertex_groups.clear()
    kump = {}
    for i, w in enumerate(berat):
        atas = sorted(w.items(), key=lambda x: -x[1])[:had]
        jum = sum(x for _, x in atas) or 1
        for n, x in atas:
            if x / jum > 0.004:
                if n not in kump:
                    kump[n] = o.vertex_groups.new(name=n)
                kump[n].add([i], x / jum, 'REPLACE')


TULANG = set()


def lihat(keluar, pandangan, objek_=None, saiz=(520, 900), skala=1.85, tengah=(0, 0, 0.86), sampel=12):
    """Gambar semakan pantas dengan Cycles, sebelah-menyebelah. pandangan: senarai sudut darjah (0 = depan)."""
    sc = bpy.context.scene
    simpan = {o: o.hide_render for o in bpy.data.objects}
    if objek_ is not None:
        for o in bpy.data.objects:
            if o.type == 'MESH':
                o.hide_render = o not in objek_
    cam = bpy.data.objects.new('kam', bpy.data.cameras.new('kam'))
    mat = bpy.data.objects.new('matahari', bpy.data.lights.new('matahari', 'SUN'))
    mat.data.energy, mat.data.angle = 3.2, 0.05
    for o in (cam, mat):
        sc.collection.objects.link(o)
    sc.camera, cam.data.type, cam.data.ortho_scale = cam, 'ORTHO', skala
    dunia = bpy.data.worlds.new('dunia')
    dunia.color = (0.42, 0.45, 0.5)
    sc.world = dunia
    sc.render.engine, sc.cycles.samples, sc.cycles.use_denoising = 'CYCLES', sampel, False
    sc.render.resolution_x, sc.render.resolution_y = saiz
    sc.view_settings.view_transform = 'Standard'
    fail = []
    for i, s in enumerate(pandangan):
        a = math.radians(s)
        cam.location = Vector(tengah) + Vector((math.sin(a) * 4, -math.cos(a) * 4, 0))
        cam.rotation_euler = (math.pi / 2, 0, a)
        mat.rotation_euler = (math.radians(52), 0, a - math.radians(38))
        sc.render.filepath = f'{keluar}-{i}.png'
        bpy.ops.render.render(write_still=True)
        fail.append(sc.render.filepath)
    from PIL import Image
    g = [Image.open(f).convert('RGB') for f in fail]
    semua = Image.new('RGB', (saiz[0] * len(g), saiz[1]))
    for i, x in enumerate(g):
        semua.paste(x, (i * saiz[0], 0))
    semua.save(f'{keluar}.png')
    for o in (cam, mat):
        bpy.data.objects.remove(o)
    for o, h in simpan.items():
        o.hide_render = h


def grid_objek(nama, fungsi, nu, nv, lu, lv, tutup_u=False, panel=0):
    """Tampalan segi empat dengan UV dalam meter (lu x lv). panel: nombor bahagian untuk mengecat tekstur nanti."""
    bucu, muka = grid(fungsi, nu, nv, tutup_u)
    o = objek(nama, (bucu, muka))
    uv = o.data.uv_layers.new(name='UVMap')
    k = 0
    for i in range(nu):
        for j in range(nv):
            for a, b in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)):
                uv.data[k].uv = (a / nu * lu, b / nv * lv)
                k += 1
    tanda_panel(o, panel)
    return o


def tanda_panel(o, panel):
    a = o.data.attributes.get('panel') or o.data.attributes.new('panel', 'INT', 'FACE')
    a.data.foreach_set('value', [panel] * len(o.data.polygons))


def hadap_luar(o, pokok):
    """Pastikan setiap kepingan menghadap ke luar badan."""
    b = baca(o)
    belum = set(b.faces)
    while belum:
        baris, ini = [belum.pop()], []
        while baris:
            f = baris.pop()
            ini.append(f)
            for e in f.edges:
                for h in e.link_faces:
                    if h in belum:
                        belum.remove(h)
                        baris.append(h)
        if all(e.is_manifold for f in ini for e in f.edges):      # kotak tertutup
            bmesh.ops.recalc_face_normals(b, faces=ini)
            continue
        jum = 0
        for f in ini:
            _, n, _, _ = pokok.find_nearest(f.calc_center_median())
            jum += f.normal.dot(n) * f.calc_area()
        if jum < 0:
            bmesh.ops.reverse_faces(b, faces=ini)
    b.to_mesh(o.data)
    b.free()


def gabung(nama, objek_):
    """Satukan beberapa objek (berat tulang, UV dan panel dikekalkan)."""
    bpy.ops.object.select_all(action='DESELECT')
    for o in objek_:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objek_[0]
    bpy.ops.object.join()
    objek_[0].name = objek_[0].data.name = nama
    return objek_[0]


def uv_buka(o, kelas):
    """UV untuk jala bebas: potong di sempadan kelas(muka), buka setiap kepingan, kemudian skala kepada meter."""
    b = baca(o)
    k = {f.index: kelas(f) for f in b.faces}
    for e in b.edges:
        e.seam = len(e.link_faces) == 2 and k[e.link_faces[0].index] != k[e.link_faces[1].index]
    b.to_mesh(o.data)
    b.free()
    if not o.data.uv_layers:
        o.data.uv_layers.new(name='UVMap')
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.unwrap(method='ANGLE_BASED', margin=0.0)
    bpy.ops.object.mode_set(mode='OBJECT')
    skala_meter(o)


def pulau(b, uv):
    """Kumpulan muka yang bersambung dalam UV."""
    belum, keluar = set(b.faces), []
    while belum:
        baris, ini = [belum.pop()], []
        while baris:
            f = baris.pop()
            ini.append(f)
            for l in f.loops:
                for l2 in l.edge.link_loops:
                    g = l2.face
                    if g in belum:
                        a, c = l[uv].uv, l.link_loop_next[uv].uv
                        d, e = l2.link_loop_next[uv].uv, l2[uv].uv
                        if ((a - d).length < 1e-5 and (c - e).length < 1e-5) or ((a - e).length < 1e-5 and (c - d).length < 1e-5):
                            belum.remove(g)
                            baris.append(g)
        keluar.append(ini)
    return keluar


def skala_meter(o):
    b = baca(o)
    uv = b.loops.layers.uv.active
    for p in pulau(b, uv):
        luas = sum(f.calc_area() for f in p)
        luas_uv = 0
        for f in p:
            q = [l[uv].uv for l in f.loops]
            luas_uv += abs(sum(q[i].x * q[(i + 1) % len(q)].y - q[(i + 1) % len(q)].x * q[i].y for i in range(len(q)))) / 2
        k = math.sqrt(luas / luas_uv) if luas_uv > 1e-12 else 1
        for f in p:
            for l in f.loops:
                l[uv].uv *= k
    b.to_mesh(o.data)
    b.free()
