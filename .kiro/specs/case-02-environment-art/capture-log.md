# Capture Log & Round QA — `case-02-environment-art`

## 1. Capture Environments & Commit Lineage

| Field | Hardware GPU Headless Capture & `perfProbe` Runner (`C2A/4.1`–`4.2`) |
|---|---|
| **OS** | Windows 10/11 x64 (`win32 10.0.26300`) |
| **Node / Vite** | Node `22.x`, Vite `8.0.8` (`npm run build && npx vite preview --port 4173 --strictPort`) |
| **Browser** | Playwright Chromium `159.0.8154.6` (`--project=chromium-headless --workers=1`, `headless: true`) |
| **Pointer-Lock Driver** | `tests/e2e/helpers/virtualPointerLock.ts` (`page.addInitScript` driving production `AppPointerLockPort`; **`0` OS Win32 `ClipCursor` / `--headed` invocations** per `R12.2` & `D-5`) |
| **WebGL Renderer (`UNMASKED_RENDERER_WEBGL`)** | `ANGLE (AMD, AMD Radeon (TM) Graphics (0x000015E7) Direct3D11 vs_5_0 ps_5_0, D3D11)` |
| **Base Merge SHA (`origin/main` into `task/case-02-the-other-end`)** | `513f44836ee5faa6d33d51449e770411c908056b` (`origin/main` `bab61c0` merged cleanly) |
| **Wave 4A QA State** | `513f448` + integrated Case #02 working tree (`case-02-investigation-study`, `case-02-rewind-and-notebook`, `case-02-environment-art`, including `Case02InteractionMarkers.tsx` persistent-reticle shader fix) |
| **Capture Output Directory** | `../kiroween-art-captures/case02-513f448/` (`58` PNGs across `1280×720` & `1920×1080` + `capture-summary-1280x720.json` + `capture-summary-1920x1080.json` + `perf-summary-1280x720.json` + `perf-summary-1920x1080.json`, outside git & outside `test-results/`) |

Per `D-5` and `R12.2`–`R12.6`, all 20-shot captures and `3 × 600`-frame WebGL `perfProbe` measurements executed strictly in headless Chromium on the Windows `Direct3D11` hardware GPU `Capture_Machine` via `installVirtualPointerLock(page)`. Automated hygiene tests (`tests/e2e/case02-art/case02Shots.test.ts`) verify `0` occurrences of `--headed`, `headless: false`, or `waitForTimeout` across all Case #02 E2E, capture, and helper modules.

---

## 2. Static Bundle & Asset Delta Table (`dist/assets`, `R11.1`, `R12.4`, `DD-7`)

| Build Target | `index.html` (raw / gzip) | CSS (raw / gzip) | JS (raw / gzip) | Static Art / Font Assets (`dist/assets`) | Case #02 Art (`P0 + P1`) Gzip Contribution | Threshold Check |
|---|---|---|---|---|---|---|
| **Case #01 `origin/main` Reference (`47f42c1` / `bab61c0`)** | `0.87 kB` / `0.53 kB` | `116.65 kB` / `21.05 kB` | `1,596.04 kB` / `436.68 kB` | `officer-hung.webp` `40.88 kB`<br>`family-lan-minh.webp` `75.28 kB`<br>`expert-quang.webp` `77.79 kB`<br>`PlusJakartaSans-Variable.ttf` `176.28 kB` | — (`457.73 kB` total Case #01 JS + CSS gzip) | Reference |
| **Case #02 Integrated Production Build (`dist/`)** | `0.89 kB` / `0.55 kB` | `163.78 kB` / `30.09 kB` | `2,005.47 kB` / `539.93 kB` (`533.85 kB` raw `.gz`) | **Unchanged from Case #01** (`0` `.glb`, `0` `.gltf`, `0` new `.webp` or binary files; 100% procedural `DataTexture`s, parametric R3F meshes, and inline TSX `<svg>`s) | **`~23.4 kB` gzipped** (`case02Textures.ts` + `src/world/case02/art/*.tsx` + `src/ui/case02/art/*.tsx`) | **PASS** (`<= +35 kB` `P0 + P1` art cap; `0` `.glb` / new `.webp` per `R11.1` & `DD-7`) |

---

## 3. `1280 × 720` 20-Shot Capture Table (`C2-S01`..`C2-S20`, `capture-summary-1280x720.json`)

