# Bukit Kepong: 180 attackers — short design and plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Inline execution, as for the earlier parts.

**Goal:** In the Bukit Kepong trial, all 180 attackers come and only the player's shots stop them, so the mission lasts longer.

**Why (owner, 1 Jan 2027):** "currently, the number of incoming enemies are quite low. maybe make it higher number, as accurate as the the historical numbers. dont let the incoming bots just "die" without being shot by the player. people love playing longer game time." Approved the same day: "yes, build it with all 180 attackers to shoot".

**Spec:** `docs/superpowers/specs/2026-12-26-realistic-graphics-design.md`, reference sheet `docs/rujukan/bukit-kepong.md`.

## What we measured first
- Waves had 12, 11 and about 14 to 40 attackers, at most 6 or 7 at once. Difficulty changed the number.
- With a player who never fires, the other police cleared stage 1 in 117–197 s and stage 2 in 119–157 s. The engine lets each police shot at a peeking attacker kill 9% of the time.
- Each extra attacker adds about 5,000–8,000 triangles and 2–3 draw calls at Sederhana.
- Both Wikipedia pages (English and Malay) say 180 attacked and 40 of them were killed. Neither says how the 180 were divided.

## Approaches
| | What | Trade-off |
|---|---|---|
| **A (chosen)** | All 180 must be shot | Longest game. More fall than in the real event, so the "Apa yang direka" note says so |
| B | Survivors run when a group is mostly shot | Closer to history, shorter |

## Design
- **180 on every difficulty:** 60 from the south (stage 1), 50 from the east (stage 2), 70 from the river, west and east (stage 4). Difficulty still changes aim and damage. The split is our choice and the note says so.
- **Groups:** 20+20+20, 17+17+16, 24+23+23. Ten seconds between groups, with a line of dialogue and a prompt to reload. Dying restarts from the current group.
- **At most 12 alive at once.** A new attacker appears only when a first cover spot in that direction is free, and two attackers never share a spot.
- **Danger stays as before:** the chance to hit the player is multiplied by 7 / (number alive) when more than 7 are alive.
- **Police shots never kill.** A hit makes the attacker duck. `web/` stays unchanged: `alat/bina.mjs` adds one hook (`misi.rakanMengenai`) to the engine copy in the trial, and missions without the hook behave as before.
- **Dawn follows the count:** in stage 4 the sky brightens as the 70 fall, instead of over 95 seconds. Nobody retreats at the end, so Koperal Yassin's line no longer says they do.
- **Bodies ready before play:** 24 instead of 16 (12 alive and 12 on the ground).
- **F3 speed test:** 12 attackers instead of 6, because that is the new load.
- **Dark clothes before sunrise:** the check that failed on 1 Jan must cover every outfit, and the outfits must pass it with room to spare.

## Global constraints
Those of `2026-12-28-bukit-kepong-people-and-place.md`, including: no file under `web/` changes, drawing limits (Rendah 423k/323, Sederhana 1.392M/594, Tinggi 2.394M/872), nothing new prepared during play, text in Malay, tests never skipped or weakened. Two tests that pinned the old numbers and dialogue are replaced by tests for the new ones.

## Review focus
- Dying during the pause between groups, or with the last attacker of a group still falling.
- Running the F3 speed test in the middle of stage 2 or 4: numbers, group and sky must come back.
- An attacker that can never be hit: the stage would never end now that the police cannot kill.
- Restarting stage 1 after the Sten was picked up: the objective must not ask for it again.
- The other five missions, and `?asal=1`, keep their old rules.

## Tasks
- [ ] **1. Police shots do not kill.** Test first in `ujian/serangan.spec.js`; hook in `alat/bina.mjs`, `rakanMengenai` in the mission.
- [ ] **2. 180 in groups.** `mulaSerangan(arah)` and `kemaskiniSerangan(dt)` in `percubaan/js/misi/bukit-kepong.js`; `G.kumpulan = { peringkat, ke }` is the checkpoint; 24 bodies in `pelakon.js`.
- [ ] **3. Cover and danger.** One attacker per spot, spawn only when there is room, `pengubahTepat`.
- [ ] **4. Dawn by count.** `G.fajar` (0–1) in stage 4; tests that set `masaBertahan` set `G.fajar` instead.
- [ ] **5. Speed test and drawing limits with 12.** `ukur.js`, and the limit tests in `percubaan`, `api` and `pokok` specs.
- [ ] **6. Dark clothes before sunrise.** Full rotation at every spot in `subuh.spec.js`, then the light in `malam.js`.
- [ ] **7. Words.** Note, reference sheet, README.
- [ ] **8. Play it through** with a test player that aims and shoots like a person: length, deaths, nobody stuck. Then the full suite, a fresh review and a pull request.
