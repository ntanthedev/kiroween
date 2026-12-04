// Feature: case-02-environment-art, Property 9: Non-Destructive CREDITS.md Superset Invariant
//
// **Validates: Requirements 11.2, 11.3**
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';

const srcRoot = path.resolve(import.meta.dirname, '../../..');
const creditsPath = path.join(srcRoot, 'world/assets/CREDITS.md');

/** All 15 verified Case #01 module & asset names guarded by case-01-environment-art R10.4. */
const CASE01_REQUIRED_CREDITS = [
  'lightPools.ts',
  'laptopScreens.ts',
  'LaptopScreenFace.tsx',
  'RoomArchitectureArt.tsx',
  'PresentArtProps.tsx',
  'FlashbackArtProps.tsx',
  'cues.ts',
  'webAudioPort.ts',
  'ExpertPhotoArt.tsx',
  'OfficerPhotoArt.tsx',
  'FamilyPhotoArt.tsx',
  'expert-quang.webp',
  'officer-hung.webp',
  'family-lan-minh.webp',
  'PlusJakartaSans-Variable.ttf',
] as const;

/** Canonical Case #02 procedural 3D & vector SVG art filenames required in CREDITS.md. */
const CASE02_CANONICAL_ART_CREDITS = [
  'case02Textures.ts',
  'case02ArtMath.ts',
  'CraftsmanRoomArt.tsx',
  'BayWindowAlcove.tsx',
  'GrandfatherClock3D.tsx',
  'BankersLamp3D.tsx',
  'SpiralPlanner3D.tsx',
  'AllInOneMonitor3D.tsx',
  'CredenzaDossierArt.tsx',
  'HearthMantelArt.tsx',
  'WingbackChair3D.tsx',
  'EndTableCluster.tsx',
  'CorkPinboard3D.tsx',
  'DustMotesInstanced.tsx',
  'OhioDigestPhotoArt.tsx',
  'MargaretEmilyPortraitArt.tsx',
  'RetirementPlaqueArt.tsx',
  'RemotePrivacyDiagramArt.tsx',
  'OhioHouseMapArt.tsx',
] as const;

function productionModuleBasenames(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter(
      (entry) =>
        entry.isFile() &&
        /\.(ts|tsx)$/.test(entry.name) &&
        !entry.name.endsWith('.test.ts') &&
        !entry.name.endsWith('.test.tsx') &&
        entry.name !== 'index.ts',
    )
    .map((entry) => entry.name)
    .sort();
}

describe('Property 9: Non-Destructive CREDITS.md Superset Invariant (R11.2, R11.3)', () => {
  const creditsText = readFileSync(creditsPath, 'utf8');

  test('preserves 100% of the 15 verified Case #01 asset and module credit entries', () => {
    for (const item of CASE01_REQUIRED_CREDITS) {
      expect(creditsText.includes(item), `Missing Case #01 credit entry: ${item}`).toBe(true);
    }
  });

  test('lists all canonical Case #02 procedural 3D and vector SVG art modules', () => {
    for (const item of CASE02_CANONICAL_ART_CREDITS) {
      expect(creditsText.includes(item), `Missing Case #02 credit entry: ${item}`).toBe(true);
    }
  });

  test('every production file present in src/world/case02/art and src/ui/case02/art is credited', () => {
    const worldArtFiles = productionModuleBasenames(path.join(srcRoot, 'world/case02/art'));
    const uiArtFiles = productionModuleBasenames(path.join(srcRoot, 'ui/case02/art'));
    expect(worldArtFiles.length).toBeGreaterThanOrEqual(1);
    expect(uiArtFiles.length).toBe(5);

    for (const fileName of [...worldArtFiles, ...uiArtFiles]) {
      expect(creditsText.includes(fileName), `Uncredited art file on disk: ${fileName}`).toBe(true);
    }
  });
});
