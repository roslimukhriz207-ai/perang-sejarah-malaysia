# Trial scene: decisions made while building

The [build plan](2026-12-26-trial-scene-bukit-kepong.md) did not settle everything. These are the choices made during the work, in the order they were made. Each one says why, and what it costs if it turns out to be wrong.

## Loading (task 2)

1. After a failed download the message shows at once and the other downloads keep running. *Why:* waiting 30 more seconds helps nobody. *If wrong:* a little extra traffic.
2. The list of files is built into the game script, not fetched. *Why:* one request fewer that can fail. *If wrong:* nothing, both are built together.
3. Bump textures are 1K and colour textures 2K. *Why:* it keeps the download small. *If wrong:* run `mampat.mjs` again with 2048.

## Constable (tasks 3 and 5)

4. The Blender script is split into several files run in stages. *Why:* one file would be about 1,500 lines. *If wrong:* nothing, the result is the same.
5. The model has an empty marker on the right hand where the rifle hangs. *If wrong:* one unused marker.
6. Point positions are stored at full precision. *Why:* the smaller format copied the skeleton 14 times and cost speed. *If wrong:* about 0.15 MB per model.
7. The shirt-colour test loads the texture decoder another way. *Why:* the first way returned nothing. *If wrong:* nothing, it checks the same colour.
8. The pictures approved by the owner showed a plain block in place of the rifle. *Why:* the rifle was a later task. *If wrong:* the grip needs adjusting, and it was (see 11).
9. The second constable stands at (1.6, -9.0), not (2.4, -9.6). *Why:* the planned spot is inside a sandbag. *If wrong:* one number.
10. The second man has hair, because he is bareheaded as planned. *If wrong:* 287 triangles.
11. **The hands were refitted to the real rifle after the owner's approval.** Face, uniform and colours did not change. *If wrong:* nothing seen.
12. **Three poses changed after the owner's approval.** The body is turned more side-on and the left hand is closer. *Why:* the left arm was up to 65 mm too short to reach the rifle. *If wrong:* pose numbers in `gerak.py`.
13. In Jelajah the constables lower their rifles. *Why:* there is nobody to aim at. *If wrong:* one condition.
14. The game's `pasang` step is used to place the constables. *Why:* the other men stay untouched. *If wrong:* nothing.

## Rifle and hands (tasks 4 and 6)

15. The rifle was compared with photographs of REL/16298 and REL/04420 at the Australian War Memorial. The photographs are not in the project. The side view matches within about 2 mm.
16. Colour textures of things in the player's hands use the better format. *Why:* the smaller one showed blocks on dark metal. *If wrong:* about 1 MB per model.
17. The eye sits 55 mm behind the ring sight. *Why:* at the true distance, about 207 mm, the ring is too small to play with. *If wrong:* the sight picture is less true to life.
18. Rifle and hands are drawn at real size, not 0.75. *Why:* they match the world. *If wrong:* one line.
19. No shirt cuff is modelled. *Why:* short sleeves end off the screen.
20. The right hand works the bolt and feeds rounds. *Why:* a bolt moving alone looks fake. *If wrong:* more code to look after.
21. The rear sight plate fades slightly while aiming. *Why:* a solid plate hid the enemies. *If wrong:* slightly less real.
22. The thumb pose was corrected, also for the constable. *Why:* the thumb base folded through the palm.
23. No ammunition clip shows in the hand on reload. *Why:* the fingers hide it at this size. *If wrong:* experts may miss it.
24. The engine's reload tilt is cancelled. *Why:* it showed the cut end of the forearm. *If wrong:* if `web/` changes its tilt, `PUTAR_ISI` must follow.
25. All three models were re-baked. *Why:* dark lines showed on the palm and rifle.

## Ground and sandbags (task 7)

26. The middle row of sacks is squeezed by up to 24 cm. *Why:* the last sack floated half unsupported. *If wrong:* sacks sit slightly away from the old positions. Where the player can walk did not change.
27. 60% of the grass is planted near the station. *Why:* spread evenly, it looks bare where the player stands. *If wrong:* thinner grass far away.
28. Rendah has flatter ground. *Why:* older cards. *If wrong:* less detail on Rendah.
29. The river banks keep the old look. *Why:* the plan names only the main ground. *If wrong:* the old look shows behind the station.
30. **Worn footpaths run from the steps to the side sandbags.** *Why:* people walk there. *If wrong:* this is an invented detail with no source.

