# Trial Scene: Bukit Kepong Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A separate preview copy of the game in which the Bukit Kepong mission has one realistic constable, sandbags, ground, rifle and moonless night, so the owner can decide whether the look is good enough.

**Architecture:** `percubaan/` holds only new code and art. A build step bundles the current, unchanged `web/js` files with a new three.js and the new code into `binaan/percubaan/`. The new code attaches from outside by wrapping `window.Dunia`, `window.Grafik`, `window.MISI['bukit-kepong']` and `window.Permainan`, so nothing in `web/` changes and players are not affected.

**Tech Stack:** three.js 0.188.0 (WebGL 2 renderer), esbuild 0.28.2, n8ao 2.1.2, Blender as a Python module (`bpy` 5.3.1, Python 3.13), MakeHuman's Blender add-on (MPFB2), glTF-Transform 4.5.1, KTX-Software 4.4.2, Playwright 1.63.0.

**Spec:** [design](../specs/2026-12-26-realistic-graphics-design.md), step 2, and the approved [reference sheet](../../rujukan/bukit-kepong.md). Read both.

## Global Constraints

- No file under `web/` changes. `git diff main -- web/` stays empty.
- Art is used only if its licence allows public reuse. Mixamo is excluded. Every file is listed in `docs/ASET.md` with its source, author and licence.
- "Model files contain no body surface underneath clothing, for any character."
- "No blood or graphic injury." Real people get no realistic face in this trial. Only the two unnamed men called `Konstabel` do.
- The word "Royal" and any readable badge detail must not appear.
- Shirt colour, badge, ammunition pouches and rifle type must each be replaceable without rebuilding the officer.
- "The night must still be playable." Jelajah mode keeps its daylight.
- Tinggi, Sederhana and Rendah stay and never remove historical details.
- First download at most 100 MB (spec). For this trial at most 40 MB **(my call, to leave room for the other people and buildings)**.
- Targets on real computers: 60 frames per second on a GTX 1660 at 1080p Tinggi, 30 on a laptop with built-in graphics at Rendah.
- Existing tests are never skipped or weakened.
- Code comments, commit messages and game text are in Malay. Requests to download sites carry no personal details.

## Review Focus

1. **The internet drops or stalls while loading.** The player sees a clear message and can retry, and files already received are not downloaded again. (Task 2)
2. **The player leaves while loading and starts another mission.** The late files must not start Bukit Kepong on top of it. (Task 2)
3. **The player restarts, or plays the mission twice.** The constable, sandbags and rifle are still there and not black. (Task 5)
4. **The fire and dawn stages.** The engine resets sky and lamp values on every frame from stage 4. The moon must not come back. (Task 8)
5. **An older graphics card with no compressed-texture support, or Rendah quality.** The realistic models still appear. (Tasks 2 and 5)

## Already proven

Throwaway tests on 26 December 2026 showed the following. Do not re-investigate.

- All 26 scripts bundle and run on three.js 0.188.0. With the light formulas in Task 1, Bukit Kepong looks the same as today (average colour 56/44/44 against 53/40/41).
- Glow around bright lights is stronger on the new version. This shows on Melaka's moon and matters in step 3, not here.
- N8AO works inside the mission **only** if `renderer.autoClear` is true while it renders. The engine sets it to false, and mist then piles up as white blocks.
- MPFB2 loads as a Blender *extension* (`bl_ext.user_default.mpfb`), not as an old-style add-on, and makes a rigged person in about a second.
- A test face from CC0 parts, drawn in three.js, looked believable. See-through parts need `depthWrite = true`, or skin is drawn over the hair.
- The compression command in Task 2 turned a 6.9 MB head into 0.64 MB.
- Poly Haven's only bolt-action rifle is a scoped 7.62 mm type. It is not a Lee-Enfield, so ours must be modelled.

## File Structure

