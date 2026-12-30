/**
 * insertNCLEX_PN_Prioritization_Batch7.js
 * ─────────────────────────────────────────
 * Inserts 20 NCLEX-PN prioritization questions (Batch 7, Q121–Q140).
 *
 * Source content provided by user (Batch 7: Q121–Q140).
 *
 * All questions:
 *   - type: 'multiple-choice'
 *   - programType: 'NCLEX-PN'
 *   - isDraft: false
 *   - reviewed: true (ready for student use)
 *
 * RATIONALE FORMAT (same as Batch 5/6):
 *   **MAJOR CONCEPT** → **CORRECT OPTION** (no bullet, plain letter prefix)
 *   → **INCORRECT OPTIONS** (each option on own line, explanation below)
 *   → **CLOSEST DISTRACTOR** (pure prose, no bullet)
 *   → **NURSING EXAM KEYS REASONING**
 *
 * Idempotent: skips insertion if a question with the same questionText
 * already exists.
 *
 * USAGE:
 *   node scripts/insertNCLEX_PN_Prioritization_Batch7.js              # dry-run
 *   node scripts/insertNCLEX_PN_Prioritization_Batch7.js --apply       # insert
 */

const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

const argv = process.argv.slice(2);
const APPLY = argv.includes('--apply');

const log = (...args) => console.log(`[insert-pn-batch7]`, ...args);