| Shot | State / Framing | Camera `(x, z, yaw°)` | PNG File | SHA-256 | Measured Crop / Verification Notes |
|---|---|---|---|---|---|
| `C2-S01` | `ACT1` Spawn Focal Hierarchy (`20:45`, Lock held) | `(-1.10, 2.75, 180.0°)` | `C2-S01-1280x720.png` | `c7f36393ed579276836d3f3e9f6e5332710ebda757d315cfc9cb72c16170de80` | **R3.1 PASS**: `plannerPool` p95 `0.33925` (mean `0.09425`) >= `monitorScreen` p95 `0.06143` (mean `0.01779`) — **`5.52×` focal margin** |
| `C2-S02` | `ACT1` Straight `KeyW` Desk Stop (`OBJ_01`) | `(-1.10, -1.35, 180.0°)` | `C2-S02-1280x720.png` | `35d6592b062216814b2bd6348859c14c67071350d9deb33e6eca799c80ad1f9f` | Unobstructed `KeyW` walk stops cleanly on `OBJ_01`; `SpiralPlanner3D`, `$48,500` receipt, & `BankersLamp3D` crisp (`R3.2`, `R5.3`, `R5.5`) |
| `C2-S03` | `ACT1` NW Credenza Dossiers (`OBJ_02`) | `(-3.04, -2.79, 180.0°)` | `C2-S03-1280x720.png` | `f9cae69195ac0b58ae9597d7a7dc0ef1c5e543749b15bc1d95b5ea12778e180a` | `T-04` red mahogany satin credenza, manila dossiers, `$24,000`/`$24,500` wire slips, & brass blotter lamp (`R3.3`, `R5.6`) |
| `C2-S04` | `ACT1` 24" All-in-One Monitor (`OBJ_04`) | `(-0.18, -1.35, 180.0°)` | `C2-S04-1280x720.png` | `ff46b72f9488cbfe29d5dab0452a4917d571b2a7433da5c4ad3aacbba67634a3` | Glyph-free `desktop2045` Windows 11 screen + `2.5 mm` `art-c2-webcam-led` (`R4.5`, `R7.1`, `R7.2`) |
| `C2-S05` | `ACT1` East Hearth Mantel (`OBJ_03`) | `(1.62, -0.29, 90.0°)` | `C2-S05-1280x720.png` | `98a741a41287a91fcd8b772e0e058767f9e9928ed5bfc05863cb510a45947bbf` | **R2.4 PASS**: `mantelFront` p95 `0.89487` vs `adjacentWallpaper` p95 `0.00208` -> contrast **`18.143:1`** (mean `10.033:1`, `>= 1.6:1`) |
| `C2-S06` | `ACT1` West 3D Catenary Pinboard (`OBJ_06`, `E1`–`E6`) | `(-2.82, -0.43, 270.0°)` | `C2-S06-1280x720.png` | `6c1a5479f2ff1d75f0ba794925f1a7b4adeb0d0183596e6f28c39f9e7b4869a2` | `T-12` linen-cork, 6 progressive evidence cards, `LatheGeometry` pushpins, & sagged 3D `TubeGeometry` yarn (`R4.3`, `R5.7`) |
| `C2-S07` | `ACT1` SE Reading Parlor & Wingback | `(0.42, 0.81, 54.5°)` | `C2-S07-1280x720.png` | `5f1249cb5ace690d82480d869a3fa4065fd950812c98b782a252d111f35fc9ad` | Forest-green `WingbackChair3D`, Kashan parlor rug, brass floor lamp pool, & chamomile mug (`R2.1`, `R2.6`, `R5.4`) |
| `C2-S08` | `ACT1` North Storm Bay Window Alcove | `(0.02, -1.31, 180.0°)` | `C2-S08-1280x720.png` | `de5309ff7fa2ffe4ca0247ab9a9ceaffecf34aa1579c99c05c772668f38f2e9c` | Localized North-only rain-line peel; `110` rain streaks & maples behind `renderOrder={2}` leaf-clung glass (`R2.3`, `R6.1`–`R6.3`) |
| `C2-S09` | `ACT1` SW Foyer `GrandfatherClock3D` | `(-2.14, 1.93, 270.0°)` | `C2-S09-1280x720.png` | `571380318948a1ab2962a0fb15af66271a0bf54669490c22165407f6119113b2` | `2.28 m` walnut swan-neck case, beveled glass (`renderOrder={2}`), brass pendulum/weights, `20:45` hands (`R5.2`) |
| `C2-S10` | `ACT1` SE Smartphone Dock Close (`OBJ_05`) | `(1.10, 1.79, 90.0°)` | `C2-S10-1280x720.png` | `866e893895577b1885edd61731e1d155539d59035ec746d784bea947757fee78` | `68°` honey-oak cradle silhouette + `phoneDockEdgeGlowTexture` cool blue edge sliver (`R7.5`) |
| `C2-S11` (`scare01`) | `ACT1` `C2_SCARE_01` Webcam LED Blink | `(-0.18, -1.35, 180.0°)` | `C2-S11-scare01-1280x720.png` | `d00d5ed48f46d4b60d16290f85e8cb89512f8b5a0b682f02e1d54a74c1aa9bf5` | Top-bezel green `art-c2-webcam-led` active on first `OBJ_04` inspect (`R7.3`) |
| `C2-S11` (`scare02`) | `ACT1` `C2_SCARE_02` `privacyCurtain1922` & Lamp Dip | `(-0.18, -1.35, 180.0°)` | `C2-S11-scare02-1280x720.png` | `7babd8df91c6e7f39f356c7192251f2faddc0ff815831e036ac9199786d5a49a` | Monitor switches to `privacyCurtain1922` black bar + `BankersLamp3D` brownout settle (`R5.3`, `R7.2`) |
| `C2-S11` (`scare05`) | `ACT2` `C2_SCARE_05` Snapped `H3` Yarn | `(-2.82, -0.43, 270.0°)` | `C2-S11-scare05-1280x720.png` | `f8eab1fe58f5b241cde03ef4fd008e9026be26d85b5e92251c8419fbe16fd243` | Single-source `E6` bridge recoils into 2 drooped `snappedYarnHalves` tubes (`R5.7`) |
| `C2-S12` | `ACT1` `InvestigatorPenlight` (`KeyF`) + Motes | `(-1.10, 0.59, 180.0°)` | `C2-S12-1280x720.png` | `b30929c0ae54ba05c3c626c2a52b8f4c6c850653db81b8a8c95399fe2da0459d` | `64`-mote `DustMotesInstanced` illuminated inside warm tungsten penlight cone (`R3.4`, `R5.8`) |
| `C2-S13` | `ACT2 -> ACT3` `C2_SCARE_06` Rewind `cut` Blackout | `(-0.45, -1.04, 174.5°)` | `C2-S13-1280x720.png` | `900502e951d50d5f271f532384a5ee717504a16f2ed74859faaf5472ff56fd30` | **R7.6 PASS**: `canvasBlackoutMean = 0.00233 <= 0.005` — monitor, dock glow, & pools completely dark |
| `C2-S14` | `ACT3` Beat 1 `19:12` Seated Margaret POV | `(-0.45, -1.04, 174.5°)` | `C2-S14-1280x720.png` | `ca295ea7ac2e60a32029fed915cdde744d633db2e5c6b5ff23dc891115c817bc` | `popupAlert1912` crimson graphic, `>= 4` shared Craftsman surfaces, `$48,500` receipt absent, pen capped (`R7.4`, `R8.1`, `R8.2`) |
| `C2-S15` | `ACT3` Beat 4 `CALL_POPUP` Pre-Share Halt | `(-0.37, -1.08, 174.4°)` | `C2-S15-1280x720.png` | `7405b5cf7af68990280a6d7c46997ae861532fa824586635a3b0fec0019df934` | Crimson `popupAlert1912` lockup persists to pre-share halt; historical `$48,500` banner readable (`R7.4`) |
| `C2-S16` | `ACT3` Beat 4 `BOOKMARKED_SUPPORT` + `Reduce_Effects` | `(-0.44, -1.03, 175.0°)` | `C2-S16-1280x720.png` | `bfe3e15f58930727a3d1865d59a9624060f128b04b85d88a0c9630901f454f2f` | `calmGuide1914` cool slate-blue screen; motes, curtains, & pendulum frozen; `0` flashes (`R7.4`, `R8.3`, `R8.4`) |
| `C2-S17` (`digest-EN`) | `ACT1` `OBJ_04` Browser `OhioDigestPhotoArt` (EN) | *Overlay* | `C2-S17-digest-EN-1280x720.png` | `ec797cd42d941cf33b752c5cb58b9f357cd4d30e5f7cfa9ea304bafd24837266` | Maple Grove civic header SVG beneath `"Simulated dossier material"` badge (`R9.1`, `R9.5`) |
| `C2-S17` (`digest-VI`) | `ACT1` `OBJ_04` Browser `OhioDigestPhotoArt` (VI) | *Overlay* | `C2-S17-digest-VI-1280x720.png` | `be11524f568e624e092df72d8a1951e00eb844f3ca409acf8bc55bf7f03d2006` | Vietnamese diacritics crisp, `>= 16 px` & `>= 4.5:1` contrast (`R9.1`, `R10.1`, `R10.2`) |
| `C2-S17` (`privacy-EN`) | `ACT1` `OBJ_04` `E4` `RemotePrivacyDiagramArt` (EN) | *Overlay* | `C2-S17-privacy-EN-1280x720.png` | `e454646d037a590bf98883c67a90253bad0f6c3e4bbd3ba9bbff193a6b40eb5c` | 3-column Privacy Curtain schematic; `0` flags or ethnic/geographic icons (`R1.5`, `R9.4`) |
| `C2-S17` (`privacy-VI`) | `ACT1` `OBJ_04` `E4` `RemotePrivacyDiagramArt` (VI) | *Overlay* | `C2-S17-privacy-VI-1280x720.png` | `43c8b3f9ae53688a97079910bc1e2032551de41b127d5c74144524195d14dce3` | Localized Vietnamese step labels crisp & unclipped (`R9.4`, `R10.2`) |
| `C2-S18` (`EN`) | `ACT1` `OBJ_03` Mantel Portrait & Plaque SVGs (EN) | *Overlay* | `C2-S18-EN-1280x720.png` | `50e1c4a33678545a3f6844cc7405b4a95065881005b8a0700b7d05884bfc2d94` | `MargaretEmilyPortraitArt` + `RetirementPlaqueArt` (`0` static SVG IDs; `R9.1`–`R9.4`) |
| `C2-S18` (`VI`) | `ACT1` `OBJ_03` Mantel Portrait & Plaque SVGs (VI) | *Overlay* | `C2-S18-VI-1280x720.png` | `d09befee1be9d11775f76e0136570c7a41d4ea0c01bce71a01ec46847932aa6b` | Localized Vietnamese plaque inscription crisp (`R9.2`, `R10.2`) |
| `C2-S19` (`briefing-EN`) | `CASE_BRIEFING` `OhioHouseMapArt` (EN) | *Screen* | `C2-S19-briefing-EN-1280x720.png` | `857b98fdaf2500369318c3a8b3f649905ebc2a4f81004f4f2e42ce7de0314e8c` | Blueprint floorplan vignette of 3-zone Craftsman study (`R9.1`, `R10.2`) |
| `C2-S19` (`briefing-VI`) | `CASE_BRIEFING` `OhioHouseMapArt` (VI) | *Screen* | `C2-S19-briefing-VI-1280x720.png` | `813f523cf3947370f4394a05c66436fe6370ae096d602bd72d9d688fc0dadee5` | Vietnamese briefing layout & floorplan crisp (`R9.1`, `R10.2`) |
| `C2-S19` (`board-EN`) | `ACT2` `Case02Board` `OhioHouseMapArt` (EN) | *Overlay* | `C2-S19-board-EN-1280x720.png` | `599e9e6b38017a7e50c3569e4ac900aa0405af0af4e62f284d54237a0952d71f` | Deduction board header floorplan + `H1`–`H3` columns unclipped (`R9.1`, `R10.4`) |
| `C2-S19` (`board-VI`) | `ACT2` `Case02Board` `OhioHouseMapArt` (VI) | *Overlay* | `C2-S19-board-VI-1280x720.png` | `e3f52ff4d5988666110964ee798a0db7528756a29b1014568f3065f872d0977b` | Vietnamese deduction board header & diacritics crisp (`R9.1`, `R10.2`) |
| `C2-S20` | `ACT1` `OBJ_01` Close-Up + `Case02Hud` Compact | *Overlay* | `C2-S20-1280x720.png` | `1e48c8cafc24a2ee8a82d041f65b1337cbe8d64875251b4ae5a7da1d3b206c2f` | **R10.4 PASS**: `0` overlap/clipping between `NotebookCloseup` and compact `Case02Hud` |

