# Bukit Kepong: People, Place and Fire Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Finish the look of the Bukit Kepong trial: every person, the station and barracks, the village, trees, river, fire and dawn, at a speed no worse than today.

**Architecture:** Everything stays in `percubaan/` and attaches from outside, as now. People come from seven model files, one per kind of clothing, each holding several faces and a light version for distance. Place and fire replace the engine's builders one by one.

**Tech Stack:** As in the [first plan](2026-12-26-trial-scene-bukit-kepong.md): three.js 0.188.0, `bpy` 5.3.1 with MPFB2, KTX2 and meshopt, Playwright 1.63.0. Nothing new.

**Spec:** [design](../specs/2026-12-26-realistic-graphics-design.md), the approved [reference sheet](../../rujukan/bukit-kepong.md), and the [decisions so far](2026-12-26-trial-scene-decisions.md). Read all three.

Status: the owner approved Part A on 28 December 2026 and decided that Part B follows the map of the attack. Part B's new layout waits for the owner's look at [this picture](../../rujukan/susun-atur.png).

## For the owner: the short version

| Part | What you will see | Where it stops for you |
|---|---|---|
| **A. People** | Sarjan Jamil, Koperal Mohd Yassin, the constables, auxiliary police, attackers, families and villagers. Real Sten and Bren guns. People fall naturally instead of tipping over like boards | 1. Pictures of every face and outfit, before they go into the game. 2. The finished part, played on your laptop |
| **B. Place** | Timber station with its English sign, barracks, houses, jetty, boats, barbed wire, rubber trees, palms and forest | 3. The finished part, played on your laptop |
| **C. Fire and dawn** | Real-looking flames and smoke, burnt buildings, first light, river mist | 4. The finished part, played on your laptop |

Each part is its own pull request. Work stops at each of the four points until you say yes. **Players keep the current game throughout.**

**What I need from you**

1. **A look at the new layout** in [this picture](../../rujukan/susun-atur.png), before Part B. It follows the map you sent on 28 December.
2. ~~A letter to the police museum.~~ **Decided on 28 December: no letter for now.** We build with the information we have. Clothes, badges, pouches and guns stay easy to replace if better information turns up later.
3. **One speed test on Sederhana** at the end of each part.

**Three things to check in this plan**

- **The layout follows the map.** The barracks move to the land side of the station, six protected positions replace four, and barbed wire closes all four sides. The mission keeps its stages, but you defend from new places and the families run farther. (Task 8)
- **The first download grows** from about 25 MB to at most 85 MB. That is about 35 seconds at 20 Mbps, once. The approved limit is 100 MB.
- **Order of work.** The design moves all six missions to the new engine first. I suggest finishing Bukit Kepong first, because the trial already runs all six and you can judge the look sooner. The engine move becomes the step after this one.

## Global Constraints

- No file under `web/` changes. `git diff origin/main -- web/` stays empty.
- Art is used only if its licence allows public reuse. Mixamo is excluded. Every file is listed in `docs/ASET.md`.
- "Model files contain no body surface underneath clothing, for any character." Children are "always fully clothed, never targets, never shown hurt". Children's bodies are never drawn, exported or saved as a picture without their clothes, not even as a working picture.
- "No blood or graphic injury."
- Real people get "a respectful, invented face". No photograph of a real person is used to shape or check a face.
- Attackers' faces are "a mix, never one ethnic group". No named leader appears. No caricature: both groups share the same height range, expression, skin brightness range and clothes.
- No "Royal", no flag, no readable badge detail. The sign reads **BUKIT KEPONG / POLICE STATION**.
- Shirt colour, badge, pouches, police rifle and Sten type stay replaceable without rebuilding a person.
- The night stays playable. Jelajah keeps its daylight. The three quality levels never remove historical details.
- **No heavier than today (my call).** The view from the front sandbags in stage 1 with six attackers may not cost more than it does now, measured on 28 December 2026 at 640 × 360:

| Quality | Triangles | Drawing calls |
|---|---|---|
| Rendah | 423,000 | 323 |
| Sederhana | 1,392,000 | 594 |
| Tinggi | 2,394,000 | 872 |

- On the owner's laptop (Intel Iris Xe), Sederhana keeps at least 40 fps on average. It gave 48.7 on 28 December.
- Nothing new is prepared during play. The tests that check this (`semua grafik disediakan sebelum permainan bermula`) keep passing.
- Download at most 60 MB after Part A and 85 MB after Parts B and C **(my call)**. The existing test says 40 MB, which the first plan set to leave room for this work, so its number rises to these.
- Picture memory at most 300 MB at one byte per dot, counted from the files **(my call)**. It is 94 MB now.
- Existing tests are never skipped or weakened. Code comments, commit messages and game text are in Malay.