| File | Responsibility |
|---|---|
| `alat/bina.mjs` | Builds `binaan/percubaan/`, and with `--laman` the whole site in `binaan/laman/` |
| `alat/model/sumber.json`, `ambil.py` | Pinned downloads (address, SHA-256, licence, author) and the script that fetches and checks them |
| `alat/model/konstabel.py`, `raifel.py`, `tangan.py`, `karung.py`, `rumput.py` | One Blender script per model, writing raw `.glb` files to `binaan/mentah/` |
| `alat/model/mampat.mjs` | Compresses raw files into `percubaan/aset/` and writes `senarai.json` |
| `alat/gambar.mjs` | Before and after pictures from fixed camera positions |
| `percubaan/js/masuk.js` | Import order only |
| `percubaan/js/enjin.js` | Makes the new three.js look like the old global `THREE` |
| `percubaan/js/aset.js` | `window.Aset`: loading, progress, errors, copies |
| `percubaan/js/pemuat.js`, `percubaan/css/percubaan.css` | Loading screen, retry, trial badge |
| `percubaan/js/orang.js` | Realistic person: build and animate |
| `percubaan/js/senjata.js` | Rifle in first person and in a person's hands |
| `percubaan/js/latar.js` | Ground, path, sandbags, grass tufts |
| `percubaan/js/malam.js`, `pasca.js` | Night light, shadows, ambient occlusion |
| `percubaan/js/ukur.js` | F3 frame counter and 60-second speed test |
| `percubaan/js/sambung.js` | The only file that wraps `Dunia`, `Grafik`, `MISI` and `Permainan` |
| `ujian/percubaan.spec.js`, `ujian/aset.spec.js` | Browser tests, and file checks without a browser |

Finished files in `percubaan/aset/` are committed. Downloads and `binaan/` are not: add both to `.gitignore`.

---

### Task 1: Preview copy on the new engine

**Files:**
- Create: `alat/bina.mjs`, `percubaan/js/masuk.js`, `percubaan/js/enjin.js`, `percubaan/js/sambung.js`, `ujian/percubaan.spec.js`
- Modify: `package.json`, `package-lock.json`, `.gitignore`, `ujian/bantu.js`, `.github/workflows/android.yml:3-7`, `README.md`

**Interfaces:**
- Produces: `npm run bina`; global `THREE`; `Permainan.buka({ kualiti, jamPalsu, akar = 'web', laluan = '/' })` in `ujian/bantu.js`; page address `/?asal=1`, which leaves all new art off; `window.Percubaan = { asal: boolean }`.

- [ ] **Step 1: Write the failing tests** in `ujian/percubaan.spec.js`, with `const PERCUBAAN = 'binaan/percubaan'`:

```js
for (const mod of ['tempur', 'jelajah'])
  test(`percubaan: Bukit Kepong berjalan dalam mod ${mod}`, ...) // tempur: (await p.mainkan()).tamat === true
test('enjin baharu: warna sama dengan versi sekarang', ...)
// kualiti 'tinggi', jam sebenar, 3 saat selepas mula, web lawan percubaan '/?asal=1':
// purata setiap saluran warna berbeza <= 6 (daripada 255)
test('percubaan tidak dipautkan dan tidak diindeks', ...)
// web/index.html tiada perkataan "percubaan"; binaan/percubaan/index.html ada <meta name="robots" content="noindex">
```

- [ ] **Step 2: Run** `npx playwright test ujian/percubaan.spec.js`. Expected: FAIL, because `binaan/percubaan/index.html` does not exist.

- [ ] **Step 3: Add the packages** as exact devDependencies: `three@0.188.0`, `esbuild@0.28.2`, `n8ao@2.1.2`, `postprocessing@6.39.6`, `@gltf-transform/cli`, `core` and `extensions` at `4.5.1`, `meshoptimizer@1.3.0`. Add `"overrides": { "postprocessing": { "three": "$three" } }` (its declared range stops just below 0.188). Scripts: `"bina": "node alat/bina.mjs"`, `"pretest": "npm run bina"`.

- [ ] **Step 4: Write `percubaan/js/enjin.js`.** Set `ColorManagement.enabled = false`, because `Dunia.linearkan` already converts colours. Assign `globalThis.THREE` as a plain object with everything from `three` plus `EffectComposer`, `Pass`, `ShaderPass`, `UnrealBloomPass`, `FXAAShader`, `sRGBEncoding: 3001`, `LinearEncoding: 3000`. Define `Texture.prototype.encoding` as a getter and setter over `colorSpace`. Restore the r128 light strength by replacing text in `ShaderChunk`, and throw if a text is not found:

| Chunk | Find | Change |
|---|---|---|
| `lights_physical_pars_fragment`, `lights_lambert_pars_fragment` | `vec3 irradiance = dotNL * directLight.color;` | multiply by `PI` |
| `lights_pars_begin` | `vec3 irradiance = ambientLightColor;` | multiply by `3.141592653589793` |
| `lights_pars_begin` | `vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );` | multiply by `3.141592653589793` |
| `lights_pars_begin` | `float distanceFalloff = 1.0` | put before it: `if ( decayExponent < 0.0 ) return cutoffDistance > 0.0 ? pow( saturate( 1.0 - lightDistance / cutoffDistance ), - decayExponent ) : 1.0;` |

`THREE.PointLight` becomes a subclass that passes `-decay`, so old lamps keep the old falloff. A light whose `decay` is set to a positive number uses the real inverse-square falloff.

