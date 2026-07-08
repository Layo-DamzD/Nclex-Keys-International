// NCLEX framework constants — CLIENT-SIDE.
//
// Two parallel categorization systems, both with NO subcategories:
//   1. SUBJECT_CATEGORIES — 13 NCLEX subject areas
//   2. NCLEX_CLIENT_NEEDS_CATEGORIES — 15 NCLEX Client Needs (incl. Clinical Judgment items)
//
// Every Question has BOTH `category` AND `clientNeed`.

// ── 13 Subject categories ──────────────────────────────────
export const SUBJECT_CATEGORIES = [
  'Adult Health',
  'Critical Care',
  'Dosage Calculations',
  'EKG/Cardiac Monitoring',
  'Emergency Nursing',
  'Fundamentals',
  'Health Promotion & Maintenance',
  'Lab Values & Diagnostics',
  'Leadership & Management',
  'Maternal & Newborn Health',
  'Mental Health',
  'Pediatrics',
  'Pharmacology'
];

// ── 15 Client Needs categories (flat, no subcategories) ───
export const NCLEX_CLIENT_NEEDS_CATEGORIES = [
  // 8 Client Needs
  'Management of Care',
  'Safety and Infection Control',
  'Health Promotion and Maintenance',
  'Psychosocial Integrity',
  'Basic Care and Comfort',
  'Pharmacological and Parenteral Therapies',
  'Reduction of Risk Potential',
  'Physiological Adaptation',
  // Clinical Judgment (parent)
  'Clinical Judgment',
  // 6 Clinical Judgment cognitive skills (flat siblings)
  'Recognize Cues',
  'Analyze Cues',
  'Prioritize Hypotheses',
  'Generate Solutions',
  'Take Actions',
  'Evaluate Outcomes'
];

// Convenience subsets
export const CLIENT_NEEDS_ONLY = NCLEX_CLIENT_NEEDS_CATEGORIES.slice(0, 8);
export const CLINICAL_JUDGMENT_ITEMS = NCLEX_CLIENT_NEEDS_CATEGORIES.slice(8);

// Lookup sets
export const SUBJECT_SET = new Set(SUBJECT_CATEGORIES);
export const CLIENT_NEEDS_SET = new Set(NCLEX_CLIENT_NEEDS_CATEGORIES);

// Default sort order — preserves canonical order above
export function sortClientNeeds(items) {
  return [...items].sort((a, b) => {
    const ia = NCLEX_CLIENT_NEEDS_CATEGORIES.indexOf(a);
    const ib = NCLEX_CLIENT_NEEDS_CATEGORIES.indexOf(b);
    if (ia === -1 && ib === -1) return a.localeCompare(b);
    if (ia === -1) return 1;
    if (ib === -1) return -1;
    return ia - ib;
  });
}

export function sortCategories(items) {
  return [...items].sort((a, b) => {
    const ia = SUBJECT_CATEGORIES.indexOf(a);
    const ib = SUBJECT_CATEGORIES.indexOf(b);
    if (ia === -1 && ib === -1) return a.localeCompare(b);
    if (ia === -1) return 1;
    if (ib === -1) return -1;
    return ia - ib;
  });
}

export default NCLEX_CLIENT_NEEDS_CATEGORIES;
