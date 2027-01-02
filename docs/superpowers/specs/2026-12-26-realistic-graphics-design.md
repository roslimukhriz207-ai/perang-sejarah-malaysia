# Realistic graphics: Bukit Kepong first

Status: approved by the owner on 26 December 2026. Step 1, the [reference sheet](../../rujukan/bukit-kepong.md), is approved too. Step 2, the trial scene, has a [build plan](../plans/2026-12-26-trial-scene-bukit-kepong.md), approved and built in a separate preview copy. The owner judged the constable good enough on 27 December 2026. Step 3 waits until the owner has played the trial and measured its speed on a real computer.

Items marked **(my call)** were proposed by Claude, not asked for by the owner. Change any of them.

## Why

The owner wants the game to look realistic so that people are excited to play it. It tells the history of a real country, and people whose families were there will see it. It has to be careful and beautiful, or Malaysians may be angry. It is for general players, on computers.

## Goals

1. Bukit Kepong looks believable: real-looking people, clothes, weapons, ground, wood, sandbags and light.
2. What the player sees matches the historical record, and every visible choice can be traced to a source.
3. It opens from a link and runs well on an ordinary gaming PC.
4. The mission plays as it does today: same story, stages, history notes and Jelajah mode.

## Not part of this work

- The other five missions. Each gets its own reference sheet and approval later, using what we learn here. Until then they keep their current art and must still work. *Update, 2 January 2027: the owner asked for all five. See the [five campaigns design](2027-01-02-five-campaigns-design.md).*
- New missions, new story, difficulty changes, new voices or music.
- Phones. The Android app stays at v1.0.15.
- Matching Call of Duty or Assassin's Creed. The target is a believable, good-looking independent game.

## What would make this a failure

- A wrong uniform, flag, badge or weapon that a knowledgeable Malaysian spots.
- Realistic faces that make one ethnic group look like "the enemy".
- An invented face presented as the real face of someone who died.
- People who look almost human but unsettling. Simple and dignified is better than detailed and wrong.
- A beautiful game that stutters or takes minutes to open.
- Art used without a licence that allows it.

## Approaches considered

| | What it means | Trade-off |
|---|---|---|
| **A. Upgrade the current game (chosen by the owner)** | Keep the missions, replace the graphics engine version and the art | Opens from a link and keeps the history work. Looks below Call of Duty |
| B. Rebuild in Unreal Engine | Start again as an installed PC game | Highest ceiling, but all missions are rewritten, players need strong PCs, and Claude cannot run it here |
| C. Polish the code-drawn art | Better shapes and colours from code | Smallest and cheapest, but would never look realistic |

## Accuracy and respect

**Reference sheet first.** Before any modelling, `docs/rujukan/bukit-kepong.md` lists each visible item: what the game will show, the source, how sure we are, and what is still unknown. It links to photographs and does not copy them. The owner approves it. It must cover:

- Police, auxiliary police, families, villagers and attackers: clothes, headgear, badges, footwear and equipment.
- Weapons. The game has the Lee-Enfield and Sten. The exact models need checking, and one secondary source also mentions M1 carbines.
- The station, barracks, sandbag positions, jetty and river, and the wording and spelling of the station sign in 1950.
- The flag and police badge used in February 1950, before independence.
- Light and weather.

**First correction found.** The game shows a large moon. Calculated for Bukit Kepong, the moon set at about 10:48 pm on 22 February and did not rise again until about 11 am. Sources put the attack between 2:30 am and 5:30 am, so there was no moon at any of those times. Sunrise was about 6:50 am. The mission will have a moonless, starry sky, lit by lamps, muzzle flashes and fire, and then dawn. This suits the story and will look more dramatic. The night must still be playable: attackers have to be visible by lamps, fire, muzzle flashes and faint starlight. Jelajah mode keeps its daylight. The other missions' skies get the same check in their own reference sheets.

**Rules that already exist and stay:** no blood or graphic injury, real names used with respect, an unnamed player character, and invented dialogue labelled as invented.

**New rules, because realism raises the stakes:**

- **Real people (my call).** Sarjan Jamil, Koperal Mohd Yassin and other real people get a respectful, invented face. The opening screen and the notes say that faces are invented. No attempt is made to copy a real person's face from a photograph.
- **Attackers (my call).** Their faces are a mix, never one ethnic group. Their leader, Mat Indera, was Malay. The reference sheet must find a source for the wider make-up of the group. No caricature.
- **Children and families.** Always fully clothed, never targets, never shown hurt. Model files contain no body surface underneath clothing, for any character.
- **Outside check (my call).** Before Bukit Kepong replaces the live version, the owner shows it to someone qualified, such as the Royal Malaysian Police Museum, a historian of the Emergency, or a family member. Claude prepares the pictures and questions. Claude cannot certify accuracy. *Update, 28 December: the owner decided to build with the information we have first, without a letter to the museum. Whether to ask for an outside check stays open until the live version is replaced.* *Update, 2 January 2027: the owner decided to replace the live mission without waiting for the outside check. The check can still happen later, and the questions are in `docs/rujukan/soalan-muzium.md`. Until then, the in-game note "Apa yang direka" keeps telling players which parts are not confirmed.*

## What the player will see

| Now | After |
|---|---|
| Doll-like people with ball joints | About 8 base bodies and at least 12 faces, with natural proportions, cloth folds, and blended walking, running, crouching, aiming and falling |
| Sandbag walls that look like planks | Individual, sagging, dirty sacks with stitched seams |
| Plastic-looking ground | Real laterite, mud, grass and leaf litter, blended together, with wet patches |
| Repeated flat boards | Weathered timber, rusted zinc and worn paint. The station sign is fully readable |
| Block hands and a simple rifle | Detailed hands, sleeves and weapons, because they fill the screen all the time |
| Cut-out trees | Rubber trees with bark, tapping cuts and latex cups, and denser undergrowth |
| Large moon, even light | Dark night, strong lamplight with shadows, drifting smoke, fire glow, then dawn |

