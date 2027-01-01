# Computers get the new version, phones keep the old

Design approved by the owner in chat on 1 January 2027: "yes, computers get the new version, phones keep the old". This replaces the phone part of step 7 in the [graphics design](../specs/2026-12-26-realistic-graphics-design.md) (a message and a link to the Android app).

**Goal:** one web address. A computer opens the new engine with the realistic Bukit Kepong and its 180 attackers. A phone or tablet, or a computer without WebGL 2, opens exactly the game that is online today.

## Approaches

| Approach | What it gives up | Result |
|---|---|---|
| **A. Choose by device** | The old Bukit Kepong stays alive on phones, so two versions are kept | **Chosen** |
| B. New version for everyone, message on phones | Phone players, and iPhone players for good | Not chosen |
| C. Link in the menu | Many players would never see the new version | Not chosen |

## Decisions

- **One address.** The main page decides before it loads any game code. Its rule for "phone" is the one `web/js/menu.js` already uses: a coarse main pointer and no mouse. Android, iPhone and iPad are also phones when they have a pen or a mouse, because the promise is that phones keep the old game. Large tablets call themselves computers, so touch screens that are not Windows or ChromeOS count as tablets, also with a trackpad. A computer without WebGL 2, or where the new engine fails to start, gets the old game too; a failed download is tried again on the next visit.
- **A way back.** Bukit Kepong is a 64 to 71 MB download on the new engine; it was part of a 0.3 MB game before. The loading screen offers the old version (`?enjin=lama`), so nobody loses the mission because of a slow connection or computer.
- **`web/` does not change**, so the Android app and the phone game stay byte for byte the same. The page that decides is made by `alat/bina.mjs`.
- **The old trial address keeps working.** `/percubaan/` sends people to the main page.
- **Progress is kept.** Both versions use the saved game `perangSejarah.v1`. Notes and finished missions from the trial's own save are added to it once.
- **Quality starts fresh on the new engine.** The old game saved "Tinggi" for everybody on a computer, and on the owner's laptop that gives 12 frames a second here. The first time the new engine opens a save, it picks the quality from the graphics card (or takes the one chosen in the trial). After that the player's choice is kept.
- **The five other missions must look like they do today**, including how strongly lights glow.
- **Bukit Kepong keeps the look the owner approved in the trial.**
- **Credits.** The About page said that all art was made for this game. On the new engine it names Poly Haven and MakeHuman.
- The trial label goes. "Wajah dan dialog semua watak ialah rekaan." stays on the front page.

## Two pull requests

1. **The light and glow of the other five missions**, on the trial page only. All six missions can be played there, so the owner can see the other five on the new engine and feel their speed first.
2. **The switch.** Before it is merged, the owner decides whether someone who knows the history should look at it first.

## Tasks

### 1. Same light in the other five missions (pull request 1)

Measured with the same moment drawn by both engines. The new engine was 5 to 15% brighter on average, and up to 45% in dark places. Four causes:

| Cause | Effect |
|---|---|
| The glow is 3 times stronger, wider, and has no upper limit (the old one kept its steps in 8-bit pictures that stop at white) | Large halo around the moon, lamps and sun |
| The sky picture also lights every surface; the old engine used it only for shine | Shadows washed out, flagpole in Kalabakan 7 times brighter |
| Sky and ground light also shine on every surface | Thin bluish layer on sunlit ground |
| Texture colours are converted before they are shrunk, not after | Distant grass and leaves brighter |

- Tests first (`ujian/cahaya.spec.js`): a bright square glows the same on both engines, near and far; every part of the picture in the five missions is as bright as on the old engine; Bukit Kepong keeps the new light, also after another mission was played.
- `percubaan/js/enjin.js`: the old glow (`KembangLama`) and a switch for the old light rules (`pilihCara`). `sambung.js` chooses before each mission; `pasca.js` keeps the new glow for Bukit Kepong.
- Result: 0.5 to 2% on average. Checked with pictures on Rendah, Sederhana and Tinggi.

### 2. The main page (pull request 2)

- Tests first (`ujian/utama.spec.js`, on `binaan/laman`): a computer loads the new bundle and starts Bukit Kepong, with models found at the right address; a phone loads the old scripts and nothing from `percubaan/`; no WebGL 2 falls back to the old game; `/percubaan/` leads to the main page.
- `alat/bina.mjs`: build the main page; `aset.js` finds its files from the address of the bundle.
- Replace the test "laman: permainan sekarang tidak berubah" by: every file of `web/` except `index.html` is identical, and on a phone the page runs the same scripts in the same order.

### 3. Progress and quality

- Tests first: old progress is there on the new engine; trial progress is added once and not lost; a saved "Tinggi" from the old game does not decide the quality; a choice made on the new engine is kept.

### 4. Words

- Trial label, page title, WebGL 2 message, F3 result text, README.

### 5. Full suite, fresh review, pull request