- [ ] **Step 5: Write `masuk.js`.** Import order: `enjin`, then `web/js/` `grafik`, `sejarah`, `bunyi`, `suara`, `dunia`, `dunia-lama`, `permainan`, all `sejarah/*` and `misi/*` in the order of `web/index.html`, then `sambung`, then `menu`. `sambung.js` sets `window.Percubaan`, and returns early when `asal` is true.

- [ ] **Step 6: Write `alat/bina.mjs`.** Bundle `masuk.js` as minified IIFE, target `es2020`, to `binaan/percubaan/permainan.js`. Copy `web/fonts`, `web/icons`, `web/manifest.webmanifest`, `percubaan/css`, `percubaan/aset` and three's `examples/jsm/libs/basis/` files. Make `index.html` from `web/index.html`: remove every `<script src="js/…">`, add the bundle before `</body>`, add the `noindex` tag, and add " (percubaan)" to the title. Fail if a `js/` script tag remains.

- [ ] **Step 7: Make the Android workflow manual only:** `on:` keeps `workflow_dispatch` and loses `push`. The design requires this, and without it merging would release a new app. Correct the README where it says the app is built automatically.

- [ ] **Step 8: Run** `npm test`. Expected: all old tests and the new ones PASS.

- [ ] **Step 9: Commit** `feat: salinan percubaan pada enjin three.js baharu`

---

### Task 2: Asset pipeline, loader and retry screen

**Files:**
- Create: `alat/model/sumber.json`, `alat/model/ambil.py`, `alat/model/keperluan.txt`, `alat/model/mampat.mjs`, `percubaan/js/aset.js`, `percubaan/js/pemuat.js`, `percubaan/css/percubaan.css`, `docs/ASET.md`, `ujian/aset.spec.js`
- Modify: `percubaan/js/masuk.js`, `percubaan/js/sambung.js`, `ujian/percubaan.spec.js`

**Interfaces:**
- Consumes: `buka({ akar, laluan })`, `window.Percubaan.asal`.
- Produces:
  - `python3.13 alat/model/ambil.py` → verified files in `binaan/sumber/`
  - `node alat/model/mampat.mjs` → `percubaan/aset/*` and `senarai.json`: `{ [nama]: { fail, bait, sha, jenis: 'glb' | 'ktx2' } }`
  - `Aset.muat(nama: string[], { kemajuan(diterima, jumlah), isyarat: AbortSignal }): Promise<void>`, rejecting with `RalatAset { fail }`
  - `Aset.ada(nama): boolean`, `Aset.klon(nama): { akar: Object3D, klip: AnimationClip[] }`, `Aset.tekstur(nama): Texture`
  - `Percubaan.perlu: string[]`, the asset names the mission needs. Later tasks add to it.
  - Test helper `p.tungguMula()`, which polls from Node, because the browser's own timers are faked.

- [ ] **Step 1: Write the failing tests.** Use `laterit-warna`, `laterit-normal` and `laterit-arm` as the first real assets, because Task 7 needs them.

```js
// ujian/aset.spec.js (tanpa pelayar)
test('setiap fail aset ada dalam docs/ASET.md dengan sumber, pencipta dan lesen', ...)
test('senarai.json sepadan dengan saiz dan SHA-256 setiap fail', ...)
test('muat turun percubaan tidak melebihi 40 MB', ...) // jumlah binaan/percubaan <= 40 * 1024 * 1024

// ujian/percubaan.spec.js
test('fail gagal dimuatkan: mesej dan butang cuba lagi', ...)
// satu fail dibatalkan sekali -> #pemuatRalat kelihatan, permainan tidak bermula, tiada pageerror
// klik "Cuba lagi" -> permainan bermula; setiap fail lain diminta tepat SATU kali
test('sambungan tergantung 30 saat dianggap gagal', ...) // fail tidak pernah dijawab; p.maju(31000) -> #pemuatRalat
test('keluar semasa memuat, kemudian mula misi Melaka: Melaka kekal', ...) // G().misi.id === 'melaka-1511' selepas fail lewat tiba
test('kad grafik tanpa tekstur mampat masih berfungsi', ...) // getExtension(/compressed_texture/) dipaksa null
```

- [ ] **Step 2: Run** both files. Expected: FAIL (`docs/ASET.md` and `Aset` do not exist).

- [ ] **Step 3: Write `sumber.json` and `ambil.py`.** Refuse any file whose SHA-256 differs. Never unpack a path containing `..` or starting with `/`. Use the user agent `asset-lookup/1.0`. Sources:

| What | Where | Licence |
|---|---|---|
| MPFB2, commit `30c159e` | `github.com/makehumancommunity/mpfb2` | Tool GPLv3 (not distributed), data CC0 |
| MakeHuman system assets | `files1.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip`. It is 281 MB and slow, so read single files with HTTP range requests | CC0 |
| Surfaces (2K: `diff`, `nor_gl`, `arm`): `hessian_230`, `red_laterite_soil_stones`, `sparse_grass`, `brown_mud_leaves_01`, `denim_fabric_03`, `brown_leather`, `natural_walnut_veneer` | Addresses from `api.polyhaven.com/files/<id>` | CC0 |
| KTX-Software 4.4.2, SHA-256 `ca635ed489d8bf54fac8d7687056c651193de0740830a7738cc034adc63e3027` | `github.com/KhronosGroup/KTX-Software/releases` | Tool, Apache-2.0 |

- [ ] **Step 4: Write `mampat.mjs`.** For models run `gltf-transform optimize IN OUT --compress meshopt --texture-compress ktx2 --texture-size 2048 --flatten false --join false --instance false --palette false --simplify false`. Those `false` flags keep part names. Single textures: ETC1S for colour, UASTC with Zstandard for normal and `arm` maps.

- [ ] **Step 5: Write `aset.js`.** Stream each file with `fetch`, using `?v=<first 8 of sha>`. Keep finished files in memory so a retry asks only for missing ones. Count 30 seconds without new data as a failure. Parse with `GLTFLoader`, `KTX2Loader` (`basis/`, format detection on a temporary renderer) and `MeshoptDecoder`. Copy with `SkeletonUtils.clone`. Pass every material to `Dunia.tandaLinear`, so its colours are not converted twice.

- [ ] **Step 6: Write `pemuat.js`** and wrap `Permainan.mula(opsyen, cb)` in `sambung.js`. If the mission is `bukit-kepong` and files are missing, show the loading screen, return `true`, and call the original after loading. `Permainan.henti` and "Kembali ke menu" abort the load. Exact copy:
  - Progress: `Memuatkan Bukit Kepong… 12 MB daripada 28 MB`
  - Error: `Fail permainan tidak dapat dimuatkan. Semak sambungan internet anda, kemudian cuba lagi.`
  - Buttons: `Cuba lagi`, `Kembali ke menu`
  - Badge, always visible in the menu: `Versi percubaan. Wajah semua watak ialah rekaan.`

- [ ] **Step 7: Run** `npm test`. Expected: PASS.

- [ ] **Step 8: Commit** `feat: pemuat aset dengan kemajuan, cuba semula dan senarai lesen`

---

### Task 3: The constable model (owner checkpoint)

This is the riskiest part, so it comes first and stops for the owner.

**Files:**
- Create: `alat/model/konstabel.py`, `percubaan/aset/konstabel.glb`
- Modify: `docs/ASET.md`, `ujian/aset.spec.js`

**Interfaces:**
- Produces: `konstabel.glb`, on MPFB2's `game_engine` skeleton (53 bones), facing +Z, feet at y = 0, in metres. Mesh names: `kulit`, `mata`, `kening`, `bulu_mata`, `rambut`, `songkok`, `lencana`, `baju`, `seluar`, `tali_pinggang`, `kantung_peluru`, `stoking`, `pembalut`, `but`. Clips: `diri`, `diri_bidik`, `tunduk_bidik`, `jalan`, `lari`.

- [ ] **Step 1: Write the failing tests:**

```js
test('konstabel: semua bahagian, tulang dan klip ada', ...) // nama tepat seperti di atas
test('konstabel: ukuran', ...) // tinggi dengan but dan songkok 1.70-1.80 m; <= 35000 segi tiga
test('konstabel: tiada permukaan badan di bawah pakaian', ...)
// jala 'kulit': tiada bucu dengan tulang utama Root, pelvis, spine_01 atau spine_02;
// spine_03 hanya pada y >= 1.28; thigh_* hanya pada y <= 0.52
test('konstabel: warna baju neutral supaya boleh ditukar', ...) // tekstur 'baju': beza saluran R, G, B <= 6
```

- [ ] **Step 2: Run** `npx playwright test ujian/aset.spec.js`. Expected: FAIL (file missing).

- [ ] **Step 3: Body and face in `konstabel.py`.** Start from the tested recipe: gender 1.0, age 0.55, muscle 0.62, weight 0.45, height 0.42; race asian 0.72, caucasian 0.10, african 0.18; targets `cheek-bones-incr` 0.35, `eye-epicanthus-in` 0.2 and `eye-scale-incr` 0.2 on both sides, `chin-width-incr` 0.25; skin `young_asian_male` with linear tint (0.60, 0.47, 0.38); eyes `high-poly` with `brown_eye`; brows `eyebrow006`; hair `short04`. Brows and lashes blend softly. Hair uses a cut-out threshold of 0.5.