// ── Rationale composer ────────────────────────────────────────────────
function composeRationale({
  majorConcept,
  correctLetter,
  correctOptionText,
  correctExplanation,
  incorrectOptions,
  closestDistractor,
  nclexKeysReasoning,
}) {
  const lines = [];
  lines.push('**MAJOR CONCEPT**');
  lines.push('');
  majorConcept.split(/\n\n+/).forEach((p) => {
    if (p.trim()) { lines.push(p.trim()); lines.push(''); }
  });
  lines.push('**CORRECT OPTION**');
  lines.push('');
  lines.push(`${correctLetter.toUpperCase()}. ${correctOptionText}`);
  lines.push('');
  correctExplanation.split(/\n\n+/).forEach((p) => {
    if (p.trim()) { lines.push(p.trim()); lines.push(''); }
  });
  lines.push('**INCORRECT OPTIONS**');
  lines.push('');
  for (const opt of incorrectOptions) {
    lines.push(`${opt.letter.toUpperCase()}. ${opt.text}`);
    lines.push('');
    opt.explanation.split(/\n\n+/).forEach((p) => {
      if (p.trim()) { lines.push(p.trim()); lines.push(''); }
    });
  }
  lines.push('**CLOSEST DISTRACTOR**');
  lines.push('');
  closestDistractor.split(/\n\n+/).forEach((p) => {
    if (p.trim()) { lines.push(p.trim()); lines.push(''); }
  });
  lines.push('**NURSING EXAM KEYS REASONING**');
  lines.push('');
  nclexKeysReasoning.split(/\n\n+/).forEach((p) => {
    if (p.trim()) { lines.push(p.trim()); lines.push(''); }
  });
  while (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
  return lines.join('\n');
}

// ── The 20 questions (Q121–Q140) ──────────────────────────────────────
const questions = [
  // ── Q121 — Adult Health / Eye Disorders ─────────────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN receives telephone messages from four clients with eye concerns. Which client requires the most immediate follow-up?',
    options: [
      'A client with chronic open-angle glaucoma who reports gradually worsening peripheral vision.',
      'A client who had cataract surgery 1 week ago and reports mild itching of the operative eye.',
      'A client who suddenly sees flashes of light followed by numerous floaters and describes a dark curtain moving across one eye.',
      'A client with conjunctivitis who reports crusting of the eyelids upon awakening.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Flashes of light, a sudden increase in floaters, and a curtain or shadow across the visual field are classic warning signs of retinal detachment.\n\nRetinal detachment threatens permanent vision because separation of the retina from underlying tissue disrupts its blood supply and function. Rapid ophthalmologic treatment is needed to preserve vision.',
      correctLetter: 'C',
      correctOptionText:
        'A client who suddenly sees flashes of light followed by numerous floaters and describes a dark curtain moving across one eye.',
      correctExplanation:
        'This symptom cluster strongly suggests retinal detachment.\n\nThe sudden onset distinguishes this from chronic visual disorders. The client needs immediate ophthalmologic evaluation because the extent and duration of retinal separation influence the likelihood of preserving vision.\n\nThe client should not wait for a routine appointment.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with chronic open-angle glaucoma who reports gradually worsening peripheral vision.',
          explanation:
            'Open-angle glaucoma typically progresses slowly and may gradually reduce peripheral vision.\n\nThis is clinically important but does not represent the same time-sensitive emergency as acute retinal detachment.',
        },
        {
          letter: 'B',
          text: 'A client who had cataract surgery 1 week ago and reports mild itching of the operative eye.',
          explanation:
            'Mild irritation or itching can occur during healing.\n\nSevere pain, sudden loss of vision, marked redness, purulent drainage, or new flashes and floaters would be more concerning.',
        },
        {
          letter: 'D',
          text: 'A client with conjunctivitis who reports crusting of the eyelids upon awakening.',
          explanation:
            'Crusting and drainage commonly accompany conjunctivitis and require treatment and infection-control teaching but are not vision-threatening emergencies.',
        },
      ],
      closestDistractor:
        'Option A. Progressive peripheral vision loss is concerning because glaucoma can cause irreversible blindness, but the deterioration is generally gradual. Option C indicates an acute retinal emergency.',
      nclexKeysReasoning:
        'Eye question with: flashes + floaters + curtain/shadow = retinal detachment.\n\nThink vision-saving emergency.',
    }),
  },

  // ── Q122 — Pharmacology / Electrolyte Replacement ───────────────────
  {
    category: 'Pharmacology',
    clientNeed: 'Pharmacological and Parenteral Therapies',
    difficulty: 'easy',
    questionText:
      'The LPN/LVN reviews prescriptions for four clients. Which prescription requires immediate clarification?',
    options: [
      'Potassium chloride 20 mEq diluted in IV fluid and administered by infusion pump.',
      'Potassium chloride 40 mEq PO for a client with a potassium level of 3.1 mEq/L.',
      'Potassium chloride 10 mEq IV push for a client with a potassium level of 2.8 mEq/L.',
      'Potassium chloride added to maintenance IV fluid for a client with adequate urine output.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Potassium must never be administered by direct IV push because rapid administration can produce life-threatening hyperkalemia, cardiac conduction disturbances, ventricular dysrhythmias, and cardiac arrest.\n\nIV potassium must be appropriately diluted and administered at a controlled rate using an infusion device according to institutional policy.',
      correctLetter: 'C',
      correctOptionText:
        'Potassium chloride 10 mEq IV push for a client with a potassium level of 2.8 mEq/L.',
      correctExplanation:
        'The client does require potassium replacement, but the route and method are unsafe.\n\nThe nurse should not administer potassium IV push under any circumstance. The prescription must be clarified before administration.\n\nThe severity of the client\'s hypokalemia does not make rapid IV push potassium appropriate.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'Potassium chloride 20 mEq diluted in IV fluid and administered by infusion pump.',
          explanation:
            'This is an appropriate method of IV potassium replacement when the concentration and infusion rate follow prescribed limits and facility policy.',
        },
        {
          letter: 'B',
          text: 'Potassium chloride 40 mEq PO for a client with a potassium level of 3.1 mEq/L.',
          explanation:
            'Oral replacement is commonly used when the client can tolerate enteral therapy and urgent IV correction is unnecessary.',
        },
        {
          letter: 'D',
          text: 'Potassium chloride added to maintenance IV fluid for a client with adequate urine output.',
          explanation:
            'Confirming urine output is important because impaired renal excretion increases the risk for hyperkalemia.\n\nThis prescription can be appropriate when administered at a safe concentration and rate.',
        },
      ],
      closestDistractor:
        'Option A. IV potassium always deserves careful attention, but dilution plus controlled pump administration is an accepted method.',
      nclexKeysReasoning:
        'One potassium rule should be automatic: never IV push potassium.\n\nIf you see it on NCLEX, stop and clarify.',
    }),
  },

  // ── Q123 — Pediatrics / Respiratory ─────────────────────────────────
  {
    category: 'Pediatrics',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN is assisting at a pediatric clinic when four children require attention. Which child should the nurse attend to first?',
    options: [
      'A toddler who suddenly begins coughing forcefully after eating pieces of fruit but is able to cry.',
      'A preschooler with a nasal foreign body who has foul-smelling unilateral nasal drainage.',
      'A toddler who was eating peanuts and is now unable to speak or cough effectively.',
      'A school-aged child who swallowed a coin and is able to speak and breathe without difficulty.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'An inability to speak, cry, or cough effectively after eating suggests complete or severe airway obstruction.\n\nA forceful cough indicates that some air is still moving and should generally be encouraged rather than interrupted.\n\nComplete airway obstruction requires immediate age-appropriate choking intervention.',
      correctLetter: 'C',
      correctOptionText:
        'A toddler who was eating peanuts and is now unable to speak or cough effectively.',
      correctExplanation:
        'This child has signs of severe airway obstruction.\n\nThe inability to generate an effective cough indicates insufficient airflow. Immediate choking intervention appropriate for the child\'s age is required.\n\nIf the child becomes unresponsive, cardiopulmonary resuscitation and emergency response procedures are initiated.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A toddler who suddenly begins coughing forcefully after eating pieces of fruit but is able to cry.',
          explanation:
            'A forceful cough and ability to vocalize indicate partial airway obstruction with adequate airflow.\n\nThe child should be closely observed and encouraged to continue coughing.',
        },
        {
          letter: 'B',
          text: 'A preschooler with a nasal foreign body who has foul-smelling unilateral nasal drainage.',
          explanation:
            'This is highly suggestive of a retained nasal foreign body, but it is not an immediate airway emergency.',
        },
        {
          letter: 'D',
          text: 'A school-aged child who swallowed a coin and is able to speak and breathe without difficulty.',
          explanation:
            'The child requires evaluation because the object may be lodged in the gastrointestinal tract or esophagus, but there is no current airway compromise.',
        },
      ],
      closestDistractor:
        'Option A. Both children may have aspirated food.\n\nThe distinction is airflow: effective cough and crying = air moving; cannot speak or cough = severe obstruction.',
      nclexKeysReasoning:
        'Choking priority: if the child can cough forcefully → let the child cough.\n\nIf the child cannot speak, cry, or cough effectively → intervene immediately.',
    }),
  },

  // ── Q124 — Adult Health / Gastrointestinal ──────────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN is monitoring four clients with gastrointestinal disorders. Which client should be assessed first?',
    options: [
      'A client with gastritis who reports burning epigastric discomfort before meals.',
      'A client with hemorrhoids who notices a small amount of bright-red blood on toilet tissue.',
      'A client with a history of peptic ulcer disease who passes a black stool and reports increasing dizziness when standing.',
      'A client with gastroesophageal reflux disease who reports nighttime heartburn after eating a late meal.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Melena suggests upper gastrointestinal bleeding.\n\nWhen melena is accompanied by orthostatic symptoms such as dizziness on standing, the client may be losing enough blood to compromise circulating volume and tissue perfusion.',
      correctLetter: 'C',
      correctOptionText:
        'A client with a history of peptic ulcer disease who passes a black stool and reports increasing dizziness when standing.',
      correctExplanation:
        'The dark stool suggests digested blood from an upper GI source.\n\nThe increasing dizziness with position change suggests hypovolemia and possible hemodynamic compromise.\n\nThe nurse should promptly assess blood pressure, pulse, orthostatic changes when appropriate, level of consciousness, stool characteristics, and signs of ongoing bleeding.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with gastritis who reports burning epigastric discomfort before meals.',
          explanation:
            'This is a common manifestation of gastric mucosal irritation.\n\nIt requires treatment but does not indicate active hemorrhage.',
        },
        {
          letter: 'B',
          text: 'A client with hemorrhoids who notices a small amount of bright-red blood on toilet tissue.',
          explanation:
            'Minor bleeding from hemorrhoids commonly appears on toilet tissue.\n\nThe client should still be assessed if bleeding increases, but this is less concerning than melena with dizziness.',
        },
        {
          letter: 'D',
          text: 'A client with gastroesophageal reflux disease who reports nighttime heartburn after eating a late meal.',
          explanation:
            'This is consistent with gastroesophageal reflux.\n\nLifestyle changes and medication management may be needed, but it is not an acute emergency.',
        },
      ],
      closestDistractor:
        'Option B. Both B and C involve blood.\n\nHowever, small localized hemorrhoidal bleeding is different from possible upper GI hemorrhage producing systemic symptoms.',
      nclexKeysReasoning:
        'Do not prioritize blood solely by color.\n\nAsk whether there is evidence of circulatory compromise.\n\nMelena + dizziness = possible significant GI blood loss.',
    }),
  },

  // ── Q125 — Maternal & Newborn Health / Antepartum ──────────────────
  {
    category: 'Maternal & Newborn Health',
    clientNeed: 'Health Promotion and Maintenance',
    difficulty: 'easy',
    questionText:
      'The LPN/LVN is reinforcing teaching with four pregnant clients who have gestational diabetes. Which statement requires priority correction?',
    options: [
      '"I will check my glucose according to the schedule given to me."',
      '"I should continue following my meal plan even when my glucose readings improve."',
      '"If my glucose is normal for several days, I can skip my prescribed insulin until it becomes elevated again."',
      '"I should report symptoms of hypoglycemia promptly."',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Insulin therapy during pregnancy is prescribed to maintain glucose within target ranges and reduce maternal and fetal complications.\n\nClients should not independently stop or alter prescribed insulin based on a few normal glucose readings.\n\nNormal values may actually indicate that the treatment plan is working.',
      correctLetter: 'C',
      correctOptionText:
        '"If my glucose is normal for several days, I can skip my prescribed insulin until it becomes elevated again."',
      correctExplanation:
        'This statement reflects unsafe medication self-management.\n\nInsulin should be taken according to the prescribed plan unless the healthcare provider adjusts the regimen.\n\nStopping insulin without guidance can cause recurrent hyperglycemia and increase pregnancy complications.',
      incorrectOptions: [
        {
          letter: 'A',
          text: '"I will check my glucose according to the schedule given to me."',
          explanation:
            'Monitoring glucose as scheduled is essential for evaluating the effectiveness of diet, activity, and medication therapy.',
        },
        {
          letter: 'B',
          text: '"I should continue following my meal plan even when my glucose readings improve."',
          explanation:
            'Normal glucose does not mean dietary management should be stopped. Continued adherence helps maintain control.',
        },
        {
          letter: 'D',
          text: '"I should report symptoms of hypoglycemia promptly."',
          explanation:
            'This is appropriate because insulin therapy can cause low blood glucose and may require adjustment.',
        },
      ],
      closestDistractor:
        'None of the other statements is unsafe.',
      nclexKeysReasoning:
        'Never assume: normal glucose = treatment no longer needed.\n\nNormal glucose may mean the treatment is effective.',
    }),
  },

  // ── Q126 — Adult Health / Hematology ───────────────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN is assisting with care of four clients at risk for coagulation complications. Which finding requires immediate reporting?',
    options: [
      'A client with chronic liver disease who has several spider angiomas.',
      'A client with sepsis who develops oozing from venipuncture sites, petechiae, and hematuria.',
      'A client receiving warfarin who develops a small bruise after venipuncture.',
      'A client with iron-deficiency anemia who reports fatigue when ambulating.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'Disseminated intravascular coagulation is a life-threatening disorder in which widespread coagulation consumes platelets and clotting factors.\n\nThe client may simultaneously form microvascular clots and develop uncontrolled bleeding.\n\nSepsis is a major precipitating condition.',
      correctLetter: 'B',
      correctOptionText:
        'A client with sepsis who develops oozing from venipuncture sites, petechiae, and hematuria.',
      correctExplanation:
        'This pattern suggests systemic coagulation failure rather than isolated bruising.\n\nBleeding from multiple unrelated sites is particularly concerning for DIC.\n\nThe nurse should rapidly assess for additional bleeding, neurological changes, hemodynamic instability, and signs of impaired organ perfusion and report the findings immediately.\n\nTreatment focuses on correcting the underlying cause and providing supportive blood-product or coagulation therapy as prescribed.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with chronic liver disease who has several spider angiomas.',
          explanation:
            'Spider angiomas are associated with chronic hepatic dysfunction and altered hormone metabolism.\n\nThey do not indicate acute DIC.',
        },
        {
          letter: 'C',
          text: 'A client receiving warfarin who develops a small bruise after venipuncture.',
          explanation:
            'Anticoagulated clients may bruise more easily.\n\nA small localized bruise is less concerning than widespread bleeding from multiple sites.',
        },
        {
          letter: 'D',
          text: 'A client with iron-deficiency anemia who reports fatigue when ambulating.',
          explanation:
            'Fatigue reflects reduced oxygen-carrying capacity and is expected with anemia.',
        },
      ],
      closestDistractor:
        'Option C. Warfarin increases bleeding risk and therefore makes any bleeding relevant.\n\nHowever, DIC is suggested by multisite spontaneous bleeding in a septic client.',
      nclexKeysReasoning:
        'Sepsis + oozing from IV sites + petechiae + hematuria = think DIC.\n\nThis is a systemic coagulation emergency.',
    }),
  },

  // ── Q127 — Mental Health / Therapeutic Procedures (ECT) ────────────
  {
    category: 'Mental Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN is assisting with care of clients receiving electroconvulsive therapy. Which situation requires immediate intervention?',
    options: [
      'A client reports a mild headache after returning from treatment.',
      'A client is temporarily confused about the date after awakening from ECT.',
      'A client scheduled for ECT reports eating toast and drinking coffee 2 hours ago.',
      'A client reports difficulty recalling events immediately preceding the treatment.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'ECT is performed under general anesthesia with muscle relaxation.\n\nClients are kept NPO for the prescribed period before treatment to reduce the risk of aspiration during anesthesia.\n\nRecent food or fluid intake requires immediate clarification and may necessitate postponement.',
      correctLetter: 'C',
      correctOptionText:
        'A client scheduled for ECT reports eating toast and drinking coffee 2 hours ago.',
      correctExplanation:
        'The client has not maintained the required preprocedure fasting status.\n\nProceeding with anesthesia could increase the risk of regurgitation and aspiration.\n\nThe LPN/LVN should report the finding immediately before the client receives ECT.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client reports a mild headache after returning from treatment.',
          explanation:
            'Headache can occur after treatment and may be managed with prescribed analgesia.',
        },
        {
          letter: 'B',
          text: 'A client is temporarily confused about the date after awakening from ECT.',
          explanation:
            'Transient postictal confusion is a common short-term effect of ECT.\n\nThe client should be reoriented and monitored until cognition improves.',
        },
        {
          letter: 'D',
          text: 'A client reports difficulty recalling events immediately preceding the treatment.',
          explanation:
            'Short-term or retrograde memory changes may occur following ECT.\n\nThe finding should be monitored but is not unexpected.',
        },
      ],
      closestDistractor:
        'Option B. Confusion can appear alarming, but short-term disorientation after ECT is common.\n\nThe NPO violation presents an anesthesia safety risk before the procedure begins.',
      nclexKeysReasoning:
        'ECT preparation resembles other procedures requiring anesthesia.\n\nAsk: is the client NPO? If not, stop and clarify before treatment.',
    }),
  },

  // ── Q128 — Adult Health / Renal and Urinary ────────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN receives telephone messages from four clients. Which client should be instructed to seek immediate evaluation?',
    options: [
      'A client with benign prostatic hyperplasia who reports nocturia twice each night.',
      'A client who reports sudden severe unilateral scrotal pain, nausea, and a swollen testicle.',
      'A client with chronic prostatitis who reports discomfort during ejaculation.',
      'A client with erectile dysfunction who asks about medication options.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'Testicular torsion occurs when the spermatic cord twists and compromises blood flow to the testis.\n\nIt is a time-sensitive surgical emergency because prolonged ischemia can result in testicular necrosis and loss.',
      correctLetter: 'B',
      correctOptionText:
        'A client who reports sudden severe unilateral scrotal pain, nausea, and a swollen testicle.',
      correctExplanation:
        'The abrupt onset, unilateral swelling, and nausea strongly suggest testicular torsion.\n\nThe client requires immediate emergency evaluation rather than a routine office visit.\n\nThe priority is restoration of blood flow before irreversible ischemic damage occurs.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with benign prostatic hyperplasia who reports nocturia twice each night.',
          explanation:
            'Nocturia is common with benign prostatic hyperplasia and does not indicate an acute emergency.',
        },
        {
          letter: 'C',
          text: 'A client with chronic prostatitis who reports discomfort during ejaculation.',
          explanation:
            'This can occur with prostatitis and requires treatment but is generally not an immediate surgical emergency.',
        },
        {
          letter: 'D',
          text: 'A client with erectile dysfunction who asks about medication options.',
          explanation:
            'This is a routine assessment and teaching need.',
        },
      ],
      closestDistractor:
        'Option C. Genitourinary pain can be concerning, but chronic prostatitis symptoms are usually less abrupt and less time-sensitive than torsion.',
      nclexKeysReasoning:
        'Sudden unilateral testicular pain = torsion until ruled out.\n\nTime matters because blood flow is compromised.',
    }),
  },

  // ── Q129 — Pediatrics / Burns ──────────────────────────────────────
  {
    category: 'Pediatrics',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN is caring for four children with burns. Which child requires priority assessment?',
    options: [
      'A child with a superficial burn of the forearm who reports pain rated 7/10.',
      'A child with partial-thickness burns of the lower legs who has several intact blisters.',
      'A child with an electrical burn who has a small entry wound on the hand and reports feeling well.',
      'A child with a healing burn who reports itching beneath the dressing.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Electrical burns may produce extensive internal tissue damage despite minimal external skin injury.\n\nElectrical current can affect the myocardium, deep muscles, nerves, and blood vessels and can cause dysrhythmias and rhabdomyolysis.\n\nThe surface appearance can greatly underestimate injury severity.',
      correctLetter: 'C',
      correctOptionText:
        'A child with an electrical burn who has a small entry wound on the hand and reports feeling well.',
      correctExplanation:
        'The external wound does not reliably indicate the extent of damage.\n\nThe nurse should assess cardiac status, neurological function, muscle injury, urine output, and other signs of internal injury.\n\nCardiac monitoring and further evaluation may be necessary depending on the type and pathway of electrical exposure.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A child with a superficial burn of the forearm who reports pain rated 7/10.',
          explanation:
            'Superficial burns can be very painful because nerve endings remain intact.\n\nPain requires management but does not imply deep internal injury.',
        },
        {
          letter: 'B',
          text: 'A child with partial-thickness burns of the lower legs who has several intact blisters.',
          explanation:
            'Blister formation is expected with partial-thickness burns.\n\nThe child needs appropriate wound care and assessment, but no acute complication is described.',
        },
        {
          letter: 'D',
          text: 'A child with a healing burn who reports itching beneath the dressing.',
          explanation:
            'Pruritus is common during healing and can be managed with skin care and prescribed treatments.',
        },
      ],
      closestDistractor:
        'Option A. Severe pain naturally attracts attention, but the hidden internal injury associated with electrical burns is more dangerous.',
      nclexKeysReasoning:
        'Electrical burn? Do not judge severity by what you see on the skin.\n\nSmall wound outside can mean major injury inside.',
    }),
  },

  // ── Q130 — Adult Health / Gastrointestinal (Ostomy) ───────────────
  {
    category: 'Adult Health',
    clientNeed: 'Basic Care and Comfort',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN is reviewing reports from four clients with ostomies. Which client should be assessed first?',
    options: [
      'A client with an ileostomy who has had 1,500 mL of watery output during the past 8 hours and reports dizziness.',
      'A client with a descending colostomy who reports formed stool in the pouch.',
      'A client with a new ileostomy whose output is liquid and green-brown.',
      'A client with a colostomy who reports occasional flatus in the pouch.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Ileostomy output contains significant fluid and electrolytes because the colon is bypassed.\n\nExcessively high output can rapidly cause dehydration, sodium depletion, hypotension, and acute kidney injury.\n\nDizziness may indicate volume depletion.',
      correctLetter: 'A',
      correctOptionText:
        'A client with an ileostomy who has had 1,500 mL of watery output during the past 8 hours and reports dizziness.',
      correctExplanation:
        'The output is substantial over a short period and is accompanied by a symptom suggesting hypovolemia.\n\nThe nurse should assess blood pressure, pulse, orthostatic symptoms, mucous membranes, urine output, intake and output, and electrolyte status.\n\nFluid replacement and evaluation of the cause of high-output ileostomy may be required.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'A client with a descending colostomy who reports formed stool in the pouch.',
          explanation:
            'Because more colon remains available for water absorption, stool from a descending colostomy is often semiformed or formed.',
        },
        {
          letter: 'C',
          text: 'A client with a new ileostomy whose output is liquid and green-brown.',
          explanation:
            'Liquid output is expected from an ileostomy because water absorption by the colon is bypassed.\n\nThe volume still requires monitoring.',
        },
        {
          letter: 'D',
          text: 'A client with a colostomy who reports occasional flatus in the pouch.',
          explanation:
            'Gas production is expected as intestinal function resumes.',
        },
      ],
      closestDistractor:
        'Option C. Both involve liquid ileostomy output.\n\nThe difference is the very high volume plus dizziness, which indicates possible dehydration.',
      nclexKeysReasoning:
        'With an ileostomy, watch: output volume, hydration, urine output, electrolytes.\n\nHigh output + dizziness = volume depletion.',
    }),
  },

  // ── Q131 — Pharmacology / Cardiovascular ───────────────────────────
  {
    category: 'Pharmacology',
    clientNeed: 'Pharmacological and Parenteral Therapies',
    difficulty: 'easy',
    questionText:
      'The LPN/LVN is preparing scheduled medications for four clients. Which finding requires priority clarification before medication administration?',
    options: [
      'A client prescribed propranolol who has a heart rate of 48/min and reports lightheadedness.',
      'A client prescribed metoprolol whose blood pressure is 118/72 mmHg.',
      'A client prescribed atenolol who reports mild fatigue after beginning treatment.',
      'A client prescribed carvedilol who asks whether the medication should be taken with food.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'Beta blockers decrease heart rate and myocardial contractility.\n\nSymptomatic bradycardia before administration requires the medication to be held according to prescribed parameters and further direction obtained.',
      correctLetter: 'A',
      correctOptionText:
        'A client prescribed propranolol who has a heart rate of 48/min and reports lightheadedness.',
      correctExplanation:
        'The client has both objective bradycardia and symptoms suggesting decreased cerebral perfusion.\n\nAdministering another beta-blocker dose could further lower heart rate and cardiac output.\n\nThe nurse should hold the medication according to prescribed parameters and report the finding.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'A client prescribed metoprolol whose blood pressure is 118/72 mmHg.',
          explanation:
            'This is an acceptable blood pressure for many adults and does not independently require withholding the medication.',
        },
        {
          letter: 'C',
          text: 'A client prescribed atenolol who reports mild fatigue after beginning treatment.',
          explanation:
            'Fatigue can occur when beta blockers are initiated.\n\nIt should be monitored but is not necessarily an indication to withhold the medication.',
        },
        {
          letter: 'D',
          text: 'A client prescribed carvedilol who asks whether the medication should be taken with food.',
          explanation:
            'This is a teaching question. Carvedilol is often taken with food to reduce orthostatic effects.',
        },
      ],
      closestDistractor:
        'Option C. Fatigue may reflect excessive beta blockade if severe, but option A gives clear symptomatic bradycardia.',
      nclexKeysReasoning:
        'Beta blocker + HR 48 + dizziness = stop and reassess.\n\nAlways pair the number with symptoms.',
    }),
  },

  // ── Q132 — Fundamentals / Isolation Precautions ───────────────────
  {
    category: 'Fundamentals',
    clientNeed: 'Safety and Infection Control',
    difficulty: 'easy',
    questionText:
      'The LPN/LVN observes four situations on an infectious disease unit. Which situation requires immediate correction?',
    options: [
      'A staff member wears a surgical mask when entering the room of a client with meningococcal meningitis.',
      'A staff member removes gloves after providing oral care and performs hand hygiene.',
      'A visitor enters the room of a client with meningococcal meningitis without the required mask.',
      'A staff member dedicates equipment to a client on transmission-based precautions.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Meningococcal meningitis requires droplet precautions in addition to standard precautions during the infectious period specified by facility policy and treatment status.\n\nA surgical or procedure mask is used for close contact with the client.',
      correctLetter: 'C',
      correctOptionText:
        'A visitor enters the room of a client with meningococcal meningitis without the required mask.',
      correctExplanation:
        'The visitor is entering a droplet-precaution environment without required respiratory protection.\n\nThe nurse should intervene before close exposure occurs and provide appropriate instruction.\n\nPreventing transmission takes priority.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A staff member wears a surgical mask when entering the room of a client with meningococcal meningitis.',
          explanation:
            'This is appropriate for droplet precautions.\n\nAn N95 respirator is not routinely required for meningococcal disease solely because of the diagnosis.',
        },
        {
          letter: 'B',
          text: 'A staff member removes gloves after providing oral care and performs hand hygiene.',
          explanation:
            'This is appropriate standard infection-control practice.',
        },
        {
          letter: 'D',
          text: 'A staff member dedicates equipment to a client on transmission-based precautions.',
          explanation:
            'Using dedicated equipment can reduce transmission between clients and is appropriate when indicated.',
        },
      ],
      closestDistractor:
        'Option A. Students sometimes associate all meningitis with airborne precautions.\n\nMeningococcal meningitis uses droplet precautions, so the surgical mask is appropriate.',
      nclexKeysReasoning:
        'Meningococcal meningitis = droplet.\n\nNo required mask in the room = intervene.',
    }),
  },

  // ── Q133 — Maternal & Newborn Health / Postpartum ─────────────────
  {
    category: 'Maternal & Newborn Health',
    clientNeed: 'Psychosocial Integrity',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN receives telephone calls from four postpartum clients. Which client requires immediate intervention?',
    options: [
      'A client 4 days postpartum who cries easily and says motherhood feels overwhelming.',
      'A client 2 weeks postpartum who reports fatigue and difficulty sleeping when the newborn sleeps.',
      'A client 10 days postpartum who states that a voice is commanding her to "save the baby from this world."',
      'A client 3 weeks postpartum who reports decreased interest in social activities.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Postpartum psychosis is a psychiatric emergency because hallucinations, delusions, severe disorganization, and impaired judgment can place both the parent and infant at risk.\n\nCommand hallucinations involving the infant require immediate safety intervention.',
      correctLetter: 'C',
      correctOptionText:
        'A client 10 days postpartum who states that a voice is commanding her to "save the baby from this world."',
      correctExplanation:
        'The statement indicates an immediate potential threat to the infant and possibly to the client.\n\nThe client requires urgent psychiatric evaluation and should not be left alone with the baby until safety is established.\n\nThe nurse should assess suicidal and homicidal thoughts, intent, plan, hallucinations, and immediate access to the infant while activating emergency assistance.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client 4 days postpartum who cries easily and says motherhood feels overwhelming.',
          explanation:
            'Transient emotional lability, tearfulness, and feeling overwhelmed can occur with postpartum blues during the early postpartum period.\n\nThe client still needs support and monitoring.',
        },
        {
          letter: 'B',
          text: 'A client 2 weeks postpartum who reports fatigue and difficulty sleeping when the newborn sleeps.',
          explanation:
            'These may result from newborn care but should be assessed further if persistent or accompanied by depressive symptoms.\n\nNo immediate danger is described.',
        },
        {
          letter: 'D',
          text: 'A client 3 weeks postpartum who reports decreased interest in social activities.',
          explanation:
            'This may suggest postpartum depression and deserves follow-up, especially if accompanied by hopelessness or suicidal thoughts, but it is less urgent than psychosis with a command hallucination.',
        },
      ],
      closestDistractor:
        'Option D. Postpartum depression is clinically important and can include suicide risk.\n\nHowever, option C already demonstrates an acute psychotic symptom with potential danger to the infant.',
      nclexKeysReasoning:
        'Postpartum: blues → support and monitor. Depression → assess and treat. Psychosis + command hallucinations → emergency safety priority.',
    }),
  },

  // ── Q134 — Adult Health / Neurological ────────────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN is caring for four clients with neurological disorders. Which finding requires immediate reporting?',
    options: [
      'A client with Guillain-Barré syndrome who reports tingling in both feet.',
      'A client with Guillain-Barré syndrome whose weakness has progressed from the legs to the abdomen and who now has a weak cough.',
      'A client with Parkinson disease who has a resting hand tremor.',
      'A client with multiple sclerosis who reports blurred vision when fatigued.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'Guillain-Barré syndrome typically causes ascending weakness.\n\nAs paralysis progresses upward, respiratory and bulbar muscles may become involved.\n\nA weak cough indicates impaired ability to clear secretions and may precede respiratory failure.',
      correctLetter: 'B',
      correctOptionText:
        'A client with Guillain-Barré syndrome whose weakness has progressed from the legs to the abdomen and who now has a weak cough.',
      correctExplanation:
        'The progression of weakness toward the trunk indicates worsening neuromuscular involvement.\n\nA weak cough means respiratory muscle function is beginning to decline.\n\nThe nurse should immediately assess respiratory rate and depth, oxygenation, secretion management, swallowing ability, and respiratory muscle strength and report deterioration promptly.\n\nMechanical ventilation may eventually be necessary.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with Guillain-Barré syndrome who reports tingling in both feet.',
          explanation:
            'Paresthesias may occur early in Guillain-Barré syndrome.\n\nThey should be documented and monitored but do not indicate respiratory involvement.',
        },
        {
          letter: 'C',
          text: 'A client with Parkinson disease who has a resting hand tremor.',
          explanation:
            'A resting tremor is a characteristic chronic manifestation.',
        },
        {
          letter: 'D',
          text: 'A client with multiple sclerosis who reports blurred vision when fatigued.',
          explanation:
            'Neurological symptoms may worsen temporarily with fatigue or heat in clients with MS.\n\nThis requires management but does not indicate immediate respiratory compromise.',
        },
      ],
      closestDistractor:
        'Option A. Both A and B involve Guillain-Barré syndrome.\n\nThe difference is progression from peripheral sensory symptoms to trunk and respiratory muscle involvement.',
      nclexKeysReasoning:
        'GBS ascends: feet → legs → trunk → respiratory muscles.\n\nWeak cough = airway clearance and breathing danger.',
    }),
  },

  // ── Q135 — Health Promotion & Maintenance / Infant Safety ──────────
  {
    category: 'Health Promotion & Maintenance',
    clientNeed: 'Health Promotion and Maintenance',
    difficulty: 'easy',
    questionText:
      'The LPN/LVN is reinforcing discharge teaching with parents of newborns. Which statement requires immediate correction?',
    options: [
      '"I\'ll place my baby on the back for every sleep."',
      '"I\'ll keep the crib free of pillows and loose blankets."',
      '"If my baby falls asleep in the car seat after we arrive home, I\'ll leave the baby there until the next feeding."',
      '"The baby\'s crib will have a firm, flat sleep surface."',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Routine infant sleep should occur on a firm, flat, noninclined sleep surface.\n\nCar seats are designed for transportation rather than routine sleep outside the vehicle.\n\nAn infant who falls asleep in a car seat should be moved to an appropriate sleep surface when practical after arrival.',
      correctLetter: 'C',
      correctOptionText:
        '"If my baby falls asleep in the car seat after we arrive home, I\'ll leave the baby there until the next feeding."',
      correctExplanation:
        'This statement requires correction.\n\nProlonged unsupervised sleep in a sitting device can place the infant in a position that compromises airway alignment.\n\nThe parent should transfer the infant to a safe sleep environment.',
      incorrectOptions: [
        {
          letter: 'A',
          text: '"I\'ll place my baby on the back for every sleep."',
          explanation:
            'Back sleeping is recommended for routine infant sleep.',
        },
        {
          letter: 'B',
          text: '"I\'ll keep the crib free of pillows and loose blankets."',
          explanation:
            'Pillows, blankets, bumpers, and soft objects should not be placed in the infant\'s sleep space.',
        },
        {
          letter: 'D',
          text: '"The baby\'s crib will have a firm, flat sleep surface."',
          explanation:
            'This is an essential component of safe infant sleep.',
        },
      ],
      closestDistractor:
        'None. The other statements reflect appropriate safe-sleep principles.',
      nclexKeysReasoning:
        'Safe infant sleep: back, firm, flat, empty sleep space.\n\nCar seat = transportation device, not routine home sleep surface.',
    }),
  },

  // ── Q136 — Adult Health / Gastrointestinal (Cirrhosis) ────────────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN is caring for four clients with complications of cirrhosis. Which client requires immediate attention?',
    options: [
      'A client with ascites who reports early satiety.',
      'A client with hepatic encephalopathy who has a mild hand-flapping tremor.',
      'A client who suddenly vomits a large amount of bright-red blood and becomes lightheaded.',
      'A client with jaundice who reports generalized itching.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Portal hypertension can produce esophageal or gastric varices.\n\nRupture can cause massive gastrointestinal hemorrhage and rapid progression to hypovolemic shock.\n\nLarge-volume hematemesis accompanied by lightheadedness indicates an immediate circulation threat.',
      correctLetter: 'C',
      correctOptionText:
        'A client who suddenly vomits a large amount of bright-red blood and becomes lightheaded.',
      correctExplanation:
        'This presentation suggests acute variceal hemorrhage.\n\nThe client requires immediate assessment of airway, breathing, circulation, vital signs, level of consciousness, and ongoing blood loss.\n\nRapid escalation, IV access, fluid or blood replacement, and specific interventions to control variceal bleeding may be required.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with ascites who reports early satiety.',
          explanation:
            'Ascites can compress the stomach and cause early fullness.\n\nThe symptom affects nutrition but is not immediately life-threatening.',
        },
        {
          letter: 'B',
          text: 'A client with hepatic encephalopathy who has a mild hand-flapping tremor.',
          explanation:
            'Asterixis indicates neurological involvement and requires treatment, but the client described has only a mild stable manifestation rather than decreasing consciousness.',
        },
        {
          letter: 'D',
          text: 'A client with jaundice who reports generalized itching.',
          explanation:
            'Bile salt accumulation can contribute to itching.\n\nThis is uncomfortable but does not threaten circulation.',
        },
      ],
      closestDistractor:
        'Option B. Hepatic encephalopathy can become life-threatening when consciousness declines.\n\nHowever, option C shows active major hemorrhage with possible hypovolemia.',
      nclexKeysReasoning:
        'Cirrhosis + hematemesis = think variceal bleed.\n\nLarge amount + dizziness = circulation emergency.',
    }),
  },

  // ── Q137 — Pharmacology / Medication Safety ───────────────────────
  {
    category: 'Pharmacology',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN receives reports from four clients taking medications with anticholinergic effects. Which client requires priority assessment?',
    options: [
      'A client who reports dry mouth.',
      'A client who reports mild blurred vision when reading.',
      'A client who has lower abdominal distention and has been unable to void for 10 hours.',
      'A client who reports constipation for 2 days.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Anticholinergic medications reduce parasympathetic activity.\n\nCommon effects include dry mouth, blurred vision, constipation, and urinary retention.\n\nAcute urinary retention can cause severe bladder distention and may impair urinary tract function if not relieved.',
      correctLetter: 'C',
      correctOptionText:
        'A client who has lower abdominal distention and has been unable to void for 10 hours.',
      correctExplanation:
        'This suggests significant urinary retention rather than a mild medication effect.\n\nThe nurse should assess suprapubic fullness, discomfort, bladder volume when appropriate, medication history, and urinary output.\n\nFurther intervention such as bladder decompression may be needed according to orders.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client who reports dry mouth.',
          explanation:
            'This is a common anticholinergic effect.\n\nOral care, fluids when permitted, and sugar-free gum may help.',
        },
        {
          letter: 'B',
          text: 'A client who reports mild blurred vision when reading.',
          explanation:
            'Anticholinergic effects on accommodation can produce blurred vision.\n\nThe client should use caution with driving and other activities requiring clear vision, but mild symptoms are less urgent.',
        },
        {
          letter: 'D',
          text: 'A client who reports constipation for 2 days.',
          explanation:
            'Reduced gastrointestinal motility can cause constipation.\n\nThe client needs bowel management but no evidence of obstruction or severe complication is given.',
        },
      ],
      closestDistractor:
        'Option D. Both urinary retention and constipation result from reduced smooth-muscle activity.\n\nHowever, 10 hours without voiding plus bladder distention represents a more acute problem.',
      nclexKeysReasoning:
        'Anticholinergic adverse effects: dry as a bone, blurred vision, constipation, urinary retention.\n\nWhen the bladder is distended and the client cannot void, priority rises.',
    }),
  },

  // ── Q138 — Pediatrics / Oncology ──────────────────────────────────
  {
    category: 'Pediatrics',
    clientNeed: 'Safety and Infection Control',
    difficulty: 'easy',
    questionText:
      'The LPN/LVN is caring for four children receiving chemotherapy. Which situation requires immediate intervention?',
    options: [
      'A child with thrombocytopenia is using a soft toothbrush.',
      'A child with anemia rests after walking in the hallway.',
      'A child with severe neutropenia is playing in the activity room beside another child who has a productive cough and fever.',
      'A child with alopecia chooses to wear a cap.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Severe neutropenia dramatically reduces the child\'s ability to fight infection.\n\nClose exposure to a person with symptoms of an infectious respiratory illness should be prevented.',
      correctLetter: 'C',
      correctOptionText:
        'A child with severe neutropenia is playing in the activity room beside another child who has a productive cough and fever.',
      correctExplanation:
        'The LPN/LVN should intervene immediately and separate the children.\n\nThe neutropenic child may develop severe infection with limited ability to mount normal inflammatory responses.\n\nThe nurse should follow protective precautions and assess whether exposure has already occurred.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A child with thrombocytopenia is using a soft toothbrush.',
          explanation:
            'This is an appropriate bleeding precaution.',
        },
        {
          letter: 'B',
          text: 'A child with anemia rests after walking in the hallway.',
          explanation:
            'Energy conservation is appropriate when oxygen-carrying capacity is reduced.',
        },
        {
          letter: 'D',
          text: 'A child with alopecia chooses to wear a cap.',
          explanation:
            'This supports comfort, warmth, and body-image preferences.',
        },
      ],
      closestDistractor:
        'Option A. Oral hygiene can introduce concerns about bleeding or infection, but a soft toothbrush is appropriate and safer than a hard-bristled one.',
      nclexKeysReasoning:
        'Chemotherapy complications: neutropenia → protect from infection; thrombocytopenia → protect from bleeding; anemia → conserve energy.',
    }),
  },

  // ── Q139 — Adult Health / Postoperative Care ──────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN is monitoring four clients after surgery. Which finding requires immediate action?',
    options: [
      'A client 6 hours after thyroidectomy who reports incisional discomfort when swallowing.',
      'A client after thyroidectomy who reports tingling around the mouth and develops carpopedal spasm.',
      'A client after laparoscopic cholecystectomy who reports right shoulder discomfort.',
      'A client after inguinal hernia repair who reports pain rated 5/10 with movement.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'Accidental injury or removal of the parathyroid glands during thyroid surgery can cause acute hypocalcemia.\n\nPerioral tingling, muscle cramping, tetany, and carpopedal spasm are warning signs.\n\nSevere hypocalcemia may cause laryngospasm, seizures, and cardiac dysrhythmias.',
      correctLetter: 'B',
      correctOptionText:
        'A client after thyroidectomy who reports tingling around the mouth and develops carpopedal spasm.',
      correctExplanation:
        'These findings suggest clinically significant hypocalcemia and developing tetany.\n\nThe nurse should promptly assess airway and respiratory status and report the findings.\n\nSerum calcium evaluation and IV calcium replacement may be required according to prescriptions.\n\nBecause laryngospasm can occur, emergency airway equipment should remain readily available after thyroid surgery.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client 6 hours after thyroidectomy who reports incisional discomfort when swallowing.',
          explanation:
            'Mild postoperative throat and incisional discomfort can occur after thyroidectomy.\n\nIncreasing neck swelling, stridor, or respiratory difficulty would be much more concerning.',
        },
        {
          letter: 'C',
          text: 'A client after laparoscopic cholecystectomy who reports right shoulder discomfort.',
          explanation:
            'Residual carbon dioxide can irritate the diaphragm and cause referred shoulder pain after laparoscopy.',
        },
        {
          letter: 'D',
          text: 'A client after inguinal hernia repair who reports pain rated 5/10 with movement.',
          explanation:
            'Pain with movement is expected in the early postoperative period and requires routine management.',
        },
      ],
      closestDistractor:
        'Option A. Both are thyroidectomy clients.\n\nThe difference is that mild swallowing discomfort is expected, whereas tingling and carpopedal spasm indicate an electrolyte complication that can threaten the airway.',
      nclexKeysReasoning:
        'Post-thyroidectomy: stridor/neck swelling → airway concern.\n\nPerioral tingling/tetany → hypocalcemia.\n\nBoth can become emergencies.',
    }),
  },

  // ── Q140 — Leadership & Management / Assignment ───────────────────
  {
    category: 'Leadership & Management',
    clientNeed: 'Management of Care',
    difficulty: 'hard',
    questionText:
      'The charge RN is making assignments. Which client is most appropriate to assign to an experienced LPN/LVN?',
    options: [
      'A client admitted with acute ischemic stroke 20 minutes ago who is awaiting the initial neurological assessment.',
      'A client with an established seizure disorder who has returned to baseline after a seizure earlier in the shift and requires scheduled medications and focused reassessment.',
      'A client with newly developed stridor following neck surgery.',
      'A client with suspected septic shock who requires frequent reassessment during initial fluid resuscitation.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'LPN/LVNs are generally assigned clients whose conditions are stable, outcomes are predictable, and plans of care are established.\n\nClients requiring initial comprehensive assessment, intensive clinical judgment, rapid intervention, or management of instability are more appropriate for the RN.',
      correctLetter: 'B',
      correctOptionText:
        'A client with an established seizure disorder who has returned to baseline after a seizure earlier in the shift and requires scheduled medications and focused reassessment.',
      correctExplanation:
        'The client is now stable and has an established diagnosis and plan of care.\n\nAn experienced LPN/LVN can administer routine medications, perform focused assessments, monitor for recurrence, implement seizure precautions, and report significant changes.\n\nThe phrase returned to baseline is the key indication that this client is predictable enough for LPN/LVN assignment.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client admitted with acute ischemic stroke 20 minutes ago who is awaiting the initial neurological assessment.',
          explanation:
            'This client requires an initial comprehensive neurological assessment, time-sensitive clinical judgment, and potential stroke-specific interventions.\n\nThe RN should assume primary responsibility.',
        },
        {
          letter: 'C',
          text: 'A client with newly developed stridor following neck surgery.',
          explanation:
            'Stridor indicates possible airway obstruction.\n\nThis is an unstable airway emergency and requires immediate RN/provider intervention.',
        },
        {
          letter: 'D',
          text: 'A client with suspected septic shock who requires frequent reassessment during initial fluid resuscitation.',
          explanation:
            'This client requires frequent hemodynamic reassessment, evaluation of perfusion, rapid changes to the treatment plan, and potentially titrated medications.\n\nThe client is unstable.',
        },
      ],
      closestDistractor:
        'Option A. Stroke clients may eventually become stable enough for LPN/LVN care, but this client is newly admitted and has not yet received the initial RN assessment.',
      nclexKeysReasoning:
        'LPN/LVN assignment = stable + predictable + established plan of care.\n\nAvoid assigning: initial assessment, unstable airway, shock, rapidly changing condition.\n\nReturned to baseline makes option B the safest assignment.',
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