## Night (task 8)

31. **Enemies get a faint light on their edges at a distance, at night only.** *Why:* without it they could not be seen. *If wrong:* they look slightly paler than real starlight would show. Some old-style police get it too, because the engine shares their materials. It is switched off for every other mission.
32. A thin glint sits on the front sight while aiming at night. *Why:* the blade vanished against the forest. *If wrong:* a small aid that is not real, not a claim about history.
33. Lamp brightness is set on every frame. *Why:* the engine dims lamps until they go dark in seconds. *If wrong:* lamps stay lit all night.
34. Lamp shadows and sky shadows take turns. *Why:* speed. *If wrong:* a shadow can be one frame late.
35. Night light comes from high up and moves to the dawn side. *If wrong:* the dawn side of the map is the engine's guess, not from a source.
36. Rendah gets 2.4 times the sky light. *Why:* it looked half as bright. *If wrong:* less contrast on Rendah.
37. On Sederhana only the first lamp makes shadows. *Why:* speed.
38. Moonlight on the river, clouds and ground mist is removed until dawn. *Why:* there was no moon. *If wrong:* the river is darker in stage 4.

## Speed test (task 9)

39. Two colour tests now draw the same number of frames in both games. *Why:* GitHub's slow machine drew fewer. The limit did not change.
40. The speed test runs only in combat, before the station burns. *Why:* fire changes the speed. *If wrong:* it must be started early in the mission.
41. Other keys and clicks are ignored during the test, pausing stops it, and the player is safe for 2 seconds afterwards. **The test does not stand the player up first, so start it standing.** *If wrong:* a crouched run cannot be compared with a standing one.
42. F3 also works in other missions, and with `?asal=1` for the old look.

## Site and pictures (task 10)

43. GitHub's tests are split over eight machines, each running one game at a time. *Why:* one machine was too slow and 8 tests ran out of time, and with four machines the slowest test still did now and then. No time limit changed. *If wrong:* more machine time, which is free for public projects.
44. Lamp shadows start exactly at the object. *Why:* the usual offset left a 15 cm lit gap. *If wrong:* speckles are possible on models with open backs.
45. Constables stand with lowered rifles from the first frame in Jelajah.
46. **In the "before" pictures the old constable was moved to the new one's place.** *Why:* a fair comparison. *If wrong:* he does not normally stand there.

## Final review

47. The last reviewer ran on Opus. *Why:* the first choice, Fable, needs usage credits. *If wrong:* another model might have found more.
48. The window-size test waits from outside the browser. *Why:* it used a frozen clock and hung on slow machines. It checks the same sizes.
49. **The trial keeps its own saved progress and settings, starting empty.** *Why:* "erase progress" in the trial also wiped the live game. *If wrong:* players do not see their existing progress in the trial.
50. **Speed on a real graphics card is not measured.** *If wrong:* the trial may be too heavy for some computers.
51. Whether the look is good enough is for the owner to decide.
52. The reviewer did not compare the models with museum photographs again. *If wrong:* a mistake in the approved reference sheet would carry through.
53. **Only the faces are labelled as invented inside the trial.** The pouches, badge, number of lamps and footpaths are not. *Why:* the reference sheet asks for labels before release, and no menu links to this copy. *If wrong:* someone given the link could take them as fact.
54. The second constable stays at the front sandbags during the fire. *If wrong:* it looks odd in stage 4.
55. The reviewer did not check licences and downloads again. They were checked when each file was taken. *If wrong:* a source page could have changed since.
56. The publishing step has not run yet, because it runs only after a merge. *If wrong:* the first publish could fail, and the old site would stay up.
57. Phones and graphics crashes are not covered, and memory grows about 1 MB per replay (0.7 MB with the old look). *If wrong:* a very long session may need a page reload.
58. A failing trial test also stops the live game from being published. *Why:* they share one site. *If wrong:* an urgent fix to the live game would have to wait.
59. The test for fog building up was rewritten. *Why:* it was the slowest test, and it no longer noticed the fault it was written for. It now turns the camera away and back, and compares every point of the picture. *If wrong:* nothing known, it was tried against the fault and caught it.

## Small things left for later

- The speed test can be started from the notes screen opened from pause. The game then runs behind the notes.
- The speed test does not reset crouching, aiming or the weapon in hand.
- Rendah downloads about 3.9 MB of ground textures it does not use.
- Stars have a slight pink tint on Tinggi and Sederhana.