- [ ] **Step 4: Uniform, exactly as the reference sheet says.** Take cloth shapes from MakeHuman's `helper-tights` surface, offset them, run Blender's cloth simulation for folds, bake folds into a normal map, then copy bone weights from the body.
  - `baju`: short sleeves ending 5 cm above the elbow, open collar, two flapped chest pockets, shoulder straps. `denim_fabric_03` normal and roughness only, because khaki drill is the same kind of weave. Colour map neutral grey.
  - `seluar`: loose, to the knee, tint `#a8956a`.
  - `stoking`: dark, below the knee. `pembalut`: short and pale. `but`: dark leather. `tali_pinggang`: dark leather. `kantung_peluru`: plain, a separate mesh.
  - `songkok`: dark, about 9 cm high. `lencana`: a plain pale metal oval, 35 mm, with no lettering or symbol.

- [ ] **Step 5: Remove covered skin.** Delete skin faces under clothing, leaving at most a 3 cm overlap inside hems. In the skin picture, fill every area no longer used with one flat skin colour, so the file holds no picture of the body either.

- [ ] **Step 6: Animate** by keyframes and inverse kinematics in the script: `diri` (4 s, breathing), `diri_bidik`, `tunduk_bidik` (one knee, behind a 1.08 m wall), `jalan` (1.0 s loop), `lari` (0.7 s loop). Recorded human movement is a step 4 decision.

- [ ] **Step 7: Run** `mampat.mjs`, then the tests. Expected: PASS.

- [ ] **Step 8: Look at him.** Draw front, side and back in daylight and by lamp, plus a close view of the face, in three.js at 2× scale. Compare each item with the "The police" table. Fix anything wrong before going on.

- [ ] **Step 9: Commit** `feat: model konstabel polis 1950`, then send the pictures to the owner. **Stop and wait.** If he is not good enough after one round of corrections, the choices are in the design: buy a licensed model, hire an artist, or keep faces less visible.

---

### Task 4: The Lee-Enfield No. 4

**Files:**
- Create: `alat/model/raifel.py`, `percubaan/aset/raifel-no4.glb`
- Modify: `docs/ASET.md`, `ujian/aset.spec.js`

**Interfaces:**
- Produces: `raifel-no4.glb`, muzzle towards −Z, origin at the trigger. Nodes: `kayu`, `besi`, `bolt`, `kelopak`, `picu`, `tali`, and empty nodes `hujung`, `pejera`, `pembidik`, `genggam_kanan`, `genggam_kiri`. Another rifle type is a new file with the same node names.

- [ ] **Step 1: Write the failing test:** `raifel: nod, panjang dan had segi tiga`. All node names exist; butt to muzzle is 1.128 m ± 0.010; `hujung` is within 5 mm of the front of the barrel; at most 15,000 triangles.
- [ ] **Step 2: Run it.** Expected: FAIL (file missing).
- [ ] **Step 3: Model it.** Barrel 640 mm. No. 4 features: bare muzzle standing about 60 mm out of the wood, front sight between two guards, rear aperture sight on the receiver (not mid-barrel as on the No. 1 Mk III), 10-round magazine, rounded bolt knob, two barrel bands, webbing sling. Wood from `natural_walnut_veneer`, worn at the edges. Dark, slightly worn metal. No maker's marks.
- [ ] **Step 4: Compress, run the test, and compare** side, top and muzzle pictures with museum photographs of a No. 4. Expected: PASS, and no No. 1 Mk III feature visible.
- [ ] **Step 5: Commit** `feat: model Lee-Enfield No. 4`

---

### Task 5: The constable in the mission

**Files:**
- Create: `percubaan/js/orang.js`
- Modify: `percubaan/js/sambung.js`, `percubaan/js/masuk.js`, `ujian/percubaan.spec.js`

**Interfaces:**
- Consumes: `Aset.klon`, the mesh, clip and node names from Tasks 3 and 4.
- Produces:
  - `Orang.bina('konstabel', { warnaBaju = '#a8956a', lencana = 'polos' | null, kantung = true, songkok = true, raifel = 'raifel-no4', warnaKulit, bayang }) → o`. `o` has every field that `Dunia.binaOrang` returns (`g, badan, pinggul, torsoG, kepalaG, kakiK, kakiN, tanganK, tanganN, senjata, hujung, fasa`), plus `nyata: true` and `campur: AnimationMixer`.
  - `Orang.anim(o, dt, laju, tunduk, bidik)`, the same arguments as `Dunia.animOrang`.

