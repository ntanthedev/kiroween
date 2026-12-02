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

/**
 * Case_Status of a Case_Catalog entry (R3.3, R3.11, P29): Case #01 is always
 * UNLOCKED, Case #02 is LOCKED until Case_01_Finished and COMING_SOON after it,
 * Case #03 is always LOCKED. For a `CaseId` the result is always a status; for
 * any other string it is `null` when `caseId` is not in the catalog.
 *
 * It is the one place that holds this rule: the menu handler uses it to resolve
 * SELECT_CASE and the `getCaseCatalog` / `getCaseStatus` Selectors use it to
 * report the status.
 */
export function caseStatusOf(caseId: CaseId, case01Finished: boolean): CaseStatus;
export function caseStatusOf(caseId: string, case01Finished: boolean): CaseStatus | null;
export function caseStatusOf(caseId: string, case01Finished: boolean): CaseStatus | null {
  if (caseId === CASE_CATALOG[0].caseId) return 'UNLOCKED';
  if (caseId === CASE_CATALOG[1].caseId) return case01Finished ? 'COMING_SOON' : 'LOCKED';
  if (caseId === CASE_CATALOG[2].caseId) return 'LOCKED';
  return null;
}