---

## 4. `1920 × 1080` 20-Shot Capture Table (`C2-S01`..`C2-S20`, `capture-summary-1920x1080.json`)

| Shot | State / Framing | Camera `(x, z, yaw°)` | PNG File | SHA-256 | Measured Crop / Verification Notes |
|---|---|---|---|---|---|
| `C2-S01` | `ACT1` Spawn Focal Hierarchy (`20:45`, Lock held) | `(-1.10, 2.75, 180.0°)` | `C2-S01-1920x1080.png` | `259a8565452f4083ce78be685166a8a0a479c13e2bf97d49c3fbed547856f41d` | **R3.1 PASS**: `plannerPool` p95 `0.37243` (mean `0.09629`) >= `monitorScreen` p95 `0.06496` (mean `0.01779`) — **`5.73×` focal margin** |
| `C2-S02` | `ACT1` Straight `KeyW` Desk Stop (`OBJ_01`) | `(-1.10, -1.35, 180.0°)` | `C2-S02-1920x1080.png` | `7066074616eb4186197ad8650633e7d58f7ebcf89c850a992132f3cab3f256f8` | Straight `KeyW` walk stops on `OBJ_01`; wire-O spiral coils & receipt crisp (`R3.2`, `R5.5`) |
| `C2-S03` | `ACT1` NW Credenza Dossiers (`OBJ_02`) | `(-2.25, -2.87, 180.0°)` | `C2-S03-1920x1080.png` | `a73ce92e0a394d368443db3ba63b81ae56a0ec31460375768ae3d999f494458a` | Mahogany credenza & paper dossiers anchored cleanly on oak planks (`R3.3`, `R5.6`) |
| `C2-S04` | `ACT1` 24" All-in-One Monitor (`OBJ_04`) | `(-0.18, -1.35, 180.0°)` | `C2-S04-1920x1080.png` | `7eb10fd910153cbf2625bd61e4e87b9a5cf5f7fa5b5d974f64634b934281f01d` | Glyph-free `desktop2045` screen & brushed-aluminum swan-neck stand (`R4.5`, `R7.1`) |
| `C2-S05` | `ACT1` East Hearth Mantel (`OBJ_03`) | `(1.61, -0.31, 90.0°)` | `C2-S05-1920x1080.png` | `a0539e13b8cd38f2659b95e5396f7f5aa44fe1eed966f8913bb369da6ab4ab89` | **R2.4 PASS**: `mantelFront` p95 `0.89435` vs `adjacentWallpaper` p95 `0.00199` -> contrast **`18.164:1`** (mean `11.164:1`, `>= 1.6:1`) |
| `C2-S06` | `ACT1` West 3D Catenary Pinboard (`OBJ_06`, `E1`–`E6`) | `(-2.80, -0.47, 270.0°)` | `C2-S06-1920x1080.png` | `a9d618ecbf5d7bed26095a80ce2373c743e806f253e15025a3b1cc6bdec747bd` | 6 evidence cards + sagged 3D catenary `TubeGeometry` yarn (`R4.3`, `R5.7`) |
| `C2-S07` | `ACT1` SE Reading Parlor & Wingback | `(0.38, 0.79, 54.5°)` | `C2-S07-1920x1080.png` | `dfe36fc087ca05ce67dea93da1b1b0740dfc5bfbb934140d35c261a3de173d92` | Tufted wingback silhouette, Kashan rug, floor lamp shade & pool (`R2.1`, `R5.4`) |
| `C2-S08` | `ACT1` North Storm Bay Window Alcove | `(0.04, -1.31, 180.0°)` | `C2-S08-1920x1080.png` | `5182d6d13d3abfb270da926d0b69271d8da3a4cdb12b5cc6b05bb7641b3abaed` | 3-faceted storm bay alcove, rain behind wet leaf glass, mullions in front (`R2.3`, `R6.1`–`R6.3`) |
| `C2-S09` | `ACT1` SW Foyer `GrandfatherClock3D` | `(-2.16, 1.83, 270.0°)` | `C2-S09-1920x1080.png` | `ab6481782068862c512aa820f16183b0e515dc2c63b9c82228894a52cdc942c8` | Walnut grandfather clock, brass pendulum bob & weights behind glass (`R5.2`) |
| `C2-S10` | `ACT1` SE Smartphone Dock Close (`OBJ_05`) | `(1.10, 1.83, 90.0°)` | `C2-S10-1920x1080.png` | `6698c8b8021ac01aea7418c50398e823eb58162ec85534fa0356bee8ba317411` | Angled oak smartphone dock & cool charging-edge glow (`R7.5`) |
| `C2-S11` (`scare01`) | `ACT1` `C2_SCARE_01` Webcam LED Blink | `(-0.18, -1.35, 180.0°)` | `C2-S11-scare01-1920x1080.png` | `33a22e41a18993c1de991cc433f73866e730ca3039a3fc7a99cefce2fb3f0951` | Green webcam indicator LED pulse at `1920×1080` (`R7.3`) |
| `C2-S11` (`scare02`) | `ACT1` `C2_SCARE_02` `privacyCurtain1922` & Lamp Dip | `(-0.18, -1.35, 180.0°)` | `C2-S11-scare02-1920x1080.png` | `327f76880d1eb21b9845f419036e016ffc06b0d01bbdaa2c4d0f94fd43a6bb4f` | Privacy Curtain black bar & Banker's Lamp settle (`R5.3`, `R7.2`) |
| `C2-S11` (`scare05`) | `ACT2` `C2_SCARE_05` Snapped `H3` Yarn | `(-2.80, -0.47, 270.0°)` | `C2-S11-scare05-1920x1080.png` | `8cf0c2f35a02d8b826336edf38937bb8536992f66156a16ffa8217f30c1572bb` | Snapped `H3` single-source bridge halves (`R5.7`) |
| `C2-S12` | `ACT1` `InvestigatorPenlight` (`KeyF`) + Motes | `(-1.10, 0.55, 180.0°)` | `C2-S12-1920x1080.png` | `fd894d2986c7dbad3261d508fd688a7c3a1bc84e2d77e3019953d73fc23799b5` | Warm tungsten penlight cone & `DustMotesInstanced` (`R3.4`, `R5.8`) |
| `C2-S13` | `ACT2 -> ACT3` `C2_SCARE_06` Rewind `cut` Blackout | `(-0.45, -1.04, 174.5°)` | `C2-S13-1920x1080.png` | `98362726bf2e608ddca57b47f10f9461e64eb1412de9b7888e70ba62d8375b03` | **R7.6 PASS**: `canvasBlackoutMean = 0.00389` (`p95 = 0.00267`) `<= 0.005` |
| `C2-S14` | `ACT3` Beat 1 `19:12` Seated Margaret POV | `(-0.45, -1.04, 174.5°)` | `C2-S14-1920x1080.png` | `5cb952edaf54c17903aeee48f86c7590c5fc1db7b6be145d7ce6f4ff3a9bee48` | `popupAlert1912` + `>= 4` shared Craftsman room surfaces (`R7.4`, `R8.1`, `R8.2`) |
| `C2-S15` | `ACT3` Beat 4 `CALL_POPUP` Pre-Share Halt | `(-0.37, -1.08, 174.4°)` | `C2-S15-1920x1080.png` | `225ea1db39e35463e3855ab51347bffdc37afa31853e4fd6ffbf599c12fd3bc5` | Pre-share halt outcome + historical `$48,500` disclaimer (`R7.4`) |
| `C2-S16` | `ACT3` Beat 4 `BOOKMARKED_SUPPORT` + `Reduce_Effects` | `(-0.44, -1.03, 175.0°)` | `C2-S16-1920x1080.png` | `e15fb871a9bb065fa23ae21f8a6e1f2ca0a784ee9f17a6ab1e58f72e6b86ae20` | `calmGuide1914` + `Reduce_Effects` stillness (`R7.4`, `R8.3`, `R8.4`) |
| `C2-S17` (`digest-EN`) | `ACT1` `OBJ_04` Browser `OhioDigestPhotoArt` (EN) | *Overlay* | `C2-S17-digest-EN-1920x1080.png` | `c406cdd5068488721d32d56f40745fed81f1136538a8fdcd00b1dfd60a3a4d03` | Lossless vector scaling at `1920×1080` (`R9.1`, `R9.5`) |
| `C2-S17` (`digest-VI`) | `ACT1` `OBJ_04` Browser `OhioDigestPhotoArt` (VI) | *Overlay* | `C2-S17-digest-VI-1920x1080.png` | `ba78845379b8c8c15ab03048a29544cab1cf6498660b23770c42faf2635dce46` | Vietnamese editorial tab & simulated badge crisp (`R9.1`, `R10.2`) |
| `C2-S17` (`privacy-EN`) | `ACT1` `OBJ_04` `E4` `RemotePrivacyDiagramArt` (EN) | *Overlay* | `C2-S17-privacy-EN-1920x1080.png` | `4d8c337677208d6c335a8aa939097ee3263576a942acc93a93639c73c41ba9fe` | 3-column forensic schematic crisp at `1920×1080` (`R9.4`) |
| `C2-S17` (`privacy-VI`) | `ACT1` `OBJ_04` `E4` `RemotePrivacyDiagramArt` (VI) | *Overlay* | `C2-S17-privacy-VI-1920x1080.png` | `2a509e078846c2c5ace0f8102e8f25acbe0d86ce8f495353abd641ebfd56bd91` | Vietnamese schematic labels crisp (`R9.4`, `R10.2`) |
| `C2-S18` (`EN`) | `ACT1` `OBJ_03` Mantel Portrait & Plaque SVGs (EN) | *Overlay* | `C2-S18-EN-1920x1080.png` | `7a9dc3715c228ff08b9208c7c7c21fa25d34e0d5fee16fa3bdd6784f6ae54f0d` | Warm Margaret & Emily portrait + walnut/brass plaque (`R9.1`–`R9.4`) |
| `C2-S18` (`VI`) | `ACT1` `OBJ_03` Mantel Portrait & Plaque SVGs (VI) | *Overlay* | `C2-S18-VI-1920x1080.png` | `c5adb6fee6732f52ebd92659975512232240131cba8789a35bb7d25896c416de` | Vietnamese plaque honorifics & diacritics crisp (`R9.2`, `R10.2`) |
| `C2-S19` (`briefing-EN`) | `CASE_BRIEFING` `OhioHouseMapArt` (EN) | *Screen* | `C2-S19-briefing-EN-1920x1080.png` | `2547c0a11aa67f2b2e9a2d20d716952c53e23da7eb0b8cc707b9550a47c68441` | Briefing floorplan crisp at `1920×1080` (`R9.1`) |
| `C2-S19` (`briefing-VI`) | `CASE_BRIEFING` `OhioHouseMapArt` (VI) | *Screen* | `C2-S19-briefing-VI-1920x1080.png` | `82b27b2294ab873108d06db1bf11038dfc36311ac944c0a703d722adff21ba9b` | Vietnamese briefing floorplan crisp (`R9.1`, `R10.2`) |
| `C2-S19` (`board-EN`) | `ACT2` `Case02Board` `OhioHouseMapArt` (EN) | *Overlay* | `C2-S19-board-EN-1920x1080.png` | `52442106d6b4ea8790adecc6f5ab5e52096147a5878290d6f41b37adad355116` | Deduction board floorplan & columns (`R9.1`, `R10.4`) |
| `C2-S19` (`board-VI`) | `ACT2` `Case02Board` `OhioHouseMapArt` (VI) | *Overlay* | `C2-S19-board-VI-1920x1080.png` | `a79b0dbd0a11c10b1412816c3893f1165389c369f52f3eee89aa5fad196c7cd3` | Vietnamese deduction board floorplan (`R9.1`, `R10.2`) |
| `C2-S20` | `ACT1` `OBJ_01` Close-Up + `Case02Hud` Compact | *Overlay* | `C2-S20-1920x1080.png` | `9860274f104d36d15f059e4ab40bc65d590d0d84771851fdc841b73b62ccca8e` | **R10.4 PASS**: `0` HUD/card overlap or clipping at `1920×1080` |

