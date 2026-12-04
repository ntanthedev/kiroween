# Asset credits

There are zero external image, model, font, or audio files in `src/world`.

All 3D architecture, period Vietnamese apartment (*Lầu Chú Hỏa*-inspired) surface finishes, and Present (23:40) / Flashback (23:15) props are built 100% procedurally in TypeScript and React Three Fiber:

- **Blockout & collision/targeting bounds**: `src/world/room/layout.ts`, `src/world/room/roomBlocks.ts`, and `src/world/flashback/flashbackBlocks.ts`.
- **Deterministic procedural `THREE.DataTexture` maps** (`src/world/art/proceduralTextures.ts`):
  - `encausticTileTexture` & `encausticTileRoughnessTexture` — classic Vietnamese encaustic cement tile (*gạch bông cổ điển*) 2×2 sheet with slate-teal and terracotta geometric/lotus border, grime grout, and aged mineral stain.
  - `plasterWallTexture`, `dampStainDecalTexture`, `exposedBrickDecalTexture` — aged ivory-grey lime-wash plaster (`#aeb3ad`), roof-leak water seepage decal near the NE ceiling/wall, and irregular peeling plaster exposing red clay bricks.
  - `woodVeneerTexture` & `peelingDoorTexture` — lengthwise mahogany/teak wood veneer with worn front wrist rub zone, and weathered slate-teal/green colonial paneled door with flaking paint edges.
  - `chairScuffDecalTexture`, `contactShadowTexture`, `cupRingDecalTexture`, `tornPaperEdgeTexture`, `familyPortraitTexture` — floor chair-shove scrape tracks, soft ambient-occlusion contact shadows, shared dried tea-cup stain ring, fibrous jagged white torn paper core, and warm stylized two-person portrait silhouette (Ms. Lan & Minh).
- **Architectural & prop meshes**: `src/world/art/RoomArchitectureArt.tsx`, `src/world/art/PresentArtProps.tsx`, and `src/world/art/FlashbackArtProps.tsx`.

An external asset must be CC0 or licensed for a public open-source repository (`tech.md`). When one is added, record it in a table row here, one row per file:

| File | Source URL | License |
|---|---|---|
| `src/ui/debrief/assets/fonts/PlusJakartaSans-Variable.ttf` | https://github.com/google/fonts/tree/main/ofl/plusjakartasans (`PlusJakartaSans[wght].ttf`, upstream: https://github.com/tokotype/PlusJakartaSans) | SIL Open Font License 1.1 (`src/ui/debrief/assets/fonts/OFL.txt`) |
