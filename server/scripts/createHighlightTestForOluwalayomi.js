/* Create a highlight-only TEST assigned ONLY to oluwalayomi2211@gmail.com
 * (student account 69cc40acc4f0418f6491c2a6, NCLEX-RN) so the owner can test
 * the fixed highlight interaction.
 *  - 6 brand-new NGN-style highlight questions (correctAnswer phrases are
 *    VERBATIM substrings of the question text — verified before insert).
 *  - Test: assignmentType 'individual' → no other student can see or take it.
 * Re-runnable: dedupes by title marker. Pass --apply to write. */
const mongoose = require('mongoose');
const MONGO_URI = process.env.MONGO_URI || 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys?retryWrites=true&w=majority';

const OWNER_ID = '6a637d044a78a94a3e73aeb0';   // oluwalayomi2011@gmail.com (superadmin, created by)
const STUDENT_ID = '69cc40acc4f0418f6491c2a6'; // oluwalayomi2211@gmail.com (student, NCLEX-RN)
const TEST_TITLE = 'Highlight Feature Test — Tap or Swipe Lab';
const MARKER = 'HIGHLIGHT-FEATURE-TEST-V1';

const norm = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().toLowerCase();

const QUESTIONS = [
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'medium',
    questionText: `A 72-year-old client with a history of heart failure arrives at the cardiology clinic for a follow-up visit. The client says, "I have been sleeping upright in my recliner because I cannot breathe when I lie flat." The nurse performs a focused assessment and reviews the client's home weight log.

ASSESSMENT FINDINGS
Blood pressure is 128/76 mmHg and heart rate is a regular 76/min. The client reports a weight gain of 1.4 kg in 24 hours since yesterday. On auscultation, the nurse hears crackles in both lower lung fields. Bilateral ankle edema has extended to the mid-calf, up from the ankles alone last week. The client now needs three pillows to lie flat at night. The client is still able to walk to the mailbox each morning without chest pain.

Highlight the 4 findings that indicate the client's heart failure is worsening.`,
    correctAnswer: [
      'weight gain of 1.4 kg in 24 hours',
      'crackles in both lower lung fields',
      'bilateral ankle edema has extended to the mid-calf',
      'needs three pillows to lie flat at night',
    ],
    rationale: `**MAJOR CONCEPT**

Worsening heart failure is identified through fluid retention findings and increasing respiratory compromise. Rapid weight gain is the most reliable indicator of fluid retention, and it almost always precedes visible edema and pulmonary congestion.

Correct Highlights
- "weight gain of 1.4 kg in 24 hours" — gaining more than about 1 kg (2 lb) in a day signals fluid retention, so this is the earliest and most objective red flag.
- "crackles in both lower lung fields" — bilateral crackles indicate pulmonary venous congestion from a failing left ventricle.
- "bilateral ankle edema has extended to the mid-calf" — edema that is moving upward reflects progressing right-sided volume overload.
- "needs three pillows to lie flat at night" — needing more pillows over time is orthopnea that is worsening, a classic sign of increasing pulmonary congestion.

Incorrect Findings
- A regular heart rate of 76/min is normal and reassuring.
- Blood pressure 128/76 mmHg does not show acute decompensation.
- The client walking to the mailbox daily shows preserved, not worsening, functional tolerance.

**CLOSEST DISTRACTOR**

"Blood pressure 128/76 mmHg" is the strongest distractor because clients often assume any "high-normal" number is a danger sign, but a stable pressure without other changes does not indicate worsening failure.

**NURSING EXAM KEYS REASONING**

When a question asks which findings show that heart failure is WORSENING, track three threads: fluid retention (weight, edema), pulmonary congestion (crackles, orthopnea, dyspnea), and perfusion/tolerance. Choose the findings that show change for the worse across those threads, and ignore stable vital signs.`,
  },
  {
    category: 'Pediatrics',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'medium',
    questionText: `An 8-month-old infant has been vomiting and having diarrhea for 2 days after starting solid foods. The parents brought the infant to the pediatric clinic because "something is just not right." The nurse completes an assessment.

ASSESSMENT FINDINGS
Vital signs: temperature is 37.2°C (99°F), heart rate is 168/min, and respiratory rate is 30/min. The parents report no wet diaper for 10 hours. On examination, the infant has a sunken anterior fontanelle and moist oral mucosa. Capillary refill takes 4 seconds, and pulses are strong and symmetric. The infant cries without tears and appears lethargic. Skin turgor is normal.

Highlight the 5 findings that most strongly indicate moderate to severe dehydration.`,
    correctAnswer: [
      'no wet diaper for 10 hours',
      'sunken anterior fontanelle',
      'capillary refill takes 4 seconds',
      'heart rate is 168/min',
      'cries without tears and appears lethargic',
    ],
    rationale: `**MAJOR CONCEPT**

In infants, dehydration severity is judged using output, fontanelle and mucous membrane status, skin and circulatory perfusion, heart rate, and level of activity. Tachycardia is one of the earliest compensatory signs of hypovolemia in children.

Correct Highlights
- "no wet diaper for 10 hours" — decreased urine output is the single most practical marker of fluid deficit in infants.
- "sunken anterior fontanelle" — fontanelle depression reflects interstitial fluid loss.
- "capillary refill takes 4 seconds" — refill longer than 2 to 3 seconds indicates poor peripheral perfusion.
- "heart rate is 168/min" — marked tachycardia compensates for reduced circulating volume.
- "cries without tears and appears lethargic" — absent tears plus lethargy point to significant extracellular volume loss with falling perfusion.

Incorrect Findings
- Moist oral mucosa suggests adequate hydration.
- Temperature 37.2°C (99°F) is within normal limits.
- Strong, symmetric pulses and normal skin turgor do not support dehydration.

**CLOSEST DISTRACTOR**

"Moist oral mucosa" tempts students because dry mucosa is a well-known dehydration sign; seeing "moist" should point AWAY from dehydration, which is exactly what this question tests.

**NURSING EXAM KEYS REASONING**

Pediatric dehydration questions reward a head-to-toe scan: OUTPUT (diapers), FONTANELLE, PERFUSION (capillary refill, pulses), HEART RATE, and BEHAVIOR (lethargy, tears). Cluster the abnormal values that all point to low volume and reject the findings that are reassuring.`,
  },
  {
    category: 'Fundamentals',
    clientNeed: 'Safety and Infection Control',
    difficulty: 'easy',
    questionText: `A 58-year-old client is on postoperative day 5 after an open abdominal surgery. The incision had been clean and dry until yesterday. The nurse now completes the scheduled dressing change and assessment.

NURSES' NOTES
The incision edges are well-approximated with mild pinkness. There is purulent yellow drainage at the lower incision edge and a small amount of serous drainage at the upper corner. The client reports increasing tenderness and firmness around the incision. Oral temperature is 38.9°C (102°F). Pain is controlled with oral analgesics. Laboratory results: the WBC count has risen to 15,600/mm3 from 9,800/mm3 before surgery.

Highlight the 4 findings that most strongly suggest a surgical site infection requiring provider notification.`,
    correctAnswer: [
      'purulent yellow drainage at the lower incision edge',
      'oral temperature is 38.9°C (102°F)',
      'increasing tenderness and firmness around the incision',
      'wbc count has risen to 15,600/mm3',
    ],
    rationale: `**MAJOR CONCEPT**

A surgical site infection is recognized by the classic inflammatory plus systemic pattern: purulent drainage, fever, worsening localized pain or induration, and a rising white blood cell count. Any of these on postoperative day 5 warrants prompt provider notification.

Correct Highlights
- "purulent yellow drainage at the lower incision edge" — purulent drainage is the hallmark of infection and is never expected from a healing incision.
- "oral temperature is 38.9°C (102°F)" — fever beyond the first 48 postoperative hours suggests infection rather than normal inflammatory response.
- "increasing tenderness and firmness around the incision" — escalating pain and induration indicate spreading inflammation.
- "wbc count has risen to 15,600/mm3" — leukocytosis is the systemic laboratory confirmation of infection.

Incorrect Findings
- Well-approximated edges with mild pinkness is normal healing.
- Slight serous drainage in the first days is expected, not infectious.
- Pain controlled with oral analgesics does not suggest deep infection.

**CLOSEST DISTRACTOR**

"Slight serous drainage" is the best distractor. Students must distinguish serous (clear, straw-colored, normal) from purulent (thick, yellow, infectious) drainage — the wording deliberately includes both so only the purulent finding is selected.

**NURSING EXAM KEYS REASONING**

For postoperative infection questions, pair a LOCAL sign (purulence, tenderness, induration) with a SYSTEMIC sign (fever, leukocytosis). Selecting only local findings is incomplete; the question asks for findings that TOGETHER demand notification.`,
  },
  {
    category: 'Emergency Nursing',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'medium',
    questionText: `A 46-year-old client with type 1 diabetes receives their usual morning insulin but is later unable to eat lunch because of an unexpected family emergency. A coworker brings the client to the urgent care desk that afternoon.

ASSESSMENT FINDINGS
The client is shaky, sweaty, and pale. Blood glucose reads 58 mg/dL. The client is confused about place and time. Heart rate is 118/min and skin is warm and moist. The client's breath has a fruity odor. The client also reports increased thirst with frequent urination over the past week.

Highlight the 4 findings that indicate the client is experiencing hypoglycemia.`,
    correctAnswer: [
      'shaky, sweaty, and pale',
      'blood glucose reads 58 mg/dL',
      'confused about place and time',
      'heart rate is 118/min',
    ],
    rationale: `**MAJOR CONCEPT**

Hypoglycemia produces an adrenergic surge (shakiness, diaphoresis, pallor, tachycardia) followed by neuroglycopenic symptoms (confusion, slurred speech, behavior change). A glucose value below about 70 mg/dL confirms the diagnosis.

Correct Highlights
- "shaky, sweaty, and pale" — the classic adrenergic triad triggered by counter-regulatory hormones.
- "blood glucose reads 58 mg/dL" — laboratory confirmation below the 70 mg/dL threshold.
- "confused about place and time" — neuroglycopenia shows the brain is being starved of glucose and needs immediate treatment.
- "heart rate is 118/min" — sympathetic activation drives sinus tachycardia.

Incorrect Findings
- Fruity breath odor points to diabetic ketoacidosis, not hypoglycemia.
- Gradual onset of thirst with frequent urination reflects hyperglycemia.
- Dry, flushed skin is associated with DKA rather than a hypoglycemic reaction.

**CLOSEST DISTRACTOR**

"Fruity breath odor" is the strongest distractor because it also belongs to a diabetic emergency — but to the OPPOSITE one (ketoacidosis). Sorting hypoglycemia from DKA by speed of onset and skin/breath findings is the exact skill being tested.

**NURSING EXAM KEYS REASONING**

Whenever a diabetic client misses a meal after insulin, think hypoglycemia first: FAST onset, WET skin (diaphoresis), LOW glucose, and neuro changes. DKA is SLOW onset, DRY skin, fruity breath, high glucose. Pick the fast-and-wet cluster here.`,
  },
  {
    category: 'Maternal & Newborn Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'hard',
    questionText: `A 29-year-old G1P0 client at 34 weeks gestation calls the perinatal unit and is advised to come in. On arrival the nurse obtains vital signs and performs an assessment. The client states the headache "will not go away with anything."

ASSESSMENT FINDINGS
Blood pressure is 162/110 mmHg, rechecked and confirmed. The client reports a severe headache unrelieved by acetaminophen, along with blurred vision and flashing spots. She reports epigastric pain and nausea. Deep tendon reflexes are 4+ with clonus noted at the patellae. She has mild ankle edema that improves with resting. Fetal heart rate is 144/min with moderate variability, and urine output over the last hour is 45 mL/hr.

Highlight the 5 findings that require immediate escalation of care for suspected severe preeclampsia.`,
    correctAnswer: [
      'blood pressure is 162/110 mmHg',
      'severe headache unrelieved by acetaminophen',
      'blurred vision and flashing spots',
      'epigastric pain and nausea',
      '4+ with clonus',
    ],
    rationale: `**MAJOR CONCEPT**

Severe preeclampsia is defined by marked hypertension plus end-organ manifestations: cerebral (headache, visual changes), hepatic (epigastric/right upper quadrant pain), renal, and hyperreflexia signaling CNS irritability. These findings predict imminent seizure (eclampsia) and demand immediate escalation.

Correct Highlights
- "blood pressure is 162/110 mmHg" — meets the severe-range threshold (systolic ≥160 or diastolic ≥110 mmHg).
- "severe headache unrelieved by acetaminophen" — cerebral irritability from vasospasm.
- "blurred vision and flashing spots" — photopsia and visual disturbance indicate severe cerebral involvement.
- "epigastric pain and nausea" — hepatic congestion/subcapsular stretching, a late and ominous sign.
- "4+ with clonus" — hyperreflexia with clonus shows the client is close to seizure activity.

Incorrect Findings
- Mild ankle edema alone is common in normal pregnancy.
- Fetal heart rate 144/min with moderate variability is reassuring.
- Urine output of 45 mL/hr is adequate.

**CLOSEST DISTRACTOR**

"Mild ankle edema" is the classic trap: generations of students associate edema with preeclampsia danger. Face/hand edema matters, but isolated mild ankle edema is benign and must NOT be selected when the question demands SEVERE features.

**NURSING EXAM KEYS REASONING**

Severe preeclampsia questions key on the number 160/110 plus the brain (headache, vision), the liver (epigastric pain), and hyperreflexia/clonus. If clonus appears, seizure is imminent — always choose it. Leave the benign pregnancy discomforts behind.`,
  },
  {
    category: 'Mental Health',
    clientNeed: 'Safety and Infection Control',
    difficulty: 'medium',
    questionText: `A 34-year-old client has been followed for major depressive disorder for 2 months. During today's session the nurse performs a suicide risk assessment. The spouse adds, "Some things at home have changed lately and I am worried."

ASSESSMENT FINDINGS
The spouse reports the client has been giving away prized possessions, including a watch from their late father. The spouse also describes a sudden calm mood after weeks of deep sadness. The client keeps stating that the family would be better off without them. The spouse found evidence of a specific plan involving stockpiled pills. The client asks thoughtful questions about medication side effects, is interested in attending a support group, and reports difficulty sleeping alone at night.

Highlight the 4 assessment findings that most strongly indicate imminent suicide risk.`,
    correctAnswer: [
      'giving away prized possessions',
      'sudden calm mood after weeks of deep sadness',
      'stating that the family would be better off without them',
      'a specific plan involving stockpiled pills',
    ],
    rationale: `**MAJOR CONCEPT**

Imminent suicide risk is identified by ideation with a PLAN and MEANS, preparing behaviors (giving away possessions, putting affairs in order), and a sudden shift to calm after profound depression — often signaling the decision has been made.

Correct Highlights
- "giving away prized possessions" — a classic preparing-for-death behavior.
- "sudden calm mood after weeks of deep sadness" — energy returning after the decision to act; the most overlooked warning sign.
- "stating that the family would be better off without them" — active verbalized ideation.
- "a specific plan involving stockpiled pills" — plan plus available means is the single most predictive combination.

Incorrect Findings
- Interest in attending a support group is protective.
- Asking about medication side effects shows engagement in treatment.
- Difficulty sleeping alone, without more, does not indicate imminent risk.

**CLOSEST DISTRACTOR**

"Difficulty sleeping alone" is the closest distractor: sleep disturbance is a real depression symptom, but it is nonspecific and does not signal IMMINENCE. The question hinges on separating depressive symptoms from true imminent-risk indicators.

**NURSING EXAM KEYS REASONING**

Risk assessment questions demand the lethal triangle: IDEATION (words), PLAN (specific method), MEANS (access, stockpiling). Add behavioral warnings (giving things away, sudden calm) and always treat "sudden calm" as a red alert, not improvement.`,
  },
];

