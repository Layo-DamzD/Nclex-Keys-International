/**
 * insertNCLEX_PN_Prioritization_Batch1.js
 * ─────────────────────────────────────────
 * Inserts 5 NCLEX-PN prioritization questions (Batch 1) into the Question
 * collection. These are LPN/LVN "who to assess first" scenarios covering
 * Adult Health, Pharmacology, Maternal & Newborn Health, Pediatrics, and
 * Mental Health.
 *
 * All questions:
 *   - type: 'multiple-choice'
 *   - programType: 'NCLEX-PN'
 *   - isDraft: false
 *   - reviewed: true (ready for student use)
 *
 * Idempotent: skips insertion if a question with the same questionText
 * already exists (so re-running won't create duplicates).
 *
 * USAGE:
 *   node scripts/insertNCLEX_PN_Prioritization_Batch1.js              # dry-run
 *   node scripts/insertNCLEX_PN_Prioritization_Batch1.js --apply       # insert
 */

const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

const argv = process.argv.slice(2);
const APPLY = argv.includes('--apply');

const log = (...args) => console.log(`[insert-pn-batch1]`, ...args);

// ── Compose the rationale as a single string with clear section headers ──
// The structure follows the user's specified format:
//   MAJOR CONCEPT → CORRECT OPTION (with explanation) → INCORRECT OPTIONS
//   (with explanations) → CLOSEST DISTRACTOR → NURSING EXAM KEYS REASONING
function composeRationale({
  majorConcept,
  correctOption,
  correctExplanation,
  incorrectOptions, // [{ letter, text, explanation }]
  closestDistractor, // { letter, text, explanation }
  nclexKeysReasoning, // array of strings (bullet points)
}) {
  const lines = [];
  lines.push('**MAJOR CONCEPT**');
  lines.push(majorConcept);
  lines.push('');
  lines.push(`**CORRECT OPTION: ${correctOption.toUpperCase()}**`);
  lines.push(correctExplanation);
  lines.push('');
  lines.push('**INCORRECT OPTIONS**');
  for (const opt of incorrectOptions) {
    lines.push(`${opt.letter.toUpperCase()}. ${opt.text}`);
    lines.push(opt.explanation);
    lines.push('');
  }
  lines.push('**CLOSEST DISTRACTOR**');
  lines.push(`${closestDistractor.letter.toUpperCase()}. ${closestDistractor.text}`);
  lines.push(closestDistractor.explanation);
  lines.push('');
  lines.push('**NURSING EXAM KEYS REASONING**');
  for (const point of nclexKeysReasoning) {
    lines.push(`• ${point}`);
  }
  return lines.join('\n');
}