## Review Focus

1. **The player shoots very fast and many attackers lie on the ground.** New ones still appear, with the right clothes, and the game does not freeze. (Task 6)
2. **The player looks at a woman or child from any angle, including from low down.** Only cloth is seen. (Task 3)
3. **The player restarts from a checkpoint while someone is falling or the families are running.** Everyone stands again, nobody is doubled. (Task 6)
4. **The player aims at someone far away.** The person does not visibly change shape, and the shot hits where it looks as if it should. (Task 6)
5. **The station burns while people stand in or under it.** Nobody stands inside the flames. (Task 13)

## Already proven

Throwaway checks on 28 December 2026. Do not re-investigate.

- MPFB2 makes men (1.62 m), women (1.49 m) and children of about 6 and 9 (1.02 m and 1.22 m) with the same 53 bones. Only heights were measured.
- The CC0 body-part pack already in `sumber.json` has young, middle-aged and old skins for men and women, 10 hairstyles, 12 pairs of eyebrows and 6 sets of teeth.
- One old attacker is drawn in 35 pieces with 10,000 triangles. The realistic constable with his rifle has 21 pieces and 49,000. **So near people must be few, and far people must be 2 pieces.**
- Blender's fire simulation crashes in the `bpy` module. A small 2D simulation in `numpy` made 150 frames in 1.3 seconds, with flame shapes good enough to build on.
- Poly Haven has CC0 bark, planks, thatch, corrugated iron, ferns and shrubs, but no rubber tree, coconut palm or sampan. Its trees have 0.3 to 4.8 million triangles, so they must be cut down hard.
- The engine tips a dead person over by turning `o.badan` and never calls the animation function again. It removes the body after 9 seconds.
- The layout in Task 8 was checked by calculation: every place where someone stands is clear of solid boxes, every attacker's position has a clear line to the position it attacks, no attacker crosses uncut wire, the families' route is clear, and the player can reach every note and zone.
- The station's solid box today includes the verandah. Without a verandah it would leave an invisible wall, so it becomes two boxes.
- A walking person is stopped by every box in `G.kotak`, including attackers. A box marked `tembus` lets bullets through.

## File Structure

| File | Responsibility |
|---|---|
| `alat/model/resipi.py` | The cast: body, face, hair and skin recipe of each person |
| `alat/model/badan.py`, `pakaian.py`, `butiran.py`, `gerak.py` | Existing. Take a recipe instead of one fixed man; new clothes and movements |
| `alat/model/orang.py` | Replaces `konstabel.py`: builds one file per group, `orang.py <kumpulan> <peringkat>` |
| `alat/model/jauh.py` | Light version of a person or weapon, for distance |
| `alat/model/sten.py`, `bren.py` | Weapons |
| `alat/model/balai.py`, `bangunan.py`, `sungai.py`, `pokok.py`, `api.py` | Station; barracks and houses; jetty and boats; trees; flame and smoke pictures |
| `percubaan/js/orang.js` | Existing. Any group, any weapon, near and far version, falling |
| `percubaan/js/pelakon.js` | Who appears where, the prepared attackers, reset |
| `percubaan/js/nota.js` | Invented-details note and corrected wording |
| `percubaan/js/misi/bukit-kepong.js` | The trial's own copy of the mission, with the new layout. It replaces the one in `web/` in the trial only |
| `percubaan/js/tempat.js`, `pokok.js`, `api.js` | Buildings, fence and river; trees; fire and smoke |
| `docs/rujukan/soalan-muzium.md` | Letter and questions for the police museum |

---

# Part A: People

### Task 1: Letter to the museum

**Written, but not sent.** The owner decided on 28 December that no letter is needed for now. Nothing in this plan waits for a reply.

**Files:** Create `docs/rujukan/soalan-muzium.md`.

- [ ] **Step 1: Write the letter in Malay.** One page: what the project is, that it is not for sale yet and not official, what is asked, and the reference sheet's 11 questions in its order, with the first three marked as most important. Leave the sender's name, contact details and date as blanks. State nothing about the owner.
- [ ] **Step 2: Check** each question against the reference sheet. Expected: all 11 are there, none added.
- [ ] **Step 3: Commit** `docs: surat dan soalan untuk Muzium Polis` and send it to the owner straight away.

### Task 2: Sixteen faces

**Files:** Create `alat/model/resipi.py`, `alat/model/orang.py` (from `konstabel.py`). Modify `alat/model/badan.py`, `alat/model/tekstur.py`, `alat/model/sumber.json`. Test: `ujian/aset.spec.js`.

