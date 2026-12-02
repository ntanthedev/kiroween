// Case_Catalog (design "Case_Catalog", R3.14, R1.18).

export type CaseStatus = 'UNLOCKED' | 'LOCKED' | 'COMING_SOON';

/**
 * A fixed engine-side constant of exactly three entries in catalog order. Each
 * entry carries its title Text_Key (`case.<caseId>.title`); the Case #01 key is
 * also the HUD case title (R4.1). Only `case_01_dem_xe_so` has Case_Data.
 */
export const CASE_CATALOG = [
  { caseId: 'case_01_dem_xe_so', titleKey: 'case.case_01_dem_xe_so.title' },
  { caseId: 'case_02', titleKey: 'case.case_02.title' },
  { caseId: 'case_03', titleKey: 'case.case_03.title' },
] as const;

export type CaseCatalog = typeof CASE_CATALOG;
export type CaseId = CaseCatalog[number]['caseId'];
