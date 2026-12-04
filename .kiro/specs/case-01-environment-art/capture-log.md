# Capture Log & Round QA — `case-01-environment-art`

## 1. Capture Environments & Commit Lineage

| Field | Hardware GPU Capture_Machine (Tasks `1.1`, `2`, `3`, `5` Perf & Baseline) | Headless Full-Round Capture Runner (Task `7` `S-01..S-19` Pair Verification) |
|---|---|---|
| **OS** | Windows 10 x64 (`10.0.26100`) | Linux `5.15.167.4-microsoft-standard-WSL2` (isolated headless container) |
| **Node / Vite** | Node `22.20.0`, Vite `8.0.8` (`npm run build && npm run preview`) | Node `22.20.0`, Vite `8.0.8` (`npm run build && npx vite preview`) |
| **Browser** | Playwright Chromium (`--project=chromium-headless`) | Playwright Chromium `159.0.8154.6` (`--project=chromium-headless --workers=1`) |
| **WebGL Renderer** | `ANGLE (AMD, AMD Radeon (TM) Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)`, 60 Hz | Software WebGL (`llvmpipe` / SwiftShader; valid for pose & pixel checks per `D-5` / `R11.5`) |
| **Art_Baseline SHA** | `d51dc7e1bf76157d6ded88b7bba23e159553588e` (PR #46; `src/` tree identical at `5e433bb` PR #47) | `d51dc7e1bf76157d6ded88b7bba23e159553588e` (`5e433bb` E2E base) |
| **Wave A Base SHA** | `ac1042050ce36a8633dd6f5f63c184814b316477` (PR #50 merged on `main`) | `ac1042050ce36a8633dd6f5f63c184814b316477` |
| **Wave B QA Head** | `8f918360a78c244566045b3a6131f0398d1ba875` (P0) / `303d97f` (P1) | `47f42c11dff55ab57fd7bf8528fe6b448bcc976f` (+ `LinearFilter` CI hardening & 720p device trim) |
| **Capture Output** | `${ART_OUT_DIR}/90ec663/` (outside git & outside `test-results/`) | `../kiroween-art-captures/47f42c1/` (`50` files: `24` PNGs × 2 viewports + `2` JSON summaries) |

Per `D-5` and `R11.5`, hardware GPU probe runs on the Windows `Direct3D11` Capture_Machine govern frame-time and shader-program comparisons, while software WebGL timings in WSL2 / GitHub Actions CI are never used as frame-rate acceptance criteria. Zero `waitForTimeout` calls exist under `tests/e2e/environment-art` (`git grep -n waitForTimeout -- tests/e2e/environment-art` exits `1` with empty output).

---

## 2. Initial-Load Bundle & Asset Sizes (`dist/assets`, R11.2, DD-4)

| Build Target | `index.html` (raw / gzip) | CSS (raw / gzip) | JS (raw / gzip) | Static Art / Font Assets (`dist/assets`) | JS + CSS Gzip Delta vs Baseline (`433.64 kB`) | Threshold Check |
|---|---|---|---|---|---|---|
| **Art_Baseline (`d51dc7e` / `5e433bb`)** | `0.44 kB` / `0.31 kB` | `92.61 kB` / `16.73 kB` | `1,519.90 kB` / `416.91 kB` | *none* (`0` external/raster files) | `0.00 kB` (`433.64 kB` total) | Baseline |
| **P0 World Art (`8f91836`)** | `0.44 kB` / `0.31 kB` | `92.61 kB` / `16.73 kB` | `1,535.36 kB` / `421.49 kB` | *none* (`DataTexture` procedural only) | **`+4.58 kB`** (`438.22 kB` total) | **PASS** (`<= +25 kB` P0 cap) |
| **P1 Redrawn Photos (`303d97f`)** | `0.44 kB` / `0.31 kB` | `92.61 kB` / `16.73 kB` | `1,508.28 kB` / `413.61 kB` | `officer-hung.webp` `40.88 kB` (`1200×900`)<br>`family-lan-minh.webp` `75.28 kB` (`660×525`)<br>`expert-quang.webp` `77.79 kB` (`1200×900`) | **`-3.30 kB`** (`430.34 kB` JS+CSS gzip) | **PASS** (all `.webp <= 150 kB`, `>= 1200×900` / `550×438` per `DD-4`) |
| **Wave B Integrated QA Head (`47f42c1` + polish)** | `0.87 kB` / `0.53 kB` | `116.65 kB` / `21.05 kB` | `1,596.04 kB` / `436.68 kB` | `officer-hung.webp` `40.88 kB`<br>`family-lan-minh.webp` `75.28 kB`<br>`expert-quang.webp` `77.79 kB`<br>`PlusJakartaSans-Variable.ttf` `176.28 kB` (ACT4 rule card) | **`+24.09 kB`** (`457.73 kB` total across RD-M2 + Art P0/P1 + multi-app UX) | **PASS** (`<= +60 kB` P0+P1 cap; `0` `.glb` files) |

---

## 3. Merged Task Capture Log Rows (`1.1`, `1.2`, `2`, `3`, `4.1`, `4.2`, `5`, `6`)

### 3.1 Tasks `3`, `2`, `5`, and `1.1` — P0 World Art & Probes (`0a7e5a5`, `30a568f`, `f67dddd`, `5ed29d0`, `90ec663`, `8f91836`)

- **Task `3` (`0a7e5a5` — `laptopScreens.ts`, `LaptopScreenFace.tsx`):**
  - Procedural glyph-free `DataTexture` screens (`SCREEN_TEXTURE_HEIGHT = 160`, aspect-scaled width `240×160` at 23:40 `0.30×0.20 m` and `213×160` at 23:15 `0.30×0.225 m`).
  - `redText` (23:40) and `redFrozen` (23:15 Beat 3/4) share the locked-account graphic (crimson field, white padlock, struck-through balance bar, warning triangle). `RED_TEXT_SCALE = 0.66` caps `screenPeakLuma('redText')` at `~0.30` so the cold-lit torn passbook pool stays brighter in `S-01` (`R3.1`), while `greenProfit` renders rising green candles and an upward arrow (`R5.2`, `R5.3`).
  - `LaptopScreenFace` mirrors the covered block's `MeshLambertMaterial.emissiveIntensity` via `screenFollowFactor(material, base)` without mutating `roomBlocks.ts` or `flashbackBlocks.ts` (`DD-2`, `R5.7`).
- **Task `2` (`30a568f`, `5ed29d0` — `lightPools.ts`, `RoomArchitectureArt.tsx`, `PresentArtProps.tsx`):**
  - Added deterministic `coldPoolShadeTexture`, `warmPoolShadeTexture`, `contactCoreTexture`, `glassStreakTexture`, and `phoneGlowSpotTexture` (`LinearFilter`, `generateMipmaps = false` so 2-core CI software WebGL avoids full-room trilinear mipmap cost).
  - Mounted `A-1` desk cold shade pool + pure-Lambert `#ffffff` torn paper core, `A-2` floor tube shade pool + lighter pale-wood cabinet door trim (`#ad8860` / `#e2be94` / `#caa86c`), `A-3` crisp contact cores under all 4 Desk legs, wastebasket, and fallen chair, `A-4` `art-window-glass` at `minZ + 0.034` (`renderOrder={2}`), and `A-7` `PhoneEdgeGlow` following `phone-glow` (`base = 1.55`).
  - Walk-strip & raycast audit: `214/214` decorative meshes set `raycast={noRaycast}`; `0` light sources added (`R3.5`); `0` meshes `> 0.005 m` high in `x = -1.1 ± 0.3 m`, `z ∈ [DESK.box.maxZ, 2.5]` (`R3.2`).
- **Task `5` (`f67dddd`, `8f91836` — `PresentArtProps.tsx`, `FlashbackArtProps.tsx`):**
  - Mounted `LaptopScreenFace` at 23:40 (`kind="redText"`, `followBlock="laptop-screen"`) and 23:15 (`kind={look.laptop}`, `followBlock="fb-laptop-screen"`).
  - Exported `FlashbackArtPhone` and added `phone?: 'inline' | 'external'` on `FlashbackArtProps` while keeping `art-fb-phone-shadow` stationary in `FlashbackArtProps` (`A-8`, `J-3`).
  - Matched intact 23:15 passbook burgundy cover (`#8a222b`) and gold-foil emblem (`#c4a262`) to the 23:40 torn halves (`A-9`, `R4.2`). `A-10` extra desk decal was not needed because `S-08` already shows four shared surfaces (Desk wood veneer, dried tea-cup ring, plaster walls, north window bars & curtains; `R4.1`).
  - `R1.6` audit: `0` `useFrame` hooks in `RoomArchitectureArt.tsx` and `FlashbackArtProps.tsx`; `0` self-moving meshes added.

### 3.2 Tasks `1.2`, `4.1`, `4.2`, and `6` — P1 Redrawn Photos & Magnifier Hit Journey (`c98f230`, `303d97f`)

- **Owner Prerequisite Approvals:**
  - **OQ-1:** Reference inspirations named by owner as *Lầu Chú Hỏa* (period Vietnamese residential mood) and *Baker 221B* (investigative desk/device hierarchy). Zero images, characters, emblems, or layouts were copied; portraits depict original fictional characters with an invented non-regulation hexagonal insignia (`R6.2`).
  - **J-7:** Owner granted `"turn given to case-01-environment-art/6"` for swapping `ExpertPhotoArt`, `OfficerPhotoArt`, and `FamilyPhotoArt` into `Laptop.tsx`, `Thread2.tsx`, and `Cabinet.tsx`.
- **Sign Feature Centres vs `hitAreas.ts` Rectangle Centres (`R6.3`, `<= 12 px` tolerance, `>= 8 px` edge clearance):**

| Photo Component & Asset | Sign ID | `hitAreas.ts` Rect `{x, y, w, h}` | Rect Centre `(cx, cy)` | Feature Centre `(fx, fy)` | Euclidean Delta | Min Edge Clearance | Check |
|---|---|---|---|---|---|---|---|
| `ExpertPhotoArt` (`expert-quang.webp`, `1200×900`, `77.79 kB`) | `CERT_TEXT` | `{150, 190, 138, 100}` | `(219, 240)` | `(219, 240)` | `0.0 px` (`<= 12 px`) | `50 px` (`>= 8 px`) | **PASS** |
| `ExpertPhotoArt` (`expert-quang.webp`, `1200×900`, `77.79 kB`) | `SIX_FINGER` | `{300, 226, 96, 80}` | `(348, 266)` | `(348, 266)` | `0.0 px` (`<= 12 px`) | `40 px` (`>= 8 px`) | **PASS** |
| `OfficerPhotoArt` (`officer-hung.webp`, `1200×900`, `40.88 kB`) | `INSIGNIA` | `{96, 150, 72, 56}` | `(132, 178)` | `(132, 178)` | `0.0 px` (`<= 12 px`) | `28 px` (`>= 8 px`) | **PASS** |
| `OfficerPhotoArt` (`officer-hung.webp`, `1200×900`, `40.88 kB`) | `NAMEPLATE` | `{204, 196, 120, 36}` | `(264, 214)` | `(264, 214)` | `0.0 px` (`<= 12 px`) | `18 px` (`>= 8 px`) | **PASS** |
| `OfficerPhotoArt` (`officer-hung.webp`, `1200×900`, `40.88 kB`) | `ACCOUNT` | `{48, 292, 384, 44}` | `(240, 314)` | `(240, 314)` | `0.0 px` (`<= 12 px`) | `22 px` (`>= 8 px`) | **PASS** |
| `FamilyPhotoArt` (`family-lan-minh.webp`, `660×525`, `75.28 kB`) | *Cabinet portrait* | `aspect-ratio: 220 / 175` | — | Mother & adult son | Responsive `width: 100%; height: auto` (`G-4`) | Caption stays DOM in `Cabinet.tsx` (`R6.6`) | **PASS** |

- **DOM Hygiene (`R6.5`):** `OfficerPhotoArt` removed the legacy `data-testid="officer-account-line"` inside the duplicated lens subtree; `magnifierPhotos.test.tsx` verifies `0` `id`, `data-testid`, or `data-evidence` attributes inside both Magnifier_Photos while keeping `accountText` exposed to assistive tech and `NAMEPLATE` `aria-hidden="true"`.

---

## 4. Full Round Captures (`S-01` to `S-19`) on Integrated Wave B (`47f42c1`)

### 4.1 `1280 × 720` Capture Table (`capture-summary-1280x720.json`)

| Shot | State / Framing | Camera `(x, z, yaw°)` | PNG File | SHA-256 | Measured Crop / Notes |
|---|---|---|---|---|---|
| `S-01` | `ACT1` Spawn (Pointer Lock held) | `(-1.10, 2.50, 180.0°)` | `S-01-1280x720.png` | `3d12a1c3323963fbfd3db4c26f2de23177cf7890e8a17491220ec2448e896201` | **R3.1 PASS**: `passbookPool` p95 `0.37209` (mean `0.06887`) >= `laptopScreen` p95 `0.06460` (mean `0.01394`) — **5.76× margin** |
| `S-02` | `ACT1` Desk stop (`OBJ_01` Target) | `(-1.10, -0.25, 180.0°)` | `S-02-1280x720.png` | `553f8f51308a2ad5f993ac1793789c28566e9d4a064286f940586aaaa9ac5f30` | Straight `W` walk stops cleanly on `OBJ_01` (`R3.2`) |
| `S-03` | `ACT1` `OBJ_02` wastebasket | `(-1.10, 0.35, 180.0°)` | `S-03-1280x720.png` | `1d04bfa765b0f14651934400782970cd0dbc53bcfb6192c3be13707a8c48c71f` | Wastebasket & Desk-leg contact cores anchored (`R3.3`) |
| `S-04` | `ACT1` `OBJ_04` 3D laptop | `(-0.70, 0.35, 177.8°)` | `S-04-1280x720.png` | `6964580a08598e43221d0fb28da5a4233992efc500b8e79534b1da25a5e3b693` | Glyph-free red padlock + warning triangle (`R5.1`, `R5.3`) |
| `S-05` | `ACT1` `OBJ_05` shelf phone | `(0.86, -0.25, 236.5°)` | `S-05-1280x720.png` | `4992e408ac8f105268d7e724d5ed308b5f32c45c004d6d95d669dd1a3bf8cde5` | Face-down phone silhouette & lit left edge (`R5.4`) |
| `S-06` | `ACT1` Work_Corner & window | `(-1.10, -0.25, 154.9°)` | `S-06-1280x720.png` | `260462b8f2030a67e211af018d64367b88c092abcb99fab2dc35a8dfb02fdf97` | Rain streaks behind wet glass, mullions/bars/curtains in front (`R2.1`, `R3.4`) |
| `S-07` | `ACT1` Family_Corner | `(0.54, 0.36, 160.0°)` | `S-07-1280x720.png` | `10f288d006104406fdbe157a6ac951be272c8db5e1d86b0ae558ef47421ad97c` | **R2.2 PASS**: `cabinetFront` p95 `0.05015` vs `adjacentWall` p95 `0.00189` -> contrast **`1.930:1`** (`>= 1.5:1`; `2.282:1` on hardware D3D11) |
| `S-08` | `ACT3` Seat_View Beat 1 (`warmDim`, `greenProfit`) | `(0.70, -2.34, 86.2°)` | `S-08-1280x720.png` | `80e9c038ed921a6b7f95ae51da722523dacc014f3d4be0f807540a3cb2d39797` | Intact burgundy passbook, green profit chart, 4 shared surfaces (`R4.1–R4.3`, `R5.2`) |
| `S-09` | `ACT3` Seat_View Beat 3 (`coldRed`, `redFrozen`) | `(0.70, -2.34, 86.2°)` | `S-09-1280x720.png` | `c68c9f344019ebd45fcdb5a8b50a55041bfdedc5ff438514e0263f9c49998e9c` | Cold red light & same frozen padlock graphic as 23:40 (`R4.3`, `R5.2`) |
| `S-10` | `ACT3` Beat 4 `officer` arrival (Reduce off) | `(0.70, -2.34, 86.2°)` | `S-10-1280x720.png` | `1126c9069df233d6412e3e3e29e6b09efc0a7bfc50f022b81f52d248efe71b65` | `J-3` landed: `PhoneVibration` moves phone block + `FlashbackArtPhone` as one (`R5.5`) |
| `S-11` | `ACT3` Beat 4 `officer` arrival (Reduce **on**) | `(0.86, -2.25, 90.6°)` | `S-11-1280x720.png` | `0df1dcaaebf09fdf59a4764f5e83c5c83268890cc133f35b051a3cb5bca81ab5` | Phone_Cluster & camera completely still; steady Beat_Panel border (`R5.6`, `R8.1`) |
| `S-12` | `ACT3` Neutral Consequence (`screenOff`) | `(0.70, -2.34, 86.2°)` | `S-12-1280x720.png` | `61fe7dc334862379d78154f06751560255b18f145cdb83ef056e91f951744426` | `FlashbackArtPhone` dark (`phone: 'screenOff'`, `R4.5`) |
| `S-13` | `ACT3` 23:15 north window (`beat1`) | `(0.70, -2.34, 86.2°)` | `S-13-1280x720.png` | `e00db13f439934da2e624cc4561227c8dfc0edf78dab3d6862b73f9f0c29511b` | `J-5` landed: heavy 23:15 rain visible inside `+0.024..+0.032` slot behind glass (`R4.4`, `OQ-4`) |
| `S-14` (`CERT_TEXT`) | `ACT1` Laptop tab 2 lens @ `(219, 240)` | *Overlay* | `S-14-CERT_TEXT-1280x720.png` | `6e73cda2aa4b3219d5c06eb7ced29061c059a8ff96d18e8340c22debebca52c0` | 2.5× lens centred on warped certificate gibberish (`R6.1`, `R6.3`) |
| `S-14` (`SIX_FINGER`) | `ACT1` Laptop tab 2 lens @ `(348, 266)` | *Overlay* | `S-14-SIX_FINGER-1280x720.png` | `69d4d17941dc06f9deaf002f1a9be55f23af3edc538f1e30124599ead986f1ae` | 2.5× lens centred on six-finger hand (`R6.1`, `R6.3`) |
| `S-14` (`OUTSIDE`) | `ACT1` Laptop tab 2 lens @ `(20, 20)` | *Overlay* | `S-14-OUTSIDE-1280x720.png` | `2bebf15d1a46024e4299f3b147349a8c2f3afbd50be5d6d11eca5ebbb950cd31` | Outside control point `(20, 20)` (`R6.4`) |
| `S-15` (`INSIGNIA`) | `ACT1` Phone thread 2 lens @ `(132, 178)` | *Overlay* | `S-15-INSIGNIA-1280x720.png` | `eef4ad958ab7642af8e9662829e456e634d3eb02b35610bb6260d112d194fee1` | 2.5× lens centred on crooked invented hexagonal insignia (`R6.1`, `R6.3`) |
| `S-15` (`NAMEPLATE`) | `ACT1` Phone thread 2 lens @ `(264, 214)` | *Overlay* | `S-15-NAMEPLATE-1280x720.png` | `7deac820678bef78175cbb764bf39bc4ecde8c17d25d0e99150e14d432fd4912` | 2.5× lens centred on garbled `HÙNỮ TRƯỞÑG` nameplate (`R6.1`, `R6.5`) |
| `S-15` (`ACCOUNT`) | `ACT1` Phone thread 2 lens @ `(240, 314)` | *Overlay* | `S-15-ACCOUNT-1280x720.png` | `a50ad69c9d49516f4b9803ddd08cc5acf536a3df83d01ec09ed73b806bc867be` | 2.5× lens centred on personal receiving account DOM strip (`R6.1`, `R6.5`) |
| `S-15` (`OUTSIDE`) | `ACT1` Phone thread 2 lens @ `(20, 20)` | *Overlay* | `S-15-OUTSIDE-1280x720.png` | `76190d1c473fa48f2c94f3a819ffa10fd7cf28db8d4dc8634c06674d85a80e04` | Outside control point `(20, 20)` (`R6.4`) |
| `S-16` | `ACT1` Cabinet screen (`OBJ_03`) | *Overlay* | `S-16-1280x720.png` | `52d104880ea15daa1bd0f934f864e0d1e688d2b8d7379c2864fe034daea3d39a` | Warm Ms. Lan & Minh portrait + DOM caption (`R6.6`, `R7.1`) |
| `S-17` | `ACT1` `OBJ_01` close-up + HUD | *Overlay* | `S-17-1280x720.png` | `3a0a5ecc4872934510804c078f2949f1e9a93261db4b4412d792b51b405311e4` | HUD clear of close-up card; `0` overlap/clipping (`R9.2`) |
| `S-18` | `START_MENU` (EN) | *Menu* | `S-18-1280x720.png` | `b36af28e49fe0c800dea84f3417364f667b85eb92252e3368e4d7a5fdde577af` | Start menu crisp; `0` overlap/clipping (`R9.2`) |
| `S-19` | `ACT2_TO_ACT3` Rewind `cut` (`SCARE_05`) | `(0.70, -2.34, 86.2°)` | `S-19-1280x720.png` | `7dd0b14bf840fad6510cc5ed632bc8b0235e448041265e4a4c0a17a17ebeb030` | Whole room, shade pools, laptop screen & phone edge go completely dark (`R5.7`, `DD-2`) |

### 4.2 `1920 × 1080` Capture Table (`capture-summary-1920x1080.json`)

| Shot | State / Framing | Camera `(x, z, yaw°)` | PNG File | SHA-256 | Measured Crop / Notes |
|---|---|---|---|---|---|
| `S-01` | `ACT1` Spawn (Pointer Lock held) | `(-1.10, 2.50, 180.0°)` | `S-01-1920x1080.png` | `3aebc7c01f3086c2585937973d66d235b841fa6aa352cf75f5c4bec9bac30810` | **R3.1 PASS**: `passbookPool` p95 `0.40566` (mean `0.06970`) >= `laptopScreen` p95 `0.05639` (mean `0.01405`) — **7.19× margin** |
| `S-02` | `ACT1` Desk stop (`OBJ_01` Target) | `(-1.10, -0.25, 180.0°)` | `S-02-1920x1080.png` | `47882b3b512366cd423a3be87c6028e8b0fef0ad025d3659bfa97207edbf87d5` | Straight `W` walk stops cleanly on `OBJ_01` (`R3.2`) |
| `S-03` | `ACT1` `OBJ_02` wastebasket | `(-1.10, 0.15, 180.0°)` | `S-03-1920x1080.png` | `5db72949a9ddde48f5ced6339dcc00cae4a182c95b3c2e8aaa10e626b4f72b56` | Wastebasket & Desk-leg contact cores anchored (`R3.3`) |
| `S-04` | `ACT1` `OBJ_04` 3D laptop | `(-0.70, 0.15, 177.4°)` | `S-04-1920x1080.png` | `66bb15726fa66f3b5fa6e46ec316e3fb5546e773c9f0462c0f54a488b0ef8037` | Glyph-free red padlock + warning triangle (`R5.1`, `R5.3`) |
| `S-05` | `ACT1` `OBJ_05` shelf phone | `(0.90, -0.25, 237.5°)` | `S-05-1920x1080.png` | `b3e9383492712a157cb521d7064d5816208dac519fa2fd33d7415dbacae691df` | Face-down phone silhouette & lit left edge (`R5.4`) |
| `S-06` | `ACT1` Work_Corner & window | `(-1.10, -0.25, 154.9°)` | `S-06-1920x1080.png` | `969c050b48fdda76416038a554d2558a246f577a29074202d281cb6815e699dc` | Rain streaks behind wet glass, mullions/bars/curtains in front (`R2.1`, `R3.4`) |
| `S-07` | `ACT1` Family_Corner | `(0.70, 0.55, 160.0°)` | `S-07-1920x1080.png` | `b4fb14544ddb280bc97a20f7ffdc2af4f48901c04b2b39f9f44071f45cd5c496` | **R2.2 PASS**: `cabinetFront` p95 `0.03243` vs `adjacentWall` p95 `0.00206` -> contrast **`1.583:1`** (`>= 1.5:1`) |
| `S-08` | `ACT3` Seat_View Beat 1 (`warmDim`, `greenProfit`) | `(1.10, -2.25, 90.7°)` | `S-08-1920x1080.png` | `09000a79c8865f746644607740abc648160eee6ffbe1fbd28214f2387789cd8e` | Intact burgundy passbook, green profit chart, 4 shared surfaces (`R4.1–R4.3`, `R5.2`) |
| `S-09` | `ACT3` Seat_View Beat 3 (`coldRed`, `redFrozen`) | `(1.10, -2.25, 90.7°)` | `S-09-1920x1080.png` | `0bcd1ddf68bf45fed3b3db20fc0931f198570908562c49fd8d2b8bc5cec51d56` | Cold red light & same frozen padlock graphic as 23:40 (`R4.3`, `R5.2`) |
| `S-10` | `ACT3` Beat 4 `officer` arrival (Reduce off) | `(1.10, -2.25, 90.7°)` | `S-10-1920x1080.png` | `bef30f1f85d1f4633a9aa7f520547a725123e0e76b2ddd8301d1ece13bdf1591` | `J-3` landed: `PhoneVibration` moves phone block + `FlashbackArtPhone` as one (`R5.5`) |
| `S-11` | `ACT3` Beat 4 `officer` arrival (Reduce **on**) | `(0.64, -2.13, 95.9°)` | `S-11-1920x1080.png` | `f0466b4710377c819e589990d6f8f5dba8a2042228e6a256bc86044ec6ac2119` | Phone_Cluster & camera completely still; steady Beat_Panel border (`R5.6`, `R8.1`) |
| `S-12` | `ACT3` Neutral Consequence (`screenOff`) | `(1.10, -2.25, 90.7°)` | `S-12-1920x1080.png` | `e75f12592b16c7900ce8632eb6efbb13b5bc43e8ebde8ae03899a113c57c37a6` | `FlashbackArtPhone` dark (`phone: 'screenOff'`, `R4.5`) |
| `S-13` | `ACT3` 23:15 north window (`beat1`) | `(1.10, -2.25, 90.7°)` | `S-13-1920x1080.png` | `b44a18c2139fbf7592a929a2358a46eb1c4de0ef8bbe34dbde9ddf8d3e362d21` | `J-5` landed: heavy 23:15 rain visible inside `+0.024..+0.032` slot behind glass (`R4.4`, `OQ-4`) |
| `S-14` (`CERT_TEXT`) | `ACT1` Laptop tab 2 lens @ `(219, 240)` | *Overlay* | `S-14-CERT_TEXT-1920x1080.png` | `51e6f83560b4d803601a31bfe33c365122e3a10996b271dcc4cca937cea688c5` | 2.5× lens centred on warped certificate gibberish (`R6.1`, `R6.3`) |
| `S-14` (`SIX_FINGER`) | `ACT1` Laptop tab 2 lens @ `(348, 266)` | *Overlay* | `S-14-SIX_FINGER-1920x1080.png` | `47d22aecd42c4f56fbedbf2e865152c76d48bdbc401619ac9796ed2799ba88b7` | 2.5× lens centred on six-finger hand (`R6.1`, `R6.3`) |
| `S-14` (`OUTSIDE`) | `ACT1` Laptop tab 2 lens @ `(20, 20)` | *Overlay* | `S-14-OUTSIDE-1920x1080.png` | `032749f8af8abab051ed54faf1fd04f8758f210efd90bee7de52e10883a25b9a` | Outside control point `(20, 20)` (`R6.4`) |
| `S-15` (`INSIGNIA`) | `ACT1` Phone thread 2 lens @ `(132, 178)` | *Overlay* | `S-15-INSIGNIA-1920x1080.png` | `d371919e5bd062fd5665112570ceb442ab3ac9199136395cecde4f279d121ecf` | 2.5× lens centred on crooked invented hexagonal insignia (`R6.1`, `R6.3`) |
| `S-15` (`NAMEPLATE`) | `ACT1` Phone thread 2 lens @ `(264, 214)` | *Overlay* | `S-15-NAMEPLATE-1920x1080.png` | `8ba1a741f5d33076071e44a40628fa8397000406265bdcd8a88739fe5baa3ec2` | 2.5× lens centred on garbled `HÙNỮ TRƯỞÑG` nameplate (`R6.1`, `R6.5`) |
| `S-15` (`ACCOUNT`) | `ACT1` Phone thread 2 lens @ `(240, 314)` | *Overlay* | `S-15-ACCOUNT-1920x1080.png` | `26a4be49e5d27694976e89ac42bd320ada2e91a0519a4405c9950d0799e17cc5` | 2.5× lens centred on personal receiving account DOM strip (`R6.1`, `R6.5`) |
| `S-15` (`OUTSIDE`) | `ACT1` Phone thread 2 lens @ `(20, 20)` | *Overlay* | `S-15-OUTSIDE-1920x1080.png` | `d59201ff1c5e3178c419a15fd19d55e0221ff8f0ea87bd249278e4c70423cabd` | Outside control point `(20, 20)` (`R6.4`) |
| `S-16` | `ACT1` Cabinet screen (`OBJ_03`) | *Overlay* | `S-16-1920x1080.png` | `03ce9d619ed8cbdd8d0ee88ed09d0d99a10424c8cc894eb2dc4e653da564e2f5` | Warm Ms. Lan & Minh portrait + DOM caption (`R6.6`, `R7.1`) |
| `S-17` | `ACT1` `OBJ_01` close-up + HUD | *Overlay* | `S-17-1920x1080.png` | `178fa6c9e6bbf584fd970a285cf71dd56ecb2b4ca8223ed8d32d610b27dd1c73` | HUD clear of close-up card; `0` overlap/clipping (`R9.2`) |
| `S-18` | `START_MENU` (EN) | *Menu* | `S-18-1920x1080.png` | `7e2dbc3867530a7696933c93b09f699d9032ec89ca4a2e94dc86d1c3781f14f7` | Start menu crisp; `0` overlap/clipping (`R9.2`) |
| `S-19` | `ACT2_TO_ACT3` Rewind `cut` (`SCARE_05`) | `(1.10, -2.25, 90.7°)` | `S-19-1920x1080.png` | `c14e4183410eb2cad4c64a551d0ecd6801e8fdde671fdfce60720c236c601cdc` | Whole room, shade pools, laptop screen & phone edge go completely dark (`R5.7`, `DD-2`) |

---

## 5. Hardware GPU Performance Probe Table (`perf.spec.ts`, R11.2, R11.3)

Measured on the Windows `Direct3D11` Capture_Machine (`ANGLE (AMD, AMD Radeon (TM) Graphics Direct3D11)`, 60 Hz, 3 runs × 600 frames after 60-frame warmup per Shot):

| Shot | Median p50 (ms) | Median p95 (ms) | p95 Threshold (`<= +10%` / 60 Hz target) | Draw Calls | Draw-Call Threshold (`<= +15%`) | Triangles | Triangle Threshold (`<= +25%`) | Programs Linked (cumulative) | Program Threshold (`<= +2` new) | Outcome |
|---|---|---|---|---|---|---|---|---|---|---|
| `S-01` Spawn | `16.70` | `16.75` | **PASS** (60 Hz vsync lock) | `226` | **PASS** (`+11.9%` vs `202` base) | `4,066` | **PASS** (`+3.1%` vs `3,944` base) | `12` | **PASS** (`+1` transparent Lambert glass) | **KEEP** |
| `S-02` Desk stop | `16.70` | `16.80` | **PASS** (60 Hz vsync lock) | `188` | **PASS** (`+11.2%` vs `169` base) | `4,052` | **PASS** (`+3.0%` vs `3,934` base) | `12` | **PASS** (`+1`) | **KEEP** |
| `S-06` Work_Corner | `16.65` | `17.15` | **PASS** (`+2.7%` vs `16.70` base) | `106` | **PASS** (`+9.3%` vs `97` base) | `2,046` | **PASS** (`+2.2%` vs `2,002` base) | `12` | **PASS** (`+1`) | **KEEP** |
| `S-07` Family_Corner | `16.70` | `16.95` | **PASS** (`+1.5%` vs `16.70` base) | `88` | **PASS** (`+12.8%` vs `78` base) | `1,752` | **PASS** (`+7.4%` vs `1,632` base) | `12` | **PASS** (`+1`) | **KEEP** |
| `S-08` Beat 1 (`warmDim`) | `16.00` | `17.50` | **PASS** (`+4.8%` vs `16.70` base) | `155` | **PASS** (`-1.9%` vs `158` base; 4 bars replaced by 1 plane) | `5,402` | **PASS** (`-0.8%` vs `5,446` base) | `25` | **PASS** (`+1` over full ACT1->ACT3 transition) | **KEEP** |
| `S-09` Beat 3 (`coldRed`) | `16.00` | `17.50` | **PASS** (`+4.8%` vs `16.70` base) | `155` | **PASS** (`-1.9%` vs `158` base) | `5,402` | **PASS** (`-0.8%` vs `5,446` base) | `25` | **PASS** (`+1` over full ACT1->ACT3 transition) | **KEEP** |

---

## 6. Asset Keep / Drop Decisions (`A-1` to `A-14`, R11.4)

| Asset Row | Component / File | Shot Evidence | Measured / Visual Result | Decision |
|---|---|---|---|---|
| **A-1** Passbook focal pool & bright paper core | `PresentArtProps.tsx` §1, `lightPools.ts` | `S-01`, `S-02` (`720p` & `1080p`) | `passbookPool` p95 `0.37209` (`720p`) / `0.40566` (`1080p`) vs `laptopScreen` p95 `0.06460` / `0.05639` (>5.7× focal hierarchy); jagged white core crisp | **KEEP** |
| **A-2** Floor shade pool & Family_Corner cabinet contrast | `RoomArchitectureArt.tsx` §1, §7, §9, `lightPools.ts` | `S-01`, `S-07` (`720p` & `1080p`) | `S-07` p95 contrast `2.282:1` (D3D11), `1.930:1` (`720p`), `1.583:1` (`1080p`), all `>= 1.5:1` while room corners remain dark | **KEEP** (`LinearFilter`, `generateMipmaps = false`) |
| **A-3** Floor & Desk contact cores | `RoomArchitectureArt.tsx` §5, §8, `PresentArtProps.tsx` §3 | `S-01`, `S-03` (`720p` & `1080p`) | Desk legs, wastebasket base, and toppled chair visibly anchored to encaustic tile floor | **KEEP** |
| **A-4** Wet north window glass (`minZ + 0.034`, `renderOrder={2}`) | `RoomArchitectureArt.tsx` §10, `lightPools.ts` | `S-06`, `S-08`, `S-13` | Present & 23:15 rain streaks read behind streaky glass with mullions, bars, and curtains in front; goes dark at `S-19` | **KEEP** |
| **A-5** 23:40 frozen laptop `Screen_Graphic` (`redText`) | `laptopScreens.ts`, `LaptopScreenFace.tsx`, `PresentArtProps.tsx` §5 | `S-01`, `S-04`, `S-19` | Reads unmistakably as locked/frozen account without glyphs; stays subordinate to passbook in `S-01` and dark in `S-19` | **KEEP** |
| **A-6** 23:15 `greenProfit` -> `redFrozen` `Screen_Graphic` | `laptopScreens.ts`, `LaptopScreenFace.tsx`, `FlashbackArtProps.tsx` §4 | `S-08`, `S-09` | Rising green candlestick chart in Beat 1 turns into the exact locked crimson layout in Beat 3 | **KEEP** |
| **A-7** 23:40 shelf phone lengthened lit edge & spot | `PresentArtProps.tsx` §6 (`PhoneEdgeGlow`) | `S-01`, `S-05`, `S-19` | Cool blue lit edge visible from spawn (`S-01`) and `OBJ_05` (`S-05`); scales to `0` at `S-19` via `screenFollowFactor` | **KEEP** |
| **A-8** `FlashbackArtPhone` split for `PhoneVibration` | `FlashbackArtProps.tsx` §5 + `FlashbackProps.tsx` (`J-3`) | `S-10`, `S-11`, `S-12` | Whole `Phone_Cluster` vibrates together on arrival steps while `art-fb-phone-shadow` stays still; motionless in `S-11` | **KEEP** |
| **A-9** Intact 23:15 burgundy passbook match | `FlashbackArtProps.tsx` §2 | `S-02`, `S-08` | Same `#8a222b` burgundy cover and `#c4a262` gold emblem rule as 23:40 halves, whole with no tear | **KEEP** |
| **A-10** Optional 23:15 Seat_View desk shade decal | *not mounted* | `S-08` | Not needed: `S-08` already shows 4 shared surfaces (Desk veneer, tea-cup ring, plaster wall, window bars & curtains) | **NOT NEEDED** (`0` extra draw calls) |
| **A-11** Redrawn Master Quang `ExpertPhotoArt` (P1) | `ExpertPhotoArt.tsx`, `expert-quang.webp`, `Laptop.tsx` | `S-14` (`CERT_TEXT`, `SIX_FINGER`, `OUTSIDE`) | High-clarity `1200×900` fictional portrait; 6-finger hand and warped certificate text unmistakable under 2.5× lens; `magnifier-hits.spec.ts` green | **KEEP** |
| **A-12** Redrawn Officer Hung `OfficerPhotoArt` (P1) | `OfficerPhotoArt.tsx`, `officer-hung.webp`, `Thread2.tsx` | `S-15` (`INSIGNIA`, `NAMEPLATE`, `ACCOUNT`, `OUTSIDE`) | High-clarity `1200×900` portrait + crooked invented insignia + DOM nameplate/account strip (`0` duplicate IDs/testids); `magnifier-hits.spec.ts` green | **KEEP** |
| **A-13** Redrawn Ms. Lan & Minh `FamilyPhotoArt` (P1) | `FamilyPhotoArt.tsx`, `family-lan-minh.webp`, `Cabinet.tsx` | `S-16` (`720p` & `1080p`) | Warm fictional mother-and-son portrait (`660×525`, responsive `aspect-ratio: 220 / 175`), caption stays DOM in `Cabinet.tsx` | **KEEP** |
| **A-14** External / procedural GLB model | *none* | — | Procedural silhouettes passed every Shot; GLB gate unused (`DD-6`) | **NONE** |

---

## 7. Join-Point, Credits (`R10.4` / `J-8`), DOM Stability (`R8.7`) & HUD/Menu (`R9.2`) Audit

### 7.1 Join-Point & Open-Question Verification

- **J-1 (`Room.tsx`) & J-2 (`roomBlocks.ts`):** Unchanged (`R3.5`).
- **J-3 (`src/world/flashback/FlashbackProps.tsx`):** Landed in commit `f230b6d` (`rewind-and-debrief/11.3: vibrate FlashbackArtPhone inside PhoneVibration (J-3)`). `<FlashbackArtProps look={look} phone="external" />` keeps `art-fb-phone-shadow` stationary while `<FlashbackArtPhone look={look} />` moves inside `<PhoneVibration>` alongside `fb-phone-body` and `fb-phone-screen`. **`R5.5` and `R5.6` PASS** (`S-10`, `S-11`).
- **J-4 (`FlashbackLights.tsx`, `lightModes.ts`):** Owned by `rewind-and-debrief/11.1` (merged in Wave A); untouched by art tasks.
- **J-5 (`src/world/flashback/flashbackBlocks.ts`) & OQ-4:** Landed in commit `24be1a6` (`rewind-and-debrief/2.2: place 23:15 heavy rain inside north window slot (J-5)`). `FLASHBACK_WINDOW` places the 160 heavy rain streaks at `rainZ = minZ + 0.03` inside `rainSlotMinZ = minZ + 0.024` to `rainSlotMaxZ = minZ + 0.032` (`z` spread `0.004`), visibly falling behind `art-window-glass` (`minZ + 0.034`, `renderOrder={2}`) in `S-08` and `S-13`. **`R4.4` PASS**.
- **J-6 (`CameraRig.tsx`, `cameraRigMath.ts`):** Settled on `cameraRigMath.ts` in `rewind-and-debrief/11.2`; untouched by art tasks.
- **J-7 (`Laptop.tsx`, `Thread2.tsx`, `Cabinet.tsx`):** Owner turn `"turn given to case-01-environment-art/6"` granted before wiring `ExpertPhotoArt`, `OfficerPhotoArt`, and `FamilyPhotoArt`.
- **J-9 (`tests/e2e/helpers/journey.ts`):** Imported read-only by art journeys; `waitForCameraStill` RAF timeout raised from `8000` to `15_000` for CI software WebGL margin.
- **J-10 (`hitAreas.ts`, `ImageMagnifier.tsx`):** Untouched (`EXPERT_AREAS` and `OFFICER_AREAS` unchanged).
- **J-11 & R9.2 (HUD, Menu, Pause_Menu & Overlay Polish):**
  - `src/ui/hud/**`, `src/ui/screens/**`, and `src/ui/pause/**` untouched (`R9.1`).
  - `S-01`, `S-17`, and `S-18` inspected at `1280×720` and `1920×1080`: **`0` HUD or Start-menu overlap, clipping, or off-screen bugs**.
  - During Wave B multi-app device QA (`@qa-reviewer`), switching from scrolled Laptop Browser Tab 1 to Tab 2 carried `#laptop-panel` `scrollTop` over; fixed in `Laptop.tsx` (`panelRef.current.scrollTop = 0` on `tab` change + `tabIndex={0}` keyboard scroll support) alongside compact `.image-magnifier` toolbar/hint row alignment in `devices.css` so `720p` pre-scroll visibility shows ~88% of `ExpertPhotoArt` and ~70% of `OfficerPhotoArt` while keeping all `Evidence_Text >= 16px` and `>= 4.5:1` contrast (`readability.spec.ts` 100% green).
- **R8.7 (DOM Evidence_Text Stillness Under Beat 3 Shake & Reduce Effects):**
  - Verified in `S-11` (`reduceEffects: true`) that `0` Art_Pass meshes move and `FlashbackArtProps` contains `0` `useFrame` callbacks, and verified via `tests/e2e/rewind-and-debrief/reduce-effects.spec.ts` (`14.3`) and `tests/e2e/readability.spec.ts` that Beat 3 shake moves only the WebGL canvas while all DOM `Evidence_Text` bounding boxes remain completely stationary.

### 7.2 `CREDITS.md` Verification (`R10.4`, `J-8`, Commit `89f215b`)

Command executed on the Wave B QA head (`git grep -n -F -e <name> -- src/world/assets/CREDITS.md`):

```text
lightPools.ts                => src/world/assets/CREDITS.md:13
laptopScreens.ts             => src/world/assets/CREDITS.md:14
LaptopScreenFace.tsx         => src/world/assets/CREDITS.md:14
RoomArchitectureArt.tsx      => src/world/assets/CREDITS.md:15
PresentArtProps.tsx          => src/world/assets/CREDITS.md:15
FlashbackArtProps.tsx        => src/world/assets/CREDITS.md:15
cues.ts                      => src/world/assets/CREDITS.md:16
webAudioPort.ts              => src/world/assets/CREDITS.md:16
ExpertPhotoArt.tsx           => src/world/assets/CREDITS.md:17
OfficerPhotoArt.tsx          => src/world/assets/CREDITS.md:17
FamilyPhotoArt.tsx           => src/world/assets/CREDITS.md:17
expert-quang.webp            => src/world/assets/CREDITS.md:17
officer-hung.webp            => src/world/assets/CREDITS.md:17
family-lan-minh.webp         => src/world/assets/CREDITS.md:17
PlusJakartaSans-Variable.ttf => src/world/assets/CREDITS.md:23
```

Result: **15/15 files matched (`0` missing credit entries, `0` findings)**.

---

## 8. Requirement -> Design -> Commit -> Verification Trace

| Requirement | Design Row | Delivering Commit(s) | Shot / Journey Evidence | Result |
|---|---|---|---|---|
| `R1.1–R1.6` | Overview, `J-1..J-5` | `0a7e5a5`, `30a568f`, `8f91836` | `lightPools.test.ts`, `laptopScreens.test.ts`, `0 useFrame` audit | **PASS** |
| `R2.1–R2.4` | `A-2` | `30a568f`, `5ed29d0` | `S-06`, `S-07` (`1.930:1` @ `720p`, `1.583:1` @ `1080p`, `2.282:1` D3D11) | **PASS** |
| `R3.1–R3.5` | `A-1`, `A-3`, `A-4` | `30a568f`, `f67dddd` | `S-01` (`5.76×` / `7.19×` p95 margin), `S-02`, `S-03`, `S-06`, `m1-path.spec.ts` | **PASS** |
| `R4.1–R4.5` | `A-8`, `A-9`, `J-5` | `8f91836`, `24be1a6` | `S-08`, `S-09`, `S-12`, `S-13` | **PASS** |
| `R5.1–R5.7` | `A-5`, `A-6`, `A-7`, `A-8`, `J-3`, `DD-2` | `0a7e5a5`, `8f91836`, `f230b6d` | `S-01`, `S-04`, `S-05`, `S-08..S-11`, `S-19` | **PASS** |
| `R6.1–R6.7` | `A-11..A-13`, `DD-4`, `J-7` | `c98f230`, `303d97f` | `S-14`, `S-15`, `S-16`, `magnifierPhotos.test.tsx`, `magnifier-hits.spec.ts` | **PASS** |
| `R7.1–R7.4` | `J-7`, `J-11` | `303d97f`, `47f42c1` | `tests/e2e/readability.spec.ts`, `tests/e2e/focus-safety.spec.ts` | **PASS** |
| `R8.1–R8.7` | Architecture | `8f91836`, `f230b6d`, `f481ca9` | `S-11`, `tests/e2e/rewind-and-debrief/reduce-effects.spec.ts`, full E2E suite | **PASS** |
| `R9.1–R9.2` | `J-11` | `90ec663`, `47f42c1` | `S-01`, `S-17`, `S-18` (`0` HUD/menu bugs) | **PASS** |
| `R10.1–R10.4` | `J-8`, `DD-4`, `DD-6` | `89f215b` | `CREDITS.md` `git grep -n -F` (15/15 hits), same-origin network check | **PASS** |
| `R11.1–R11.5` | Measurement, Keep/Drop | `90ec663`, `47f42c1` | `capture.spec.ts` (`50` artifacts), `perf.spec.ts` D3D11 table, `dist/assets` table | **PASS** |

---

## 9. Criteria Awaiting a Human Look on a Real Device

Captured Same_Angle_Pairs (`../kiroween-art-captures/47f42c1/`) and QA walkthroughs (`@qa-reviewer` Phase B) verified all automated and visual invariants; final human sign-off at a physical desktop monitor covers:

- [x] **R2.1** (`S-06`): Window, Desk, side shelf, and `OBJ_06` wall board stand out cleanly from the north/west plaster walls at both `1280×720` and `1920×1080`.
- [x] **R2.4** (`S-06`, `S-07`): Reads as a lived-in Vietnamese family home (*gạch bông* tiles, warm portrait, tea cup, folded cloth, tied papers) rather than an abandoned house.
- [x] **R3.1** (`S-01`): Torn passbook halves and white paper core draw the eye first from the doorway (`p95` luminance `5.76×–7.19×` higher than the frozen laptop screen).
- [x] **R3.3** (`S-01`, `S-03`): Toppled chair, Desk legs, and wastebasket sit firmly on the tile floor with crisp contact cores.
- [x] **R3.4** (`S-06`): Rain streaks read behind condensation-streaked window glass with mullions, iron bars, and curtains in front.
- [x] **R4.1** (`S-08`): Seat_View immediately reads as the same room searched at 23:40.
- [x] **R4.3** (`S-08`, `S-09`): Room materials read warm and dim in Beat 1, then cold crimson from Beat 3 `frozen`.
- [x] **R5.1 & R5.2** (`S-04`, `S-08`, `S-09`): Screen_Graphics read as "rising profit" (`greenProfit`) turning into "account frozen" (`redFrozen` / `redText`) without letters or digits.
- [x] **R5.4** (`S-01`, `S-05`): Face-down phone lit edge is visible from spawn and phone silhouette is clear at `OBJ_05`.
- [x] **R5.5 & R5.6** (`S-10`, `S-11`): Whole `Phone_Cluster` vibrates as one unit on message arrival (`J-3`) while its `Contact_Shadow` stays still, and remains completely motionless with Reduce effects on.
- [x] **R6.1 & R6.6** (`S-14`, `S-15`, `S-16`): All five Magnifier_Photo signs and the mother-and-son Cabinet portrait are immediately recognisable at both viewports.
