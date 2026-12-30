/**
 * insertNCLEX_PN_Prioritization_Batch6.js
 * ─────────────────────────────────────────
 * Inserts 20 NCLEX-PN prioritization questions (Batch 6, Q101–Q120) into
 * the Question collection. LPN/LVN "who to assess first / requires
 * immediate attention / priority intervention" scenarios across:
 *   - Adult Health (Respiratory, Neuro, GI, Infectious Diseases)
 *   - Pharmacology (Cardiovascular, Neurological, Psychiatric Medications)
 *   - Pediatrics (GI, Neuro, Cardiac)
 *   - Emergency Nursing (Environmental Emergencies)
 *   - Maternal & Newborn Health (Antepartum, Postpartum)
 *   - Mental Health (Anxiety and Trauma-Related Disorders)
 *   - Health Promotion & Maintenance (Chronic Disease Management)
 *   - Critical Care (Vascular Access)
 *   - Fundamentals (Abuse & Neglect)
 *   - Leadership & Management (Assignment & Supervision)
 *
 * Source content provided by user (Batch 6: Q101–Q120).
 *
 * All questions:
 *   - type: 'multiple-choice'
 *   - programType: 'NCLEX-PN'
 *   - isDraft: false
 *   - reviewed: true (ready for student use)
 *
 * RATIONALE FORMAT (matches user's Batch 5 format — uses the explicit
 * "CORRECT OPTION" and "INCORRECT OPTIONS" labels, with each option on
 * its own line followed by its explanation as separate paragraph(s)):
 *
 *   **MAJOR CONCEPT**
 *
 *   <major concept paragraph(s)>
 *
 *   **CORRECT OPTION**
 *
 *   <LETTER>. <option text>
 *
 *   <correct explanation paragraph(s)>
 *
 *   **INCORRECT OPTIONS**
 *
 *   <LETTER>. <option text>
 *
 *   <explanation paragraph(s)>
 *
 *   <LETTER>. <option text>
 *
 *   <explanation paragraph(s)>
 *
 *   **CLOSEST DISTRACTOR**
 *
 *   <explanation paragraph(s)> (no option bullet — per user feedback)
 *
 *   **NURSING EXAM KEYS REASONING**
 *
 *   <reasoning paragraph(s)>
 *
 * NOTE per user feedback:
 *   - Correct option is NOT bulleted (no -, *, • prefix).
 *   - The explanation text is always on its own line, never on the same
 *     line as the option letter.
 *   - The CLOSEST DISTRACTOR section uses pure prose (not bulleted) so
 *     it doesn't get confused with the option list.
 *
 * Idempotent: skips insertion if a question with the same questionText
 * already exists (so re-running won't create duplicates).
 *
 * USAGE:
 *   node scripts/insertNCLEX_PN_Prioritization_Batch6.js              # dry-run
 *   node scripts/insertNCLEX_PN_Prioritization_Batch6.js --apply       # insert
 */

const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

const argv = process.argv.slice(2);
const APPLY = argv.includes('--apply');

const log = (...args) => console.log(`[insert-pn-batch6]`, ...args);