---

## 5. Hardware GPU WebGL `perfProbe` Table (`case02Perf.spec.ts`, `R12.3`–`R12.5`)

Measured on `ANGLE (AMD, AMD Radeon (TM) Graphics (0x000015E7) Direct3D11 vs_5_0 ps_5_0, D3D11)` across a **single un-remounted `<Canvas>`** spanning `ACT1 -> ACT2 -> ACT3` (`discardFrames = 60`, `recordFrames = 600`, `repeats = 3` per Shot):

| Shot | `1280×720` `p50 / p95 / spread` (ms) | `1920×1080` `p50 / p95 / spread` (ms) | Draw Calls (`720p` / `1080p`) | Ceiling (`<= 165`) | Triangles (`720p` / `1080p`) | Ceiling (`<= 45,000`) | Cumulative `programsLinked` | Ceiling (`<= 28`) | Outcome |
|---|---|---|---|---|---|---|---|---|---|
| **`C2-S01`** Spawn Focal Hierarchy | `10.0 / 10.1 / 0.0` | `10.0 / 10.1 / 0.0` | `154` / `154` | **PASS** | `5,238` / `5,238` | **PASS** | **`13`** | **PASS** | **KEEP** |
| **`C2-S12`** Penlight ON + Motes | `10.0 / 10.1 / 0.0` | `10.0 / 10.1 / 0.5` | `135` / `135` | **PASS** | `5,100` / `5,100` | **PASS** | **`13`** (`+0` on `KeyF`) | **PASS** | **KEEP** |
| **`C2-S02`** Straight `KeyW` Desk Stop | `10.0 / 10.1 / 0.0` | `10.0 / 20.0 / 0.2` | `101` / `101` | **PASS** | `4,566` / `4,566` | **PASS** | **`14`** | **PASS** | **KEEP** |
| **`C2-S04`** 24" All-in-One Monitor | `10.0 / 10.1 / 0.0` | `10.0 / 10.1 / 0.1` | `108` / `108` | **PASS** | `4,654` / `4,654` | **PASS** | **`14`** | **PASS** | **KEEP** |
| **`C2-S08`** North Storm Bay Window | `10.0 / 10.1 / 0.0` | `10.0 / 10.1 / 0.0` | `76` / `74` | **PASS** | `2,378` / `2,152` | **PASS** | **`14`** | **PASS** | **KEEP** |
| **`C2-S05`** East Hearth Mantel | `10.0 / 10.1 / 0.0` | `10.0 / 10.1 / 0.0` | `55` / `55` | **PASS** | `1,768` / `1,768` | **PASS** | **`14`** | **PASS** | **KEEP** |
| **`C2-S07`** SE Reading Parlor | `10.0 / 10.1 / 0.0` | `10.0 / 10.1 / 0.0` | `85` / `85` | **PASS** | `4,138` / `4,138` | **PASS** | **`14`** | **PASS** | **KEEP** |
| **`C2-S06`** West 3D Catenary Pinboard (`E1`–`E6`) | `10.0 / 10.1 / 0.0` | `10.0 / 10.1 / 0.0` | `63` / `63` | **PASS** | `2,800` / `2,800` | **PASS** | **`14`** (`37 -> 14` after reticle fix) | **PASS** | **KEEP** |
| **`C2-S14`** `ACT3` Beat 1 `19:12` Seated POV | `16.0 / 17.0 / 1.0` | `16.0 / 18.0 / 0.0` | `103` / `103` | **PASS** | `4,318` / `4,318` | **PASS** | **`25`** (`<= 28` cumulative `ACT1->ACT3`) | **PASS** | **KEEP** |
| **`C2-S16`** `ACT3` Eased + `Reduce_Effects` | `16.0 / 17.0 / 1.0` | `16.0 / 17.0 / 0.0` | `103` / `103` | **PASS** | `4,318` / `4,318` | **PASS** | **`25`** (`+0` over `C2-S14`) | **PASS** | **KEEP** |

