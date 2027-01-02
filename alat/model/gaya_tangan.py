"""Gaya tangan pemain pada setiap senjata kempen, dalam kerangka raifel (asalan pada picu, +Y ke muncung, +Z ke atas).

Diperoleh dengan melentur setiap ruas jari sehingga kulitnya menyentuh permukaan model senjata itu. r: kanan, l: kiri,
isi: tangan kiri pada kelopak ketika menukarnya.
"""

GAYA = {
    'smle': {
        'r': dict(pergelangan=(0.0527, -0.1585, 0.0706), F=(-0.1403, 0.8049, -0.5766), I=(0.0904, 0.5804, 0.8093), ibu=(99.1, 16.5), kembang=0, jari=dict(index=(-16, 4, 6), middle=(24, 52, 46), ring=(54, 10, 61), pinky=(33, 13, 25))),
        'l': dict(pergelangan=(-0.0673, 0.2483, 0.0160), F=(0.8955, 0.4395, -0.0707), I=(-0.4022, 0.9147, 0.0401), ibu=(-13.1, 15.1), kembang=0, jari=dict(index=(45, 4, 37), middle=(69, 4, 25), ring=(78, 4, 7), pinky=(78, 4, 4))),
    },
    'bren': {
        'r': dict(pergelangan=(0.0434, -0.1551, -0.0166), F=(-0.0003, 0.9787, -0.2055), I=(0.0283, 0.1976, 0.9799), ibu=(93.3, 19.6), kembang=10, jari=dict(index=(4, 4, 6), middle=(30, 16, 70), ring=(15, 7, 61), pinky=(-3, 4, 46))),
        'l': dict(pergelangan=(-0.0688, 0.2279, -0.0112), F=(0.8669, 0.4962, 0.0472), I=(-0.4945, 0.8681, -0.0432), ibu=(20.5, 1.5), kembang=0, jari=dict(index=(0, 61, 4), middle=(45, 34, 13), ring=(72, 7, 4), pinky=(75, 4, 7))),
        'isi': dict(pergelangan=(-0.0556, 0.0043, 0.1850), F=(0.2280, 0.8952, 0.3829), I=(-0.0677, -0.3763, 0.9240), ibu=(-53.6, 20.5), kembang=0, jari=dict(index=(57, 13, 46), middle=(75, 7, 70), ring=(84, 4, 19), pinky=(81, 7, 7))),
    },
    'lantak': {
        'r': dict(pergelangan=(0.0448, -0.1551, 0.0706), F=(-0.0782, 0.8540, -0.5143), I=(0.0753, 0.5091, 0.8574), ibu=(78.5, 5.5), kembang=0, jari=dict(index=(-20, 16, 6), middle=(-12, 7, 52), ring=(66, 10, 64), pinky=(75, 4, 10))),
        'l': dict(pergelangan=(-0.0627, 0.2508, 0.0219), F=(0.9019, 0.4117, -0.1303), I=(-0.3848, 0.9216, -0.0507), ibu=(-51.0, 20.7), kembang=0, jari=dict(index=(60, 7, 4), middle=(78, 7, 10), ring=(87, 4, 7), pinky=(87, 7, 4))),
    },
    'snider': {
        'r': dict(pergelangan=(0.0467, -0.1537, 0.0752), F=(-0.0954, 0.8125, -0.5751), I=(0.0853, 0.5723, 0.8156), ibu=(94.0, 13.2), kembang=0, jari=dict(index=(-24, 16, 6), middle=(24, 52, 58), ring=(63, 7, 70), pinky=(66, 7, 10))),
        'l': dict(pergelangan=(-0.0669, 0.2560, 0.0169), F=(0.9020, 0.4302, -0.0364), I=(-0.3940, 0.9187, 0.0256), ibu=(-34.9, 11.1), kembang=0, jari=dict(index=(45, 10, 34), middle=(66, 10, 25), ring=(78, 7, 10), pinky=(78, 4, 4))),
    },
    'istinggar': {
        'r': dict(pergelangan=(0.0385, -0.1550, 0.0668), F=(-0.0164, 0.8707, -0.4916), I=(0.0230, 0.4813, 0.8763), ibu=(72.6, 1.7), kembang=0, jari=dict(index=(-24, 16, 6), middle=(30, 58, 46), ring=(72, 4, 64), pinky=(75, 7, 7))),
        'l': dict(pergelangan=(-0.0643, 0.2518, 0.0180), F=(0.9266, 0.3755, -0.0193), I=(-0.3391, 0.9407, 0.0057), ibu=(-44.6, 20.2), kembang=0, jari=dict(index=(57, 10, 31), middle=(75, 7, 31), ring=(84, 4, 4), pinky=(78, 7, 7))),
    },
    'meriam_tangan': {
        'r': dict(pergelangan=(0.0438, -0.1522, 0.0764), F=(-0.0624, 0.8158, -0.5750), I=(0.0691, 0.5683, 0.8199), ibu=(73.4, 2.2), kembang=0, jari=dict(index=(-16, 4, 6), middle=(-9, 97, 4), ring=(72, 10, 64), pinky=(81, 7, 10))),
        'l': dict(pergelangan=(-0.0754, 0.1996, -0.0159), F=(0.8893, 0.4341, 0.1442), I=(-0.4276, 0.9008, -0.0751), ibu=(-0.3, 2.0), kembang=0, jari=dict(index=(-3, 28, 25), middle=(3, 64, 13), ring=(42, 10, 7), pinky=(27, 7, 19))),
    },
    'slr': {
        'r': dict(pergelangan=(0.0432, -0.1441, 0.0003), F=(-0.0009, 0.9396, -0.3421), I=(0.0519, 0.3342, 0.9411), ibu=(94.3, 14.7), kembang=10, jari=dict(index=(-4, 28, 6), middle=(27, 16, 70), ring=(21, 4, 70), pinky=(-3, 4, 16))),
        'l': dict(pergelangan=(-0.0623, 0.2277, 0.0045), F=(0.8473, 0.5095, 0.1499), I=(-0.5048, 0.8603, -0.0711), ibu=(8.4, 3.4), kembang=0, jari=dict(index=(6, 31, 19), middle=(45, 16, 22), ring=(63, 4, 13), pinky=(63, 7, 4))),
        'isi': dict(pergelangan=(-0.0491, 0.0199, -0.0500), F=(0.0930, 0.9906, 0.1001), I=(-0.1270, -0.0833, 0.9884), ibu=(-53.6, 9.0), kembang=0, jari=dict(index=(0, 16, 61), middle=(0, 40, 52), ring=(-3, 19, 70), pinky=(-24, 7, 4))),
    },
    'm4': {
        'r': dict(pergelangan=(0.0367, -0.1287, 0.0209), F=(0.0068, 0.9640, -0.2659), I=(-0.0213, 0.2582, 0.9658), ibu=(70.3, 11.4), kembang=0, jari=dict(index=(-4, 28, 6), middle=(15, 4, 70), ring=(39, 28, 25), pinky=(12, 13, 70))),
        'l': dict(pergelangan=(-0.0616, 0.1931, 0.0013), F=(0.8550, 0.4847, 0.1844), I=(-0.5056, 0.8582, 0.0886), ibu=(4.9, 9.9), kembang=0, jari=dict(index=(6, 25, 40), middle=(45, 7, 64), ring=(60, 7, 10), pinky=(60, 7, 7))),
        'isi': dict(pergelangan=(-0.0455, 0.0110, -0.0683), F=(0.0742, 0.9684, 0.2382), I=(-0.1186, -0.2241, 0.9673), ibu=(-11.7, 31.4), kembang=0, jari=dict(index=(-12, 4, 67), middle=(9, 58, 13), ring=(3, 37, 52), pinky=(-21, 7, 7))),
    },
    'gpmg': {
        'r': dict(pergelangan=(0.0429, -0.1449, -0.0196), F=(-0.0134, 0.9446, -0.3279), I=(0.0374, 0.3206, 0.9465), ibu=(86.0, 17.4), kembang=25, jari=dict(index=(0, 16, 6), middle=(27, 37, 58), ring=(24, 19, 55), pinky=(0, 7, 43))),
        'l': dict(pergelangan=(-0.0764, 0.2528, -0.0152), F=(0.8623, 0.5008, 0.0749), I=(-0.5035, 0.8637, 0.0212), ibu=(6.2, -14.9), kembang=0, jari=dict(index=(-27, 46, 70), middle=(-27, 100, 70), ring=(3, 100, 37), pinky=(42, 46, 4))),
        'isi': dict(pergelangan=(-0.1609, 0.0425, -0.1173), F=(0.8378, 0.5460, -0.0081), I=(-0.5459, 0.8372, -0.0337), ibu=(-13.2, 10.1), kembang=0, jari=dict(index=(-12, 7, 7), middle=(-6, 7, 70), ring=(6, 7, 70), pinky=(-6, 4, 55))),
    },
}