**Produces:** `resipi.KUMPULAN[kumpulan][wajah] = { makro, sasaran, rambut, kening, kulit, nada }`. In each file the head, eyes, brows and hair of a person are named `kulit_<wajah>`, `mata_<wajah>`, `kening_<wajah>`, `rambut_<wajah>`. Clothes are shared by all faces in a file, so everyone in a file has the same body below the neck.

| File | Faces | Who |
|---|---|---|
| `polis` | `jamil`, `yassin`, `konstabel_a`, `konstabel_b` | Sarjan Jamil, 28. Koperal Mohd Yassin, shown at about 35 **(my call, no source)**. `konstabel_a` is the face already approved and does not change |
| `tambahan` | `tambahan_a`, `tambahan_b` | Auxiliary police, about 30 and 40 |
| `penyerang` | `penyerang_a` to `penyerang_d` | About 20 to 40. `a` and `b` Malay, `c` and `d` Chinese |
| `wanita` | `isteri`, `ibu` | The wife who takes the rifle, and a mother |
| `budak_l`, `budak_p` | one each | Boy of about 9, girl of about 6 |
| `kampung` | `kampung_a`, `kampung_b` | Villagers, about 45 and 25 |

- [ ] **Step 1: Write the failing tests.**

```js
test('pelakon: setiap wajah ada, dan tiada dua wajah yang kembar', async () => {
  // PELAKON: jadual di atas. Bandingkan bucu muka yang sepadan bagi setiap pasangan dalam fail yang sama.
  expect(purataBeza(a, b), a + ' dan ' + b).toBeGreaterThan(0.0025); // meter
});
test('pelakon: penyerang Melayu dan Cina setara', async () => {
  expect(Math.abs(purataTerangKulit(['penyerang_a', 'penyerang_b']) - purataTerangKulit(['penyerang_c', 'penyerang_d']))).toBeLessThan(0.05);
});
```

- [ ] **Step 2: Run** `npx playwright test ujian/aset.spec.js -g pelakon`. Expected: FAIL, files missing.
- [ ] **Step 3: Build the recipes.** Skins from the MakeHuman pack: `young_asian_male`, `middleage_asian_male`, `young_asian_female`, `middleage_asian_female`. All faces calm, mouths closed, no scars, no sneers. No photograph of a real person is opened during this task.
- [ ] **Step 4: Export heads only**, run the tests. Expected: PASS.
- [ ] **Step 5: Commit** `feat: enam belas wajah rekaan`.

### Task 3: Clothes, then the owner looks

**Files:** Modify `alat/model/pakaian.py`, `butiran.py`, `tekstur.py`, `mampat.mjs`, `docs/ASET.md`. Create `percubaan/aset/{polis,tambahan,penyerang,wanita,budak_l,budak_p,kampung}.glb`. Delete `percubaan/aset/konstabel.glb`. Test: `ujian/aset.spec.js`.

**Produces:** parts that can be shown or hidden by name:

| File | Parts |
|---|---|
| `polis` | As now, plus `pangkat_3` (three chevrons) and `pangkat_2` |
| `tambahan` | `baju`, `seluar_panjang`, `beret`, `tali_pinggang`, `but` |
| `penyerang` | `baju`, `seluar`, `pembalut`, `topi_bintang`, `kasut_kanvas`, `beg`, `tali_dada`; and for village clothes `baju_kampung`, `seluar_kampung`, `ikat_kepala` |
| `wanita` | `baju_kurung`, `sarung`, `selendang`; second set `kebaya`, `sarung_b` |
| `budak_l`, `budak_p` | `baju`, `seluar_pendek`; `gaun` |
| `kampung` | `baju_melayu`, `sarung`, `seluar`, `songkok` |

- [ ] **Step 1: Write the failing tests.** Extend `tiada permukaan badan di bawah pakaian` to all seven files. Visible skin may exist only on the head, neck, forearms and hands, and on: police knees; children's lower legs and feet; women's feet; villagers' feet. Add:

```js
test('pelakon: kain labuh dan gaun tertutup dari bawah', async () => {
  // untuk sarung, sarung_b, baju_kurung dan gaun: satu permukaan gelap di sebelah dalam, 3 cm di atas kelim
  expect(lubangDariBawah(nod)).toBe(0); // bilangan sinar ke atas (grid 2 cm) yang tidak terkena kain atau lapisan
});
test('pelakon: had segi tiga dan saiz fail', async () => {
  // dekat, tanpa senjata: setiap orang <= 30000 segi tiga
  // MB: polis 11, tambahan 4, penyerang 8, wanita 5, budak_l 2.5, budak_p 2.5, kampung 4
});
```

- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Make the clothes** with the same cloth steps as the constable's shirt. Batik patterns are drawn by our own script, not copied from a real design. The star on the cap is small, red and five-pointed.
- [ ] **Step 4: Run** `npx playwright test ujian/aset.spec.js`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: pakaian semua watak`.
- [ ] **Step 6: Owner stop 1.** Send a sheet with each of the 16 people, full figure and face, in neutral daylight, next to the reference-sheet line that supports the clothes. Ask: **may these people appear in the game?** Do not start Task 6 before a yes. Tasks 4 and 5 may continue meanwhile.

### Task 4: Movement and far versions

**Files:** Modify `alat/model/gerak.py`. Create `alat/model/jauh.py`. Test: `ujian/aset.spec.js`.

**Produces:**
- Clips in `polis`, `tambahan`, `penyerang`: the five that exist, plus `jatuh_belakang`, `jatuh_depan`, `jatuh_sisi` (1.1 s, ending still, face turned away or down) in `penyerang` only.
- Clips in `wanita`, `budak_l`, `budak_p`: `diri_kosong`, `lari_kosong`, `cangkung_kosong` (sheltering, arms over head). `wanita` also has the five rifle clips.
- Clips in `kampung`: `duduk_pelita` (holds a lamp up), `duduk_dayung` (paddles, 2 s loop).
- Far versions: one mesh `jauh_<wajah>` per person, at most 6,000 triangles, one 1024 picture per file, same skeleton. `raifel_jauh`, `sten_jauh` and `bren_jauh`, at most 800 triangles, one mesh each.

- [ ] **Step 1: Write the failing tests** for clip names and lengths, `jauh_*` limits, and that every foot or knee touching the ground in the last frame of a fall is within 3 cm of it.
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Make the clips and far versions.** The far picture is baked from the near version.
- [ ] **Step 4: Run them.** Expected: PASS.
- [ ] **Step 5: Look** at each clip as a strip of eight pictures. Fix sliding feet and hands that pass through the body.
- [ ] **Step 6: Commit** `feat: gerakan dan versi jauh`.

### Task 5: Sten and Bren

**Files:** Create `alat/model/sten.py`, `alat/model/bren.py`, `percubaan/aset/sten.glb`, `bren.glb`. Modify `percubaan/js/senjata.js`. Test: `ujian/aset.spec.js`, `ujian/percubaan.spec.js`.

**Produces:** nodes `hujung`, `pembidik`, `pejera`, `picu`, `kelopak`, `genggam_kiri` in both files, `bipod` in the Bren. `Senjata.gantiSten(m)` with the same contract as `Senjata.gantiRaifel(m)`.

- [ ] **Step 1: Write the failing tests:** Sten Mk II length 0.76 m ± 0.01 and Bren 1.16 m ± 0.01; at most 9,000 triangles each; in the player's view the sights meet the centre of the screen within 2 dots, the bullet leaves at `hujung`, and the left hand returns after a reload. Replace `Sten tidak berubah` with `Sten: kerosakan, kelajuan dan bilangan peluru tidak berubah`, comparing `SENJATA_DEF.sten` and the time to empty a magazine with `?asal=1`.
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Model both** from published dimensions and museum photographs, which are not copied into the project. The Mk II **(my call: the reference sheet leaves Mk II or Mk V open)** is a separate file, so it can be swapped.
- [ ] **Step 4: Run them.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: senapang Sten dan Bren`.

### Task 6: The cast in the mission

**Files:** Create `percubaan/js/pelakon.js`. Modify `percubaan/js/orang.js`, `sambung.js`, `panas.js`. Test: `ujian/percubaan.spec.js`.

**Interfaces:**
- `Orang.bina(kumpulan, { wajah, pakaian, senjata, warnaBaju, lencana, kantung, topi, bayang, bidik })` returns the same shape as `Dunia.binaOrang`. `o.badan` is an empty node that only the engine moves.
- `Orang.jatuh(o, dt)` plays a fall once the engine starts turning `o.badan`. The direction is picked at random from the three clips.
- `Orang.jarak(o, kamera, kualiti)` shows the near or the far version.
- `Pelakon.sedia(G)`, `Pelakon.musuh()`, `Pelakon.kemaskini(dt)`, `Pelakon.set(jenis, nama)`.