### 5.1 Budget Breach Caught & Resolved During Wave 4A QA (`R12.5`)

- **Initial `CASE02_ART_PERF=1` Finding:** On the initial Wave 4A probe run, `C2-S06` failed `programsLinked <= 28` with **`programsLinked = 37`** (`39` in `ACT3`), even though `C2-S01`–`C2-S07` only linked `13`–`21` programs.
- **Root-Cause Shader Dump:** Tracing `gl.linkProgram` `#define` headers revealed `#14`–`#37` were **24 duplicate compilations** of the exact same `FLIP_SIDED` (`DoubleSide` transparent) `MeshBasicMaterial` in `src/world/case02/Case02InteractionMarkers.tsx` (`if (target === null) return null;` caused R3F to unmount and `dispose()` the sole `DoubleSide` material whenever `channel.target` cleared, dropping `program.usedTimes` to `0` and triggering `gl.deleteProgram` + re-link on every subsequent object glance).
- **Resolution & Before/After Metrics:** Kept `<group name="case02-interaction-marker" visible={target !== null} ...>` mounted in `Case02InteractionMarkers.tsx` (`const activeTarget = target ?? 'OBJ_01'`). Re-running `CASE02_ART_PERF=1` (`3 × 600` frames at `720p` and `1080p`) reduced cumulative `programsLinked` from **`37 -> 14` in `ACT1`** and **`39 -> 25` across `ACT1 -> ACT3`** (`3` programs below the `<= 28` ceiling, `0` shader churn).