async function main() {
  const apply = process.argv.includes('--apply');
  await mongoose.connect(MONGO_URI);
  const db = mongoose.connection.db;
  const qc = db.collection('questions');
  const tc = db.collection('tests');

  // Safety: verify every phrase is verbatim in its text
  let ok = true;
  for (const q of QUESTIONS) {
    const text = norm(q.questionText);
    const missing = q.correctAnswer.filter((p) => !text.includes(norm(p)));
    if (missing.length) {
      ok = false;
      console.error(`✗ "${q.category}" — phrases NOT in text:`, JSON.stringify(missing, null, 1));
    }
  }
  if (!ok) { console.error('ABORT — fix phrase/text mismatches first'); await mongoose.disconnect(); return; }
  console.log(`✓ All ${QUESTIONS.length} questions verified: every correctAnswer phrase is a verbatim substring.`);

  // Dedupe
  const existing = await tc.findOne({ title: TEST_TITLE });
  if (existing) {
    console.log(`Test "${TEST_TITLE}" already exists (id=${existing._id}) — nothing to do.`);
    await mongoose.disconnect();
    return;
  }

  const docs = QUESTIONS.map((q) => ({
    type: 'highlight',
    programType: 'NCLEX-RN',
    category: q.category,
    clientNeed: q.clientNeed,
    isNextGen: true,
    questionText: q.questionText,
    options: [],
    correctAnswer: q.correctAnswer.join('|'),
    rationale: q.rationale,
    difficulty: q.difficulty,
    isDraft: false,
    uploadedBy: new mongoose.Types.ObjectId(OWNER_ID),
    createdAt: new Date(),
    updatedAt: new Date(),
    __v: 0,
  }));

  if (!apply) {
    console.log('\nDRY RUN — question previews:');
    QUESTIONS.forEach((q, i) => {
      console.log(`  Q${i + 1} [${q.category} / ${q.clientNeed}] phrases=${q.correctAnswer.length}`);
      q.correctAnswer.forEach((p) => console.log(`     - ${p}`));
    });
    console.log('\nRe-run with --apply to insert questions + test.');
    await mongoose.disconnect();
    return;
  }

  const res = await qc.insertMany(docs);
  const ids = Object.values(res.insertedIds);
  console.log(`Inserted ${ids.length} highlight questions:`, ids.map(String).join(', '));

  const testDoc = {
    title: TEST_TITLE,
    description: `${MARKER} — Private feature test assigned to oluwalayomi2211@gmail.com only. Highlight instructions: tap any sentence to highlight it, or press & drag across exact words. Tap a highlighted chip to remove it. Match ALL the requested findings.`,
    category: 'Highlight Feature Test',
    programType: 'NCLEX-RN',
    questions: ids,
    duration: 25,
    passingScore: 60,
    maxAttempts: 0,
    assignmentType: 'individual',
    assignedStudents: [new mongoose.Types.ObjectId(STUDENT_ID)],
    createdBy: new mongoose.Types.ObjectId(OWNER_ID),
    isActive: true,
    proctored: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    __v: 0,
  };
  const t = await tc.insertOne(testDoc);
  console.log(`Inserted Test ${t.insertedId} — assigned ONLY to student ${STUDENT_ID} (oluwalayomi2211@gmail.com)`);

  // Post-verify visibility: simulate getAvailableTests query for BOTH accounts
  const forStudent = await tc.countDocuments({
    isActive: true, programType: 'NCLEX-RN',
    $or: [{ assignmentType: 'all' }, { assignmentType: 'individual', assignedStudents: new mongoose.Types.ObjectId(STUDENT_ID) }],
    title: TEST_TITLE,
  });
  const forAnyoneElse = await tc.countDocuments({
    isActive: true,
    $and: [
      { $or: [{ assignmentType: 'all' }, { assignmentType: 'individual', assignedStudents: { $ne: new mongoose.Types.ObjectId(STUDENT_ID) } }] },
      { title: TEST_TITLE },
    ],
  });
  console.log(`Visibility check: student sees test=${forStudent === 1}; other students (via 'all') see it=${forAnyoneElse === 1 ? 'YES — BAD' : 'no (correct)'}`);

  await mongoose.disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