// ── The 5 questions ─────────────────────────────────────────────────────
const questions = [
  // Q1 — Adult Health / Cardiovascular
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN is caring for four clients on a medical-surgical unit. Which client should the LPN/LVN assess first?',
    options: [
      'A client with chronic heart failure who reports sleeping on three pillows instead of the usual two and has bilateral ankle edema.',
      'A client with stable angina who reports chest pressure rated 3/10 after walking to the bathroom and requests prescribed nitroglycerin.',
      'A client with atrial fibrillation whose heart rate is 108/min and who denies dizziness, chest pain, or shortness of breath.',
      'A client 24 hours after myocardial infarction who reports new shortness of breath and has fine crackles at both lung bases.',
    ],
    correctAnswer: 'D',
    rationale: composeRationale({
      majorConcept:
        'Priority assessment is based on identifying the client with the greatest risk for acute deterioration. A client who develops new dyspnea and pulmonary crackles following a myocardial infarction may be developing acute left ventricular dysfunction with pulmonary congestion. This represents a potentially unstable cardiopulmonary complication requiring prompt assessment.',
      correctOption: 'd',
      correctExplanation:
        'A client 24 hours after myocardial infarction who reports new shortness of breath and has fine crackles at both lung bases. New dyspnea and bilateral crackles following myocardial infarction suggest impaired left ventricular function and developing pulmonary congestion. The client is at risk for acute heart failure and worsening oxygenation and should be assessed first.',
      incorrectOptions: [
        {
          letter: 'a',
          text: 'A client with chronic heart failure who reports sleeping on three pillows instead of the usual two and has bilateral ankle edema.',
          explanation:
            'The increased orthopnea may indicate worsening fluid retention and requires assessment. However, the findings are less immediately concerning than new respiratory findings following an acute myocardial infarction.',
        },
        {
          letter: 'b',
          text: 'A client with stable angina who reports chest pressure rated 3/10 after walking to the bathroom and requests prescribed nitroglycerin.',
          explanation:
            "The chest discomfort occurred with exertion and is consistent with the client's established stable angina pattern. The client requires treatment and reassessment, but the presentation is less concerning than evidence of an acute post-MI complication.",
        },
        {
          letter: 'c',
          text: 'A client with atrial fibrillation whose heart rate is 108/min and who denies dizziness, chest pain, or shortness of breath.',
          explanation:
            'A mildly elevated ventricular rate without symptoms does not indicate immediate hemodynamic instability. This client requires monitoring but is not the priority.',
        },
      ],
      closestDistractor: {
        letter: 'a',
        text: 'A client with chronic heart failure who reports sleeping on three pillows instead of the usual two and has bilateral ankle edema.',
        explanation:
          'This client demonstrates possible worsening heart failure. However, the post-MI client has new respiratory findings that may indicate an acute complication and therefore takes priority.',
      },
      nclexKeysReasoning: [
        'Compare chronic or expected findings with evidence of acute deterioration.',
        'Post-MI + new dyspnea + pulmonary crackles = possible acute left ventricular failure.',
        'Prioritize the client with the greatest immediate threat to oxygenation and circulation.',
      ],
    }),
  },

  // Q2 — Pharmacology / Medication Safety
  {
    category: 'Pharmacology',
    clientNeed: 'Pharmacological and Parenteral Therapies',
    difficulty: 'easy',
    questionText:
      'The LPN/LVN receives reports about four clients after morning medications. Which client should the nurse assess first?',
    options: [
      'A client receiving furosemide who reports needing to urinate frequently.',
      'A client receiving metoprolol whose heart rate decreased from 82/min to 58/min and who denies symptoms.',
      'A client receiving morphine whose respiratory rate is 10/min and who is difficult to arouse.',
      'A client receiving metformin who reports mild nausea after breakfast.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Opioids can suppress the central nervous system and respiratory drive. A decreased respiratory rate accompanied by difficulty arousing the client indicates clinically significant opioid-induced sedation and possible respiratory depression. Airway and breathing abnormalities take priority over expected or non-life-threatening medication effects.',
      correctOption: 'c',
      correctExplanation:
        'A client receiving morphine whose respiratory rate is 10/min and who is difficult to arouse. A respiratory rate of 10/min combined with decreased responsiveness following morphine administration suggests opioid-induced respiratory depression. Immediate assessment and intervention are required because respiratory status may deteriorate further.',
      incorrectOptions: [
        {
          letter: 'a',
          text: 'A client receiving furosemide who reports needing to urinate frequently.',
          explanation:
            'Increased urine output is an expected therapeutic effect of furosemide. The client should be monitored for fluid and electrolyte disturbances, but urinary frequency alone is not the priority.',
        },
        {
          letter: 'b',
          text: 'A client receiving metoprolol whose heart rate decreased from 82/min to 58/min and who denies symptoms.',
          explanation:
            'Metoprolol decreases heart rate. Although a heart rate of 58/min warrants monitoring and evaluation in relation to prescribed parameters, the absence of symptoms makes this less urgent than respiratory depression.',
        },
        {
          letter: 'd',
          text: 'A client receiving metformin who reports mild nausea after breakfast.',
          explanation:
            'Gastrointestinal discomfort is a common adverse effect of metformin. Mild nausea without other concerning findings does not represent an immediate threat.',
        },
      ],
      closestDistractor: {
        letter: 'b',
        text: 'A client receiving metoprolol whose heart rate decreased from 82/min to 58/min and who denies symptoms.',
        explanation:
          'Bradycardia can become clinically significant, but this client is currently asymptomatic. Decreased respirations with altered level of consciousness represents the more immediate threat.',
      },
      nclexKeysReasoning: [
        'Medication prioritization questions often test the difference between an expected medication effect and toxicity.',
        'Morphine + decreased respirations + difficult to arouse = opioid-induced respiratory depression.',
        'Breathing takes priority.',
      ],
    }),
  },

  // Q3 — Maternal & Newborn Health / Postpartum Care
  {
    category: 'Maternal & Newborn Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN is assisting with care of four postpartum clients. Which client should be assessed first?',
    options: [
      'A client 8 hours after vaginal delivery who has a firm fundus at the umbilicus and moderate lochia rubra.',
      'A client 12 hours after cesarean birth who reports incisional pain rated 7/10 before the next scheduled analgesic dose.',
      'A client 2 hours after vaginal delivery whose fundus is boggy and displaced to the right with a saturated perineal pad.',
      'A client 24 hours postpartum who reports breast fullness and requests help with breastfeeding.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Postpartum hemorrhage is a major early postpartum complication. A boggy uterus suggests uterine atony, while displacement of the fundus to the right commonly indicates bladder distention that may interfere with effective uterine contraction. Heavy vaginal bleeding associated with a boggy uterus requires immediate assessment and intervention.',
      correctOption: 'c',
      correctExplanation:
        'A client 2 hours after vaginal delivery whose fundus is boggy and displaced to the right with a saturated perineal pad. These findings suggest uterine atony with significant postpartum bleeding. The distended bladder may be preventing effective uterine contraction. The client is at risk for postpartum hemorrhage and hypovolemic shock.',
      incorrectOptions: [
        {
          letter: 'a',
          text: 'A client 8 hours after vaginal delivery who has a firm fundus at the umbilicus and moderate lochia rubra.',
          explanation:
            'A firm fundus with moderate lochia rubra is an expected early postpartum finding. There is no evidence of excessive bleeding or uterine atony.',
        },
        {
          letter: 'b',
          text: 'A client 12 hours after cesarean birth who reports incisional pain rated 7/10 before the next scheduled analgesic dose.',
          explanation:
            'Postoperative pain requires assessment and management, but it does not take priority over evidence of active postpartum hemorrhage.',
        },
        {
          letter: 'd',
          text: 'A client 24 hours postpartum who reports breast fullness and requests help with breastfeeding.',
          explanation:
            'Breast fullness may occur as lactation progresses. The client needs breastfeeding assistance, but the finding does not indicate an immediate threat to maternal stability.',
        },
      ],
      closestDistractor: {
        letter: 'b',
        text: 'A client 12 hours after cesarean birth who reports incisional pain rated 7/10 before the next scheduled analgesic dose.',
        explanation:
          'Severe pain deserves timely assessment, but active bleeding with uterine atony poses a greater immediate threat to circulation.',
      },
      nclexKeysReasoning: [
        'Boggy fundus + heavy bleeding = think uterine atony.',
        'Fundus displaced to the right = think bladder distention.',
        'The client at risk for hemorrhage takes priority.',
      ],
    }),
  },

  // Q4 — Pediatrics / Respiratory Disorders
  {
    category: 'Pediatrics',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN is caring for four pediatric clients. Which child should the nurse assess first?',
    options: [
      'A 3-year-old with croup who has a barking cough and inspiratory stridor only when crying.',
      'A 6-year-old with asthma whose expiratory wheezing has become quieter while respiratory effort has increased.',
      'An 8-year-old with pneumonia who has a temperature of 38.3°C (100.9°F) and refuses breakfast.',
      'A 10-year-old with cystic fibrosis who has thick sputum and requests chest physiotherapy.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'In a client with acute asthma, decreasing wheezing does not always indicate improvement. When wheezing becomes quieter while respiratory effort increases, airflow may be severely reduced because the client can no longer move enough air to produce prominent wheezing. This may indicate impending respiratory failure.',
      correctOption: 'b',
      correctExplanation:
        'A 6-year-old with asthma whose expiratory wheezing has become quieter while respiratory effort has increased. The combination of diminished wheezing and increasing work of breathing suggests severely reduced airflow rather than improvement. Progression toward a silent chest is an ominous finding associated with impending respiratory failure.',
      incorrectOptions: [
        {
          letter: 'a',
          text: 'A 3-year-old with croup who has a barking cough and inspiratory stridor only when crying.',
          explanation:
            'Stridor occurring only with agitation indicates airway narrowing and requires monitoring. Stridor at rest would indicate greater severity. The child with worsening asthma and reduced air movement is more unstable.',
        },
        {
          letter: 'c',
          text: 'An 8-year-old with pneumonia who has a temperature of 38.3°C (100.9°F) and refuses breakfast.',
          explanation:
            'Fever and decreased appetite are common with pneumonia. Without evidence of respiratory deterioration, these findings are not the highest priority.',
        },
        {
          letter: 'd',
          text: 'A 10-year-old with cystic fibrosis who has thick sputum and requests chest physiotherapy.',
          explanation:
            'Thick respiratory secretions are characteristic of cystic fibrosis, and airway-clearance therapy is important. However, the findings do not indicate the same degree of immediate respiratory compromise as the asthma presentation.',
        },
      ],
      closestDistractor: {
        letter: 'a',
        text: 'A 3-year-old with croup who has a barking cough and inspiratory stridor only when crying.',
        explanation:
          'Stridor is an important airway finding, making this option concerning. However, stridor limited to crying is less severe than increasing respiratory effort accompanied by decreasing air movement in a child with asthma.',
      },
      nclexKeysReasoning: [
        'Do not automatically interpret less wheezing as improvement.',
        'Asthma + increasing work of breathing + quieter breath sounds/wheezing = decreasing airflow.',
        'Less air movement can mean the child is getting worse.',
      ],
    }),
  },

  // Q5 — Mental Health / Safety and Suicide Prevention
  {
    category: 'Mental Health',
    clientNeed: 'Psychosocial Integrity',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN receives reports about four clients on an inpatient mental health unit. Which client should the nurse assess first?',
    options: [
      'A client with major depression who refuses breakfast and remains in bed.',
      'A client with schizophrenia who states, "The television is sending me secret messages."',
      'A client with bipolar disorder who has slept 3 hours and is speaking rapidly to other clients.',
      'A client who recently attempted suicide and suddenly gives a valued necklace to a roommate.',
    ],
    correctAnswer: 'D',
    rationale: composeRationale({
      majorConcept:
        'A sudden behavioral change in a client at high risk for suicide requires immediate assessment. Giving away valued possessions may represent final preparations for death and can indicate that the client has made a decision or developed a plan to attempt suicide.',
      correctOption: 'd',
      correctExplanation:
        'A client who recently attempted suicide and suddenly gives a valued necklace to a roommate. The client\'s recent suicide attempt already establishes high risk. Giving away a valued possession is an additional warning sign that may indicate preparation for another suicide attempt. Immediate assessment of suicidal thoughts, intent, plan, and access to means is required.',
      incorrectOptions: [
        {
          letter: 'a',
          text: 'A client with major depression who refuses breakfast and remains in bed.',
          explanation:
            'Poor appetite, withdrawal, and decreased activity commonly occur with major depression. The client requires assessment, but these findings alone do not indicate the same immediate safety threat.',
        },
        {
          letter: 'b',
          text: 'A client with schizophrenia who states, "The television is sending me secret messages."',
          explanation:
            "This statement demonstrates a delusion of reference. The nurse should assess the client's psychotic symptoms and safety, but the statement does not independently establish an immediate threat to life.",
        },
        {
          letter: 'c',
          text: 'A client with bipolar disorder who has slept 3 hours and is speaking rapidly to other clients.',
          explanation:
            'Decreased need for sleep and pressured speech are characteristic manifestations of mania. The client requires monitoring and intervention, but the findings do not indicate the same immediate risk as possible suicidal preparation.',
        },
      ],
      closestDistractor: {
        letter: 'b',
        text: 'A client with schizophrenia who states, "The television is sending me secret messages."',
        explanation:
          'Psychosis can create safety concerns, particularly when hallucinations or delusions direct dangerous behavior. However, this statement alone does not indicate imminent danger, whereas giving away a valued possession after a recent suicide attempt is a significant warning sign.',
      },
      nclexKeysReasoning: [
        'In mental health prioritization, do not prioritize solely by diagnosis.',
        'Look for behavior indicating immediate danger.',
        'Recent suicide attempt + giving away valued possessions = possible suicide preparation.',
        'Safety takes priority.',
      ],
    }),
  },
];

