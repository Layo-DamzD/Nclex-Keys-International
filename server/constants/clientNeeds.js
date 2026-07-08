/**
 * NCLEX framework constants — SERVER-SIDE.
 *
 * Two parallel categorization systems, both with NO subcategories:
 *
 *   1. SUBJECT_CATEGORIES — 13 NCLEX subject areas (Adult Health, Pharmacology, etc.)
 *      Used for the "Subjects" tab on the student dashboard / Create Test.
 *
 *   2. NCLEX_CLIENT_NEEDS_CATEGORIES — 15 NCLEX Client Needs (Management of Care, etc.)
 *      Used for the "Client Needs" tab on the student dashboard / Create Test.
 *
 * Every Question has BOTH `category` (subject) AND `clientNeed` (client need).
 * There are NO subcategories and NO clientNeedSubcategory.
 */

const SUBJECT_CATEGORIES = [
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

const NCLEX_CLIENT_NEEDS_CATEGORIES = [
  // ── 8 Client Needs ──────────────────────────────────────────
  'Management of Care',
  'Safety and Infection Control',
  'Health Promotion and Maintenance',
  'Psychosocial Integrity',
  'Basic Care and Comfort',
  'Pharmacological and Parenteral Therapies',
  'Reduction of Risk Potential',
  'Physiological Adaptation',
  // ── Clinical Judgment (NGN measurement layer) ───────────────
  'Clinical Judgment',
  // ── 6 Clinical Judgment cognitive skills (flat siblings) ────
  'Recognize Cues',
  'Analyze Cues',
  'Prioritize Hypotheses',
  'Generate Solutions',
  'Take Actions',
  'Evaluate Outcomes'
];

const SUBJECT_SET = new Set(SUBJECT_CATEGORIES);
const CLIENT_NEEDS_SET = new Set(NCLEX_CLIENT_NEEDS_CATEGORIES);

function isValidCategory(value) {
  return typeof value === 'string' && SUBJECT_SET.has(value);
}

function isValidClientNeed(value) {
  return typeof value === 'string' && CLIENT_NEEDS_SET.has(value);
}

// Legacy normalize maps (for old TestResult snapshots)
const LEGACY_CATEGORY_NORMALIZE = {
  'Maternal & Newborn Nursing': 'Maternal & Newborn Health',
  'Health Promotion and Maintenance': 'Health Promotion & Maintenance',
  'Child Health': 'Pediatrics',
  'Psychiatric Nursing': 'Mental Health',
  'Safe and Effective Care Environment': 'Leadership & Management',
  'Physiological Integrity': 'Adult Health',
  'Coordinated Care': 'Leadership & Management',
  'Prioritization of Care': 'Leadership & Management'
};

const LEGACY_CLIENT_NEED_NORMALIZE = {
  'Physiological Integrity': 'Physiological Adaptation',
  'Safe and Effective Care Environment': 'Management of Care',
  'Prioritization of Care': 'Management of Care',
  'Coordinated Care': 'Management of Care',
  'Health Promotion & Maintenance': 'Health Promotion and Maintenance',
  'Pharmacological Therapies': 'Pharmacological and Parenteral Therapies',
  'Prevention and Early Detection': 'Health Promotion and Maintenance',
  'Therapeutic Communication': 'Psychosocial Integrity',
  'Growth and Development': 'Health Promotion and Maintenance',
  'Disease Prevention': 'Health Promotion and Maintenance',
  'Development Through the Life Span': 'Health Promotion and Maintenance'
};

function normalizeCategory(value) {
  if (!value) return null;
  const v = String(value).trim();
  if (SUBJECT_SET.has(v)) return v;
  return LEGACY_CATEGORY_NORMALIZE[v] || null;
}

function normalizeClientNeed(value) {
  if (!value) return null;
  const v = String(value).trim();
  if (CLIENT_NEEDS_SET.has(v)) return v;
  return LEGACY_CLIENT_NEED_NORMALIZE[v] || null;
}

module.exports = {
  SUBJECT_CATEGORIES,
  NCLEX_CLIENT_NEEDS_CATEGORIES,
  SUBJECT_SET,
  CLIENT_NEEDS_SET,
  isValidCategory,
  isValidClientNeed,
  normalizeCategory,
  normalizeClientNeed,
  LEGACY_CATEGORY_NORMALIZE,
  LEGACY_CLIENT_NEED_NORMALIZE
};
