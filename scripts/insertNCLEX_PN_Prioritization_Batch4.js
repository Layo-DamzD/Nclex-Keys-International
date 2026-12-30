/**
 * insertNCLEX_PN_Prioritization_Batch4.js
 * ─────────────────────────────────────────
 * Inserts 20 NCLEX-PN prioritization questions (Batch 4, Q21–Q40) into
 * the Question collection. LPN/LVN "who to assess first / requires
 * immediate follow-up / hold medication / first action" scenarios across
 * Adult Health (Cardiovascular, Respiratory, Musculoskeletal, Integumentary,
 * Endocrine, Burns, Oncology, Eye Disorders, Blood Transfusion), Pharmacology
 * (Anticoagulants, Cardiovascular Medications), Maternal & Newborn Health
 * (Antepartum), Pediatrics (Neurological, Gastrointestinal), Mental Health
 * (Substance Use, Anxiety), Leadership & Management (Assignment), and
 * Safety/Infection Control (Fall Prevention, Medication Error Prevention).
 *
 * Source content provided by user across two paste files:
 *   • Pasted Content_1786635815734.txt  (Q21–Q30)
 *   • Pasted Content_1786635627710.txt  (Q31–Q40)
 *
 * All questions:
 *   - type: 'multiple-choice'
 *   - programType: 'NCLEX-PN'
 *   - isDraft: false
 *   - reviewed: true (ready for student use)
 *
 * RATIONALE FORMAT (identical to Batches 2 & 3 — aligned to user's screenshot):
 *   **MAJOR CONCEPT**           ← bold-heading section
 *   <paragraph>
 *
 *   **CORRECT**
 *   **B. <option text>**        ← option text inline-bolded
 *   <paragraph explanation>
 *
 *   **INCORRECT**
 *   - **A. <text>** — <one-line explanation>
 *   - **C. <text>** — <one-line explanation>
 *   - **D. <text>** — <one-line explanation>
 *
 *   **CLOSEST DISTRACTOR**
 *   A. <option text>
 *   <paragraph explanation>
 *
 *   **NURSING EXAM KEYS REASONING**
 *   <intro text>
 *   1. <numbered point>
 *   2. <numbered point>
 *   <closing paragraph>
 *
 * Idempotent: skips insertion if a question with the same questionText
 * already exists (so re-running won't create duplicates).
 *
 * USAGE:
 *   node scripts/insertNCLEX_PN_Prioritization_Batch4.js              # dry-run
 *   node scripts/insertNCLEX_PN_Prioritization_Batch4.js --apply       # insert
 */

const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

const argv = process.argv.slice(2);
const APPLY = argv.includes('--apply');

const log = (...args) => console.log(`[insert-pn-batch4]`, ...args);

// ── Rationale composer — same format as Batches 2 & 3 ───────────────────
function composeRationale({
  majorConcept,
  correctLetter,
  correctOptionText,
  correctExplanation,
  incorrectOptions,
  closestDistractor,
  nclexKeysIntro,
  nclexKeysPoints,
  nclexKeysClosing,
}) {
  const lines = [];
  lines.push('**MAJOR CONCEPT**');
  lines.push('');
  lines.push(majorConcept);
  lines.push('');
  lines.push('**CORRECT**');
  lines.push('');
  lines.push(`**${correctLetter.toUpperCase()}. ${correctOptionText}**`);
  lines.push('');
  lines.push(correctExplanation);
  lines.push('');
  lines.push('**INCORRECT**');
  lines.push('');
  for (const opt of incorrectOptions) {
    lines.push(`- **${opt.letter.toUpperCase()}. ${opt.text}** — ${opt.explanation}`);
  }
  lines.push('');
  lines.push('**CLOSEST DISTRACTOR**');
  lines.push('');
  lines.push(`${closestDistractor.letter.toUpperCase()}. ${closestDistractor.text}`);
  lines.push('');
  lines.push(closestDistractor.explanation);
  lines.push('');
  lines.push('**NURSING EXAM KEYS REASONING**');
  lines.push('');
  if (nclexKeysIntro) {
    lines.push(nclexKeysIntro);
    lines.push('');
  }
  nclexKeysPoints.forEach((point, i) => {
    lines.push(`${i + 1}. ${point}`);
  });
  if (nclexKeysClosing) {
    lines.push('');
    lines.push(nclexKeysClosing);
  }
  return lines.join('\n');
}