// ── Super admin attribution ────────────────────────────────────────────
// Every inserted question is attributed to this super admin so uploads
// count toward their payment metric. Override via env SUPERADMIN_EMAIL
// if you ever need to attribute to a different account.
const SUPERADMIN_EMAIL = process.env.SUPERADMIN_EMAIL || 'oluwalayomi2011@gmail.com';

// ── Main ────────────────────────────────────────────────────────────────
async function main() {
  log(`Mode: ${APPLY ? 'APPLY (will insert)' : 'DRY-RUN (no writes)'}`);
  log(`Questions to insert: ${questions.length}`);

  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  log('Connected to MongoDB.');
  const Question = require(path.resolve(__dirname, '../server/models/Question'));
  const User = require(path.resolve(__dirname, '../server/models/user'));

  // Look up the super admin user for attribution
  const superAdmin = await User.findOne({
    email: SUPERADMIN_EMAIL,
    role: 'superadmin',
  }).select('_id email').lean();
  if (!superAdmin) {
    log(`✖ No super admin found with email "${SUPERADMIN_EMAIL}". Aborting.`);
    log(`  Set SUPERADMIN_EMAIL env var to override, or check the user exists.`);
    await mongoose.disconnect();
    process.exit(1);
  }
  log(`Attributing uploads to: ${superAdmin.email} (${superAdmin._id})`);

  let inserted = 0;
  let skipped = 0;

  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    // Idempotency check: skip if a question with the same text already exists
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
        uploadedBy: superAdmin._id,  // ← attributes the upload for payment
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

  // Show PN question count for verification
  const pnCount = await Question.countDocuments({ programType: 'NCLEX-PN' });
  log(`Total NCLEX-PN questions in DB: ${pnCount}`);

  await mongoose.disconnect();
}

main().catch((e) => {
  console.error('[insert-pn-batch1][ERROR]', e);
  process.exit(1);
});
