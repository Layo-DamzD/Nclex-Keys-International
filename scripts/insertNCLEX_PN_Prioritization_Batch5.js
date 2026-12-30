/**
 * insertNCLEX_PN_Prioritization_Batch5.js
 * ─────────────────────────────────────────
 * Inserts 10 NCLEX-PN prioritization questions (Batch 5, Q41–Q50) into
 * the Question collection. LPN/LVN "who to assess first / requires
 * immediate follow-up / priority intervention" scenarios across:
 *   - Adult Health (Hematology, Neurological, GI, Renal, Endocrine)
 *   - Maternal & Newborn Health (Labor and Delivery)
 *   - Pediatrics (Cardiovascular Disorders)
 *   - Pharmacology (Antibiotics)
 *   - Mental Health (Eating Disorders)
 *   - Leadership & Management (Delegation and Supervision)
 *
 * Source content provided by user (Batch 3A: Q41–Q50).
 *
 * All questions:
 *   - type: 'multiple-choice'
 *   - programType: 'NCLEX-PN'
 *   - isDraft: false
 *   - reviewed: true (ready for student use)
 *
 * RATIONALE FORMAT (matches user's Batch 3A paste — uses the explicit
 * "CORRECT OPTION" and "INCORRECT OPTIONS" labels, with each incorrect
 * option on its own line followed by its explanation as a paragraph):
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
 *   <LETTER>. <option text>
 *
 *   <explanation paragraph(s)>
 *
 *   **NURSING EXAM KEYS REASONING**
 *
 *   <reasoning paragraph(s)>
 *
 * Idempotent: skips insertion if a question with the same questionText
 * already exists (so re-running won't create duplicates).
 *
 * USAGE:
 *   node scripts/insertNCLEX_PN_Prioritization_Batch5.js              # dry-run
 *   node scripts/insertNCLEX_PN_Prioritization_Batch5.js --apply       # insert
 */

const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

const argv = process.argv.slice(2);
const APPLY = argv.includes('--apply');

const log = (...args) => console.log(`[insert-pn-batch5]`, ...args);