- [ ] **Step 1: Write the failing tests:**

```js
for (const kualiti of ['tinggi', 'sederhana', 'rendah'])
  test(`konstabel nyata muncul: ${kualiti}`, ...) // tepat 2 rakan dengan o.nyata; Sarjan Jamil dan Koperal Mohd Yassin tidak
test('konstabel menghadap sasaran dan muncung di hadapan', ...)
// putar 0: hujung berada >= 0.5 m di hadapan dada pada +z, y antara 1.2 dan 1.6 semasa berdiri
test('tunduk 1 berada di belakang kubu', ...) // bahagian atas kepala lebih rendah >= 0.35 m daripada tunduk 0
test('warna baju, lencana, kantung dan raifel boleh ditukar', ...) // tanpa permintaan rangkaian baharu
test('main dua kali dan ulang titik semak: konstabel masih dilukis', ...)
// keluar, mula semula, ulang(): jala 'baju' ada dan piksel badan bukan hitam
```

- [ ] **Step 2: Run them.** Expected: FAIL (`Orang` is not defined).

- [ ] **Step 3: Write `orang.js`.** Put the model under `badan`, so the engine's existing falling code moves him. Fields the model does not need are empty nodes at the same heights. Blend clips by weight: `laju` chooses standing, walking, running; `tunduk` mixes `diri_bidik` and `tunduk_bidik`; `bidik` false uses `diri`. Start each man at a different point in the clip. The rifle hangs from `hand_r`, and inverse kinematics brings the left hand to `genggam_kiri`. Convert colours given as text with `convertSRGBToLinear()`.

- [ ] **Step 4: Attach in `sambung.js`.** Wrap `MISI['bukit-kepong'].pasang` to keep its `api`, and `.rakan` so that, while friends are created, the two named `Konstabel` use `Orang.bina`. The second one stands at the front sandbags, `(2.4, -9.6, 0)`, instead of `(4.5, -15.2, 1.1)`. He has no songkok and a slightly darker skin tone, so the two do not look like twins. Wrap `Dunia.animOrang` to call `Orang.anim` when `o.nyata`.

- [ ] **Step 5: Run** `npm test`. Expected: PASS, including the bot finishing the trial mission.

- [ ] **Step 6: Commit** `feat: konstabel nyata dalam misi`

---

### Task 6: The rifle and hands in the player's view

**Files:**
- Create: `alat/model/tangan.py`, `percubaan/aset/tangan.glb`, `percubaan/js/senjata.js`
- Modify: `percubaan/js/sambung.js`, `docs/ASET.md`, `ujian/aset.spec.js`, `ujian/percubaan.spec.js`

**Interfaces:**
- Consumes: `raifel-no4.glb` nodes; the body recipe in `konstabel.py`.
- Produces: `tangan.glb` with nodes `kanan` and `kiri` (bare forearm and hand, already gripping, plus the shirt cuff); `Senjata.gantiRaifel(model: Group)`.

- [ ] **Step 1: Write the failing tests:**
  - `bidikan tepat`: with `G.bidik = 1`, `pejera` and `pembidik` both project within 0.01 of the screen centre.
  - `peluru keluar dari muncung`: `userData.hujung` is at the new muzzle.
  - `isi semula menggerakkan tangan kiri`: during a reload the left hand moves with `userData.tanganKiri`.
  - `Sten tidak berubah`: `G.model.sten` keeps its original parts.
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Make `tangan.py`** from the constable's body. The shirt has short sleeves, so the forearms are bare. Fingers wrap the wood and the index finger rests outside the trigger guard.
- [ ] **Step 4: Write `senjata.js`.** `G.model` exists when `.rakan` is called, so attach there. Hide the old rifle's meshes, add the new ones to the same group, move the `kilat` flash to the new `hujung`, put `kiri` under `userData.tanganKiri`, and set `userData.posPinggul` and `posBidik` from `pejera` and `pembidik`. Slide the `bolt` node from `G.bolt`, which runs from 0.7 to 0.
- [ ] **Step 5: Run** `npm test` and look at four pictures: hip, aiming, reloading, firing. Expected: PASS, and no gap between hand and wood.
- [ ] **Step 6: Commit** `feat: raifel dan tangan nyata pada pandangan pemain`

---

### Task 7: Ground and sandbags

**Files:**
- Create: `alat/model/karung.py`, `alat/model/rumput.py`, `percubaan/js/latar.js`, `percubaan/aset/{karung,rumput}.glb`, `percubaan/aset/{laterit,rumput,daun}-{warna,normal,arm}.ktx2`
- Modify: `percubaan/js/sambung.js`, `docs/ASET.md`, `ujian/aset.spec.js`, `ujian/percubaan.spec.js`