**Decisions:**
- Near version within 18 m on Tinggi, 12 m on Sederhana, 8 m on Rendah, multiplied by the zoom when aiming. It returns to the far version 1.5 m later, so it does not flicker.
- 16 attackers are prepared at the start: up to 7 alive and 9 on the ground. If all are in use, one more is built.
- Faces rotate `a, c, b, d`. Every third attacker wears village clothes, every third carries a Sten, and one in eight a Bren. These counts run separately, so no face is tied to one kind of clothing or weapon.
- `Sarjan Jamil`, `Koperal Mohd Yassin`, `Konstabel`, `Polis Tambahan` and `Isteri anggota polis` are matched by the name the mission already gives.

- [ ] **Step 1: Write the failing tests.**

```js
test('setiap orang dalam misi berwajah nyata', …);            // rakan, semua musuh, keluarga dan penduduk kampung: o.nyata === true
test('tiada wajah yang sama di hadapan pemain pada permulaan', …); // wajah semua G.rakan dalam 12 m dari pemain adalah berbeza
test('musuh campuran dalam setiap gelombang', …);              // tiada kumpulan melebihi 60% dalam mana-mana gelombang
test('empat puluh musuh ditumpaskan dalam 20 saat', …);        // semua muncul, tiada ralat, tiada tekstur atau shader baharu
test('ulang titik semak semasa seseorang sedang jatuh', …);    // semua berdiri, tiada orang berganda, tiada yang tertinggal dalam adegan
test('versi jauh dan dekat berada di tempat yang sama', …);    // kepala dan muncung berbeza < 5 cm; kawasan tembakan enjin tidak berubah
test('membidik dari jauh menunjukkan versi dekat', …);         // Sederhana, musuh pada 16 m: versi jauh, kemudian dekat apabila G.bidik === 1
test('pertempuran tidak lebih berat daripada dahulu', …);      // jadual dalam Global Constraints, bagi tiga kualiti
```

- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement.** A person leaves the prepared group when the engine asks for an attacker and returns when `o.g.parent` is null. The far version skips the left-hand correction.
- [ ] **Step 4: Run them.** Expected: PASS.
- [ ] **Step 5: Run the bot** through the mission in the trial, combat and Jelajah, and once with a defeat in every stage. Expected: it finishes, no errors.
- [ ] **Step 6: Commit** `feat: semua watak nyata dalam misi`.

### Task 7: Honest labels, corrected text, and Part A goes to the owner

**Files:** Create `percubaan/js/nota.js`. Modify `percubaan/js/pemuat.js`, `masuk.js`, `alat/gambar.mjs`, `ujian/aset.spec.js`, `README.md`. Test: `ujian/percubaan.spec.js`.

**Exact text.** The badge on the menu becomes `Versi percubaan. Wajah dan dialog semua watak ialah rekaan.` A new note, id `rekaan`, title `Apa yang direka`, is open from the start and is also shown on the opening screen:

> Wajah semua watak dalam misi ini ialah rekaan. Tiada wajah yang ditiru daripada gambar sebenar. Nama Sarjan Jamil dan Koperal Mohd Yassin digunakan sebagai penghormatan. Semua dialog juga rekaan.
>
> Dalam misi ini pemain membawa keluarga ke tepi sungai. Dalam peristiwa sebenar, wanita dan kanak-kanak terkorban dalam kebakaran.
>
> Perkara berikut belum disahkan oleh sumber: warna baju dan lencana polis, kantung peluru, jenis senapang Sten, letak kubu pasir dan jalan kecil, bilangan pelita, serta pakaian polis tambahan, keluarga dan penyerang.

| Note | New wording |
|---|---|
| `keluarga` | Jamilah Abu Bakar, ketika itu masih kecil, terselamat dengan berpura-pura mati. Sinar Harian menyebut umurnya enam tahun, manakala Malay Mail menyebut empat tahun. |
| `bantuan` and the closing facts | Penduduk Kampung Durian Chondong datang dengan sampan selepas pengganas berundur. Sumber tidak sependapat: ada yang menyebut mereka tiba di Bukit Kepong kira-kira jam 10 pagi, dan ada yang menyebut mereka tiba di Lenga pada waktu itu untuk membawa berita. |
| `sten` | Menurut JJ Raj, ketua polis daerah ketika itu, beliau menghantar dua Bren dan dua Sten ke balai ini sehari sebelum serangan (Sinar Harian). |

