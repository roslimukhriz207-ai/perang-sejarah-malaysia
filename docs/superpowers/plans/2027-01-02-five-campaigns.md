# Five Campaigns Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans, inline (the owner's choice). Steps use checkbox (`- [ ]`) syntax.

**Goal:** Give Melaka, Pasir Salak, Bukit Chandu, Kalabakan and Op Daulat the realistic people, weapons, ground, trees and light that Bukit Kepong has, with the longer battles the owner approved, by 16:00 UTC on Monday 4 January 2027.

**Architecture:** Each mission gets its own file in `percubaan/js/misi/`, as Bukit Kepong already has. That file holds its cast, asset list, layout and battle groups, so the engine files stop naming one mission. The files in `web/` stay as the phone version. New people are new groups in the existing tools in `alat/model/`.

**Tech stack:** three.js 0.188, esbuild, Blender 5.3.1 (`bpy`) with MPFB2, Playwright.

**Spec:** [design](../specs/2027-01-02-five-campaigns-design.md) and [uniforms sheet](../../rujukan/lima-kempen.md), both approved on 2 January 2027.

## Global constraints

- Approved numbers: Kalabakan 36, 36, 34, 22. Bukit Chandu 22 in disguise, then 40, 40, 50. Pasir Salak 30, 36, 40. Melaka 35, 40, 45. Op Daulat 12, 12, 10, 8 (unchanged).
- Only the player's shots bring attackers down. A checkpoint is kept at the start of each group.
- Free licences only, every file listed in `docs/ASET.md`. No Mixamo. No photograph is copied.
- No body surface under clothing in any model file. Melaka and Perak men may have bare arms and chests. No blood, nobody in or near the flames, no readable badge, flag, rank or maker's mark, invented faces.
- Scene limits: Rendah 423,000 triangles and 323 calls, Sederhana 1.392 million and 594, Tinggi 2.394 million and 872. First download for one mission 85 MB. Picture memory 300 MB. Whole site 600 MB.
- Nothing is prepared during play. Night stays playable. Jelajah keeps daylight. Quality levels never remove historical details.
- Existing tests are never skipped or weakened. Code comments, commits and game text in Malay.
- `web/` changes only for history corrections that are text or light.

## Review focus

1. Dying and restarting in every group of every mission: the count, the cast and the fires come back right.
2. Going from one mission to another in one visit: no people, light or guns left from the last one.
3. An attacker who cannot be reached or cannot reach cover: the group must still end.
4. The longest fight on Sederhana, with every attacker on screen: inside the scene limits.
5. Switching weapon in the middle of reloading a slow gun.

## Layer 1 (first pull request)

### Task 1: Battles with the approved numbers

**Files:** create `percubaan/js/serangan.js`, `percubaan/js/misi/{kalabakan,pd2,perak,daulat,melaka}.js`; modify `percubaan/js/masuk.js`, `percubaan/js/misi/bukit-kepong.js`; test `ujian/kempen.spec.js`.

**Produces:** `Serangan.bina(api, kumpulan)` with `mula(peringkat, arah)`, `kemaskini(dt)`, `habis()`, `hidup()`. `kumpulan[peringkat] = {jumlah, serentak, rehat, jenis}`. Each mission file sets `misi.serangan = {1: n, 2: n, …}` so a test can read the numbers.

- [ ] Write the failing tests: each mission's groups add up to 128, 152, 106, 120 and 42. A robot player finishes each mission. An ally's bullet leaves the attacker alive. After dying, the group restarts from its first attacker.
- [ ] Move the shared logic out of `bukit-kepong.js`. Its own tests must still pass.
- [ ] Copy the five missions and replace the wave calls. The last stage ends when the count is reached, and dawn follows the count.
- [ ] Elephants in Melaka drive attackers back. They no longer bring them down.
- [ ] Commit.

### Task 2: People

**Files:** modify `alat/model/{resipi,almari,cat,orang,gerak,jauh,busana}.py`, `sumber.json`; create `percubaan/aset/{rejimen,jepun,askar,atm,penceroboh,pahlawan,british,portugis}.glb`; test `ujian/aset.spec.js`.

| Group | Who | Clothes |
|---|---|---|
| `rejimen` | Malay Regiment, Leftenan Adnan | constable pattern in khaki, steel helmet, songkok without badge |
| `jepun` | Japanese, disguised line | shirt, breeches, wraps, boots, belt and pouches, netted helmet with leaves, turban |
| `askar` | 3 RAMD | jungle green shirt and trousers, webbing, boots, jungle hat |
| `atm` | Army 2013, police commandos | striped or plain dark green shirt and trousers, vest, covered helmet, boots |
| `penceroboh` | Kalabakan attackers, intruders | plain shirt and trousers, canvas shoes, jungle hat, headcloth, face cloth, bag |
| `pahlawan` | Perak and Melaka men, Dato' Maharaja Lela, Hulubalang, Gujarati gunner | short jacket or bare chest, knee trousers, checked waist cloth, headcloth, kris, robe and turban |
| `british` | British, Sikhs, sailors | light jacket, dark trousers, belts, boots, sun helmet, turban, straw hat |
| `portugis` | Portuguese | cloth jacket, breeches, hose, shoes, round helmet, breastplate |

