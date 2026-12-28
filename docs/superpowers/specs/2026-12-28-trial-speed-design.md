# Speed of the trial: automatic sharpness

The owner approved building these three changes on 28 December 2026. The exact numbers below were chosen while building. It applies to the trial in `percubaan/` only. No file in `web/` changes.

## Why

The owner's laptop (Intel Iris Xe, a 2880-dot-wide screen) gave these results on 28 December 2026:

| Quality | Average | Slowest 1% | Dots drawn | Time per million dots |
|---|---|---|---|---|
| Tinggi | 12.5 fps | 4 | 4.2 million | 19 ms |
| Sederhana | 28.5 fps | 6.8 | 1.6 million | 21 ms |
| Rendah | 89.9 fps | 69.7 | 0.7 million | 17 ms or less |

Speed follows the number of dots, not shadows or grass. The game also started on Tinggi on every computer. The short freezes on Sederhana and Tinggi have no known cause yet.

## What we build

1. **Automatic sharpness** (`percubaan/js/tajam.js`), in every mission of the trial.
   - Below 40 fps it draws fewer dots, aiming for 48. Above 57 for about 10 seconds it adds 20% more, up to the limit of the quality level.
   - Rendah gets sharper too, so a computer that ran it at 90 fps will run it at about 50 with a clearer picture.
   - Limits: Tinggi 2 dots per screen unit, Sederhana and Rendah 1.25, never more than the screen has. Never below 400,000 dots.
   - A step that turned out too slow is not tried again for two minutes, so the picture does not keep changing.
   - If fewer dots do not help, for example when the browser limits the game to 30 fps on battery, the sharp picture comes back. The game tries again after two minutes, then four, and so on.
   - Pauses, notes and single freezes are not counted as slowness. After a window resize the count starts again.
   - The size changes in the same frame that is drawn, so the screen never goes blank.
2. **Starting quality by graphics card** (`percubaan/js/kad.js`), only if the player has not saved a choice.
   - Separate gaming cards: Tinggi. Built-in graphics and unknown cards: Sederhana. Older Intel HD and UHD, and computers without a graphics card: Rendah.
   - Built-in graphics start at about 1.1 million dots, close to the size they will settle on.
3. **Speed test that lists the freezes** (`percubaan/js/ukur.js`): when each one happened, how long it took, how much of it was the processor, where the camera pointed, and what was loaded.

## Approaches considered

- **Lower the sharpness of each quality level by hand.** Simple, but one number cannot suit both a small old laptop and a gaming PC.
- **Automatic sharpness (chosen).** It suits each computer, including ones we never test.
- **Lighter distant grass.** Left out. The results show it would help only a little.

## Not included

Lowering the quality level by itself, changes to the current game, and fixing the freezes. The next speed test must show their cause first.

## Done when

On the owner's laptop, Sederhana gives at least 40 fps on average.

**Result, 28 December 2026:** 48.7 fps on average, slowest 1% at 19 fps, 1315 × 821 dots. The owner says it plays smoothly and that the picture is acceptable for that level and that laptop, though not fully sharp.

## Second step: the freezes

The new list showed five freezes, all in the first 26 seconds:

| When | Length | Cause |
|---|---|---|
| 3.9 s and 9.1 s | 284 and 142 ms | A shader and a texture prepared the first time an object came into view |
| 14.1 s and 26.3 s | 68 and 96 ms | Automatic sharpness changing the picture size |
| 16.1 s | 136 ms | Not known. The processor was idle, so the graphics card was busy |

A replay of the whole mission showed 11 shaders that were not ready at the start. Two of them belong to the attackers, so play also froze when the first attackers appeared.

The owner approved this fix on 28 December 2026:

- **Everything is prepared before the first picture is shown** (`percubaan/js/panas.js`). The game draws the whole scene once, with the hidden parts and one attacker, and then draws the real first picture over it. The player never sees the first drawing.
- **The picture gets sharper only after about 10 smooth seconds**, not 3, so its size changes less often.

**Done when:** a speed test on the owner's laptop shows no freeze with a shader or texture in the list.