// ── Rationale composer (user's preferred Batch 5 format) ──────────────
// Output uses the explicit "CORRECT OPTION" and "INCORRECT OPTIONS" labels.
// Each option is followed by its own explanation paragraph(s).
// CLOSEST DISTRACTOR is prose-only (no option bullet) per user feedback.
function composeRationale({
  majorConcept,
  correctLetter,
  correctOptionText,
  correctExplanation,
  incorrectOptions, // [{ letter, text, explanation }]
  closestDistractor, // string (prose only — no letter/bullet)
  nclexKeysReasoning, // string (may be multi-paragraph — newlines preserved)
}) {
  const lines = [];
  lines.push('**MAJOR CONCEPT**');
  lines.push('');
  majorConcept.split(/\n\n+/).forEach((p) => {
    if (p.trim()) {
      lines.push(p.trim());
      lines.push('');
    }
  });
  lines.push('**CORRECT OPTION**');
  lines.push('');
  lines.push(`${correctLetter.toUpperCase()}. ${correctOptionText}`);
  lines.push('');
  correctExplanation.split(/\n\n+/).forEach((p) => {
    if (p.trim()) {
      lines.push(p.trim());
      lines.push('');
    }
  });
  lines.push('**INCORRECT OPTIONS**');
  lines.push('');
  for (const opt of incorrectOptions) {
    lines.push(`${opt.letter.toUpperCase()}. ${opt.text}`);
    lines.push('');
    opt.explanation.split(/\n\n+/).forEach((p) => {
      if (p.trim()) {
        lines.push(p.trim());
        lines.push('');
      }
    });
  }
  lines.push('**CLOSEST DISTRACTOR**');
  lines.push('');
  closestDistractor.split(/\n\n+/).forEach((p) => {
    if (p.trim()) {
      lines.push(p.trim());
      lines.push('');
    }
  });
  lines.push('**NURSING EXAM KEYS REASONING**');
  lines.push('');
  nclexKeysReasoning.split(/\n\n+/).forEach((p) => {
    if (p.trim()) {
      lines.push(p.trim());
      lines.push('');
    }
  });
  // Trim trailing blank lines
  while (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
  return lines.join('\n');
}

// ── The 20 questions (Q101–Q120) ──────────────────────────────────────
const questions = [
  // ── Q101 — Adult Health / Respiratory ───────────────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN is assisting with care of four clients following chest trauma. Which client requires immediate attention?',
    options: [
      'A client with two fractured ribs who reports pain rated 8/10 when coughing.',
      'A client with a small pneumothorax who has diminished breath sounds on the affected side and an oxygen saturation of 94% while receiving prescribed oxygen.',
      'A client with blunt chest trauma who has severe dyspnea, absent breath sounds on the left, distended neck veins, and a blood pressure of 84/50 mmHg.',
      'A client with a chest wall contusion who has bruising and tenderness over the sternum.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Tension pneumothorax is a life-threatening respiratory emergency in which increasing intrathoracic pressure collapses the affected lung and can shift mediastinal structures, reducing venous return and cardiac output.\n\nPriority findings include severe respiratory distress, unilateral absent breath sounds, hypotension, and signs of obstructive shock.',
      correctLetter: 'C',
      correctOptionText:
        'A client with blunt chest trauma who has severe dyspnea, absent breath sounds on the left, distended neck veins, and a blood pressure of 84/50 mmHg.',
      correctExplanation:
        'This combination strongly suggests tension pneumothorax.\n\nThe absent breath sounds indicate severely impaired ventilation on one side. Distended neck veins and hypotension suggest rising intrathoracic pressure is interfering with venous return to the heart.\n\nThis client has both breathing and circulation compromise, making the situation immediately life-threatening. The LPN/LVN should recognize the deterioration, summon appropriate assistance, provide supportive care within scope, and immediately report the findings to the RN/provider.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with two fractured ribs who reports pain rated 8/10 when coughing.',
          explanation:
            'Severe pain requires treatment because inadequate pain control can cause shallow respirations and impaired secretion clearance. However, there is no evidence that ventilation or circulation is currently failing.',
        },
        {
          letter: 'B',
          text: 'A client with a small pneumothorax who has diminished breath sounds on the affected side and an oxygen saturation of 94% while receiving prescribed oxygen.',
          explanation:
            'This client requires continued monitoring, but the findings are consistent with the known condition and the oxygen saturation is currently maintained. Option C demonstrates hemodynamic deterioration.',
        },
        {
          letter: 'D',
          text: 'A client with a chest wall contusion who has bruising and tenderness over the sternum.',
          explanation:
            'Bruising and tenderness are expected following blunt chest trauma. The client should still be monitored for underlying injury, but these findings alone do not indicate immediate respiratory or circulatory collapse.',
        },
      ],
      closestDistractor:
        'Option B. Both B and C involve pleural air and altered breath sounds. The key distinction is stability. Option B is currently oxygenating adequately, whereas option C demonstrates severe respiratory compromise plus shock.',
      nclexKeysReasoning:
        'When prioritizing chest-trauma clients, do not prioritize pain over failing ventilation or circulation.\n\nThink: severe dyspnea + unilateral absent breath sounds + hypotension + neck-vein distention = tension pneumothorax → emergency.',
    }),
  },

  // ── Q102 — Pharmacology / Cardiovascular ────────────────────────────
  {
    category: 'Pharmacology',
    clientNeed: 'Pharmacological and Parenteral Therapies',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN receives telephone messages from four clients taking cardiovascular medications. Which client should the nurse contact first?',
    options: [
      'A client taking lisinopril who reports a persistent dry cough.',
      'A client taking amlodipine who reports mild ankle edema at the end of the day.',
      'A client taking lisinopril who reports swelling of the lips and tongue with difficulty swallowing.',
      'A client taking hydrochlorothiazide who reports increased urination during the morning.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'ACE inhibitors can cause angioedema, a potentially fatal adverse reaction involving swelling of the face, lips, tongue, or airway.\n\nAirway involvement takes priority over common medication effects.',
      correctLetter: 'C',
      correctOptionText:
        'A client taking lisinopril who reports swelling of the lips and tongue with difficulty swallowing.',
      correctExplanation:
        'These findings indicate possible ACE inhibitor–induced angioedema.\n\nTongue and lip swelling can rapidly progress to upper-airway obstruction. Difficulty swallowing increases concern that deeper airway structures may already be involved.\n\nThe client requires immediate emergency evaluation rather than waiting for a routine clinic appointment.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client taking lisinopril who reports a persistent dry cough.',
          explanation:
            'A dry, nonproductive cough is a well-known adverse effect of ACE inhibitors caused partly by accumulation of bradykinin. It may require a medication change if troublesome, but it is not generally an emergency.',
        },
        {
          letter: 'B',
          text: 'A client taking amlodipine who reports mild ankle edema at the end of the day.',
          explanation:
            'Peripheral edema is a common adverse effect of calcium channel blockers such as amlodipine. It should be evaluated, but mild dependent edema without respiratory compromise is lower priority.',
        },
        {
          letter: 'D',
          text: 'A client taking hydrochlorothiazide who reports increased urination during the morning.',
          explanation:
            'Increased urination is an expected therapeutic effect of a thiazide diuretic, especially after the medication is taken.',
        },
      ],
      closestDistractor:
        'Option A. Both A and C are associated with lisinopril. The difference is that cough is generally non-life-threatening, whereas angioedema can obstruct the airway.',
      nclexKeysReasoning:
        'With medication questions, separate: expected/common effect → monitor, from airway-threatening adverse reaction → act immediately.\n\nACE inhibitor + swollen tongue/lips = think angioedema first.',
    }),
  },

  // ── Q103 — Pediatrics / GI ──────────────────────────────────────────
  {
    category: 'Pediatrics',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN is caring for four infants. Which infant should the nurse assess first?',
    options: [
      'An infant with pyloric stenosis who has projectile vomiting after feedings and remains hungry afterward.',
      'An infant with Hirschsprung disease who has abdominal distention and has not passed stool during the shift.',
      'An infant after cleft palate repair who has a small amount of formula-colored drainage from the nose after feeding.',
      'An infant with Hirschsprung disease who develops fever, increasing abdominal distention, and explosive foul-smelling diarrhea.',
    ],
    correctAnswer: 'D',
    rationale: composeRationale({
      majorConcept:
        'Hirschsprung-associated enterocolitis is a potentially life-threatening complication characterized by intestinal inflammation, bacterial overgrowth, severe diarrhea, abdominal distention, fever, and possible progression to sepsis or bowel perforation.',
      correctLetter: 'D',
      correctOptionText:
        'An infant with Hirschsprung disease who develops fever, increasing abdominal distention, and explosive foul-smelling diarrhea.',
      correctExplanation:
        'These findings are concerning for enterocolitis rather than uncomplicated constipation from Hirschsprung disease.\n\nThe combination of systemic illness and worsening gastrointestinal findings indicates significant deterioration. The infant requires rapid assessment and escalation because dehydration, sepsis, intestinal perforation, and shock can occur.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'An infant with pyloric stenosis who has projectile vomiting after feedings and remains hungry afterward.',
          explanation:
            'Projectile nonbilious vomiting followed by continued hunger is characteristic of pyloric stenosis. The infant requires treatment and monitoring for dehydration and electrolyte abnormalities, but the findings described are characteristic rather than evidence of acute deterioration.',
        },
        {
          letter: 'B',
          text: 'An infant with Hirschsprung disease who has abdominal distention and has not passed stool during the shift.',
          explanation:
            'Constipation and abdominal distention are expected manifestations of impaired intestinal motility in Hirschsprung disease. They require monitoring but are less concerning than fever and explosive diarrhea.',
        },
        {
          letter: 'C',
          text: 'An infant after cleft palate repair who has a small amount of formula-colored drainage from the nose after feeding.',
          explanation:
            'This finding warrants assessment of feeding technique and aspiration risk, but it does not present the same immediate systemic threat as suspected enterocolitis.',
        },
      ],
      closestDistractor:
        'Option B. Both B and D involve Hirschsprung disease. The key change is the appearance of fever and explosive diarrhea, which suggests a dangerous complication rather than the underlying disorder alone.',
      nclexKeysReasoning:
        'NCLEX often tests: expected manifestation versus complication.\n\nHirschsprung disease normally causes obstruction and constipation. When the picture changes to fever + worsening distention + explosive foul-smelling diarrhea, think enterocolitis → priority.',
    }),
  },

  // ── Q104 — Emergency Nursing / Environmental Emergencies ────────────
  {
    category: 'Emergency Nursing',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN is assisting with care of four clients following prolonged cold exposure. Which client should be assessed first?',
    options: [
      'A client with painful pale fingers that become red during rewarming.',
      'A client who is shivering vigorously and has a core temperature of 35.2°C (95.4°F).',
      'A client with a core temperature of 31°C (87.8°F) who has stopped shivering and has a heart rate of 38/min.',
      'A client with superficial frostbite who reports tingling during rewarming.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'As hypothermia becomes severe, compensatory shivering may stop and cardiac conduction becomes increasingly unstable. Profound bradycardia and cessation of shivering indicate significant physiological deterioration.',
      correctLetter: 'C',
      correctOptionText:
        'A client with a core temperature of 31°C (87.8°F) who has stopped shivering and has a heart rate of 38/min.',
      correctExplanation:
        'Stopping shivering in a severely hypothermic client is not improvement. It can indicate that the body\'s compensatory mechanisms are failing.\n\nA heart rate of 38/min further indicates significant cardiac depression. Severe hypothermia increases the risk for life-threatening dysrhythmias, decreased cardiac output, respiratory depression, and cardiac arrest.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with painful pale fingers that become red during rewarming.',
          explanation:
            'Pain and color changes can occur as circulation returns during rewarming of cold-injured tissue.',
        },
        {
          letter: 'B',
          text: 'A client who is shivering vigorously and has a core temperature of 35.2°C (95.4°F).',
          explanation:
            'Shivering indicates that thermoregulatory mechanisms are still functioning. The client needs rewarming but is physiologically more stable than option C.',
        },
        {
          letter: 'D',
          text: 'A client with superficial frostbite who reports tingling during rewarming.',
          explanation:
            'Pain, tingling, and burning may occur during rewarming. These symptoms require management but are not as immediately life-threatening as severe systemic hypothermia.',
        },
      ],
      closestDistractor:
        'Option B. Both clients are hypothermic. However, active shivering is still a compensatory mechanism. Loss of shivering with profound bradycardia indicates greater deterioration.',
      nclexKeysReasoning:
        'Do not assume that a hypothermic client who stops shivering is improving.\n\nCold + stops shivering + profound bradycardia = worsening severe hypothermia.',
    }),
  },

  // ── Q105 — Maternal & Newborn Health / Antepartum Care ─────────────
  {
    category: 'Maternal & Newborn Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN is assisting with four clients in an obstetric triage area. Which client requires immediate attention?',
    options: [
      'A client at 7 weeks\' gestation who reports nausea each morning.',
      'A client at 9 weeks\' gestation who has scant brown vaginal spotting without pain.',
      'A client at 8 weeks\' gestation who reports unilateral pelvic pain, shoulder-tip pain, dizziness, and weakness.',
      'A client at 10 weeks\' gestation who reports urinary frequency without dysuria.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'A ruptured ectopic pregnancy can cause life-threatening intra-abdominal hemorrhage.\n\nShoulder-tip pain can occur from diaphragmatic irritation caused by intraperitoneal blood. Dizziness and weakness may indicate significant blood loss and declining circulation.',
      correctLetter: 'C',
      correctOptionText:
        'A client at 8 weeks\' gestation who reports unilateral pelvic pain, shoulder-tip pain, dizziness, and weakness.',
      correctExplanation:
        'The combination of early pregnancy, unilateral pelvic pain, referred shoulder pain, and systemic symptoms strongly suggests a ruptured ectopic pregnancy with internal bleeding.\n\nCirculation is threatened. The client requires immediate evaluation and escalation.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client at 7 weeks\' gestation who reports nausea each morning.',
          explanation:
            'Nausea is common during early pregnancy and does not indicate an emergency by itself.',
        },
        {
          letter: 'B',
          text: 'A client at 9 weeks\' gestation who has scant brown vaginal spotting without pain.',
          explanation:
            'Any pregnancy bleeding warrants assessment, but scant old-appearing blood without pain or instability is less urgent than signs suggesting internal hemorrhage.',
        },
        {
          letter: 'D',
          text: 'A client at 10 weeks\' gestation who reports urinary frequency without dysuria.',
          explanation:
            'Urinary frequency is common during pregnancy due to hormonal changes and pressure on the bladder.',
        },
      ],
      closestDistractor:
        'Option B. Vaginal bleeding during pregnancy attracts attention, but NCLEX priority is based on severity and instability, not simply the presence of blood.',
      nclexKeysReasoning:
        'Early pregnancy + unilateral pain + shoulder pain + dizziness = think: ectopic pregnancy → rupture → internal hemorrhage → circulation priority.',
    }),
  },
  // ── Q106 — Adult Health / Neuro ────────────────────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN is monitoring four clients with neurological conditions. Which change requires immediate reporting?',
    options: [
      'A client with a concussion reports a mild headache while reading.',
      'A client with increased intracranial pressure whose heart rate decreases from 78/min to 48/min while systolic blood pressure increases from 132 to 178 mmHg.',
      'A client recovering from meningitis reports photophobia when the room lights are turned on.',
      'A client with migraine reports nausea accompanying unilateral headache.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'Bradycardia accompanied by increasing systolic blood pressure and widening pulse pressure can indicate a late compensatory response to dangerously elevated intracranial pressure.\n\nThis pattern may precede brain herniation.',
      correctLetter: 'B',
      correctOptionText:
        'A client with increased intracranial pressure whose heart rate decreases from 78/min to 48/min while systolic blood pressure increases from 132 to 178 mmHg.',
      correctExplanation:
        'The trend is more important than either vital sign alone.\n\nA falling heart rate combined with increasing systolic pressure is consistent with components of the Cushing response. This suggests worsening intracranial pressure and possible brainstem compression.\n\nImmediate escalation is required.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with a concussion reports a mild headache while reading.',
          explanation:
            'A mild headache may occur after concussion. Worsening headache, repeated vomiting, decreasing consciousness, unequal pupils, or new neurological deficits would be more concerning.',
        },
        {
          letter: 'C',
          text: 'A client recovering from meningitis reports photophobia when the room lights are turned on.',
          explanation:
            'Photophobia is a common manifestation of meningeal irritation.',
        },
        {
          letter: 'D',
          text: 'A client with migraine reports nausea accompanying unilateral headache.',
          explanation:
            'Unilateral headache with nausea is characteristic of migraine and is not necessarily evidence of neurological deterioration.',
        },
      ],
      closestDistractor:
        'Option A. Headache after head injury deserves monitoring, but option B contains objective evidence of potentially life-threatening intracranial deterioration.',
      nclexKeysReasoning:
        'Neurological priority questions frequently test change from baseline.\n\nWatch for: increasing BP + decreasing HR + neurological deterioration = increased ICP emergency.',
    }),
  },

  // ── Q107 — Pharmacology / Neurological ─────────────────────────────
  {
    category: 'Pharmacology',
    clientNeed: 'Pharmacological and Parenteral Therapies',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN reviews findings for four clients receiving phenytoin. Which finding requires priority follow-up?',
    options: [
      'Mild gingival enlargement.',
      'Increased facial hair growth.',
      'Nystagmus, slurred speech, and marked ataxia.',
      'A request for information about regular dental examinations.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Phenytoin toxicity commonly produces neurological manifestations, including nystagmus, ataxia, slurred speech, confusion, and impaired coordination.',
      correctLetter: 'C',
      correctOptionText: 'Nystagmus, slurred speech, and marked ataxia.',
      correctExplanation:
        'These findings suggest clinically significant phenytoin toxicity.\n\nThe client requires prompt assessment, review of medication administration and serum levels as prescribed, implementation of fall precautions, and notification of the appropriate RN/provider.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'Mild gingival enlargement.',
          explanation:
            'Gingival hyperplasia is a recognized long-term adverse effect of phenytoin. Good oral hygiene and dental care are important, but this is not the priority finding.',
        },
        {
          letter: 'B',
          text: 'Increased facial hair growth.',
          explanation:
            'Hirsutism can occur with chronic phenytoin therapy. It is not usually an acute toxicity finding.',
        },
        {
          letter: 'D',
          text: 'A request for information about regular dental examinations.',
          explanation:
            'Regular dental care is appropriate because of the risk for gingival hyperplasia.',
        },
      ],
      closestDistractor:
        'Option A. Gingival enlargement is strongly associated with phenytoin and may therefore attract the test-taker, but it is a chronic adverse effect rather than evidence of acute toxicity.',
      nclexKeysReasoning:
        'Phenytoin: gums/hirsutism = chronic effects. Nystagmus + ataxia + slurred speech = toxicity → priority.',
    }),
  },

  // ── Q108 — Adult Health / Infectious Diseases ──────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN receives report on four clients living with HIV. Which client should the nurse assess first?',
    options: [
      'A client with oral candidiasis who reports discomfort when eating.',
      'A client with chronic diarrhea who has lost 1 kg during the past week.',
      'A client with a CD4 count below 200 cells/mm³ who reports a dry cough, increasing dyspnea, and fever.',
      'A client receiving antiretroviral therapy who reports mild nausea after the morning dose.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Clients with advanced immunosuppression are at increased risk for opportunistic infections. Respiratory manifestations in a severely immunocompromised client raise concern for serious pulmonary infection and impaired oxygenation.',
      correctLetter: 'C',
      correctOptionText:
        'A client with a CD4 count below 200 cells/mm³ who reports a dry cough, increasing dyspnea, and fever.',
      correctExplanation:
        'This presentation is concerning for an opportunistic pulmonary infection such as Pneumocystis jirovecii pneumonia.\n\nThe presence of progressive dyspnea makes breathing the immediate priority. The client requires prompt respiratory assessment, oxygenation evaluation, and escalation.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with oral candidiasis who reports discomfort when eating.',
          explanation:
            'Oral candidiasis requires treatment and can impair nutritional intake, but it does not immediately threaten airway or breathing.',
        },
        {
          letter: 'B',
          text: 'A client with chronic diarrhea who has lost 1 kg during the past week.',
          explanation:
            'This requires evaluation for dehydration, infection, and nutritional compromise, but the progression is less immediately threatening than respiratory deterioration.',
        },
        {
          letter: 'D',
          text: 'A client receiving antiretroviral therapy who reports mild nausea after the morning dose.',
          explanation:
            'Mild gastrointestinal effects can occur with some antiretroviral regimens and are lower priority in this scenario.',
        },
      ],
      closestDistractor:
        'Option B. Both B and C may indicate significant complications of immunosuppression. However, respiratory compromise takes priority over chronic nutritional or gastrointestinal concerns.',
      nclexKeysReasoning:
        'When several complications are real, return to ABC.\n\nDyspnea outranks oral discomfort, chronic diarrhea, and mild medication intolerance.',
    }),
  },

  // ── Q109 — Pediatrics / Neuro ──────────────────────────────────────
  {
    category: 'Pediatrics',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN is caring for four children with neurological conditions. Which child requires priority assessment?',
    options: [
      'A child with cerebral palsy who has chronic muscle spasticity.',
      'A child with a ventriculoperitoneal shunt who has vomiting, irritability, and downward deviation of the eyes.',
      'A child with spina bifida who requires intermittent catheterization.',
      'A child with a seizure disorder who is sleepy after receiving the prescribed bedtime anticonvulsant.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'VP shunt obstruction or malfunction can cause recurrence of hydrocephalus and rapidly increasing intracranial pressure.\n\nVomiting, irritability, altered neurological status, headache, changes in consciousness, and abnormal eye findings can indicate shunt malfunction.',
      correctLetter: 'B',
      correctOptionText:
        'A child with a ventriculoperitoneal shunt who has vomiting, irritability, and downward deviation of the eyes.',
      correctExplanation:
        'These findings suggest increasing intracranial pressure caused by possible shunt malfunction.\n\nDownward deviation of the eyes, sometimes described as a setting-sun appearance, is particularly concerning in a child with hydrocephalus.\n\nUntreated increased ICP can progress to seizures, impaired consciousness, brain herniation, and death.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A child with cerebral palsy who has chronic muscle spasticity.',
          explanation:
            'Spasticity is an expected manifestation of cerebral palsy and is not described as a new deterioration.',
        },
        {
          letter: 'C',
          text: 'A child with spina bifida who requires intermittent catheterization.',
          explanation:
            'Neurogenic bladder management with intermittent catheterization may be part of routine care for a child with spina bifida.',
        },
        {
          letter: 'D',
          text: 'A child with a seizure disorder who is sleepy after receiving the prescribed bedtime anticonvulsant.',
          explanation:
            'Some anticonvulsants cause sedation. The finding should be monitored, but in this context it is less concerning than evidence of increasing ICP.',
        },
      ],
      closestDistractor:
        'Option D. Altered alertness can be neurologically concerning, but the timing after a sedating medication makes it less alarming than the cluster of findings in B.',
      nclexKeysReasoning:
        'With a VP shunt, ask: could the shunt be blocked or infected?\n\nVomiting + irritability + abnormal eye findings = possible increased ICP → priority.',
    }),
  },

  // ── Q110 — Adult Health / GI ───────────────────────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN is caring for four clients with gastrointestinal conditions. Which finding requires immediate follow-up?',
    options: [
      'A client with a small bowel obstruction who has intermittent cramping and high-pitched bowel sounds.',
      'A client with chronic constipation who reports abdominal fullness after eating.',
      'A client with a bowel obstruction whose previously severe colicky pain becomes constant and whose abdomen is rigid.',
      'A client with diverticulosis who reports occasional constipation.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'A change from intermittent colicky pain to constant severe pain with abdominal rigidity can indicate bowel ischemia, strangulation, or perforation with peritoneal irritation.\n\nThis represents deterioration from uncomplicated obstruction to a possible surgical emergency.',
      correctLetter: 'C',
      correctOptionText:
        'A client with a bowel obstruction whose previously severe colicky pain becomes constant and whose abdomen is rigid.',
      correctExplanation:
        'The important clue is the change in pain pattern.\n\nIntermittent cramping is expected with mechanical obstruction as the intestine contracts against the blockage. Constant pain and rigidity suggest compromised bowel tissue or perforation.\n\nThis requires immediate reporting and further evaluation.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with a small bowel obstruction who has intermittent cramping and high-pitched bowel sounds.',
          explanation:
            'These are characteristic manifestations of an early mechanical small-bowel obstruction. The client needs treatment, but these findings do not indicate the same degree of deterioration.',
        },
        {
          letter: 'B',
          text: 'A client with chronic constipation who reports abdominal fullness after eating.',
          explanation:
            'This is uncomfortable and requires management but is not immediately life-threatening.',
        },
        {
          letter: 'D',
          text: 'A client with diverticulosis who reports occasional constipation.',
          explanation:
            'Constipation may occur and requires routine management. There are no signs of acute inflammation, bleeding, or perforation.',
        },
      ],
      closestDistractor:
        'Option A. Both clients have bowel obstruction. The distinction is: colicky/intermittent pain = obstruction, versus constant pain + rigid abdomen = possible ischemia/perforation.',
      nclexKeysReasoning:
        'NCLEX loves change in pattern. Do not simply identify the diagnosis. Ask: has the condition changed from expected to dangerous? Here, the answer is yes.',
    }),
  },
  // ── Q111 — Mental Health / Anxiety and Trauma-Related Disorders ────
  {
    category: 'Mental Health',
    clientNeed: 'Psychosocial Integrity',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN is caring for four clients in an outpatient mental health program. Which client requires priority intervention?',
    options: [
      'A client with PTSD who avoids driving near the location of a previous motor vehicle crash.',
      'A client with PTSD who awakens from nightmares several nights each week.',
      'A client with PTSD who suddenly crouches beneath a table, appears terrified, and states that an attack is happening again.',
      'A client with PTSD who becomes uncomfortable when discussing the traumatic event during therapy.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'During a severe PTSD flashback, the client may temporarily experience the traumatic event as though it is occurring in the present.\n\nImmediate priorities are safety, reduction of environmental stimulation, calm communication, and reorientation to the present.',
      correctLetter: 'C',
      correctOptionText:
        'A client with PTSD who suddenly crouches beneath a table, appears terrified, and states that an attack is happening again.',
      correctExplanation:
        'This client is experiencing an acute flashback with impaired perception of present reality.\n\nThe nurse should remain calm, promote physical safety, use simple statements, and help orient the client to the current environment.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with PTSD who avoids driving near the location of a previous motor vehicle crash.',
          explanation:
            'Avoidance is a common manifestation of PTSD. It requires therapeutic intervention but does not represent the most immediate problem.',
        },
        {
          letter: 'B',
          text: 'A client with PTSD who awakens from nightmares several nights each week.',
          explanation:
            'Trauma-related nightmares are common and can significantly impair sleep, but the client is not currently in acute crisis.',
        },
        {
          letter: 'D',
          text: 'A client with PTSD who becomes uncomfortable when discussing the traumatic event during therapy.',
          explanation:
            'Emotional discomfort during trauma-focused discussion is not unexpected and should be addressed therapeutically.',
        },
      ],
      closestDistractor:
        'Option B. Repeated nightmares can cause significant impairment, but option C represents an acute episode in which safety and orientation are immediately needed.',
      nclexKeysReasoning:
        'Mental-health prioritization still follows safety and acute versus chronic.\n\nAcute loss of present orientation during a flashback takes priority over chronic PTSD manifestations.',
    }),
  },

  // ── Q112 — Adult Health (Oncology) / Hematologic Complications ─────
  {
    category: 'Adult Health',
    clientNeed: 'Safety and Infection Control',
    difficulty: 'easy',
    questionText:
      'The LPN/LVN is reviewing care for four clients with chemotherapy-induced bone marrow suppression. Which situation requires intervention?',
    options: [
      'A client with thrombocytopenia uses a soft-bristled toothbrush.',
      'A client with severe neutropenia keeps a vase of fresh flowers beside the bed.',
      'A client with anemia schedules rest periods between activities.',
      'A client with thrombocytopenia uses an electric razor.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'Severe neutropenia substantially increases infection risk. Fresh flowers, plants, standing water, and soil can harbor microorganisms and may be restricted according to protective-care protocols.',
      correctLetter: 'B',
      correctOptionText:
        'A client with severe neutropenia keeps a vase of fresh flowers beside the bed.',
      correctExplanation:
        'The client\'s impaired immune defenses increase vulnerability to environmental microorganisms.\n\nThe nurse should follow the facility\'s neutropenic/protective precautions and remove or restrict potential environmental sources of infection according to policy.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with thrombocytopenia uses a soft-bristled toothbrush.',
          explanation:
            'This reduces gum trauma and bleeding in thrombocytopenic clients.',
        },
        {
          letter: 'C',
          text: 'A client with anemia schedules rest periods between activities.',
          explanation:
            'This appropriately conserves energy for a client experiencing anemia-related fatigue.',
        },
        {
          letter: 'D',
          text: 'A client with thrombocytopenia uses an electric razor.',
          explanation:
            'An electric razor reduces the likelihood of skin cuts and bleeding and is appropriate for thrombocytopenia.',
        },
      ],
      closestDistractor:
        'Option A. Because oral mucosa can harbor bacteria, this may initially attract attention. However, a soft toothbrush is specifically used to reduce trauma while maintaining oral hygiene.',
      nclexKeysReasoning:
        'Remember: neutropenia → infection precautions; thrombocytopenia → bleeding precautions; anemia → energy conservation.',
    }),
  },

  // ── Q113 — Pharmacology / Psychiatric Medications ─────────────────
  {
    category: 'Pharmacology',
    clientNeed: 'Pharmacological and Parenteral Therapies',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN receives telephone messages from four clients taking antidepressants. Which client requires priority follow-up?',
    options: [
      'A client taking phenelzine who reports a severe occipital headache and palpitations after eating aged cheese.',
      'A client taking sertraline who reports mild nausea during the first week of therapy.',
      'A client taking bupropion who reports dry mouth.',
      'A client taking trazodone who reports drowsiness at bedtime.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'MAO inhibitors interact with tyramine-rich foods and can precipitate a potentially life-threatening hypertensive crisis.\n\nSevere headache, palpitations, marked hypertension, diaphoresis, chest pain, and neurological symptoms are warning findings.',
      correctLetter: 'A',
      correctOptionText:
        'A client taking phenelzine who reports a severe occipital headache and palpitations after eating aged cheese.',
      correctExplanation:
        'Aged cheese contains significant tyramine.\n\nMAO inhibition prevents normal breakdown of tyramine, which can cause excessive catecholamine release and severe hypertension.\n\nThe severe headache and palpitations following tyramine exposure strongly suggest hypertensive crisis and require immediate evaluation.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'A client taking sertraline who reports mild nausea during the first week of therapy.',
          explanation:
            'Gastrointestinal effects commonly occur when SSRIs are initiated and often improve with continued therapy.',
        },
        {
          letter: 'C',
          text: 'A client taking bupropion who reports dry mouth.',
          explanation:
            'Dry mouth can occur and should be managed, but it is not the highest-priority finding.',
        },
        {
          letter: 'D',
          text: 'A client taking trazodone who reports drowsiness at bedtime.',
          explanation:
            'Sedation is common with trazodone and is one reason it is frequently administered at bedtime.',
        },
      ],
      closestDistractor:
        'Option B. SSRI adverse effects are important, but mild nausea is expected and does not suggest serotonin syndrome.',
      nclexKeysReasoning:
        'MAOI questions: phenelzine/tranylcypromine + tyramine + severe headache = hypertensive crisis.\n\nDo not mistake a severe medication-food interaction for a routine adverse effect.',
    }),
  },

  // ── Q114 — Maternal & Newborn Health / Postpartum Care ────────────
  {
    category: 'Maternal & Newborn Health',
    clientNeed: 'Health Promotion and Maintenance',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN reviews records for four postpartum clients. Which situation requires priority clarification?',
    options: [
      'An Rh-negative, unsensitized client who delivered an Rh-positive newborn has no prescription documented for Rho(D) immune globulin.',
      'An Rh-positive client who delivered an Rh-negative newborn has no prescription for Rho(D) immune globulin.',
      'An Rh-negative client whose newborn is Rh-negative is preparing for discharge without Rho(D) immune globulin.',
      'An Rh-positive client asks why blood typing was performed during pregnancy.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Rho(D) immune globulin prevents Rh sensitization in an Rh-negative, unsensitized client who may have been exposed to Rh-positive fetal blood.\n\nPostpartum administration is generally indicated when the newborn is Rh-positive and should occur within the recommended postpartum time frame.',
      correctLetter: 'A',
      correctOptionText:
        'An Rh-negative, unsensitized client who delivered an Rh-positive newborn has no prescription documented for Rho(D) immune globulin.',
      correctExplanation:
        'This client is at risk of developing antibodies against Rh-positive erythrocytes.\n\nSensitization can create serious complications in future pregnancies with an Rh-positive fetus. The missing postpartum prophylaxis therefore requires clarification before discharge.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'An Rh-positive client who delivered an Rh-negative newborn has no prescription for Rho(D) immune globulin.',
          explanation:
            'The parent is Rh positive and therefore does not require Rho(D) immune globulin for Rh incompatibility prevention.',
        },
        {
          letter: 'C',
          text: 'An Rh-negative client whose newborn is Rh-negative is preparing for discharge without Rho(D) immune globulin.',
          explanation:
            'Because the newborn is also Rh negative, postpartum Rh sensitization prophylaxis is generally unnecessary.',
        },
        {
          letter: 'D',
          text: 'An Rh-positive client asks why blood typing was performed during pregnancy.',
          explanation:
            'This represents a teaching opportunity rather than an immediate safety concern.',
        },
      ],
      closestDistractor:
        'Option C. The parent is Rh negative, which may make this option seem concerning. The newborn\'s Rh status matters: if both are Rh negative, postpartum RhIG is not indicated for this purpose.',
      nclexKeysReasoning:
        'Ask two questions: is the mother Rh negative and unsensitized? Is the newborn Rh positive? If yes → think postpartum Rho(D) immune globulin.',
    }),
  },

  // ── Q115 — Adult Health / GI (Basic Care and Comfort) ─────────────
  {
    category: 'Adult Health',
    clientNeed: 'Basic Care and Comfort',
    difficulty: 'easy',
    questionText:
      'The LPN/LVN is caring for four clients with nasogastric tubes. Which situation requires immediate intervention?',
    options: [
      'A client with an NG tube to low intermittent suction reports dry mouth.',
      'A client with gastric decompression has green-brown drainage in the collection container.',
      'A client receiving an NG tube feeding develops coughing, cyanosis, and respiratory distress.',
      'A client with an NG tube reports mild throat irritation.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Coughing, cyanosis, and respiratory distress during enteral feeding suggest aspiration or airway compromise.\n\nFeeding should not continue when aspiration is suspected.',
      correctLetter: 'C',
      correctOptionText:
        'A client receiving an NG tube feeding develops coughing, cyanosis, and respiratory distress.',
      correctExplanation:
        'The client\'s airway and breathing are immediately threatened.\n\nThe feeding should be stopped promptly, the client\'s respiratory status assessed, appropriate positioning/support provided, and the change escalated according to scope and facility protocol.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with an NG tube to low intermittent suction reports dry mouth.',
          explanation:
            'Dry mouth commonly occurs when clients have NG tubes, especially when oral intake is limited. Frequent oral care can improve comfort.',
        },
        {
          letter: 'B',
          text: 'A client with gastric decompression has green-brown drainage in the collection container.',
          explanation:
            'Gastric drainage may vary in appearance. The finding is not necessarily abnormal in a client undergoing decompression.',
        },
        {
          letter: 'D',
          text: 'A client with an NG tube reports mild throat irritation.',
          explanation:
            'Minor throat and nasal irritation can occur because of the presence of the tube.',
        },
      ],
      closestDistractor:
        'Option B. Drainage color may appear concerning, but the client in C has direct evidence of compromised breathing.',
      nclexKeysReasoning:
        'Whenever feeding is occurring and the client develops coughing + cyanosis + respiratory distress, think aspiration → stop feeding → airway/breathing priority.',
    }),
  },
  // ── Q116 — Pediatrics / Cardiac ────────────────────────────────────
  {
    category: 'Pediatrics',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN is caring for four children with inflammatory disorders. Which child should the nurse assess first?',
    options: [
      'A child with Kawasaki disease who has red cracked lips and a strawberry tongue.',
      'A child with rheumatic fever who reports migratory joint discomfort.',
      'A child with Kawasaki disease who develops chest discomfort and an irregular heart rhythm.',
      'A child with juvenile idiopathic arthritis who reports morning joint stiffness.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Kawasaki disease can affect the coronary arteries and myocardium. Cardiac complications are the major source of morbidity and can include coronary artery aneurysms, myocarditis, ischemia, and dysrhythmias.',
      correctLetter: 'C',
      correctOptionText:
        'A child with Kawasaki disease who develops chest discomfort and an irregular heart rhythm.',
      correctExplanation:
        'These findings suggest possible cardiac involvement and are significantly more concerning than the expected mucocutaneous manifestations of Kawasaki disease.\n\nAn irregular rhythm can impair cardiac output, and chest discomfort may indicate myocardial or coronary involvement.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A child with Kawasaki disease who has red cracked lips and a strawberry tongue.',
          explanation:
            'These are classic manifestations of Kawasaki disease and support the diagnosis but do not by themselves indicate acute cardiac deterioration.',
        },
        {
          letter: 'B',
          text: 'A child with rheumatic fever who reports migratory joint discomfort.',
          explanation:
            'Migratory polyarthritis can occur with rheumatic fever. The child still requires treatment and monitoring for cardiac involvement, but the finding described is not immediately unstable.',
        },
        {
          letter: 'D',
          text: 'A child with juvenile idiopathic arthritis who reports morning joint stiffness.',
          explanation:
            'Morning stiffness is a characteristic chronic manifestation and is lower priority.',
        },
      ],
      closestDistractor:
        'Option B. Rheumatic fever can also cause serious cardiac complications. However, option B describes joint manifestations only, while option C provides actual evidence of possible cardiac compromise.',
      nclexKeysReasoning:
        'Do not prioritize the diagnosis alone. Prioritize the complication currently occurring.\n\nKawasaki + irregular rhythm/chest symptoms = cardiac complication → first.',
    }),
  },

  // ── Q117 — Health Promotion & Maintenance / Chronic Disease Mgmt ───
  {
    category: 'Health Promotion & Maintenance',
    clientNeed: 'Health Promotion and Maintenance',
    difficulty: 'easy',
    questionText:
      'The LPN/LVN is reinforcing foot-care teaching with four clients who have diabetes mellitus. Which statement requires immediate correction?',
    options: [
      '"I\'ll inspect the bottoms of my feet with a mirror every day."',
      '"I\'ll test bath water with my elbow before getting in."',
      '"I\'ll use a heating pad on low if my feet feel cold at night."',
      '"I\'ll wear clean socks and properly fitted shoes."',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Peripheral neuropathy can reduce a diabetic client\'s ability to perceive temperature and pain. Direct heat sources can therefore cause significant burns without the client recognizing the injury.',
      correctLetter: 'C',
      correctOptionText: '"I\'ll use a heating pad on low if my feet feel cold at night."',
      correctExplanation:
        'Even a low setting can cause thermal injury when protective sensation is impaired.\n\nClients should avoid heating pads, hot-water bottles, and other direct heat sources on the feet.',
      incorrectOptions: [
        {
          letter: 'A',
          text: '"I\'ll inspect the bottoms of my feet with a mirror every day."',
          explanation:
            'This is appropriate because neuropathy can allow injuries to go unnoticed.',
        },
        {
          letter: 'B',
          text: '"I\'ll test bath water with my elbow before getting in."',
          explanation:
            'This helps prevent burns when sensation in the feet may be impaired.',
        },
        {
          letter: 'D',
          text: '"I\'ll wear clean socks and properly fitted shoes."',
          explanation:
            'These reduce friction, pressure injury, and skin trauma.',
        },
      ],
      closestDistractor:
        'Option B. Temperature testing is appropriate because it uses an area with more reliable sensation rather than placing neuropathic feet directly into potentially hot water.',
      nclexKeysReasoning:
        'Diabetic neuropathy means the client may not feel injury. Therefore avoid: heating pads, hot-water bottles, barefoot walking, and very hot water.',
    }),
  },

  // ── Q118 — Critical Care / Vascular Access ─────────────────────────
  {
    category: 'Critical Care',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN is assisting with care of clients who have central venous access devices. Which finding requires immediate intervention?',
    options: [
      'A client reports mild tenderness at a newly inserted central line site.',
      'A client with a PICC has a transparent dressing that is clean, dry, and intact.',
      'A client develops abrupt dyspnea and chest pain shortly after a central line connection becomes disconnected.',
      'A client asks whether the catheter should be kept dry while bathing.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'An open or disconnected central venous catheter can permit air to enter the venous circulation, causing a venous air embolism.\n\nRespiratory distress, chest pain, tachycardia, hypotension, or neurological changes after catheter disconnection require immediate action.',
      correctLetter: 'C',
      correctOptionText:
        'A client develops abrupt dyspnea and chest pain shortly after a central line connection becomes disconnected.',
      correctExplanation:
        'The timing and symptoms strongly suggest air embolism.\n\nAir entering the venous circulation can travel to the right side of the heart and pulmonary circulation, obstructing blood flow and impairing oxygenation and cardiac output.\n\nThe nurse should immediately prevent further air entry, call for assistance, provide oxygen/supportive measures as appropriate, and follow emergency protocol.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client reports mild tenderness at a newly inserted central line site.',
          explanation:
            'Some localized discomfort can occur after recent catheter placement. Increasing pain, erythema, drainage, swelling, or fever would be more concerning.',
        },
        {
          letter: 'B',
          text: 'A client with a PICC has a transparent dressing that is clean, dry, and intact.',
          explanation:
            'This is an expected and desired finding.',
        },
        {
          letter: 'D',
          text: 'A client asks whether the catheter should be kept dry while bathing.',
          explanation:
            'This requires teaching regarding catheter protection and keeping the dressing dry, but it is not an emergency.',
        },
      ],
      closestDistractor:
        'Option A. Central-line tenderness deserves monitoring because infection or thrombosis can occur, but the abrupt respiratory symptoms following disconnection represent a much more immediate threat.',
      nclexKeysReasoning:
        'Look at timing: central line disconnects → client immediately develops dyspnea/chest pain. Think: air embolism → ABC emergency.',
    }),
  },

  // ── Q119 — Fundamentals / Abuse & Neglect ──────────────────────────
  {
    category: 'Fundamentals',
    clientNeed: 'Safety and Infection Control',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN is caring for four clients in a community clinic. Which situation requires priority action?',
    options: [
      'An older adult reports that an adult child occasionally becomes impatient when helping with bathing.',
      'A school-aged child has several bruises over the shins after beginning soccer practice.',
      'An older adult quietly states that a caregiver withholds food and medication when the client "causes trouble."',
      'An adolescent reports frequent arguments with a parent about curfew.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Withholding necessary food or prescribed medication from a dependent adult represents neglect and may also constitute abuse.\n\nNurses must recognize suspected maltreatment, protect the client\'s immediate safety, document objective findings, and follow applicable reporting requirements and facility policy.',
      correctLetter: 'C',
      correctOptionText:
        'An older adult quietly states that a caregiver withholds food and medication when the client "causes trouble."',
      correctExplanation:
        'This is a direct disclosure of potentially dangerous caregiver behavior.\n\nWithholding food can cause malnutrition and dehydration, while withholding essential medication can cause deterioration of chronic or acute illness.\n\nThe nurse should assess immediate safety and follow mandatory reporting and escalation procedures applicable to the setting.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'An older adult reports that an adult child occasionally becomes impatient when helping with bathing.',
          explanation:
            'This deserves further assessment because caregiver stress can escalate, but impatience alone does not establish the immediate physical danger described in C.',
        },
        {
          letter: 'B',
          text: 'A school-aged child has several bruises over the shins after beginning soccer practice.',
          explanation:
            'Bruising over bony prominences can occur normally in active children. The nurse should consider location, pattern, developmental stage, explanation, and other findings before suspecting abuse.',
        },
        {
          letter: 'D',
          text: 'An adolescent reports frequent arguments with a parent about curfew.',
          explanation:
            'Parent-adolescent disagreements about limits can be developmentally common and do not independently indicate maltreatment.',
        },
      ],
      closestDistractor:
        'Option A. Caregiver frustration may warrant further exploration, but C contains a direct report of harmful deprivation.',
      nclexKeysReasoning:
        'Do not wait for dramatic physical injuries. Food withheld + medications withheld = neglect with immediate health consequences. Safety comes first.',
    }),
  },

  // ── Q120 — Leadership & Management / Assignment & Supervision ─────
  {
    category: 'Leadership & Management',
    clientNeed: 'Management of Care',
    difficulty: 'hard',
    questionText:
      'An experienced LPN/LVN is caring for four stable clients under the supervision of an RN. Which change in condition should the LPN/LVN report to the RN first?',
    options: [
      'A client with chronic heart failure reports needing an additional pillow while sleeping during the past week.',
      'A client with osteoarthritis requests the prescribed PRN analgesic before physical therapy.',
      'A client with a recent lower-extremity fracture develops confusion, tachypnea, and petechiae over the upper chest.',
      'A client with chronic anemia reports fatigue while bathing.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Fat embolism syndrome is a serious complication associated particularly with long-bone and pelvic fractures.\n\nClassic manifestations include respiratory distress or tachypnea, neurological changes, and a petechial rash, commonly over the chest, neck, axillae, or conjunctiva.',
      correctLetter: 'C',
      correctOptionText:
        'A client with a recent lower-extremity fracture develops confusion, tachypnea, and petechiae over the upper chest.',
      correctExplanation:
        'This cluster strongly suggests fat embolism syndrome.\n\nThe neurological change and respiratory abnormality indicate systemic involvement, while the petechial rash is a characteristic clue.\n\nThe client can deteriorate rapidly from hypoxemia and requires immediate RN/provider notification and urgent evaluation.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with chronic heart failure reports needing an additional pillow while sleeping during the past week.',
          explanation:
            'Increasing orthopnea may indicate gradual fluid accumulation and should be assessed and reported. However, the change has occurred over a week and is less immediately threatening than the acute multisystem findings in C.',
        },
        {
          letter: 'B',
          text: 'A client with osteoarthritis requests the prescribed PRN analgesic before physical therapy.',
          explanation:
            'Pre-medication before activity may improve participation in therapy and is not an unexpected finding.',
        },
        {
          letter: 'D',
          text: 'A client with chronic anemia reports fatigue while bathing.',
          explanation:
            'Activity intolerance and fatigue are common manifestations of anemia. The finding should be monitored, but no acute deterioration is described.',
        },
      ],
      closestDistractor:
        'Option A. Increasing orthopnea can indicate worsening heart failure and therefore deserves attention. However, C demonstrates an acute potentially fatal complication involving both respiratory and neurological systems.',
      nclexKeysReasoning:
        'Recent long-bone fracture + confusion + tachypnea/hypoxemia + petechial rash = fat embolism syndrome.\n\nFor an LPN/LVN priority question, remember: recognizing an unstable change and promptly reporting/escalating it to the RN is absolutely within the LPN/LVN role.',
    }),
  },
];