- [ ] Write the failing asset tests: parts, joints, clips, size, and no skin mesh under clothes.
- [ ] Faces first. Look at every face before sewing. Europeans and South Asians need their own skin pictures and mixes, and beards.
- [ ] Sew, bake, paint, animate and make the far versions. Look at every outfit from four sides and in every clip.
- [ ] Compress with `mampat.mjs`, list in `docs/ASET.md`, commit one group at a time.

### Task 3: Weapons and hands

**Files:** create `alat/model/senjata_*.py` built on `senapang.py`; modify `tangan.py`, `percubaan/js/senjata.js`; test `ujian/aset.spec.js`, `ujian/tembakan.spec.js`.

- [ ] Player guns with near detail: older Lee-Enfield with bayonet, SLR, M4, GPMG, flintlock musket, Snider, long matchlock, hand cannon.
- [ ] Guns only others carry: Arisaka type, Martini-Henry, M16 type, Lewis, crossbow, pike, spear, bow, kris.
- [ ] Every gun has `hujung` and `genggam_kiri`. Player guns also have sights and moving parts for reloading.
- [ ] Sleeves: bare forearm for Bukit Chandu, Pasir Salak and Melaka, jungle green for Kalabakan, striped for Op Daulat.
- [ ] Test that the sights line up with the point the bullet hits.

### Task 4: Cast and weapons in the missions

**Files:** modify `percubaan/js/{sambung,pelakon,senjata,orang,aset,panas}.js`, the five mission files; test `ujian/kempen.spec.js`.

**Produces:** in each mission file `misi.aset` (names to download), `misi.watak` (`{rakan: {name: [look…]}, musuh: {type: n => look}, bilangan}`), `misi.senjataNyata` (`{slot: [file, hip position, eye distance]}`).

- [ ] Write the failing tests: every person is a real model, in the clothes and with the weapon on the sheet. No old people remain. `?asal=1` still shows the old look. Two missions in a row leave nothing behind.
- [ ] Move Bukit Kepong to the same tables, so there is one path.
- [ ] Commit.

### Task 5: Ground, trees and light

**Files:** modify `percubaan/js/{latar,pokok,malam}.js`, `alat/model/pokok.py` (oil palm), the five mission files; test `ujian/pokok.spec.js`, `ujian/cahaya.spec.js`.

- [ ] Real ground, grass, jungle, rubber and coconut in every mission. Oil palms 6 to 7 m apart at Op Daulat.
- [ ] Light: almost full moon 52° up behind broken cloud at Kalabakan. No moon at Melaka. Smoky daylight at Bukit Chandu. Daylight at Pasir Salak. Early morning at Op Daulat.
- [ ] Test that an attacker can be seen against the ground at 30 m on all three quality levels.

### Task 6: Words and notes

- [ ] Correct the text in the new missions and in `web/`: moon at both missions, "senapang sumbu", hand cannon, Bren, no yellow banner, tracked vehicle, turbans.
- [ ] "Apa yang direka" notes for each mission name everything marked weak or unknown. Closing notes give the real figures.
- [ ] Test that no old wording remains.

### Task 7: Limits, pictures, review, pull request

- [ ] Scene limits, downloads, picture memory and "nothing prepared during play" for all six missions.
- [ ] Look at pictures of every mission and stage. Send the owner one sheet.
- [ ] Full suite, fresh reviewer, fixes, pull request, owner's F3 test, owner's word.

## Layer 2 (second pull request)

Each task: model with `tukang.py`, keep the old collision boxes, test the limits, look, commit. Stop cleanly at any task.

- [ ] **Task 8 Kalabakan:** camp buildings, police post, sandbags, trenches, lamps, timber lorry
- [ ] **Task 9 Bukit Chandu:** trenches, sandbags, bungalow, Lewis gun position
- [ ] **Task 10 Pasir Salak:** rampart, stockade, stakes, thatched houses, lantaka, boats
- [ ] **Task 11 Op Daulat:** tracked vehicle, houses on posts, jets
- [ ] **Task 12 Melaka:** bridge, mosque, palace, stalls, ships, elephants
- [ ] **Task 13:** as Task 7