**Interfaces:**
- Produces: `Latar.kubuPasir(...)` with the same arguments and return value as `Dunia.binaKubuPasir`; `Latar.tanah(scene, G)`; `Latar.rumput(...)` with the same arguments as `Dunia.binaRumput`.

- [ ] **Step 1: Write the failing tests:**
  - `kotak perlanggaran kubu sama seperti asal`: for all four positions the returned boxes equal those from the original function, to 0.001.
  - `karung: tiga bentuk, <= 1500 segi tiga setiap satu`.
  - `tanah di hadapan balai ialah rumput, laluan ialah laterit`: read the blend picture at (5, -4), which is red earth today, and at (0, 5).
  - `had lukisan`: from the front sandbags, triangles ≤ 2,000,000 and draw calls ≤ the `?asal=1` number + 150.
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Sandbags.** `karung.py` makes three sagging sacks, 0.75 × 0.32 × 0.5 m before sagging, with a stitched seam, a tied corner and `hessian_230` cloth, dirtier at the bottom. `Latar.kubuPasir` calls the original with an empty scene, takes the positions from the `InstancedMesh` it made and its return value, and draws the new sacks there. Vary size by ±4%, turn by ±3°, and tint.
- [ ] **Step 4: Ground.** Replace the material of the 320 × 320 plane with one that blends grass, laterite and leaf litter from a 1024 × 1024 blend picture drawn in code. The picture covers x −60 to 60 and z −36 to 84, with grass beyond it: laterite on the 3 × 52 path, worn patches at the sandbags and steps, leaf litter under the trees, grass elsewhere. The plane, the path (3 × 52) and the yard (circle, radius 16) have no names, so find them by geometry size, and hide the last two. The reference sheet says grass in front of the station, not red earth. Blend by height so stones show through, break up repetition with a second sample at another scale, and add a few damp, smoother patches.
- [ ] **Step 5: Grass tufts.** `rumput.py` generates three variants from tapered, curved blades, at most 400 triangles each, with colours taken from `sparse_grass` so they match the ground. (Poly Haven's grass models are over a million triangles.) Use the engine's wind. Use the engine's own placement rule, but allow tufts in the yard except within 1.2 m of the path and sandbags. Counts: 6000 Tinggi, 2500 Sederhana, 600 Rendah.
- [ ] **Step 6: Run** `npm test`. Expected: PASS.
- [ ] **Step 7: Commit** `feat: tanah laterit, rumput dan karung pasir nyata`

---

### Task 8: The moonless night

**Files:**
- Create: `percubaan/js/malam.js`, `percubaan/js/pasca.js`
- Modify: `percubaan/js/sambung.js`, `ujian/percubaan.spec.js`

**Interfaces:**
- Consumes: the wrapped `api` from Task 5.
- Produces: `Malam.pasang(G)`; `Pasca.bina(renderer, scene, camera, sceneModel, kameraModel, kualiti)`, returning the same shape as `Grafik.binaPasca` (`comp, bloom, gred, fxaa, hdr, lukis, saiz`).

- [ ] **Step 1: Write the failing tests:**

```js
test('tiada bulan pada setiap peringkat 0 hingga 5', ...)
// selepas 1 s pada setiap peringkat: langit.bulan tidak kelihatan, cakera tiada dalam adegan, uBulanKuat === 0
test('musuh masih kelihatan pada 20 m pada waktu malam', ...)
// lukis dengan dan tanpa musuh berdiri: beza purata kecerahan dalam kotak badan >= 6/255, pada ketiga-tiga kualiti
test('kabus tidak bertimbun apabila AO hidup', ...) // purata warna bingkai 5 dan bingkai 60 berbeza <= 3
test('Jelajah kekal siang', ...) // purata kecerahan dalam 10% daripada '?asal=1'
test('saiz tetingkap berubah semasa bermain', ...) // 960x540 -> 2560x1080: sasaran lukisan ikut saiz, tiada ralat
```

- [ ] **Step 2: Run them.** Expected: FAIL.

- [ ] **Step 3: Night in `malam.js`.** The engine's `setSuasana` rewrites values on every frame from stage 4, so change its inputs, not its outputs:
  - `misi.suasana = { malam: {...} }` with every key from `WARNA_SUASANA.malam`. Start from `bulan '#8fa3c8', bulanI 0.10, hemiL '#22304a', hemi 0.50` and tune against the 20 m test.
  - Set `G.langit.bulan.visible = false` and remove `G.langit.cakera` from the scene. Replace `uBulanKuat.value` with a property that always reads 0 and ignores writes.
  - Wrap `Grafik.binaPersekitaran` to return the same picture without the moon highlight, and set it as `scene.environment` on all three qualities. Today Rendah has none, which would make the rifle's metal black.
  - Lamps: only `(5, -12.6)` and `(16, -21)` stay lit. Set `padam = true` and a dark `lampu` material on the others. Lit lamps get `decay = 2`, `distance = 18` and a colour multiplied by 7 to start.
  - In Jelajah, do none of this except the environment.

- [ ] **Step 4: Shadows.** Lit lamps cast soft shadows: Tinggi both at 1024, Sederhana the nearer one at 512, Rendah none. Turn on `renderer.shadowMap` before the first frame.

- [ ] **Step 5: `pasca.js`.** Order: N8AO, weapon, bloom, grade, FXAA. N8AO draws the scene itself, so it replaces the old first pass. Settings: `gammaCorrection = false`, `transparencyAware = false`, `aoRadius = 1.2`, `intensity = 3`; `Medium` at full size for Tinggi, `Performance` with `halfRes` for Sederhana. Set `renderer.autoClear = true` during its `render`, then restore it. Rendah has no effects, as today.

- [ ] **Step 6: Run** `npm test`. Expected: PASS.

- [ ] **Step 7: Commit** `feat: malam tanpa bulan, bayang pelita dan bayang sentuhan`

---

### Task 9: Frame counter and speed test

**Files:**
- Create: `percubaan/js/ukur.js`
- Modify: `percubaan/js/sambung.js`, `percubaan/css/percubaan.css`, `ujian/percubaan.spec.js`

**Interfaces:**
- Produces: `Ukur.togol()`, `Ukur.ujian60(): Promise<Keputusan>`, where `Keputusan = { purata, terendah1, lebar, tinggi, kualiti, kadGrafik, lukisan, segiTiga }`. `terendah1` is the frame rate of the slowest 1% of frames.

- [ ] **Step 1: Write the failing tests:** `F3 membuka dan menutup pembilang`, which must also stop the browser's own search box, and `ujian kelajuan 60 saat memberi keputusan yang boleh disalin`. With the fake clock advancing 61 s, every field is filled, the result text shows on screen, and no network request is made.
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Write `ukur.js`.** The panel shows frames per second, milliseconds, draw calls and triangles, and a button `Ujian kelajuan 60 saat`. The test puts the player at the front sandbags in stage 1, cannot be killed, turns slowly through 360° twice, then restores the player. The result is plain text with a `Salin` button. Nothing is sent anywhere.
- [ ] **Step 4: Run** `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: pembilang bingkai dan ujian kelajuan 60 saat`

---

### Task 10: Pictures, preview link and owner decision

**Files:**
- Create: `alat/gambar.mjs`
- Modify: `alat/bina.mjs`, `.github/workflows/pages.yml`, `README.md`, `ujian/aset.spec.js`

**Interfaces:**
- Produces: `node alat/bina.mjs --laman` → `binaan/laman/`, with the contents of `web/` at the top and the trial in `percubaan/`.

- [ ] **Step 1: Write the failing test** `laman: permainan sekarang tidak berubah`: every file of `web/` is in `binaan/laman/` with identical bytes, and `percubaan/index.html` exists there.
- [ ] **Step 2: Run it.** Expected: FAIL.
- [ ] **Step 3: Add `--laman`** and update `pages.yml`: Node 24, `npm ci`, `node alat/bina.mjs --laman`, upload `binaan/laman`, and add `percubaan/**`, `alat/bina.mjs` and `package-lock.json` to its `paths`. Add a short README section on building the trial and its models.
- [ ] **Step 4: Take pictures** with `gambar.mjs` at 1920 × 1080, Tinggi, before (`?asal=1`) and after: behind the front sandbags, the constable from 2 m, the ground from standing height, the rifle while aiming, and the same place in Jelajah daylight.
- [ ] **Step 5: Check every visible item** in the after pictures against the reference sheet. Fix differences and take the pictures again.
- [ ] **Step 6: Run** `npm test` and `git diff --stat main -- web/`. Expected: PASS, and no output from the second command.
- [ ] **Step 7: Commit** `feat: laman percubaan dan gambar perbandingan`, push, update the pull request, and send the pictures to the owner.
- [ ] **Step 8: Owner decision.** After the owner merges, the trial is at `https://roslimukhriz207-ai.github.io/perang-sejarah-malaysia/percubaan/`, not linked from the menu. Ask the owner to play it, run the speed test on a real computer at Tinggi and at Rendah, and answer one question: **is this look good enough to continue to step 3?**