## How it will be built

**Engine.** Move from three.js r128 (2021) to the current release, using its WebGL 2 renderer so it works in every current desktop browser. The current release has a different lighting and colour system, so all six missions need rebalancing against "before" pictures. The game becomes one bundled build made by a small build step (my call: esbuild). GitHub publishes the build result instead of the raw `web/` folder.

**Two kinds of art side by side.** The mission code asks for things such as "a police officer" or "a sandbag wall" through `window.Dunia`. That stays. A new asset module loads model files and supplies the realistic version when a mission has one, and otherwise the current code-drawn version. This lets missions be upgraded one at a time.

**People.** Bodies and faces come from MakeHuman, whose exported characters are free to use (CC0). Clothes are modelled for this game in Blender from the approved reference sheet. Each character is a skinned glTF model with an animation set. It must support what the engine uses today: position and turn, `hujung` (the muzzle point), falling when hit, crouching, the lunge for close combat, and moving under mission script control.

**Surfaces.** Photographed CC0 materials, mainly Poly Haven. Nothing is used unless its licence allows public reuse, because the repository is public. Mixamo is excluded for that reason. Every file is listed in `docs/ASET.md` with its source, author and licence.

**Light.** Ambient occlusion, softer and longer-range shadows, a real environment light for reflections, and shadow-casting lamps close to the player.

**File sizes.** Models and textures are compressed (Meshopt and KTX2) and load behind a progress screen, with a clear message and a retry button if loading fails.

**Quality settings.** Tinggi, Sederhana and Rendah stay. They change texture size, shadows, plant density and effects, but never remove historical details.

**Android (my call).** The APK workflow changes to manual only, so merging no longer releases a new app. The signing key stays in place. From step 7, the web page on a phone explains that the new version is for computers and links to v1.0.15, so people who play in a phone browser today will need the Android app. iPhone players will lose access. *Update, 1 January: the owner chose a better way. Computers get the new version and phones keep the old game at the same address, so nobody loses access. See the [plan](../plans/2027-01-02-computers-get-the-new-version.md).*

## Targets

| | Target |
|---|---|
| Ordinary gaming PC (about GTX 1660), 1080p, Tinggi | 60 frames per second |
| Ordinary laptop with built-in graphics, Rendah | 30 frames per second |
| First download to play Bukit Kepong | At most 100 MB, then kept by the browser |
| Whole site when all six missions are done | Under 600 MB. GitHub Pages allows 1 GB |

Claude's machine has no graphics card, so it can check the pictures but not the speed. A frame counter (F3) and a 60-second speed test will be added, and the owner runs them on a real PC.

GitHub Pages also has a soft limit of 100 GB a month, or roughly 1,000 new players at 100 MB each. Before promoting the game widely, the large files should move to a dedicated file host. That is a separate decision and may cost money.

## Order of work

Each step ends with something the owner can look at. Work stops there if the answer is no.

1. **Reference sheet** for Bukit Kepong. *Owner approves.*
2. **Trial scene:** one police officer, one sandbag position, the ground, the rifle and the night light, inside the real Bukit Kepong mission. It runs on the new engine version in a separate copy, where the other five missions may look wrong for now. This tests the riskiest part, which is the people and their uniforms. *Owner decides whether the look is good enough.* If the people are not, the choice is to buy licensed models or hire an artist, both of which cost money, or to keep faces less visible.
3. **Engine move** for all six missions, with no visible loss in any of them.
4. **Full cast, weapons and hands.**
5. **Station, barracks, village, trees, river, fire, smoke and dawn.**
6. **Speed work and all quality settings.** *Owner runs the speed test.*
7. **Outside accuracy check, then release.** *Owner decides when it goes live.*

Until step 7, players keep the current game. The owner tries each step through a separate preview version that is not linked from the menu.

## How we will know it works

- All existing tests pass: a bot finishes all six missions in both modes.
- New tests: every model and texture loads, a missing file shows the retry message instead of a broken game, every file in the build has an entry in `docs/ASET.md`, and the download stays within its limit.
- Before and after pictures from the same camera positions in every mission.
- The reference sheet has no item marked unknown that is visible in the game.

## Left to the builder

File layout, texture sizes, number of triangles, the animation system, the exact shadow and ambient occlusion method, and how the preview version is hosted.

## Needed from the owner along the way

- Permission for Claude's machine to download from Poly Haven and MakeHuman. Given on 26 December 2026.
- Running the speed test on a real PC, in steps 2 and 6.
- Deciding whether to ask someone outside for an accuracy check. *On 28 December the owner decided not to write to the museum for now.*

## Sources

- Poly Haven licence: https://polyhaven.com/license
- MakeHuman licence: https://static.makehumancommunity.org/about/license.html
- GitHub Pages limits: https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits
- Weapons seen in photographs (secondary source): https://www.gunsamerica.com/digest/bukit-kepong-the-malaysian-alamo/
- Bukit Kepong incident overview: https://en.wikipedia.org/wiki/Bukit_Kepong_incident
- Attack times (2:30 am and 4:15 am) are cited in `web/js/sejarah.js`. Other sources found give 4:00 am and 5:30 am.
- Moon and sun times were calculated with the PyEphem astronomy library for 2.33° N, 102.85° E, using Malaya time in 1950 (UTC+7:30).