// ── Rationale composer (user's preferred Batch 3A format) ──────────────
// Output uses the explicit "CORRECT OPTION" and "INCORRECT OPTIONS" labels
// (NOT "CORRECT" / "INCORRECT"). Each incorrect option is followed by its
// own explanation paragraph (not a single-line em-dash bullet).
function composeRationale({
  majorConcept,
  correctLetter,
  correctOptionText,
  correctExplanation,
  incorrectOptions, // [{ letter, text, explanation }]
  closestDistractor, // { letter, text, explanation }
  nclexKeysReasoning, // string (may be multi-paragraph — newlines preserved)
}) {
  const lines = [];
  lines.push('**MAJOR CONCEPT**');
  lines.push('');
  // Split multi-paragraph text on \n\n and push each as its own paragraph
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
  lines.push(`${closestDistractor.letter.toUpperCase()}. ${closestDistractor.text}`);
  lines.push('');
  closestDistractor.explanation.split(/\n\n+/).forEach((p) => {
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

// ── The 10 questions (Q41–Q50) ────────────────────────────────────────
const questions = [
  // ── Q41 — Adult Health / Hematology ─────────────────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN receives report on four clients with hematologic disorders. Which client should the nurse assess first?',
    options: [
      'A client with iron-deficiency anemia who reports fatigue when walking to the bathroom.',
      'A client with sickle cell disease receiving IV fluids who reports pain rated 8/10 in both legs.',
      'A client with acute leukemia whose temperature is 38.2\u00b0C (100.8\u00b0F) and absolute neutrophil count is 280/mm\u00b3.',
      'A client with chronic thrombocytopenia who has several small ecchymotic areas on the forearms.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'An absolute neutrophil count below 500/mm\u00b3 indicates severe neutropenia.\n\nA fever in a severely neutropenic client is a medical emergency because infection may progress rapidly to sepsis despite minimal or absent local inflammatory findings.\n\nA neutropenic client may not produce pus, marked redness, or a substantial leukocytosis. Fever may be the earliest sign of a serious infection.',
      correctLetter: 'C',
      correctOptionText:
        'A client with acute leukemia whose temperature is 38.2\u00b0C (100.8\u00b0F) and absolute neutrophil count is 280/mm\u00b3.',
      correctExplanation:
        'The client has severe neutropenia accompanied by fever.\n\nWith an ANC of 280/mm\u00b3, the client\'s ability to mount an effective immune response is severely impaired. Infection can progress rapidly to bacteremia, sepsis, and septic shock.\n\nThe LPN/LVN should promptly assess the client and report the findings to the RN/provider. Cultures and prompt antimicrobial therapy may be anticipated according to facility protocol and prescriptions.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with iron-deficiency anemia who reports fatigue when walking to the bathroom.',
          explanation:
            'Fatigue and decreased activity tolerance are common manifestations of anemia because reduced hemoglobin decreases oxygen-carrying capacity.\n\nThis requires management but does not indicate immediate deterioration.',
        },
        {
          letter: 'B',
          text: 'A client with sickle cell disease receiving IV fluids who reports pain rated 8/10 in both legs.',
          explanation:
            'Severe pain is common during a vaso-occlusive episode and requires prompt pain management, hydration, and assessment.\n\nHowever, no respiratory, neurological, or hemodynamic instability is described.',
        },
        {
          letter: 'D',
          text: 'A client with chronic thrombocytopenia who has several small ecchymotic areas on the forearms.',
          explanation:
            'Bruising is expected with thrombocytopenia.\n\nActive uncontrolled bleeding, neurological changes, hematemesis, melena, or other manifestations of major hemorrhage would require greater urgency.',
        },
      ],
      closestDistractor: {
        letter: 'B',
        text: 'A client with sickle cell disease and severe bilateral leg pain.',
        explanation:
          'Severe pain requires prompt treatment, but febrile severe neutropenia carries an immediate risk of overwhelming infection and sepsis.',
      },
      nclexKeysReasoning:
        'Look beyond symptom severity.\n\nPain 8/10 is important, but:\n\nANC 280/mm\u00b3 + fever = febrile neutropenia.\n\nSevere neutropenia + fever takes priority because infection can become life-threatening very rapidly.',
    }),
  },

  // ── Q42 — Adult Health / Neurological ───────────────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN is caring for four clients on a neurological unit. Which finding requires the most immediate follow-up?',
    options: [
      'A client with a spinal cord injury at T10 who has not had a bowel movement for 3 days.',
      'A client with Bell palsy who cannot completely close the affected eye.',
      'A client following a head injury whose Glasgow Coma Scale score has decreased from 14 to 11 during the past hour.',
      'A client with myasthenia gravis who reports increased fatigue after physical therapy.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'A declining level of consciousness is one of the most important indicators of neurological deterioration following a head injury.\n\nA decrease in Glasgow Coma Scale score may indicate increasing intracranial pressure, expanding intracranial bleeding, cerebral edema, or worsening cerebral perfusion.\n\nThe trend is more important than a single isolated neurological finding.',
      correctLetter: 'C',
      correctOptionText:
        'A client following a head injury whose Glasgow Coma Scale score has decreased from 14 to 11 during the past hour.',
      correctExplanation:
        'A three-point decline represents significant neurological deterioration.\n\nThe client requires immediate reassessment of neurological and respiratory status and prompt reporting to the RN/provider.\n\nAdditional changes such as pupil abnormalities, vomiting, worsening headache, abnormal posturing, bradycardia, or altered respiratory patterns would further support concern for increased intracranial pressure.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with a spinal cord injury at T10 who has not had a bowel movement for 3 days.',
          explanation:
            'Constipation and neurogenic bowel dysfunction commonly occur following spinal cord injury.\n\nA bowel management program is needed, but this does not take priority over acute neurological deterioration.',
        },
        {
          letter: 'B',
          text: 'A client with Bell palsy who cannot completely close the affected eye.',
          explanation:
            'Incomplete eyelid closure places the cornea at risk for drying and injury.\n\nEye protection and lubrication are important, but the finding is expected with facial nerve dysfunction and is not as urgent as a declining GCS.',
        },
        {
          letter: 'D',
          text: 'A client with myasthenia gravis who reports increased fatigue after physical therapy.',
          explanation:
            'Muscle weakness often worsens with activity in myasthenia gravis.\n\nDifficulty swallowing, weak cough, inability to manage secretions, or respiratory weakness would indicate a much higher priority.',
        },
      ],
      closestDistractor: {
        letter: 'D',
        text: 'A client with myasthenia gravis who reports increased fatigue.',
        explanation:
          'Myasthenia gravis can progress to respiratory compromise, but simple fatigue after exertion is expected.\n\nA rapidly declining GCS following head trauma is an actual neurological change requiring immediate action.',
      },
      nclexKeysReasoning:
        'Neurological questions love trends.\n\nGCS 14 \u2192 11 in one hour = deterioration.\n\nA declining level of consciousness after head trauma should never be considered an expected finding.',
    }),
  },

  // ── Q43 — Maternal & Newborn Health / Labor and Delivery ────────────
  {
    category: 'Maternal & Newborn Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN is assisting the RN with clients in labor. Which finding should the LPN/LVN report immediately?',
    options: [
      'A client at 5 cm dilation who reports increasing rectal pressure with contractions.',
      'A client receiving oxytocin who has contractions lasting 95 seconds and occurring every 1\u00bd minutes.',
      'A client at 8 cm dilation who reports shaking and nausea.',
      'A client in early labor who has blood-tinged mucus after a vaginal examination.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'Oxytocin can cause excessive uterine activity.\n\nMore than five contractions in 10 minutes, averaged over 30 minutes, is uterine tachysystole.\n\nExcessively frequent or prolonged contractions can decrease uteroplacental blood flow because placental perfusion occurs primarily during uterine relaxation.',
      correctLetter: 'B',
      correctOptionText:
        'A client receiving oxytocin who has contractions lasting 95 seconds and occurring every 1\u00bd minutes.',
      correctExplanation:
        'This contraction pattern indicates excessive uterine activity.\n\nThe uterus has inadequate relaxation time between contractions, which can reduce fetal oxygenation.\n\nThe LPN/LVN should promptly report the finding and assist with interventions according to scope, prescriptions, and facility protocol.\n\nFetal heart rate status must also be evaluated because tachysystole becomes especially concerning when associated with abnormal fetal heart rate patterns.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client at 5 cm dilation who reports increasing rectal pressure with contractions.',
          explanation:
            'Increasing pelvic or rectal pressure may occur as labor progresses and the presenting part descends.\n\nThe finding requires ongoing assessment but is not necessarily abnormal.',
        },
        {
          letter: 'C',
          text: 'A client at 8 cm dilation who reports shaking and nausea.',
          explanation:
            'Shaking, nausea, increased pressure, and emotional changes can occur during advanced labor and transition.\n\nThese findings alone do not indicate a complication.',
        },
        {
          letter: 'D',
          text: 'A client in early labor who has blood-tinged mucus after a vaginal examination.',
          explanation:
            'A small amount of blood-tinged mucus may occur because of cervical change or manipulation during vaginal examination.\n\nHeavy or persistent bright-red bleeding would be more concerning.',
        },
      ],
      closestDistractor: {
        letter: 'A',
        text: 'Increasing rectal pressure.',
        explanation:
          'Rectal pressure can suggest fetal descent and advancing labor and deserves assessment.\n\nHowever, excessive uterine activity during oxytocin administration threatens uteroplacental perfusion.',
      },
      nclexKeysReasoning:
        'Oxytocin + contractions too frequent or too long = recognize tachysystole.\n\nThe uterus needs relaxation time for placental perfusion.\n\nThink:\n\nToo many contractions \u2192 less fetal recovery time \u2192 possible fetal compromise.',
    }),
  },

  // ── Q44 — Pediatrics / Cardiovascular Disorders ─────────────────────
  {
    category: 'Pediatrics',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN is caring for four children with cardiac disorders. Which child should the nurse assess first?',
    options: [
      'A toddler with tetralogy of Fallot who becomes intensely cyanotic and irritable after crying.',
      'An infant with a ventricular septal defect who tires during feedings and requires frequent rest periods.',
      'A school-aged child with rheumatic fever who reports migrating knee discomfort.',
      'An adolescent with repaired congenital heart disease who reports fatigue after physical therapy.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Children with tetralogy of Fallot may experience acute hypercyanotic episodes, often called tet spells.\n\nCrying, feeding, defecating, or other activities can increase oxygen demand and worsen right-to-left shunting.\n\nSevere cyanosis represents decreased pulmonary blood flow and inadequate systemic oxygenation.',
      correctLetter: 'A',
      correctOptionText:
        'A toddler with tetralogy of Fallot who becomes intensely cyanotic and irritable after crying.',
      correctExplanation:
        'The toddler is experiencing acute hypoxemia consistent with a hypercyanotic episode.\n\nThe child requires immediate intervention.\n\nThe knee-chest position may be used to increase systemic vascular resistance and reduce right-to-left shunting. The nurse should calm the child and assist with prescribed oxygen and other therapies.\n\nPersistent severe hypoxemia requires rapid escalation.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'An infant with a ventricular septal defect who tires during feedings and requires frequent rest periods.',
          explanation:
            'Feeding intolerance and fatigue can occur in infants with significant congenital heart disease.\n\nRest periods and smaller, more frequent feedings may be needed.\n\nThe finding is important but is not an acute deterioration.',
        },
        {
          letter: 'C',
          text: 'A school-aged child with rheumatic fever who reports migrating knee discomfort.',
          explanation:
            'Migratory polyarthritis is a recognized manifestation of acute rheumatic fever.\n\nPain management is needed, but the finding does not indicate immediate hypoxemia.',
        },
        {
          letter: 'D',
          text: 'An adolescent with repaired congenital heart disease who reports fatigue after physical therapy.',
          explanation:
            'Fatigue after activity requires evaluation but is less urgent than intense cyanosis.',
        },
      ],
      closestDistractor: {
        letter: 'B',
        text: 'An infant with a VSD who tires during feeding.',
        explanation:
          'Feeding is significant exertion for an infant with cardiac disease.\n\nHowever, option A describes acute hypoxemia occurring now.',
      },
      nclexKeysReasoning:
        'Tetralogy of Fallot + sudden intense cyanosis = hypercyanotic spell.\n\nThink oxygenation first.\n\nKnee-chest positioning is a classic immediate intervention.',
    }),
  },

  // ── Q45 — Pharmacology / Antibiotics ────────────────────────────────
  {
    category: 'Pharmacology',
    clientNeed: 'Pharmacological and Parenteral Therapies',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN is monitoring four clients receiving antibiotics. Which client requires immediate intervention?',
    options: [
      'A client receiving oral amoxicillin who reports two loose stools since yesterday.',
      'A client receiving vancomycin who develops flushing and itching of the face and neck during a rapid infusion.',
      'A client receiving doxycycline who reports mild nausea after taking the medication without food.',
      'A client receiving metronidazole who reports a metallic taste.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'Rapid IV vancomycin administration can cause a histamine-mediated infusion reaction characterized by flushing, erythema, pruritus, and sometimes hypotension.\n\nThe reaction is associated with the rate of infusion and requires prompt intervention.\n\nThe nurse must also distinguish an infusion reaction from true anaphylaxis, particularly when airway compromise, bronchospasm, or severe hypotension is present.',
      correctLetter: 'B',
      correctOptionText:
        'A client receiving vancomycin who develops flushing and itching of the face and neck during a rapid infusion.',
      correctExplanation:
        'The timing and manifestations are consistent with a vancomycin infusion reaction.\n\nThe infusion should be addressed promptly according to facility protocol and the provider\'s prescription.\n\nThe nurse should assess blood pressure, respiratory status, skin findings, and severity of the reaction.\n\nFuture doses may require slower administration and other measures as prescribed.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client receiving oral amoxicillin who reports two loose stools since yesterday.',
          explanation:
            'Mild gastrointestinal effects can occur with antibiotic therapy.\n\nFrequent watery diarrhea, severe abdominal cramping, fever, or findings suggestive of C. difficile infection would require more urgent evaluation.',
        },
        {
          letter: 'C',
          text: 'A client receiving doxycycline who reports mild nausea after taking the medication without food.',
          explanation:
            'Gastrointestinal irritation can occur with doxycycline.\n\nTeaching regarding administration can reduce discomfort.',
        },
        {
          letter: 'D',
          text: 'A client receiving metronidazole who reports a metallic taste.',
          explanation:
            'A metallic taste is a commonly reported adverse effect of metronidazole and does not indicate an emergency.',
        },
      ],
      closestDistractor: {
        letter: 'A',
        text: 'Amoxicillin with loose stools.',
        explanation:
          'Antibiotic-associated diarrhea can become clinically significant, especially with C. difficile infection.\n\nHowever, two loose stools without additional concerning findings are less urgent than an active infusion reaction.',
      },
      nclexKeysReasoning:
        'Vancomycin + rapid infusion + flushing/itching = infusion reaction.\n\nThe key clue is during a rapid infusion.\n\nAssess and intervene promptly.',
    }),
  },

  // ── Q46 — Adult Health / Gastrointestinal Disorders ─────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN is caring for four clients following gastrointestinal procedures. Which client should be assessed first?',
    options: [
      'A client following colonoscopy who reports mild abdominal bloating and is passing flatus.',
      'A client following liver biopsy who reports right shoulder discomfort rated 3/10.',
      'A client following endoscopy who remains mildly drowsy 30 minutes after sedation.',
      'A client following paracentesis whose blood pressure has decreased from 126/76 mmHg to 92/58 mmHg.',
    ],
    correctAnswer: 'D',
    rationale: composeRationale({
      majorConcept:
        'Removal of a large volume of ascitic fluid during paracentesis can cause fluid shifts and decreased circulating volume.\n\nA substantial decrease in blood pressure after the procedure can indicate hypovolemia and impaired tissue perfusion.\n\nPostprocedure findings must be evaluated according to whether they are expected or indicate deterioration.',
      correctLetter: 'D',
      correctOptionText:
        'A client following paracentesis whose blood pressure has decreased from 126/76 mmHg to 92/58 mmHg.',
      correctExplanation:
        'The significant blood pressure decrease indicates possible intravascular volume depletion.\n\nThe client requires immediate assessment for dizziness, tachycardia, altered mental status, decreased urine output, weak pulses, and other manifestations of compromised perfusion.\n\nThe finding should be promptly reported.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client following colonoscopy who reports mild abdominal bloating and is passing flatus.',
          explanation:
            'Mild bloating is common because air or carbon dioxide may be introduced during the procedure.\n\nPassing flatus suggests the gas is being expelled.\n\nSevere abdominal pain, rigidity, fever, or significant bleeding would be more concerning.',
        },
        {
          letter: 'B',
          text: 'A client following liver biopsy who reports right shoulder discomfort rated 3/10.',
          explanation:
            'Mild right shoulder discomfort can occur because diaphragmatic irritation may produce referred pain.\n\nSevere abdominal pain, hypotension, tachycardia, or signs of hemorrhage would require urgent evaluation.',
        },
        {
          letter: 'C',
          text: 'A client following endoscopy who remains mildly drowsy 30 minutes after sedation.',
          explanation:
            'Mild drowsiness shortly after procedural sedation can be expected.\n\nThe priority is continued airway, respiratory, and level-of-consciousness monitoring.',
        },
      ],
      closestDistractor: {
        letter: 'B',
        text: 'Right shoulder pain following liver biopsy.',
        explanation:
          'Shoulder pain can make the test taker worry about bleeding.\n\nHowever, mild referred shoulder discomfort can occur after liver biopsy. A major blood pressure decrease after paracentesis provides stronger evidence of compromised circulation.',
      },
      nclexKeysReasoning:
        'Compare expected findings with unexpected deterioration.\n\nParacentesis removes fluid.\n\nLarge fluid shift + falling BP = possible hypovolemia.\n\nCirculation takes priority.',
    }),
  },

  // ── Q47 — Adult Health / Renal and Urinary Disorders ────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN is caring for four clients. Which client requires priority intervention?',
    options: [
      'A client with renal calculi who reports intermittent flank pain rated 8/10.',
      'A client receiving continuous bladder irrigation after TURP whose drainage has stopped and who reports increasing suprapubic pressure.',
      'A client with chronic kidney disease who has pruritus and dry skin.',
      'A client with pyelonephritis whose temperature is 38.1\u00b0C (100.6\u00b0F) after the first antibiotic dose.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'Continuous bladder irrigation after transurethral resection of the prostate helps maintain catheter patency and prevent obstruction by blood clots.\n\nSudden cessation of drainage accompanied by suprapubic pressure suggests catheter obstruction and bladder distention.\n\nPrompt intervention is required to restore drainage and prevent worsening pain, bleeding, and bladder injury.',
      correctLetter: 'B',
      correctOptionText:
        'A client receiving continuous bladder irrigation after TURP whose drainage has stopped and who reports increasing suprapubic pressure.',
      correctExplanation:
        'The absence of drainage plus increasing pressure strongly suggests obstruction.\n\nThe nurse should immediately assess the irrigation system and tubing for kinks, dependent loops, clots, or other obstruction.\n\nFurther intervention should follow the prescription and facility protocol.\n\nIgnoring the obstruction while irrigation continues can worsen bladder distention.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with renal calculi who reports intermittent flank pain rated 8/10.',
          explanation:
            'Renal colic can produce severe pain and requires prompt analgesia.\n\nHowever, intermittent severe pain is characteristic of renal calculi and does not indicate the same immediate risk as an obstructed postoperative irrigation system.',
        },
        {
          letter: 'C',
          text: 'A client with chronic kidney disease who has pruritus and dry skin.',
          explanation:
            'Pruritus and xerosis are common chronic manifestations of kidney disease.\n\nSkin care and symptom management are needed.',
        },
        {
          letter: 'D',
          text: 'A client with pyelonephritis whose temperature is 38.1\u00b0C after the first antibiotic dose.',
          explanation:
            'Fever may persist early in treatment.\n\nThe client requires continued monitoring, but a single fever after the initial antibiotic dose does not establish treatment failure.',
        },
      ],
      closestDistractor: {
        letter: 'A',
        text: 'Renal calculi with pain 8/10.',
        explanation:
          'Severe pain naturally draws attention.\n\nHowever, NCLEX priority is not automatically the highest pain score.\n\nStopped CBI drainage + suprapubic pressure = obstruction requiring immediate correction.',
      },
      nclexKeysReasoning:
        'After TURP:\n\nCBI should flow in and drainage should flow out.\n\nNo outflow + suprapubic pressure = think obstruction.\n\nRestore patency promptly.',
    }),
  },

  // ── Q48 — Mental Health / Eating Disorders ──────────────────────────
  {
    category: 'Mental Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'easy',
    questionText:
      'The LPN/LVN reviews findings for four clients receiving treatment for eating disorders. Which finding requires priority follow-up?',
    options: [
      'A client with anorexia nervosa who has lanugo on the arms.',
      'A client with bulimia nervosa who has dental enamel erosion.',
      'A client with anorexia nervosa whose heart rate is 42/min and blood pressure is 84/50 mmHg.',
      'A client with bulimia nervosa who reports feeling guilty after meals.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Severe malnutrition can produce cardiovascular instability, including profound bradycardia, hypotension, dysrhythmias, and electrolyte abnormalities.\n\nPhysiological instability takes priority over chronic physical findings and psychological manifestations.',
      correctLetter: 'C',
      correctOptionText:
        'A client with anorexia nervosa whose heart rate is 42/min and blood pressure is 84/50 mmHg.',
      correctExplanation:
        'The combination of significant bradycardia and hypotension indicates cardiovascular compromise.\n\nThe client requires immediate assessment of perfusion, level of consciousness, orthostatic symptoms, electrolyte status, and cardiac rhythm as appropriate.\n\nSevere electrolyte disturbances and malnutrition can predispose the client to dangerous dysrhythmias.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with anorexia nervosa who has lanugo on the arms.',
          explanation:
            'Lanugo can develop as an adaptive response to loss of body fat and impaired thermoregulation.\n\nIt reflects chronic malnutrition but is not an immediate threat.',
        },
        {
          letter: 'B',
          text: 'A client with bulimia nervosa who has dental enamel erosion.',
          explanation:
            'Repeated exposure to gastric acid can damage tooth enamel.\n\nDental care is needed, but this is a chronic complication.',
        },
        {
          letter: 'D',
          text: 'A client with bulimia nervosa who reports feeling guilty after meals.',
          explanation:
            'Guilt and distress surrounding eating are common psychological manifestations of eating disorders.\n\nThey require therapeutic intervention but do not take priority over cardiovascular instability.',
        },
      ],
      closestDistractor: {
        letter: 'B',
        text: 'Dental enamel erosion.',
        explanation:
          'It is an important physical complication of recurrent vomiting but develops over time.\n\nBradycardia plus hypotension represents immediate physiological instability.',
      },
      nclexKeysReasoning:
        'Eating disorder questions are not always psychiatric priority questions.\n\nLook for medical instability.\n\nHR 42 + BP 84/50 = circulation problem.\n\nPhysiological survival takes priority.',
    }),
  },

  // ── Q49 — Leadership & Management / Delegation and Supervision ──────
  {
    category: 'Leadership & Management',
    clientNeed: 'Management of Care',
    difficulty: 'medium',
    questionText:
      'An experienced LPN/LVN is supervising a UAP. Which observation requires the LPN/LVN to intervene first?',
    options: [
      'The UAP records the oral intake of a stable client with heart failure.',
      'The UAP assists a client with right-sided weakness to transfer using a gait belt.',
      'The UAP offers thin liquids to a client whose care plan specifies nectar-thick liquids because of dysphagia.',
      'The UAP changes the bed linens of a client on contact precautions while wearing a gown and gloves.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Delegated tasks must be performed according to the established plan of care.\n\nA client with dysphagia who requires thickened liquids is at increased risk for aspiration.\n\nProviding a liquid consistency that differs from the prescribed swallowing precautions can immediately compromise airway safety.',
      correctLetter: 'C',
      correctOptionText:
        'The UAP offers thin liquids to a client whose care plan specifies nectar-thick liquids because of dysphagia.',
      correctExplanation:
        'The LPN/LVN should stop the UAP before the client consumes the thin liquid.\n\nThin liquids move rapidly through the oropharynx and may be difficult for some clients with dysphagia to control, increasing aspiration risk.\n\nThe nurse should ensure the prescribed liquid consistency is provided and reinforce the client\'s swallowing precautions with the UAP.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'The UAP records the oral intake of a stable client with heart failure.',
          explanation:
            'Measurement and documentation of intake are appropriate tasks for trained UAPs.\n\nThe nurse remains responsible for interpreting the findings.',
        },
        {
          letter: 'B',
          text: 'The UAP assists a client with right-sided weakness to transfer using a gait belt.',
          explanation:
            'Assisting a stable client with an established transfer technique is generally appropriate for a trained UAP.',
        },
        {
          letter: 'D',
          text: 'The UAP changes bed linens while wearing a gown and gloves for a client on contact precautions.',
          explanation:
            'This is appropriate infection-control practice and an appropriate UAP task.',
        },
      ],
      closestDistractor: {
        letter: 'B',
        text: 'Assisting a client with weakness to transfer.',
        explanation:
          'Transfer assistance carries fall risk, but the UAP is using an appropriate safety device.\n\nOption C directly violates an established aspiration precaution.',
      },
      nclexKeysReasoning:
        'Delegation question?\n\nAsk:\n\nIs the task routine?\n\nIs the client stable?\n\nIs the UAP following the established plan?\n\nOption C is dangerous because the UAP is changing a prescribed safety intervention.',
    }),
  },

  // ── Q50 — Adult Health / Endocrine Disorders ────────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'easy',
    questionText:
      'The LPN/LVN receives report on four clients with thyroid disorders. Which client should the nurse assess first?',
    options: [
      'A client with hypothyroidism who has a temperature of 35.8\u00b0C (96.4\u00b0F) and reports constipation.',
      'A client with Graves disease who reports increased appetite and a 1-kg weight loss this week.',
      'A client with hyperthyroidism who has a temperature of 40.1\u00b0C (104.2\u00b0F), heart rate of 148/min, and increasing agitation.',
      'A client taking levothyroxine who reports difficulty sleeping after drinking coffee in the evening.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Thyroid storm is an acute, life-threatening exacerbation of hyperthyroidism.\n\nCharacteristic findings include severe hyperthermia, marked tachycardia, agitation or delirium, gastrointestinal manifestations, and possible cardiovascular collapse.\n\nRapid recognition and treatment are essential.',
      correctLetter: 'C',
      correctOptionText:
        'A client with hyperthyroidism who has a temperature of 40.1\u00b0C (104.2\u00b0F), heart rate of 148/min, and increasing agitation.',
      correctExplanation:
        'The combination of severe fever, profound tachycardia, and neurological changes strongly suggests thyroid storm.\n\nThe client is at risk for dysrhythmias, heart failure, severe hyperthermia, and cardiovascular collapse.\n\nThe nurse should immediately assess the client and rapidly notify the RN/provider.\n\nTreatment may include antithyroid medications, beta-blockers, corticosteroids, cooling measures, fluids, and other supportive therapy according to prescriptions.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with hypothyroidism who has a temperature of 35.8\u00b0C and constipation.',
          explanation:
            'Cold intolerance, slightly decreased temperature, and constipation can occur with hypothyroidism.\n\nProfound hypothermia accompanied by altered consciousness, bradycardia, hypotension, and hypoventilation would raise concern for myxedema coma.',
        },
        {
          letter: 'B',
          text: 'A client with Graves disease who reports increased appetite and weight loss.',
          explanation:
            'Increased metabolism commonly causes weight loss despite increased appetite in hyperthyroidism.\n\nThe findings require management but are not an acute emergency.',
        },
        {
          letter: 'D',
          text: 'A client taking levothyroxine who reports difficulty sleeping after drinking coffee in the evening.',
          explanation:
            'Caffeine can contribute to insomnia.\n\nThe client may need teaching about caffeine intake and appropriate medication administration, but there is no evidence of acute instability.',
        },
      ],
      closestDistractor: {
        letter: 'A',
        text: 'A client with hypothyroidism and a temperature of 35.8\u00b0C.',
        explanation:
          'Hypothermia can become concerning in severe hypothyroidism.\n\nHowever, the client does not have the altered consciousness, severe bradycardia, hypotension, or hypoventilation expected with myxedema coma.\n\nOption C presents a clear endocrine emergency.',
      },
      nclexKeysReasoning:
        'Hyperthyroidism + very high fever + severe tachycardia + agitation = thyroid storm.\n\nRecognize the cluster rather than focusing on one abnormal vital sign.\n\nThyroid storm is a life-threatening endocrine emergency.',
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