- [ ] **Step 1: Write the failing tests** for each text above, and that the current game's notes in `web/` are unchanged. Raise the download test to 60 MB. Add the picture-memory test (300 MB).
- [ ] **Step 2: Run them, implement, run them again.** Expected: FAIL, then PASS.
- [ ] **Step 3: Take before and after pictures** at 1920 × 1080 on Tinggi: Jamil at the front sandbags, Yassin in the west, attackers at 15 m and 30 m, a fall, the families leaving the barracks, the villagers arriving.
- [ ] **Step 4: Check each visible item** against the reference sheet. Fix differences.
- [ ] **Step 5: Run** the full test suite. Expected: PASS.
- [ ] **Step 6: Commit, push, open the pull request.** One fresh reviewer checks the whole part, with the Review Focus list.
- [ ] **Step 7: Owner stop 2.** After the owner approves the merge: play it, run the speed test on Sederhana. **Below 40 fps, Part B does not start.** First shorten the near distances, then make the shirts and trousers lighter.

---

# Part B: Place

### Task 8: Layout

**Files:** Create `percubaan/js/misi/bukit-kepong.js` (a copy of the one in `web/`, then changed). Modify `percubaan/js/masuk.js`, `percubaan/js/nota.js`. Test: `ujian/percubaan.spec.js`, new `ujian/tataletak.spec.js`.

**Why a copy:** almost every position in the mission changes, so replacing texts at build time would be fragile. The copy becomes the real mission when the trial is released.

**Produces:** `misi.susun = { bina, kubu, posisi, perlindungan, orang, laluanKeluarga, pagar, pagarPutus, pelita }`, plain data with the values below, so the tests and `Tempat` read the same numbers. In the game x is east and −z is north, towards the river.

- [ ] **Step 1: Owner looks at the picture** of the layout. Do not go on before a yes.

| Item | Position |
|---|---|
| Station | centre (0, −21), 14 × 8, steps and porch in the middle of the west end (x −9.6 to −7.3, z −22.4 to −19.9) |
| Barracks | x −7.5 to 8.5, z −12.3 to −8.2, three sets of steps on the north side |
| Kitchens | x −2.5 to 8.5, z −5.9 to −3.5, on the ground |
| Headman's office, house | centres (−27, −20) and (−33, −11), 6 × 6 |
| Jetty and boats | jetty centre (−15, −40); sampans and police boat beside it; one sampan at (9.6, −38) for the families |
| Main road | z 1 to 5, along the whole south side |
| Lights | (−17.9, −33.5), (15.9, −33.5), (−17.9, −2.6), (15.9, −2.6), and an oil lamp at the station steps |

| Protected position | Centre, radius, arc | Used by |
|---|---|---|
| `selatan` | (−12, −7.5), 2.6, 0.15 to π − 0.15 | Player at (−12, −6) in stages 0 and 1; Jamil (−13.9, −8.5); `konstabel_b` (−10.1, −8.2); Sten crate |
| `tenggara` | (12.6, −7), 2.2, −0.5 to 0.6 π | Auxiliary (13.4, −6.4) |
| `timur` | (12.6, −17.5), 2.4, −1.25 to 1.25 | Player at (13.4, −17.5) in stage 2 |
| `sungai` | (12.6, −25.2), 2.4, −2.3 to 0.7 | Player at (12.9, −26) in stages 4 and 5; the wife |
| `barat` | (−13, −16.6), 2.2, π − 1.2 to π + 1.0 | Yassin (−13.7, −17.4); auxiliary (−13.5, −15.7) |
| `baratlaut` | (−13, −25.4), 2.2, π − 0.7 to π + 1.4 | Empty, usable by the player |

| Attackers' cover | Points |
|---|---|
| `selatanJauh` | (−26, 33) (−14, 31) (−5, 34) (7, 32) (17, 33) (28, 31) (−20, 37) (22, 37) |
| `selatanTengah` | (−24, 20) (−14, 18) (−4, 19) (6, 17) (15, 20) (−9, 23) |
| `selatanDekat` | (−20, 8) (−13, 7) (−5, 7.5) (3, 9) |
| `timurJauh` | (40, −20) (42, −10) (39, 0) (44, −4) |
| `timurDekat` | (29, −21) (28, −10) (31, −15) |
| `sungaiTimur` | (33, −31) (27, −28) (36, −25) (24, −31.5) |
| `barat` | (−40, −26) (−42, −14) (−41, −30) (−44, −18) |
| `sungaiBarat` | (−15.5, −31.5) (−9, −30.5) (−3.5, −31.8) |

**Other decisions:**
- **Fence:** x −19 to 17, z −34.6 to −1.5. Openings: river side x 7.5 to 11.5, west side z −21.5 to −17.5, and a cut in the south at x −15.5 to −13.5. From stage 4 the wire on the west side between z −32 and −24 lies on the ground. The fence stops only the player, by undoing a step that crosses it. It is not in `G.kotak`, so it never stops bullets or attackers.
- **Families** appear at the middle steps (2.4 to 3.6, −14) and follow (8.8, −14.8), (8.8, −33.6), (9.5, −35). The engine walks in straight lines, so the mission gives them the next point when they reach one.
- **Stages:** the same six, with the same numbers of attackers. In stage 4 the directions become `sungai`, `sungaiBarat`, `timur`, `sungaiBarat`, because the barracks now block the view south.
- **Words that change:** the first two orders say `kubu pasir selatan`, and stage 1 says `Mereka datang dari arah jalan raya!`. The note `keluarga` says `di berek di belakang balai`, and `rekaan` says that the layout follows a later sketch.