---

## 6. Asset Keep / Drop Ledger (`C2-A01`–`C2-A11` + 5 Inline Vector SVGs, `R12.5`)

| Asset ID | Component / Module | Shot Evidence | Measured / Visual Result | Decision |
|---|---|---|---|---|
| **`C2-A01`** | `CraftsmanRoomArt.tsx` + `case02Textures.ts` (`T-01`..`T-08`, `T-14`..`T-17`) | `C2-S01`, `C2-S05`, `C2-S07`, `C2-S08` | Honey-oak planks, Kashan rugs, William Morris sage wallpaper (North-only peel), Shaker wainscot, coffered walnut beams, contact shadows & lamp pools all `<= 154` draw calls | **KEEP** |
| **`C2-A02`** | `BayWindowAlcove.tsx` + `T-13` (`bayWindowStreakLeafTexture`) | `C2-S08`, `C2-S14`, `C2-S16` | `110`-streak `InstancedMesh` rain (`renderOrder={0}`) & 3 maples cleanly behind `renderOrder={2}` leaf glass; frozen when `reduceEffects: true` | **KEEP** |
| **`C2-A03`** | `GrandfatherClock3D.tsx` (`2.28 m` walnut case, pendulum, `20:45`/`19:12` hands) | `C2-S01`, `C2-S09`, `C2-S14`, `C2-S16` | `ExtrudeGeometry` swan-neck pediment, `renderOrder={2}` beveled glass, `0.5 Hz` pendulum frozen under `pauseOpen` / `reduceEffects` | **KEEP** |
| **`C2-A04`** | `BankersLamp3D.tsx` (emerald cased-glass shade & `C2_SCARE_02` dip) | `C2-S01`, `C2-S02`, `C2-S11-scare02`, `C2-S14` | `LatheGeometry` base + `ExtrudeGeometry` emerald shade; anchors `C2-S01` `5.52×–5.73×` focal lead | **KEEP** |
| **`C2-A05`** | `SpiralPlanner3D.tsx` (`OBJ_01` wire-O coils, `$48,500` receipt, pen, bifocals) | `C2-S01`, `C2-S02`, `C2-S14` | `14` `TubeGeometry` coils; `$48,500` receipt & uncapped pen present at `20:45` and cleanly absent/capped at `19:12` (`R8.2`) | **KEEP** |
| **`C2-A06`** | `AllInOneMonitor3D.tsx` + `MonitorScreenFace` (`OBJ_04`) + `T-18` | `C2-S01`, `C2-S04`, `C2-S11`, `C2-S13`–`C2-S16` | All 4 glyph-free states (`desktop2045`, `privacyCurtain1922`, `popupAlert1912`, `calmGuide1914`) + `2.5 mm` webcam LED + `0.00233` blackout follow | **KEEP** |
| **`C2-A07`** | `CredenzaDossierArt.tsx` (`OBJ_02` mahogany credenza, dossiers, blotter lamp) | `C2-S03` | Crisp manila tabs, `$24,000`/`$24,500` wire slips, & brass blotter lamp with zero `OBJ_02` collider intrusion | **KEEP** |
| **`C2-A08`** | `HearthMantelArt.tsx` (`OBJ_03` brick, ember mask, corbels, portrait/plaque) | `C2-S05` | **`18.14:1` (`720p`) / `18.16:1` (`1080p`)** p95 luminance contrast against adjacent wallpaper (`>= 1.6:1`); breathing embers `0.12 Hz` | **KEEP** |
| **`C2-A09`** | `WingbackChair3D.tsx` (`ExtrudeGeometry` cheeks, cabriole legs, throw) | `C2-S01`, `C2-S07` |Unmistakable curved wingback silhouette grounded on Kashan parlor rug with contact shadows | **KEEP** |
| **`C2-A10`** | `EndTableCluster.tsx` (`OBJ_05` pedestal table, `68°` dock, mug, floor lamp) | `C2-S07`, `C2-S10`, `C2-S13` | `LatheGeometry` column + `68°` wooden dock + `phoneDockEdgeGlowTexture` following scene emissive to `0` on `cut` | **KEEP** |
| **`C2-A11`** | `CorkPinboard3D.tsx` (`OBJ_06` 3D catenary `TubeGeometry` yarn + snap) + `DustMotesInstanced.tsx` | `C2-S06`, `C2-S11-scare05`, `C2-S12` | Progressive `E1`–`E6` cards, sagged 3D yarn, `C2_SCARE_05` snapped halves, & `64`-mote `1`-draw-call penlight dust | **KEEP** |
| **P1 SVGs (`5/5`)** | `OhioDigestPhotoArt`, `MargaretEmilyPortraitArt`, `RetirementPlaqueArt`, `RemotePrivacyDiagramArt`, `OhioHouseMapArt` | `C2-S17`, `C2-S18`, `C2-S19` (`EN` & `VI`) | Pure inline TSX `<svg>`s (`role="img"`, `0` duplicate IDs across simultaneous mounts, `"Simulated dossier material"` badges intact) | **KEEP** |
| **External `.glb`** | *none* (`DD-7`) | — | Peak scene triangles `5,238 <= 45,000`; `.glb` escape hatch remained closed (`0` binary models) | **NONE** |