// ── The 20 questions (Q21–Q40) ────────────────────────────────────────
const questions = [
  // ── Q21 — Adult Health / Cardiovascular ─────────────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN receives report on four clients. Which client should the nurse assess first?',
    options: [
      'A client with chronic peripheral arterial disease who reports calf discomfort after walking 100 feet.',
      'A client with infective endocarditis who has developed left-sided weakness and difficulty speaking.',
      'A client with heart failure whose weight has increased 0.9 kg (2 lb) over the past 3 days.',
      'A client with hypertension whose blood pressure is 168/92 mmHg before the morning antihypertensive medication.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'Infective endocarditis can cause vegetations to form on heart valves, and portions of these vegetations can break away and enter the systemic circulation. Sudden unilateral weakness and difficulty speaking indicate an acute neurological deficit and may represent an embolic ischemic stroke. Rapid recognition is essential because stroke evaluation and treatment are time-sensitive.',
      correctLetter: 'B',
      correctOptionText:
        'A client with infective endocarditis who has developed left-sided weakness and difficulty speaking.',
      correctExplanation:
        'These are new focal neurological deficits. In left-sided infective endocarditis, an embolus can travel from an infected cardiac valve into the cerebral circulation and obstruct blood flow to part of the brain. The nurse should immediately assess neurological status, determine when the symptoms were first noticed or when the client was last known well, obtain vital signs and blood glucose as appropriate, and promptly notify the RN and activate the facility\'s stroke response process.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with chronic peripheral arterial disease who reports calf discomfort after walking 100 feet.',
          explanation:
            'Exertional calf discomfort that resolves with rest is consistent with intermittent claudication and is a predictable manifestation of chronic PAD; sudden pain at rest, pallor, pulselessness, paresthesia, paralysis, or a cold extremity would indicate a more urgent arterial problem.',
        },
        {
          letter: 'C',
          text: 'A client with heart failure whose weight has increased 0.9 kg (2 lb) over the past 3 days.',
          explanation:
            'Weight gain can indicate fluid retention and possible worsening heart failure; assess edema, lung sounds, dyspnea, medication adherence, and fluid intake, but there is no evidence of acute respiratory compromise.',
        },
        {
          letter: 'D',
          text: 'A client with hypertension whose blood pressure is 168/92 mmHg before the morning antihypertensive medication.',
          explanation:
            'This blood pressure is elevated and requires follow-up and prescribed treatment, but without symptoms suggesting acute target-organ injury it does not take priority over new focal neurological deficits.',
        },
      ],
      closestDistractor: {
        letter: 'C',
        text: 'A client with heart failure whose weight has increased 2 lb over 3 days.',
        explanation:
          'The weight gain may indicate early fluid accumulation and should not be ignored. However, acute unilateral weakness and speech difficulty indicate a time-sensitive neurological emergency that takes priority.',
      },
      nclexKeysIntro:
        'Endocarditis is not only an infection question — think embolization:',
      nclexKeysPoints: [
        'Endocarditis + sudden weakness + speech difficulty = possible embolic stroke.',
        'New focal neurological deficits take priority over chronic cardiovascular findings.',
      ],
      nclexKeysClosing:
        'When a cardiac condition produces sudden neurological signs, activate stroke response immediately — every minute of delay reduces the window for time-sensitive intervention.',
    }),
  },

  // ── Q22 — Adult Health / Respiratory ────────────────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN is caring for four clients receiving oxygen therapy. Which finding requires immediate follow-up?',
    options: [
      'A client with COPD receiving oxygen at 2 L/min by nasal cannula who has an oxygen saturation of 91%, consistent with baseline.',
      'A client with pneumonia receiving oxygen at 3 L/min who reports dry nasal passages.',
      'A client receiving oxygen by simple face mask at 3 L/min because the prescribed flow rate was decreased overnight.',
      'A postoperative client receiving oxygen at 2 L/min whose saturation is 95% while awake.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'A simple face mask requires sufficient oxygen flow to flush exhaled carbon dioxide from the mask, and the flow rate is generally maintained at at least 5 L/min. Using a simple face mask at an excessively low flow rate can permit carbon dioxide accumulation and rebreathing, creating a dangerous respiratory situation independent of the client\'s oxygen saturation number.',
      correctLetter: 'C',
      correctOptionText:
        'A client receiving oxygen by simple face mask at 3 L/min because the prescribed flow rate was decreased overnight.',
      correctExplanation:
        'A flow rate of 3 L/min is inadequate for a simple face mask. The nurse should recognize that oxygen-delivery devices have minimum flow requirements independent of the desired oxygen concentration. The client should be assessed immediately, and the oxygen delivery system should be corrected according to the prescription and facility protocol. If a low oxygen flow is required, another delivery device such as a nasal cannula may be more appropriate depending on the prescription and clinical situation.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with COPD receiving oxygen at 2 L/min by nasal cannula who has an oxygen saturation of 91%, consistent with baseline.',
          explanation:
            'The client is receiving a common low-flow oxygen delivery method, and the saturation is consistent with the documented baseline; there is no evidence of deterioration.',
        },
        {
          letter: 'B',
          text: 'A client with pneumonia receiving oxygen at 3 L/min who reports dry nasal passages.',
          explanation:
            'Dryness can occur with nasal oxygen therapy; the client may require nasal care or humidification when appropriate, but the finding does not represent an immediate respiratory threat.',
        },
        {
          letter: 'D',
          text: 'A postoperative client receiving oxygen at 2 L/min whose saturation is 95% while awake.',
          explanation:
            'The client\'s oxygen saturation indicates adequate oxygenation on the current therapy; continued monitoring is appropriate.',
        },
      ],
      closestDistractor: {
        letter: 'A',
        text: 'A client with COPD whose oxygen saturation is 91%.',
        explanation:
          'The number may appear low compared with a healthy adult. However, it is consistent with the client\'s baseline. The unsafe oxygen-delivery setup in option C creates the more immediate concern.',
      },
      nclexKeysIntro:
        'Know your oxygen devices — flow rate matters as much as the liters:',
      nclexKeysPoints: [
        'Simple face mask = minimum flow is generally 5 L/min.',
        'Too little flow can cause carbon dioxide rebreathing.',
        'Never judge oxygen therapy only by the number of liters; consider the device being used.',
      ],
      nclexKeysClosing:
        'When an oxygen setup violates a device-specific minimum flow, correct it before the saturation number even has a chance to drop.',
    }),
  },

  // ── Q23 — Pharmacology / Anticoagulants ─────────────────────────────
  {
    category: 'Pharmacology',
    clientNeed: 'Pharmacological and Parenteral Therapies',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN is caring for four clients receiving anticoagulant therapy. Which client should the nurse assess first?',
    options: [
      'A client receiving warfarin who has an INR of 2.6 for treatment of atrial fibrillation.',
      'A client receiving subcutaneous enoxaparin who has a small bruise at an injection site.',
      'A client receiving heparin whose platelet count has decreased from 210,000/mm³ to 92,000/mm³.',
      'A client receiving warfarin who asks whether an electric razor should be used at home.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'A substantial decrease in platelet count during heparin therapy raises concern for heparin-induced thrombocytopenia (HIT). HIT is an immune-mediated reaction in which antibodies activate platelets, paradoxically creating a high risk for thrombosis despite the falling platelet count. A platelet decrease of approximately 50% or more from baseline is particularly concerning.',
      correctLetter: 'C',
      correctOptionText:
        'A client receiving heparin whose platelet count has decreased from 210,000/mm³ to 92,000/mm³.',
      correctExplanation:
        'The platelet count has fallen by more than 50%. This pattern in a client receiving heparin requires prompt evaluation for HIT. The complication is dangerous because clients can develop venous or arterial thrombosis, including deep vein thrombosis, pulmonary embolism, limb ischemia, myocardial infarction, or stroke. The finding should be reported immediately, and further heparin exposure should be addressed according to the provider\'s orders and institutional protocol.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client receiving warfarin who has an INR of 2.6 for treatment of atrial fibrillation.',
          explanation:
            'For many clients receiving warfarin for atrial fibrillation, an INR of 2.0–3.0 is therapeutic; an INR of 2.6 therefore does not indicate excessive anticoagulation.',
        },
        {
          letter: 'B',
          text: 'A client receiving subcutaneous enoxaparin who has a small bruise at an injection site.',
          explanation:
            'Minor bruising at a subcutaneous anticoagulant injection site can occur; monitor the site and avoid rubbing it after injection, but a small localized bruise does not indicate a major complication.',
        },
        {
          letter: 'D',
          text: 'A client receiving warfarin who asks whether an electric razor should be used at home.',
          explanation:
            'Using an electric razor is an appropriate bleeding precaution because it reduces the chance of cuts; the client needs teaching reinforcement, but there is no immediate physiological threat.',
        },
      ],
      closestDistractor: {
        letter: 'B',
        text: 'A client receiving enoxaparin who has bruising.',
        explanation:
          'Bruising naturally raises concern when anticoagulants are involved. However, a small injection-site bruise is relatively common. A greater than 50% platelet decline during heparin therapy suggests HIT and requires immediate action.',
      },
      nclexKeysIntro:
        'Heparin therapy questions — always check the platelet trend:',
      nclexKeysPoints: [
        'Heparin + dramatic platelet drop = think HIT.',
        'Do not assume low platelets mean the major danger is only bleeding.',
        'HIT = thrombocytopenia + dangerous thrombosis.',
      ],
      nclexKeysClosing:
        'HIT is one of the few NCLEX situations where a falling platelet count signals clotting risk, not bleeding risk — escalate immediately and stop heparin exposure per protocol.',
    }),
  },

  // ── Q24 — Maternal & Newborn Health / Antepartum Care ───────────────
  {
    category: 'Maternal & Newborn Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN is assisting with care of four pregnant clients. Which finding should be reported to the RN immediately?',
    options: [
      'A client at 30 weeks\' gestation who reports occasional painless uterine tightening.',
      'A client at 34 weeks\' gestation with blood pressure of 164/108 mmHg who reports persistent epigastric pain.',
      'A client at 28 weeks\' gestation who reports urinary frequency without dysuria.',
      'A client at 36 weeks\' gestation who reports increased pelvic pressure when standing for long periods.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'Severe hypertension during pregnancy combined with persistent epigastric or right upper-quadrant pain is concerning for severe preeclampsia and possible hepatic involvement. Severe-range blood pressure begins at a systolic pressure of 160 mmHg or higher or a diastolic pressure of 110 mmHg or higher. These clients are at risk for seizure, stroke, placental abruption, HELLP syndrome, and maternal-fetal deterioration.',
      correctLetter: 'B',
      correctOptionText:
        'A client at 34 weeks\' gestation with blood pressure of 164/108 mmHg who reports persistent epigastric pain.',
      correctExplanation:
        'The systolic blood pressure is in the severe range, and persistent epigastric pain is a significant warning sign. Epigastric or right upper-quadrant pain can reflect hepatic swelling or ischemia associated with severe preeclampsia. The client requires immediate RN/provider evaluation, repeat blood pressure assessment as indicated, fetal assessment, and evaluation for additional severe features. Seizure precautions and medications such as magnesium sulfate or antihypertensive therapy may be anticipated depending on the provider\'s evaluation and prescriptions.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client at 30 weeks\' gestation who reports occasional painless uterine tightening.',
          explanation:
            'Occasional irregular painless contractions can represent Braxton Hicks contractions; further assessment is necessary only if contractions become regular, painful, or are associated with cervical change, bleeding, or fluid leakage.',
        },
        {
          letter: 'C',
          text: 'A client at 28 weeks\' gestation who reports urinary frequency without dysuria.',
          explanation:
            'Urinary frequency commonly occurs during pregnancy because of physiological changes and uterine pressure on the bladder; absence of dysuria, fever, urgency, or other symptoms makes infection less likely.',
        },
        {
          letter: 'D',
          text: 'A client at 36 weeks\' gestation who reports increased pelvic pressure when standing for long periods.',
          explanation:
            'Pelvic pressure may increase later in pregnancy as the fetus descends and uterine weight increases; assess for labor symptoms when appropriate, but the finding is less concerning than severe hypertension with epigastric pain.',
        },
      ],
      closestDistractor: {
        letter: 'D',
        text: 'A client at 36 weeks with increased pelvic pressure.',
        explanation:
          'Pelvic pressure before term deserves evaluation when accompanied by contractions or other signs of labor. However, severe-range hypertension with epigastric pain signals potentially life-threatening hypertensive disease.',
      },
      nclexKeysIntro:
        'Pregnancy + severe-range blood pressure = obstetric emergency:',
      nclexKeysPoints: [
        'BP ≥160 systolic or ≥110 diastolic = severe-range hypertension.',
        'Add epigastric/RUQ pain and concern rises further.',
        'Think severe preeclampsia and maternal seizure/stroke risk.',
      ],
      nclexKeysClosing:
        'In obstetric prioritization, severe-range blood pressure with end-organ symptoms always wins — escalate to RN/provider immediately and prepare for magnesium sulfate and antihypertensive therapy.',
    }),
  },

  // ── Q25 — Pediatrics / Neurological Disorders ───────────────────────
  {
    category: 'Pediatrics',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN receives report on four pediatric clients. Which child should be assessed first?',
    options: [
      'A child with bacterial meningitis who has become increasingly difficult to arouse.',
      'A child with a seizure disorder who is sleepy 20 minutes after a generalized tonic-clonic seizure.',
      'A child with cerebral palsy who requires assistance with feeding.',
      'A child with a ventriculoperitoneal shunt who reports an intermittent headache that resolves with acetaminophen.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Bacterial meningitis can cause cerebral edema, increased intracranial pressure, seizures, and neurological deterioration. A decreasing level of consciousness is an important sign of worsening neurological status. Increasing difficulty arousing a child with meningitis requires immediate assessment.',
      correctLetter: 'A',
      correctOptionText:
        'A child with bacterial meningitis who has become increasingly difficult to arouse.',
      correctExplanation:
        'The key finding is the change in level of consciousness. Progressive lethargy may indicate increasing intracranial pressure, cerebral edema, worsening infection, seizures, or impaired cerebral perfusion. The nurse should immediately assess neurological status, vital signs, pupils, respiratory pattern, and other findings associated with increased intracranial pressure. Rapid communication with the RN and provider is required.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'A child with a seizure disorder who is sleepy 20 minutes after a generalized tonic-clonic seizure.',
          explanation:
            'Sleepiness is common during the postictal period following a generalized seizure; continue to monitor for airway patency, respiratory status, neurological recovery, and recurrent seizure activity. Persistent failure to recover or worsening neurological status would be more concerning.',
        },
        {
          letter: 'C',
          text: 'A child with cerebral palsy who requires assistance with feeding.',
          explanation:
            'Many children with cerebral palsy require assistance because of impaired motor coordination and swallowing difficulties; appropriate aspiration precautions are important, but the need for assistance itself is not an acute change.',
        },
        {
          letter: 'D',
          text: 'A child with a ventriculoperitoneal shunt who reports an intermittent headache that resolves with acetaminophen.',
          explanation:
            'Headache in a child with a VP shunt warrants monitoring because shunt malfunction can cause increased intracranial pressure, but intermittent headache that resolves is less immediately concerning than progressive reduction in consciousness. Persistent headache with vomiting, altered consciousness, behavioral changes, or neurological abnormalities would increase concern for shunt malfunction.',
        },
      ],
      closestDistractor: {
        letter: 'D',
        text: 'A child with a VP shunt and intermittent headache.',
        explanation:
          'VP shunt malfunction can become an emergency, making this an important distractor. However, option A already provides evidence of progressive neurological deterioration.',
      },
      nclexKeysIntro:
        'Neurological prioritization focuses heavily on change in level of consciousness:',
      nclexKeysPoints: [
        'Meningitis + increasingly difficult to arouse = possible rising ICP or neurological deterioration.',
        'A declining level of consciousness is never treated as an expected finding.',
      ],
      nclexKeysClosing:
        'When a neurological condition produces a worsening level of consciousness, escalate before the child loses the ability to protect their own airway.',
    }),
  },

  // ── Q26 — Adult Health / Musculoskeletal ────────────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN is caring for four clients with orthopedic conditions. Which finding requires immediate intervention?',
    options: [
      'A client in skeletal traction who reports muscle spasms near the fracture site.',
      'A client 24 hours after hip arthroplasty who has moderate incisional pain with movement.',
      'A client with a lower-leg cast who reports escalating pain despite analgesia and has pain with passive movement of the toes.',
      'A client with rheumatoid arthritis who reports morning stiffness lasting 45 minutes.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Compartment syndrome occurs when pressure rises within a closed fascial compartment and compromises tissue perfusion. One of the earliest and most important findings is severe pain that is disproportionate to the injury and poorly relieved by analgesics. Pain with passive stretching of the affected muscles is particularly concerning. Untreated compartment syndrome can cause irreversible nerve and muscle damage.',
      correctLetter: 'C',
      correctOptionText:
        'A client with a lower-leg cast who reports escalating pain despite analgesia and has pain with passive movement of the toes.',
      correctExplanation:
        'These findings strongly suggest developing compartment syndrome. The nurse should perform an immediate neurovascular assessment, including pain, sensation, movement, skin characteristics, capillary refill, and pulses as appropriate. The RN and provider should be notified immediately. Importantly, the presence of a distal pulse does not exclude compartment syndrome because arterial compromise may occur relatively late.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client in skeletal traction who reports muscle spasms near the fracture site.',
          explanation:
            'Muscle spasms can occur with fractures and traction; evaluate alignment, weights, ropes, pain control, and prescribed antispasmodic therapy, but isolated muscle spasms are less urgent than findings suggestive of neurovascular compromise.',
        },
        {
          letter: 'B',
          text: 'A client 24 hours after hip arthroplasty who has moderate incisional pain with movement.',
          explanation:
            'Postoperative pain with movement is expected; assess and treat the pain while monitoring for complications such as dislocation, infection, bleeding, and thromboembolism.',
        },
        {
          letter: 'D',
          text: 'A client with rheumatoid arthritis who reports morning stiffness lasting 45 minutes.',
          explanation:
            'Morning stiffness is characteristic of inflammatory arthritis; it affects function but does not indicate an acute limb-threatening complication.',
        },
      ],
      closestDistractor: {
        letter: 'A',
        text: 'A client in skeletal traction experiencing muscle spasms.',
        explanation:
          'Pain and muscle spasms can indicate problems with traction alignment and require assessment. However, escalating pain despite analgesia plus pain with passive movement is a classic warning pattern for compartment syndrome.',
      },
      nclexKeysIntro:
        'Cast pain after fracture — think compartment syndrome first:',
      nclexKeysPoints: [
        'Cast + worsening pain + analgesics not helping + pain with passive stretch = compartment syndrome.',
        'Do not wait for absent pulses.',
        'Pulselessness is a late finding.',
      ],
      nclexKeysClosing:
        'Compartment syndrome is a "pain first, pulses later" diagnosis — escalate at the first sign of disproportionate, analgesic-resistant pain with passive stretch.',
    }),
  },

  // ── Q27 — Mental Health / Substance Use Disorders ───────────────────
  {
    category: 'Mental Health',
    clientNeed: 'Psychosocial Integrity',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN is caring for four clients undergoing substance withdrawal. Which client requires immediate assessment?',
    options: [
      'A client withdrawing from nicotine who reports irritability and difficulty concentrating.',
      'A client withdrawing from opioids who has rhinorrhea, abdominal cramping, and diarrhea.',
      'A client withdrawing from alcohol who is increasingly agitated and reports seeing insects crawling on the wall.',
      'A client withdrawing from cannabis who reports insomnia and decreased appetite.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Alcohol withdrawal can progress to severe withdrawal, including hallucinations, autonomic hyperactivity, seizures, and delirium tremens. Increasing agitation with visual hallucinations indicates significant withdrawal and possible progression toward a life-threatening state. Unlike many other withdrawal syndromes, severe alcohol withdrawal can be fatal.',
      correctLetter: 'C',
      correctOptionText:
        'A client withdrawing from alcohol who is increasingly agitated and reports seeing insects crawling on the wall.',
      correctExplanation:
        'Visual hallucinations and increasing agitation indicate escalating alcohol withdrawal. The nurse should assess vital signs, orientation, tremors, diaphoresis, seizure risk, and severity of withdrawal symptoms. The client may require prescribed benzodiazepine therapy, seizure precautions, environmental safety measures, and close monitoring. Failure to treat severe withdrawal can result in seizures, severe autonomic instability, delirium, and death.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client withdrawing from nicotine who reports irritability and difficulty concentrating.',
          explanation:
            'Irritability, anxiety, craving, and impaired concentration are common manifestations of nicotine withdrawal; they are uncomfortable but generally not medically life-threatening.',
        },
        {
          letter: 'B',
          text: 'A client withdrawing from opioids who has rhinorrhea, abdominal cramping, and diarrhea.',
          explanation:
            'These are typical opioid withdrawal manifestations; opioid withdrawal can cause significant discomfort and dehydration and requires treatment, but it is generally less likely to be life-threatening than severe alcohol withdrawal.',
        },
        {
          letter: 'D',
          text: 'A client withdrawing from cannabis who reports insomnia and decreased appetite.',
          explanation:
            'Sleep disturbance, irritability, and appetite changes may occur during cannabis withdrawal; these symptoms usually do not create an immediate physiological emergency.',
        },
      ],
      closestDistractor: {
        letter: 'B',
        text: 'A client withdrawing from opioids with diarrhea and abdominal cramping.',
        explanation:
          'Opioid withdrawal can look dramatic and be extremely uncomfortable. However, severe alcohol withdrawal carries substantially greater risk for seizures, delirium, autonomic instability, and death.',
      },
      nclexKeysIntro:
        'Know which withdrawals can kill:',
      nclexKeysPoints: [
        'Alcohol withdrawal can become life-threatening.',
        'Agitation + visual hallucinations during alcohol withdrawal = escalating severity.',
        'Prioritize alcohol withdrawal over uncomfortable but generally nonfatal opioid, nicotine, and cannabis withdrawal.',
      ],
      nclexKeysClosing:
        'When comparing withdrawal scenarios, the question is not "who is most uncomfortable" — it is "who can die from this." Alcohol withdrawal wins every time.',
    }),
  },

  // ── Q28 — Fundamentals / Safety & Infection Control (Fall Prevention) ─
  {
    category: 'Fundamentals',
    clientNeed: 'Safety and Infection Control',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN is reviewing the morning care plan for four clients. Which client requires the most immediate fall-prevention intervention?',
    options: [
      'An older adult who uses a walker and consistently calls for assistance before ambulating.',
      'A client receiving a diuretic who has a bedside commode and reports urinary frequency.',
      'A client who received IV hydromorphone 20 minutes ago and is attempting to climb over the bedrail to use the bathroom.',
      'A client with chronic arthritis who walks slowly with a cane.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Fall risk increases significantly when multiple risk factors occur simultaneously. Opioid administration can cause sedation, dizziness, impaired judgment, and orthostatic hypotension. A client actively attempting to climb over a bedrail has an immediate opportunity to fall and requires intervention now.',
      correctLetter: 'C',
      correctOptionText:
        'A client who received IV hydromorphone 20 minutes ago and is attempting to climb over the bedrail to use the bathroom.',
      correctExplanation:
        'The client has recently received a potent opioid and is already engaging in unsafe behavior. The nurse should intervene immediately to prevent the client from getting out of bed unsafely, assess sedation and respiratory status, and assist with elimination. Additional fall precautions should be implemented based on the client\'s condition.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'An older adult who uses a walker and consistently calls for assistance before ambulating.',
          explanation:
            'The client has mobility-related fall risk but demonstrates appropriate safety behavior by requesting assistance; existing interventions appear effective.',
        },
        {
          letter: 'B',
          text: 'A client receiving a diuretic who has a bedside commode and reports urinary frequency.',
          explanation:
            'Urgency and frequency can increase fall risk because clients may rush to the bathroom; however, a bedside commode has already been provided to reduce that risk.',
        },
        {
          letter: 'D',
          text: 'A client with chronic arthritis who walks slowly with a cane.',
          explanation:
            'Arthritis and use of an assistive device indicate mobility limitations; however, slow ambulation with an appropriate cane does not create the same immediate danger as actively climbing over a bedrail after receiving IV opioid medication.',
        },
      ],
      closestDistractor: {
        letter: 'B',
        text: 'A client receiving a diuretic with urinary frequency.',
        explanation:
          'Frequent toileting is an important fall risk. However, the client has a bedside commode available, whereas option C describes an unsafe action occurring at that moment.',
      },
      nclexKeysIntro:
        'Prioritize actual danger over potential danger:',
      nclexKeysPoints: [
        'Do not ask only, "Who has fall risk?"',
        'Ask, "Who is about to fall?"',
        'Recent IV opioid + climbing over bedrail = intervene immediately.',
      ],
      nclexKeysClosing:
        'In fall-prevention questions, a behavior in progress always outranks a chronic risk factor — the nurse must interrupt the unsafe action before it becomes a fall.',
    }),
  },

  // ── Q29 — Adult Health / Oncology ───────────────────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN receives report on four clients receiving cancer treatment. Which client should the nurse assess first?',
    options: [
      'A client receiving radiation therapy who reports fatigue.',
      'A client receiving chemotherapy whose oral temperature is 38.3°C (100.9°F) and absolute neutrophil count is 400/mm³.',
      'A client with thrombocytopenia who has scattered petechiae on both lower legs.',
      'A client receiving chemotherapy who reports altered taste and decreased appetite.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'An absolute neutrophil count below 500/mm³ represents severe neutropenia. Fever in a severely neutropenic client is a medical emergency because the client may have a serious infection despite having few other inflammatory manifestations. Neutropenic clients may deteriorate rapidly into sepsis and septic shock.',
      correctLetter: 'B',
      correctOptionText:
        'A client receiving chemotherapy whose oral temperature is 38.3°C (100.9°F) and absolute neutrophil count is 400/mm³.',
      correctExplanation:
        'This client has severe neutropenia and fever. Because neutrophils are critically reduced, the client may not produce typical infection findings such as purulent drainage or a pronounced inflammatory response. Fever may be the earliest or only sign of serious infection. The nurse should promptly assess the client and report the findings so the febrile-neutropenia protocol can be initiated. Cultures and broad-spectrum antimicrobial therapy may be anticipated according to provider orders and facility protocol.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client receiving radiation therapy who reports fatigue.',
          explanation:
            'Fatigue is a common effect of radiation therapy and cancer treatment; the client requires assessment and strategies for balancing activity and rest, but this is not an immediate emergency.',
        },
        {
          letter: 'C',
          text: 'A client with thrombocytopenia who has scattered petechiae on both lower legs.',
          explanation:
            'Petechiae are associated with thrombocytopenia and indicate minor capillary bleeding; the client requires bleeding precautions and monitoring for more significant hemorrhage. Active major bleeding, severe headache, neurological changes, hematemesis, or melena would increase urgency.',
        },
        {
          letter: 'D',
          text: 'A client receiving chemotherapy who reports altered taste and decreased appetite.',
          explanation:
            'Taste changes and reduced appetite are common treatment-related effects; they can contribute to malnutrition over time but do not represent an immediate threat.',
        },
      ],
      closestDistractor: {
        letter: 'C',
        text: 'A client with thrombocytopenia and petechiae.',
        explanation:
          'Petechiae indicate bleeding and deserve attention. However, fever with an ANC of 400/mm³ represents febrile neutropenia, which can progress rapidly to life-threatening sepsis.',
      },
      nclexKeysIntro:
        'Cancer treatment + fever? Check the ANC:',
      nclexKeysPoints: [
        'ANC <500/mm³ = severe neutropenia.',
        'Severe neutropenia + fever = emergency.',
        'Think infection and sepsis even if other infection signs are absent.',
      ],
      nclexKeysClosing:
        'Febrile neutropenia is one of the true oncologic emergencies — the body cannot mount a normal inflammatory response, so fever alone warrants immediate cultures and empiric antibiotics per protocol.',
    }),
  },

  // ── Q30 — Leadership & Management / Assignment ──────────────────────
  {
    category: 'Leadership & Management',
    clientNeed: 'Management of Care',
    difficulty: 'hard',
    questionText:
      'The charge RN is making assignments to a newly licensed LPN/LVN. Which client is most appropriate to assign to this nurse?',
    options: [
      'A client with chronic COPD whose respiratory status is at baseline and who requires scheduled medications and routine care.',
      'A client with heart failure who developed new bilateral crackles during the previous shift.',
      'A client 30 minutes after returning from a thyroidectomy.',
      'A client admitted with acute gastrointestinal bleeding who is awaiting blood products.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'A newly licensed LPN/LVN should generally be assigned clients who are stable, have predictable outcomes, and have established plans of care. Clients with new changes, immediate postoperative needs, active bleeding, or other unstable conditions require greater assessment and clinical judgment and are more appropriate for an RN.',
      correctLetter: 'A',
      correctOptionText:
        'A client with chronic COPD whose respiratory status is at baseline and who requires scheduled medications and routine care.',
      correctExplanation:
        'The client\'s condition is chronic and currently stable. Respiratory findings are at the established baseline, and care needs are routine and predictable. A newly licensed LPN/LVN can provide scheduled medications, focused assessments, routine treatments, and other care within scope while reporting changes to the RN.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'A client with heart failure who developed new bilateral crackles during the previous shift.',
          explanation:
            'New crackles may indicate worsening pulmonary congestion, representing a change from baseline and requiring further assessment and clinical judgment regarding possible acute heart failure; the client is not sufficiently stable for assignment to a newly licensed LPN/LVN.',
        },
        {
          letter: 'C',
          text: 'A client 30 minutes after returning from a thyroidectomy.',
          explanation:
            'The immediate postoperative period after thyroid surgery carries risks including hemorrhage, airway compromise, laryngeal edema, and complications related to calcium regulation; the client requires close RN assessment during this early postoperative period.',
        },
        {
          letter: 'D',
          text: 'A client admitted with acute gastrointestinal bleeding who is awaiting blood products.',
          explanation:
            'Active gastrointestinal bleeding creates a risk for hypovolemia, shock, and rapid deterioration, and the need for blood products further indicates significant clinical concern; this client requires RN-level assessment and management.',
        },
      ],
      closestDistractor: {
        letter: 'B',
        text: 'A client with heart failure and new crackles.',
        explanation:
          'An experienced LPN/LVN may care for many clients with stable heart failure. The critical word is "new" — new crackles represent a change in condition, making the client less predictable and therefore inappropriate for a newly licensed LPN/LVN.',
      },
      nclexKeysIntro:
        'For a newly licensed LPN/LVN, choose:',
      nclexKeysPoints: [
        'Stable condition, predictable outcome, established care plan, routine medications and treatments.',
        'Avoid: new changes, fresh postoperative instability, active hemorrhage, complex or rapidly changing conditions.',
        'Stable COPD at baseline is the safest assignment.',
      ],
      nclexKeysClosing:
        'When the question stem says "newly licensed," scan every option for the words "new," "fresh postoperative," "active bleeding," or "rapidly changing" — those are the RN\'s clients, not the new LPN\'s.',
    }),
  },

  // ── Q31 — Adult Health / Endocrine ──────────────────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN is caring for four clients with endocrine disorders. Which finding requires immediate follow-up?',
    options: [
      'A client with hypothyroidism who reports constipation and dry skin.',
      'A client with Cushing syndrome whose fasting blood glucose is 178 mg/dL.',
      'A client with Addison disease who has vomiting, weakness, and a blood pressure of 82/48 mmHg.',
      'A client with hyperthyroidism whose resting pulse is 104/min and who reports heat intolerance.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'A client with adrenal insufficiency who develops vomiting, profound weakness, and severe hypotension may be experiencing an acute adrenal crisis. Deficiency of cortisol and aldosterone can lead to severe hypotension, volume depletion, electrolyte abnormalities, hypoglycemia, and circulatory collapse. Adrenal crisis is life-threatening and requires rapid recognition and treatment.',
      correctLetter: 'C',
      correctOptionText:
        'A client with Addison disease who has vomiting, weakness, and a blood pressure of 82/48 mmHg.',
      correctExplanation:
        'The severe hypotension is the most concerning finding. Vomiting can further worsen sodium and fluid losses in a client who already has inadequate aldosterone activity. Cortisol deficiency also reduces the body\'s ability to maintain vascular tone and respond appropriately to physiological stress. The nurse should immediately assess hemodynamic status, level of consciousness, glucose, and available electrolyte results and rapidly report the findings. Treatment may include IV isotonic fluids, corticosteroid replacement, glucose when indicated, and correction of electrolyte abnormalities according to prescriptions.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with hypothyroidism who reports constipation and dry skin.',
          explanation:
            'Constipation and dry skin are expected manifestations of decreased metabolic activity in hypothyroidism; the client requires ongoing management, but these findings do not indicate acute deterioration.',
        },
        {
          letter: 'B',
          text: 'A client with Cushing syndrome whose fasting blood glucose is 178 mg/dL.',
          explanation:
            'Excess cortisol promotes gluconeogenesis and insulin resistance, so hyperglycemia commonly occurs with Cushing syndrome; the glucose level requires monitoring and management but is not immediately life-threatening in this scenario.',
        },
        {
          letter: 'D',
          text: 'A client with hyperthyroidism whose resting pulse is 104/min and who reports heat intolerance.',
          explanation:
            'Mild tachycardia and heat intolerance are characteristic manifestations of hyperthyroidism; a markedly elevated temperature, severe tachycardia, altered mental status, vomiting, and cardiovascular instability would raise concern for thyroid storm.',
        },
      ],
      closestDistractor: {
        letter: 'D',
        text: 'A client with hyperthyroidism whose pulse is 104/min.',
        explanation:
          'Tachycardia can signal worsening hyperthyroidism, but a pulse of 104/min with heat intolerance alone does not indicate thyroid storm. The severe hypotension in option C indicates threatened circulation.',
      },
      nclexKeysIntro:
        'When endocrine disorders become emergencies, look for deterioration in:',
      nclexKeysPoints: [
        'Addison disease + vomiting + profound weakness + hypotension = think adrenal crisis.',
        'Watch circulation, neurological status, temperature, and glucose.',
        'Option C already shows circulatory instability.',
      ],
      nclexKeysClosing:
        'Addisonian crisis is the endocrine equivalent of shock — severe hypotension in an adrenal-insufficient client demands IV corticosteroids and isotonic fluids without delay.',
    }),
  },

  // ── Q32 — Pediatrics / Gastrointestinal Disorders ───────────────────
  {
    category: 'Pediatrics',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN is caring for four pediatric clients with gastrointestinal concerns. Which child should the nurse assess first?',
    options: [
      'An infant with gastroesophageal reflux who has a small amount of formula-colored emesis after feeding.',
      'A toddler with gastroenteritis who has had four loose stools since admission.',
      'An infant with intussusception who becomes lethargic and passes a stool containing blood and mucus.',
      'A school-aged child with appendicitis who reports right lower-quadrant pain rated 6/10.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Intussusception occurs when one segment of intestine telescopes into another. This can obstruct the bowel and compromise blood flow to the affected intestinal tissue. Blood and mucus in the stool combined with lethargy may indicate significant intestinal compromise and systemic deterioration. Untreated intussusception can progress to bowel ischemia, perforation, peritonitis, and shock.',
      correctLetter: 'C',
      correctOptionText:
        'An infant with intussusception who becomes lethargic and passes a stool containing blood and mucus.',
      correctExplanation:
        'Blood and mucus may produce the classic "currant jelly" appearance associated with intussusception. More importantly, the infant has become lethargic, indicating a change in overall clinical status. The combination raises concern for worsening obstruction, compromised intestinal perfusion, dehydration, or systemic deterioration. The nurse should promptly assess vital signs, perfusion, abdominal findings, hydration, and level of responsiveness and report the change.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'An infant with gastroesophageal reflux who has a small amount of formula-colored emesis after feeding.',
          explanation:
            'Small-volume regurgitation following feeding is common with uncomplicated infant reflux; monitor feeding tolerance, growth, hydration, and aspiration risk. Bilious emesis, hematemesis, respiratory compromise, or poor growth would be more concerning.',
        },
        {
          letter: 'B',
          text: 'A toddler with gastroenteritis who has had four loose stools since admission.',
          explanation:
            'Diarrhea is expected with gastroenteritis; monitor hydration, urine output, mucous membranes, weight, and electrolyte status. The number of stools alone does not indicate immediate instability.',
        },
        {
          letter: 'D',
          text: 'A school-aged child with appendicitis who reports right lower-quadrant pain rated 6/10.',
          explanation:
            'Right lower-quadrant pain is expected with appendicitis; a sudden change in pain accompanied by a rigid abdomen, worsening systemic symptoms, or signs of peritonitis would require greater urgency.',
        },
      ],
      closestDistractor: {
        letter: 'D',
        text: 'A child with appendicitis and right lower-quadrant pain.',
        explanation:
          'Appendicitis can progress to perforation, but the finding provided is consistent with the existing diagnosis. The infant with intussusception has developed lethargy and bloody mucus stool, indicating possible progression.',
      },
      nclexKeysIntro:
        'Prioritize change in condition over expected manifestations:',
      nclexKeysPoints: [
        'Intussusception + blood/mucus stool + lethargy = possible intestinal compromise.',
        'The neurological change makes this child particularly concerning.',
      ],
      nclexKeysClosing:
        'In pediatric GI questions, the combo of bloody-mucus stool and altered mental status in an infant is a red flag for surgical deterioration — escalate before the child progresses to shock.',
    }),
  },

  // ── Q33 — Adult Health / Burns ──────────────────────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'Four clients with burns are being treated. Which client requires the most immediate attention?',
    options: [
      'A client with partial-thickness burns of both forearms who rates pain as 9/10.',
      'A client with circumferential burns of the chest who has increasingly shallow respirations.',
      'A client with superficial burns of the face who reports intense burning pain.',
      'A client with partial-thickness burns of one leg who has several intact blisters.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'Circumferential burns of the chest can create a restrictive eschar. As edema develops beneath the nonelastic burned tissue, chest expansion may become progressively restricted. Increasingly shallow respirations indicate impaired ventilation and require immediate assessment.',
      correctLetter: 'B',
      correctOptionText:
        'A client with circumferential burns of the chest who has increasingly shallow respirations.',
      correctExplanation:
        'The circumferential burn may be mechanically restricting chest-wall expansion. As respiratory excursion decreases, the client may develop inadequate ventilation, carbon dioxide retention, hypoxemia, and respiratory failure. The nurse should immediately assess respiratory rate and depth, chest excursion, breath sounds, oxygen saturation, and other signs of respiratory compromise. Rapid escalation is required because the client may need interventions to relieve the constriction, such as escharotomy, as determined by the provider.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with partial-thickness burns of both forearms who rates pain as 9/10.',
          explanation:
            'Partial-thickness burns can be extremely painful because sensory nerve endings remain intact and exposed; the client requires prompt analgesia and wound care, but severe pain does not take priority over impaired ventilation.',
        },
        {
          letter: 'C',
          text: 'A client with superficial burns of the face who reports intense burning pain.',
          explanation:
            'Superficial burns can cause significant pain; facial burns always warrant careful airway assessment, but this option provides no evidence of inhalation injury or respiratory deterioration.',
        },
        {
          letter: 'D',
          text: 'A client with partial-thickness burns of one leg who has several intact blisters.',
          explanation:
            'Blister formation is characteristic of partial-thickness burns; the finding requires appropriate wound management but does not indicate immediate respiratory or circulatory compromise.',
        },
      ],
      closestDistractor: {
        letter: 'C',
        text: 'A client with superficial facial burns.',
        explanation:
          'Facial burns can raise concern for airway injury. However, option B provides actual evidence of impaired breathing: increasingly shallow respirations associated with a circumferential chest burn.',
      },
      nclexKeysIntro:
        'Do not prioritize burn percentage or pain alone — ask which burn interferes with ABCs:',
      nclexKeysPoints: [
        'Circumferential chest burn + shallow breathing = restricted ventilation.',
        'Breathing takes priority.',
      ],
      nclexKeysClosing:
        'In burn prioritization, evidence of active respiratory compromise always outranks pain, percentage, or blister pattern — impaired ventilation is the closest thing to an immediate escharotomy trigger.',
    }),
  },

  // ── Q34 — Pharmacology / Cardiovascular Medications ─────────────────
  {
    category: 'Pharmacology',
    clientNeed: 'Pharmacological and Parenteral Therapies',
    difficulty: 'easy',
    questionText:
      'The LPN/LVN is preparing morning medications. Which finding requires the nurse to hold the medication and obtain further direction before administration?',
    options: [
      'A client prescribed digoxin whose apical pulse is 54/min.',
      'A client prescribed furosemide whose blood pressure is 118/70 mmHg.',
      'A client prescribed levothyroxine whose heart rate is 78/min.',
      'A client prescribed acetaminophen whose temperature is 38.1°C (100.6°F).',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Digoxin slows conduction through the atrioventricular node and can decrease heart rate. The nurse should assess the apical pulse for one full minute before administration. In an adult, digoxin is generally withheld and further direction obtained when the apical pulse is below the prescribed parameter, commonly less than 60/min.',
      correctLetter: 'A',
      correctOptionText:
        'A client prescribed digoxin whose apical pulse is 54/min.',
      correctExplanation:
        'An apical pulse of 54/min indicates bradycardia. Administering digoxin could further slow cardiac conduction and worsen the bradycardia. The nurse should hold the medication according to prescribed parameters and report the finding. The nurse should also assess for manifestations of digoxin toxicity when clinically appropriate, including nausea, vomiting, anorexia, weakness, visual disturbances, and dysrhythmias. Electrolyte abnormalities, particularly hypokalemia, can increase susceptibility to digoxin toxicity.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'A client prescribed furosemide whose blood pressure is 118/70 mmHg.',
          explanation:
            'This blood pressure is within an acceptable range for many adults; unless the prescription contains a different hold parameter or the client is symptomatic, the finding alone does not indicate a reason to withhold furosemide.',
        },
        {
          letter: 'C',
          text: 'A client prescribed levothyroxine whose heart rate is 78/min.',
          explanation:
            'A heart rate of 78/min is within the expected adult range; there is no indication from this finding alone to withhold levothyroxine.',
        },
        {
          letter: 'D',
          text: 'A client prescribed acetaminophen whose temperature is 38.1°C (100.6°F).',
          explanation:
            'Acetaminophen may be prescribed specifically to reduce fever; an elevated temperature is therefore not a reason to withhold the medication.',
        },
      ],
      closestDistractor: {
        letter: 'B',
        text: 'A client receiving furosemide with a blood pressure of 118/70 mmHg.',
        explanation:
          'Because diuretics can reduce blood pressure, checking blood pressure is appropriate. However, this value does not indicate hypotension.',
      },
      nclexKeysIntro:
        'Digoxin question? Check the apical pulse first:',
      nclexKeysPoints: [
        'Adult pulse 54/min = hold according to parameters and obtain further direction.',
        'Low potassium can increase digoxin toxicity risk.',
      ],
      nclexKeysClosing:
        'For digoxin, the apical pulse for one full minute is a non-negotiable pre-administration check — bradycardia below the hold parameter means hold and notify, never "give and see."',
    }),
  },

  // ── Q35 — Adult Health / Integumentary ──────────────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN is assessing four clients with wounds. Which finding requires priority follow-up?',
    options: [
      'A surgical incision with well-approximated edges and mild bruising.',
      'A pressure injury with granulation tissue visible in the wound bed.',
      'An abdominal incision that separates after coughing, with loops of bowel visible.',
      'A venous leg ulcer with moderate serous drainage.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Evisceration occurs when a surgical incision separates and internal organs protrude through the wound. This is a surgical emergency because exposed abdominal organs are at risk for injury, contamination, fluid loss, and compromised perfusion. The nurse must protect the exposed tissue and obtain immediate assistance.',
      correctLetter: 'C',
      correctOptionText:
        'An abdominal incision that separates after coughing, with loops of bowel visible.',
      correctExplanation:
        'Visible bowel confirms evisceration. The nurse should stay with the client, immediately notify the RN/provider, and cover the exposed organs with sterile dressings moistened with sterile normal saline. The client is generally positioned to reduce tension on the abdominal incision, such as supine with knees bent if tolerated. The nurse should not attempt to push the organs back into the abdominal cavity. The client should remain NPO in anticipation of surgical management.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A surgical incision with well-approximated edges and mild bruising.',
          explanation:
            'Well-approximated wound edges indicate appropriate closure; mild bruising can occur following surgery and should be monitored but is not an emergency.',
        },
        {
          letter: 'B',
          text: 'A pressure injury with granulation tissue visible in the wound bed.',
          explanation:
            'Granulation tissue is generally a positive sign of wound healing; healthy granulation tissue indicates formation of new vascular connective tissue.',
        },
        {
          letter: 'D',
          text: 'A venous leg ulcer with moderate serous drainage.',
          explanation:
            'Venous ulcers can produce significant exudate; the wound requires appropriate dressing, skin protection, and management of venous insufficiency, but moderate serous drainage is not comparable to evisceration.',
        },
      ],
      closestDistractor: {
        letter: 'D',
        text: 'A venous ulcer with moderate drainage.',
        explanation:
          'Drainage can raise concern for wound complications. However, serous drainage can occur with venous ulcers. Visible bowel after incision separation is an unmistakable surgical emergency.',
      },
      nclexKeysIntro:
        'Know the difference between dehiscence and evisceration:',
      nclexKeysPoints: [
        'Dehiscence = wound edges separate.',
        'Evisceration = organs protrude.',
        'If organs are visible: cover with sterile saline-moistened dressings, do not push them back inside, notify immediately.',
      ],
      nclexKeysClosing:
        'When an abdominal wound opens and bowel is visible, the nurse\'s job is to protect and notify — never to reinsert — and to keep the client NPO while the surgical team is mobilized.',
    }),
  },

  // ── Q36 — Fundamentals / Basic Care & Comfort (Elimination) ─────────
  {
    category: 'Fundamentals',
    clientNeed: 'Basic Care and Comfort',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN is caring for four clients with elimination concerns. Which client requires priority assessment?',
    options: [
      'A client receiving opioid therapy who has not had a bowel movement for 2 days.',
      'A client with benign prostatic hyperplasia who voids 100–150 mL at frequent intervals.',
      'A client 8 hours after urinary catheter removal who reports suprapubic discomfort and has not voided.',
      'A client with chronic diarrhea who requests assistance to the bathroom.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Failure to void after urinary catheter removal accompanied by suprapubic discomfort suggests urinary retention. Urinary retention can cause bladder overdistention, pain, urinary stasis, infection, and potentially renal complications if unresolved.',
      correctLetter: 'C',
      correctOptionText:
        'A client 8 hours after urinary catheter removal who reports suprapubic discomfort and has not voided.',
      correctExplanation:
        'The combination of prolonged inability to void and suprapubic discomfort suggests bladder distention. The nurse should assess the lower abdomen for distention and follow facility protocol for evaluating urinary retention, which may include bladder scanning. Depending on the findings and prescriptions, catheterization may be necessary to decompress the bladder.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client receiving opioid therapy who has not had a bowel movement for 2 days.',
          explanation:
            'Opioids decrease gastrointestinal motility and commonly cause constipation; preventive bowel regimens are often required. However, two days without a bowel movement in the absence of severe abdominal symptoms is less urgent than symptomatic urinary retention.',
        },
        {
          letter: 'B',
          text: 'A client with benign prostatic hyperplasia who voids 100–150 mL at frequent intervals.',
          explanation:
            'Frequency and small-volume voiding can occur with BPH because of incomplete bladder emptying; the client requires evaluation, but the pattern is chronic and does not indicate complete acute retention.',
        },
        {
          letter: 'D',
          text: 'A client with chronic diarrhea who requests assistance to the bathroom.',
          explanation:
            'The client needs timely assistance to maintain safety and dignity; however, no acute physiological deterioration is described.',
        },
      ],
      closestDistractor: {
        letter: 'B',
        text: 'A client with BPH who voids frequent small amounts.',
        explanation:
          'This can suggest incomplete bladder emptying. However, option C provides stronger evidence of acute urinary retention: no voiding for 8 hours plus suprapubic discomfort.',
      },
      nclexKeysIntro:
        'After catheter removal, watch for ability to void:',
      nclexKeysPoints: [
        'No urine + suprapubic discomfort/distention = urinary retention.',
        'Do not simply encourage more fluids without assessing whether the bladder is already overdistended.',
      ],
      nclexKeysClosing:
        'Post-catheterization urinary retention is a mechanical and sensory emergency — distention plus pain means the bladder needs decompression, not more fluid push.',
    }),
  },

  // ── Q37 — Adult Health / Blood Transfusion ──────────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Pharmacological and Parenteral Therapies',
    difficulty: 'hard',
    questionText:
      'Fifteen minutes after a blood transfusion is started, a client reports chills and lower back pain. Which action should the LPN/LVN take first?',
    options: [
      'Slow the transfusion and reassess the client in 5 minutes.',
      'Stop the transfusion and maintain IV access with normal saline using new tubing according to protocol.',
      'Administer prescribed acetaminophen and continue the transfusion.',
      'Obtain a urine specimen before stopping the transfusion.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'Chills and lower back or flank pain shortly after initiation of a blood transfusion can indicate an acute hemolytic transfusion reaction. The first priority when a transfusion reaction is suspected is to stop exposure to the blood product. The IV line should be maintained with appropriate compatible fluid, typically normal saline, using new tubing according to facility protocol.',
      correctLetter: 'B',
      correctOptionText:
        'Stop the transfusion and maintain IV access with normal saline using new tubing according to protocol.',
      correctExplanation:
        'Stopping the transfusion prevents additional incompatible blood from entering the circulation. Acute hemolytic reactions can cause intravascular hemolysis, hypotension, kidney injury, disseminated intravascular coagulation, shock, and death. After stopping the transfusion, the nurse should assess the client, notify the RN/provider and blood bank according to protocol, verify identifying information, and anticipate collection of required blood and urine specimens. The blood product and tubing are handled according to institutional transfusion-reaction procedures.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'Slow the transfusion and reassess the client in 5 minutes.',
          explanation:
            'A suspected transfusion reaction requires the transfusion to be stopped, not merely slowed; continuing even at a slower rate exposes the client to additional blood product and may worsen the reaction.',
        },
        {
          letter: 'C',
          text: 'Administer prescribed acetaminophen and continue the transfusion.',
          explanation:
            'Chills should not automatically be treated as a benign fever response; continuing the transfusion before ruling out a serious reaction is unsafe.',
        },
        {
          letter: 'D',
          text: 'Obtain a urine specimen before stopping the transfusion.',
          explanation:
            'Urine testing may be part of the evaluation for hemolysis; however, diagnostic specimen collection occurs after the transfusion has been stopped.',
        },
      ],
      closestDistractor: {
        letter: 'D',
        text: 'Obtain a urine specimen.',
        explanation:
          'Hemoglobinuria can occur during acute hemolysis, so urine evaluation may eventually be necessary. However, the priority is to stop further exposure to the blood product.',
      },
      nclexKeysIntro:
        'Suspected transfusion reaction? First: STOP the blood:',
      nclexKeysPoints: [
        'Then maintain IV access with normal saline according to protocol.',
        'Assessment, notification, specimens, and documentation follow.',
        'Never "slow and watch" a suspected serious reaction.',
      ],
      nclexKeysClosing:
        'In transfusion reactions, time is kidney tissue — every additional minute of incompatible blood worsens hemolysis, so the first action is always to stop the infusion and switch to new NS tubing.',
    }),
  },

  // ── Q38 — Mental Health / Anxiety Disorders ─────────────────────────
  {
    category: 'Mental Health',
    clientNeed: 'Psychosocial Integrity',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN is caring for four clients in an outpatient mental health setting. Which client requires priority intervention?',
    options: [
      'A client with generalized anxiety who reports difficulty sleeping before an upcoming examination.',
      'A client experiencing a panic attack who is hyperventilating and says, "I can\'t breathe. I\'m going to die."',
      'A client with social anxiety who declines to participate in a group activity.',
      'A client with a specific phobia who avoids using elevators.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'During a panic attack, anxiety reaches an overwhelming level and the client\'s ability to process information, solve problems, and follow complex directions is significantly reduced. Hyperventilation can intensify dizziness, tingling, chest discomfort, and feelings of impending death. The immediate nursing goal is to maintain safety and reduce the client\'s anxiety and physiological arousal.',
      correctLetter: 'B',
      correctOptionText:
        'A client experiencing a panic attack who is hyperventilating and says, "I can\'t breathe. I\'m going to die."',
      correctExplanation:
        'The client is experiencing acute severe anxiety with physiological symptoms. The nurse should remain with the client, use a calm approach, reduce environmental stimulation, and communicate using short, simple statements. The nurse should first ensure that there is no underlying medical emergency contributing to the symptoms. Once immediate physical danger has been excluded, the nurse can coach the client toward slower, controlled breathing and remain present until anxiety decreases.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with generalized anxiety who reports difficulty sleeping before an upcoming examination.',
          explanation:
            'Sleep difficulty can accompany anxiety, particularly during periods of increased stress; the client needs assessment and coping strategies but is not experiencing an acute crisis.',
        },
        {
          letter: 'C',
          text: 'A client with social anxiety who declines to participate in a group activity.',
          explanation:
            'Avoidance of social situations is characteristic of social anxiety disorder; the client requires gradual therapeutic intervention rather than emergency management.',
        },
        {
          letter: 'D',
          text: 'A client with a specific phobia who avoids using elevators.',
          explanation:
            'Avoidance of the feared stimulus is characteristic of a specific phobia; this affects functioning but does not represent an immediate crisis.',
        },
      ],
      closestDistractor: {
        letter: 'A',
        text: 'A client with generalized anxiety and insomnia.',
        explanation:
          'Sleep disruption can significantly affect functioning, but it represents a less acute level of anxiety than active panic with hyperventilation.',
      },
      nclexKeysIntro:
        'Panic attack priorities — safety and physiology first, teaching later:',
      nclexKeysPoints: [
        'Panic attack = stay with the client.',
        'Reduce stimulation, use simple statements.',
        'Address immediate safety and physiological symptoms.',
        'Teaching comes after the panic subsides.',
      ],
      nclexKeysClosing:
        'In anxiety prioritization, acute physiological symptoms (hyperventilation, chest tightness, "I\'m going to die") always outrank chronic discomfort — first rule out a medical emergency, then de-escalate.',
    }),
  },

  // ── Q39 — Adult Health / Eye Disorders ──────────────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN receives telephone messages from four clients. Which client should be contacted first?',
    options: [
      'A client with cataracts who reports progressively blurred vision over several months.',
      'A client with glaucoma who reports sudden severe eye pain, halos around lights, nausea, and vomiting.',
      'A client with chronic dry eyes who reports burning after prolonged computer use.',
      'A client 2 weeks after cataract surgery who asks when reading may be resumed.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'Sudden severe eye pain, blurred vision or halos, headache, nausea, and vomiting are characteristic warning signs of acute angle-closure glaucoma. A rapid rise in intraocular pressure can damage the optic nerve and cause permanent vision loss if treatment is delayed. This is an ophthalmic emergency.',
      correctLetter: 'B',
      correctOptionText:
        'A client with glaucoma who reports sudden severe eye pain, halos around lights, nausea, and vomiting.',
      correctExplanation:
        'The abrupt symptom pattern suggests acute angle closure rather than slowly progressive open-angle disease. Rapidly elevated intraocular pressure compromises optic nerve function. The client requires immediate medical evaluation and treatment to reduce intraocular pressure and preserve vision. The nurse should not advise the client to wait for a routine appointment.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with cataracts who reports progressively blurred vision over several months.',
          explanation:
            'Cataracts typically cause gradual, painless visual changes; the client requires ophthalmologic follow-up, but the progressive course does not indicate an acute emergency.',
        },
        {
          letter: 'C',
          text: 'A client with chronic dry eyes who reports burning after prolonged computer use.',
          explanation:
            'Burning and irritation may occur with dry-eye syndrome, particularly during prolonged screen use when blinking frequency decreases; the client needs symptom management but not emergency intervention.',
        },
        {
          letter: 'D',
          text: 'A client 2 weeks after cataract surgery who asks when reading may be resumed.',
          explanation:
            'This is a postoperative teaching question; the client should follow the surgeon\'s activity recommendations but has not reported a complication.',
        },
      ],
      closestDistractor: {
        letter: 'A',
        text: 'A client with cataracts and progressive blurred vision.',
        explanation:
          'Both glaucoma and cataracts can affect vision. The key difference is sudden painful vision disturbance versus gradual painless deterioration.',
      },
      nclexKeysIntro:
        'Eye emergencies — sudden painful vision loss is the red flag:',
      nclexKeysPoints: [
        'Sudden severe eye pain + halos + nausea/vomiting = acute angle-closure glaucoma.',
        'Think rapidly rising intraocular pressure.',
        'Vision is threatened — immediate evaluation is required.',
      ],
      nclexKeysClosing:
        'In telephone triage of eye complaints, the combination of acute pain, halos, and GI symptoms is the classic acute angle-closure triad — direct the client to emergency ophthalmologic evaluation, not a routine appointment.',
    }),
  },

  // ── Q40 — Fundamentals / Safety & Infection Control (Med Error) ─────
  {
    category: 'Fundamentals',
    clientNeed: 'Safety and Infection Control',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN observes four situations during medication administration. Which situation requires immediate intervention?',
    options: [
      'A nurse asks a client to state the full name and date of birth before administering medication.',
      'A nurse scans the client\'s identification band before opening the medication package.',
      'A nurse prepares insulin for one client and leaves the labeled syringe on the medication cart while answering another client\'s call light.',
      'A nurse compares a medication with the MAR before taking it to the client\'s bedside.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Medications should remain under the control of the nurse who prepared them and be protected from contamination, tampering, loss, and administration to the wrong client. Insulin is a high-alert medication because dosing errors can cause severe hypoglycemia, neurological injury, or death. Leaving a prepared syringe unattended creates an unnecessary medication-safety risk.',
      correctLetter: 'C',
      correctOptionText:
        'A nurse prepares insulin for one client and leaves the labeled syringe on the medication cart while answering another client\'s call light.',
      correctExplanation:
        'The prepared insulin is no longer continuously under the nurse\'s control. Another person could move, alter, contaminate, or mistakenly administer the syringe. Even though the syringe is labeled, labeling does not eliminate the risk created by leaving a prepared high-alert medication unattended. The situation requires immediate intervention to prevent a potential medication error.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A nurse asks a client to state the full name and date of birth before administering medication.',
          explanation:
            'Using two client identifiers is an appropriate medication-safety practice; the client should state identifiers when able rather than simply confirming information suggested by the nurse.',
        },
        {
          letter: 'B',
          text: 'A nurse scans the client\'s identification band before opening the medication package.',
          explanation:
            'Barcode medication administration helps verify the correct client and medication; scanning the identification band is an appropriate component of medication administration when used according to facility policy.',
        },
        {
          letter: 'D',
          text: 'A nurse compares a medication with the MAR before taking it to the client\'s bedside.',
          explanation:
            'Comparing the medication against the medication administration record is an appropriate safety check; the nurse should continue to follow required medication checks and rights of administration.',
        },
      ],
      closestDistractor: {
        letter: 'B',
        text: 'A nurse scans the identification band before opening the medication package.',
        explanation:
          'The sequence may make the test taker wonder whether the medication should be opened first. However, scanning the client\'s identification is a safety measure. The clearly unsafe practice is leaving prepared insulin unattended.',
      },
      nclexKeysIntro:
        'When NCLEX asks which situation requires intervention, identify the practice that creates a direct opportunity for client harm:',
      nclexKeysPoints: [
        'High-alert medication + unattended syringe = preventable medication error.',
        'Labels do not replace safe medication control.',
      ],
      nclexKeysClosing:
        'For high-alert medications like insulin, continuous nurse control of the prepared dose is non-negotiable — labels make a syringe identifiable, but they do not make it safe to leave unattended.',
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