- [ ] **Step 2: Write the failing tests** in `tataletak.spec.js`: the five checks listed under "Already proven", read from `misi.susun`; the player cannot cross the wire outside an opening, at walking or running speed; every line of dialogue is the same as in `web/` except the two above; number of attackers per stage unchanged. The bot finishes both modes, once with a defeat in every stage.
- [ ] **Step 3: Run them, implement, run them again.** Expected: FAIL, then PASS.
- [ ] **Step 4: Commit** `feat: susun atur Bukit Kepong mengikut peta serangan`.

### Task 9: The station

**Files:** Create `alat/model/balai.py`, `percubaan/js/tempat.js`, `percubaan/aset/balai.glb`. Test: `ujian/aset.spec.js`, `ujian/percubaan.spec.js`.

**Produces:** `Tempat.rumah(scene, o)`, same argument and return as `Dunia.binaRumah`; the porch box is added to `G.kotak`. Every building material has a `hangus` value from 0 to 1 for Task 13.

- [ ] **Step 1: Write the failing tests:** floor at 1.1 m; two solid boxes, the building and the porch with its steps, at the positions in Task 8, with no invisible wall where the old verandah was; at most 40,000 triangles and 12 pieces; the sign can be read at 8 m in lamplight (picture compared with the same sign drawn flat, similarity at least 0.8); no thin posts in front.
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Model it** from the reference sheet: thick pale square pillars with a wider cap, timber boards in cream with dark brown framing, steps and a small porch with a gable in the middle of the west end, a hipped zinc roof, shuttered windows on the long sides, and two gun openings under the river side. The sign is a dark board with pale capitals in two lines. Textures: `weathered_plank_siding` and `corrugated_iron_02` from Poly Haven. The constable who stood on the old verandah stands on the porch at (−8.6, −21.1).
- [ ] **Step 4: Run them.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: balai polis kayu dengan papan tanda sebenar`.

### Task 10: Barracks, village, river and defences

**Files:** Create `alat/model/bangunan.py`, `sungai.py`, `percubaan/aset/{berek,rumah,sungai,pagar,barang}.glb`. Modify `percubaan/js/tempat.js`, `pelakon.js`. Test: `ujian/percubaan.spec.js`.

**Decisions:**
- **Barracks:** a long, low, raised row of six rooms in plain timber with a thatched roof, three sets of steps, and separate kitchens on the ground. **Houses:** the headman's office, one house, and three far roofs without collision, to suggest the rest of the village.
- **River:** jetty, sampans, and one plain motor boat with no markings, moored where the player cannot walk into it.
- **Barbed wire:** drawn from `misi.susun.pagar`: posts every 2.5 m, five strands, curled ends at the cuts.
- **Bren positions:** two under the river side of the station at x 0.3 and 2.8, each with one constable lying behind a Bren. They fire during waves but never hit anyone, so the mission plays as it does now. They leave when the station burns.
- **Crates, logs, drums, stumps and carts** stand at the places in Task 8. The four corner lights are plain shaded lights on posts, because the map does not say what they were. The lamp at the steps is a hurricane lantern (`Lantern_01`).

- [ ] **Step 1: Write the failing tests:** every solid box matches something that can be seen, within 0.4 m; bullets pass the wire; the wire on the west side lies down in stage 4 and stands again after a restart from an earlier stage; the Bren crews never change an attacker's health; the note `rekaan` also lists the fence, the barracks and the police boat.
- [ ] **Step 2: Run them, build, run them again.** Expected: FAIL, then PASS.
- [ ] **Step 3: Commit** `feat: berek, kampung, sungai dan pertahanan`.

### Task 11: Trees and undergrowth

**Files:** Create `alat/model/pokok.py`, `percubaan/js/pokok.js`, `percubaan/aset/{getah,kelapa,hutan,semak}.glb`. Test: `ujian/percubaan.spec.js`.

**Decisions:** Rubber trees and coconut palms are our own models, with `bark_platanus` and `palm_tree_bark`. Rubber trees have slanting tapping cuts, a cup and leaves in threes. Forest trees are cut down from `jacaranda_tree` and `island_tree_02`, undergrowth from `fern_02`, `shrub_02` and `shrub_04`. Full trees stand within 20 m on Tinggi and 12 m otherwise. Farther ones are flat pictures of the same tree taken from eight directions, 4 triangles each. The number of trees stays as it is. About half of the rubber trees move from the south to the east side of the fence (x 24 to 60, z −34 to 10), clear of the attackers' cover, and the palms stand clear of the new buildings.

- [ ] **Step 1: Write the failing tests:** same counts as now for each quality, and no tree inside a building, on the road or within 1.5 m of a cover point; full trees at most 6,000 triangles; no tree changes brightness by more than 10% when it switches; the view limits in Global Constraints hold from the front, east and river sandbags; attackers at 20 m are still visible at night.
- [ ] **Step 2: Run them, build, run them again.** Expected: FAIL, then PASS.
- [ ] **Step 3: Commit** `feat: pokok getah, kelapa dan hutan`.

### Task 12: Part B goes to the owner

- [ ] **Step 1:** Raise the download test to 85 MB. Take pictures: the front of the station, the sign, the barracks and jetty, the rubber trees, the same places in Jelajah daylight.
- [ ] **Step 2:** Check every visible item against the reference sheet, then run the full suite. Expected: PASS.
- [ ] **Step 3:** Push, pull request, one fresh reviewer.
- [ ] **Step 4: Owner stop 3.** Play and speed test on Sederhana. Below 40 fps, shorten the full-tree distance first, then the shadow distance of trees, before Part C.

---

# Part C: Fire and dawn

### Task 13: Fire, smoke and burnt buildings

**Files:** Create `alat/model/api.py`, `percubaan/js/api.js`, `percubaan/aset/{nyala,asap}.ktx2`. Modify `sambung.js`. Test: `ujian/percubaan.spec.js`.

**Decisions:** 64 flame and 64 smoke frames from our own 2D simulation. Flames climb from the windows to the roof edge as the engine's fire value `v` rises. Buildings turn black through `hangus`, and roof sheets sag and drop. The firelight flickers. The boat burns with the barracks. No person is ever shown in or near the flames.

- [ ] **Step 1: Write the failing tests:** with both fires at full size the view stays within the limits; the fire looks different after 1 second; nobody in `G.rakan`, the families or the Bren crews is within 1.5 m of a burning building's box after 4 seconds; fire continues correctly after a checkpoint restart; the average colour of the picture stays below white-out (no channel above 235).
- [ ] **Step 2: Run them, build, run them again.** Expected: FAIL, then PASS.
- [ ] **Step 3: Commit** `feat: api, asap dan bangunan hangus`.

### Task 14: First light, dawn and river

**Files:** Modify `percubaan/js/malam.js`, `latar.js`, `ukur.js`, `sambung.js`. Test: `ujian/percubaan.spec.js`.

**Decisions:** The fire starts at first light, as the reference sheet says. In stage 3 the sky uses `max(G.subuh, 0.12)`, and stage 4 carries on from there, so it never gets darker again. Light mist lies on the river near dawn. The river banks get the new ground. Three small leftovers are fixed here: the pink tint of the stars, the speed test not standing the player up, and Rendah downloading 3.9 MB it does not use.

- [ ] **Step 1: Write the failing tests:** sky brightness never falls from stage 3 to stage 5; no moon in any stage (existing test); attackers visible at 20 m in every stage; star colour neutral within 3%; the speed test starts standing with the rifle in hand; Rendah does not request the unused files.
- [ ] **Step 2: Run them, build, run them again.** Expected: FAIL, then PASS.
- [ ] **Step 3: Commit** `feat: cahaya pertama, subuh dan kabus sungai`.

### Task 15: Part C goes to the owner

- [ ] **Step 1:** Pictures of the fire, the burnt station and the sunrise. Check them against the reference sheet. Full suite. Expected: PASS.
- [ ] **Step 2:** List every item still marked **unknown** or **weak** that can be seen in the game, with its label. This list is ready if the owner later wants an outside check.
- [ ] **Step 3:** Push, pull request, one fresh reviewer.
- [ ] **Step 4: Owner stop 4.** Play and speed test on Sederhana, and once on Tinggi if a gaming PC can be found. The question is: **is Bukit Kepong ready to replace the live version, and do you want someone outside to check it first?**

## Not included

- The other five missions, and the move of the current game to the new engine. That is the next step.
- Moving lips or changing expressions. Faces stay calm.
- Matching each attacker's gun sound to the gun in their hands. The engine picks the sound at random.
- New music, voices or mission events.
- Release to players. The owner decides then whether someone outside checks the accuracy first.