// ── Super admin attribution ────────────────────────────────────────────
const SUPERADMIN_EMAIL = process.env.SUPERADMIN_EMAIL || 'oluwalayomi2011@gmail.com';

// ── Main ────────────────────────────────────────────────────────────────
async function main() {
  log(`Mode: ${APPLY ? 'APPLY (will insert)' : 'DRY-RUN (no writes)'}`);
  log(`Questions to insert: ${questions.length}`);

  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);

  const Question = require(path.resolve(__dirname, '../server/models/Question'));
  const User = require(path.resolve(__dirname, '../server/models/user'));

  const superAdmin = await User.findOne({ email: SUPERADMIN_EMAIL });
  if (!superAdmin) {
    log(`ERROR: super admin not found for email "${SUPERADMIN_EMAIL}"`);
    await mongoose.disconnect();
    process.exit(1);
  }
  log(`Attributing uploads to: ${superAdmin.email} (${superAdmin._id})`);

  let inserted = 0;
  let skipped = 0;

  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    const existing = await Question.findOne({ questionText: q.questionText });
    if (existing) {
      log(`  [${i + 1}/${questions.length}] SKIP (already exists): ${q.questionText.substring(0, 60)}...`);
      skipped++;
      continue;
    }

    if (APPLY) {
      const doc = await Question.create({
        type: 'multiple-choice',
        programType: 'NCLEX-PN',
        category: q.category,
        clientNeed: q.clientNeed,
        difficulty: q.difficulty,
        questionText: q.questionText,
        options: q.options,
        correctAnswer: q.correctAnswer,
        rationale: q.rationale,
        isDraft: false,
        reviewed: true,
        reviewedAt: new Date(),
        isNextGen: false,
        uploadedBy: superAdmin._id,
      });
      log(`  [${i + 1}/${questions.length}] INSERTED (${doc._id}): ${q.questionText.substring(0, 60)}...`);
      inserted++;
    } else {
      log(`  [${i + 1}/${questions.length}] WOULD INSERT: ${q.questionText.substring(0, 60)}...`);
      inserted++;
    }
  }

  log('─'.repeat(60));
  log(`Done. ${APPLY ? 'Inserted' : 'Would insert'}: ${inserted}, skipped: ${skipped}`);

  const pnCount = await Question.countDocuments({ programType: 'NCLEX-PN' });
  log(`Total NCLEX-PN questions in DB: ${pnCount}`);

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('FATAL:', err);
  process.exit(1);
});