---

## 7. Join-Point (`J-C2-1`–`J-C2-8`), `CREDITS.md` (`R11.3`), & HUD / Readability Audit

### 7.1 Join-Point Verification

- **J-C2-1 (`MargaretStudyRoom.tsx`):** Mounts `<CraftsmanRoomArt />` and `<BayWindowAlcove />` (`LiveBayWindowWrapper`) with `raycast={noRaycast}` on every decorative mesh and `0` changes to `CASE02_COLLISION_SET` or `CASE02_OCCLUDERS`.
- **J-C2-2 (`Case02PresentScene.tsx`):** Mounts all 10 parametric 3D props (`GrandfatherClock3D`..`DustMotesInstanced`) under the `1 AmbientLight + 4 PointLights` room budget (`+ 1` shadowless `InvestigatorPenlightRig` `SpotLight`), verified by `Case02LightBudget.test.ts` and `case02ArtScene.test.ts`.
- **J-C2-3 (`Case02FlashbackScene.tsx`):** Reuses shared `<MargaretStudyRoom />` + parameterized `19:12–19:14` props (`showReceipts={false}`, `penCapped={true}`, `clockMinutes={19*60+12}`, `popupAlert1912` / `calmGuide1914`) on the single `<Canvas>` with `0` remounts (`C2-S14`–`C2-S16`).
- **J-C2-4 (`Case02Scares.tsx` & `InvestigatorPenlightRig.tsx`):** Passes read-only scare elapsed/signal state and penlight world pose to art props; persistent reticle group fix in `Case02InteractionMarkers.tsx` keeps `programsLinked = 14` across `ACT1`.
- **J-C2-5 (`virtualPointerLock.ts` & `perfProbe.ts`):** Imported read-only by `case02Capture.spec.ts` and `case02Perf.spec.ts`.
- **J-C2-6 (`Case02Briefing`, `Case02Board`, `MargaretComputer`, `MargaretPhone`, `MantelKeepsakeOverlay`):** Mounts all 5 `src/ui/case02/art/*.tsx` SVGs while preserving all `data-testid`s, `Evidence_Text`, and `"Simulated dossier material"` badges (`case-02-study-investigation.spec.ts` & `case-02-study-readability.spec.ts` 100% green).
- **J-C2-7 (`src/world/assets/CREDITS.md`):** Verified via `src/world/case02/art/creditsAudit.test.ts` (`Property 9`): **15/15 Case #01 credit entries preserved verbatim**, plus complete Case #02 section covering `case02Textures.ts`, `case02ArtMath.ts`, all 12 R3F art modules, `case02Sound.ts` / `InvestigatorPenlightRig.tsx`, and all 5 inline vector SVG components (`0` missing entries).
- **J-C2-8 (Case #01 Isolation):** `0` edits to `src/world/{room,art,flashback}/**`, `src/ui/{hud,screens,pause,overlays}/**`, or `src/cases/case_01*` (`selectors-only.test.ts` `217/217` passed; `303/303` Vitest files / `3,929` tests passed).

### 7.2 HUD, Menu, Accessibility & Bilingual Readability Audit (`R10.1`–`R10.4`)

- `tests/e2e/case-02-study-readability.spec.ts` passed in headless Chromium across `1280×720` and `1920×1080` in both `EN` and `VI`:
  - Every visible `[data-evidence]` node across `OBJ_01`–`OBJ_05` and `Case02Board` (`ACT2`) measures `computed font-size >= 16px`, WCAG AA contrast `>= 4.5:1`, `0` horizontal overflow, and `0` bounding-box overlap with `Case02Hud` (`C2-S01`, `C2-S20`).
  - Zero duplicate DOM `id` attributes when `MargaretEmilyPortraitArt` is rendered simultaneously across `OBJ_03` (`MantelKeepsakeOverlay`) and `OBJ_05` (`MargaretPhone` `Photos`).
  - Zero external network requests during gameplay (`100%` same-origin static assets).

---

## 8. Human-Look Sign-Off Checklist & Requirement Trace

All 6 showcase `1280×720` renders and all 58 `Same_Angle_Pair` PNGs (`../kiroween-art-captures/case02-513f448/`) were visually inspected against `requirements.md` §"Criteria Awaiting a Human Look on a Real Monitor":

- [x] **R2.1 & R2.6 (`C2-S01`, `C2-S05`, `C2-S07`, `C2-S09`):** Reads unmistakably as a warm, dignified 1920s Ohio retired elementary teacher's Craftsman study-parlor experiencing an autumn storm brownout—never an abandoned or gore-horror house.
- [x] **R3.1 (`C2-S01`):** From spawn, the open spiral planner and `$48,500` receipt pool under the emerald Banker's Lamp draw the eye first before the 24-inch monitor (`5.52×` `720p` / `5.73×` `1080p` p95 luminance lead).
- [x] **R3.3 (`C2-S01`–`C2-S10`):** Study desk, chair, NW mahogany credenza, SW grandfather clock, SE forest-green wingback chair, pedestal end-table, and brass floor lamp sit grounded on quartered honey-oak planks and crimson-gold Kashan rugs with soft contact shadows.
- [x] **R5.2 & R5.7 (`C2-S06`, `C2-S09`, `C2-S11-scare05`):** Grandfather clock swan-neck pediment/beveled glass/pendulum and West-wall 3D sagged catenary yarn (plus recoiled `C2_SCARE_05` snapped `H3` strand) read with clear dimensional depth.
- [x] **R6.3 (`C2-S08`, `C2-S14`):** Diagonal storm rain streaks, bare sugar-maple silhouettes, and utility pole read behind wet leaf-clung bay glass (`renderOrder={2}`), with interior colonial mullions and sheer curtains in front.
- [x] **R7.2 & R7.4 (`C2-S04`, `C2-S11-scare02`, `C2-S14`–`C2-S16`):** Glyph-free monitor `DataTexture`s communicate *20:45 locked desktop*, *19:22 black privacy curtain*, *19:12 crimson popup lockup*, and *19:14 calm official guide* at a glance with zero embedded letters or digits.
- [x] **R9.1 & R9.4 (`C2-S17`–`C2-S19`):** All five vector SVG illustrations read cleanly at `1280×720` and `1920×1080` in both `EN` and `VI` with warm humanity, intact `"Simulated dossier material"` badges, and zero geographic/ethnic stereotyping.
