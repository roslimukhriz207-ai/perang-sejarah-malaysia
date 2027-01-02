# Five campaigns: short design

Status: **approved by the owner on 2 January 2027**, together with the [uniforms and sources sheet](../../rujukan/lima-kempen.md).

Items marked **(my call)** were proposed by Claude, not asked for by the owner. Change any of them.

## What and why

The owner asked on 2 January 2027: "I need you to upgrade the whole campaigns" and "We need the whole thing working before Jan 5th." Bukit Kepong now looks realistic on computers. The other five missions still have doll-like people, block hands, simple weapons and cut-out trees. A player who opens the campaign list sees one good mission and five old ones.

**Deadline:** the end of Monday 4 January 2027, Malaysian time.

## Approaches considered

| | What it means | Trade-off |
|---|---|---|
| **A. All five together, in layers (chosen by the owner)** | People, hands, weapons and trees in all five first. Then the large buildings and objects, one mission at a time | Every mission improves by Monday. Some smaller objects may still look old |
| B. One mission at a time | Finish Kalabakan completely, then the next | Two missions may look complete by Monday and three would not change |
| C. Only new people everywhere | Smallest | Trees, houses and ships would clash with the new people |

## What players will see

**Layer 1, all five missions**

- Real-looking people in the clothes on the sheet, with the movement, falling and far versions that Bukit Kepong uses.
- Detailed hands and sleeves in the player's view. Sleeves match each mission.
- New weapons: older Lee-Enfield, Arisaka-type rifle, SLR, M4, GPMG, M16-type rifle, flintlock musket, Snider, Martini-Henry, long matchlock, hand cannon, crossbow, pike, spear and kris. The Bren and Sten are reused.
- The jungle, rubber, coconut and undergrowth from Bukit Kepong, plus oil palms for Op Daulat.

**Layer 2, in this order**

1. Kalabakan: camp buildings, police post, sandbags, trenches, lamps, timber lorry
2. Bukit Chandu: trenches, sandbags, bungalow
3. Pasir Salak: rampart, stockade, stakes, thatched houses, lantaka, boats
4. Op Daulat: tracked armoured vehicle, houses on posts, jets
5. Melaka: bridge, mosque, palace, stalls, ships, elephants

**If time runs out,** layer 2 stops where it is. Whatever is not ready keeps its present look and still works. Nothing half-finished goes live. Claude tells the owner on Monday which pieces are left.

## Longer battles, with the Bukit Kepong rules

Today each mission sends 42 to 52 attackers, plus a few more in the last stage. The owner liked the Bukit Kepong change, so the same rules apply: every attacker must be stopped by the player, and allies fire but do not bring anyone down.

| Mission | Today | New | Basis |
|---|---|---|---|
| Kalabakan | about 52 | 128, in groups of 36, 36, 34 and 22 | University of Malaya study |
| Bukit Chandu | about 46, plus the disguised line | 152: 22 in disguise, then 40, 40 and 50 | 22 from the sources, the rest **(my call)** |
| Pasir Salak | about 42 | 106, in groups of 30, 36 and 40 | Number in the first attack. The split is **(my call)** |
| Melaka | about 42 | 120, in groups of 35, 40 and 45 | **(my call)**: the guns take 3 seconds to reload, so more would be tiring |
| Op Daulat | 42 | 42, unchanged | Respect for recent deaths **(my call)** |

A checkpoint is kept at the start of each group, as at Bukit Kepong. The closing notes give the real figures, and say that far more attackers fall in the game than in the real event where that is true. At Kalabakan, one attacker was killed.

## Not part of this work

- Phones and the Android app. Phones keep the old version. The app is not rebuilt until the owner asks.
- New missions, new story, new voices or music.
- An outside history check, which the owner has postponed.

## Limits that stay

- No blood, nobody shown in the flames, everyone clothed, invented faces, no readable badges or flags. The full list is in the sheet.
- Free licences only, every file listed in `docs/ASET.md`.
- Speed on the owner's laptop: at least 40 frames per second on Sederhana. Scene limits are the ones already tested for Bukit Kepong: 423,000 triangles and 323 draw calls on Rendah, 1.392 million and 594 on Sederhana, 2.394 million and 872 on Tinggi.
- First download for any one mission: at most 85 MB. Shared files are downloaded once. Whole site under 600 MB.
- Nothing is prepared during play, so no freezes.
- Each mission's night or daylight stays playable, and Jelajah keeps daylight.

## How it will be built

- The mission files keep asking for "a Portuguese soldier" or "a sandbag wall". The new engine answers with the realistic version when there is one and the old version when there is not. This already works for Bukit Kepong, where the choice is switched on by mission name. It becomes a list per mission.
- New clothes are patterns on the same bodies and faces, made by the existing tools in `alat/model/`. Each mission loads only its own people and weapons.
- Corrections to history that are only text or light, such as the moon and the gun's name, also go to the phone version **(my call)**. Phones would otherwise keep showing something wrong.

## How we will know it works

- All existing tests pass, including the robot player that finishes every mission.
- New tests for each mission: the right people, weapons and numbers appear, only the player's shots bring attackers down, every file is listed and licensed, and the limits above hold.
- Claude checks pictures of every person and mission before the owner sees them.
- A fresh reviewer checks each pull request.

## What the owner does

1. Approve this design and the sheet.
2. Run one F3 speed test in the mission Claude names.
3. Say when it may go live.

Work goes out in two pull requests **(my call)**: layer 1 first, so players get it early, then layer 2. Each waits for the owner's word.
