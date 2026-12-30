/**
 * Insert RN Mental Health Master Question Bank — FINAL BATCH (Questions 31–38)
 *
 * Nursing Exam Keys platform — Mental Health batch: personality disorders
 * (schizoid, borderline, dependent, OCPD, paranoid, histrionic) + Cluster A matrix.
 * Types: 6 multiple-choice, 1 SATA, 1 matrix (multi-correct columns per row).
 *
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_MH_Master_BatchFinal.js          # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_MH_Master_BatchFinal.js --apply   # insert
 */

const mongoose = require('mongoose');
const Question = require('../server/models/Question');
const User = require('../server/models/user');

const MONGO_URI = 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys?retryWrites=true&w=majority';
const SUPERADMIN_EMAIL = 'oluwalayomi2011@gmail.com';
const APPLY = process.argv.includes('--apply');

const MH = 'Mental Health';
const PSI = 'Psychosocial Integrity';

const questions = [

  // ══════════════════════════════════════════════════════════════
  // QUESTION 31 — SATA — Schizoid Personality Disorder Findings
  // ══════════════════════════════════════════════════════════════
  {
    type: 'sata',
    programType: 'NCLEX-RN',
    category: MH,
    clientNeed: PSI,
    difficulty: 'hard',
    isNextGen: true,

    questionText: `Schizoid Personality Disorder — Characteristic Assessment Findings

A nurse is assessing a client diagnosed with schizoid personality disorder.

Which findings are consistent with this diagnosis?

Select all that apply.`,

    options: [
      'A. Frequently seeks reassurance about personal appearance.',
      'B. Displays limited emotional expression during conversations.',
      'C. Reports living alone and having no close friendships.',
      'D. Prefers solitary activities rather than participating in social gatherings.',
      'E. Believes coworkers are deliberately planning to cause dismissal.',
      'F. Interprets ordinary events as supernatural signs predicting the future.'
    ],

    correctAnswer: ['B', 'C', 'D'],

    rationale: `MAJOR CONCEPT
Schizoid personality disorder is characterized by social detachment, restricted emotional expression, and limited desire for close relationships.

CORRECT OPTIONS
\u2022 B — Restricted emotional expression is a characteristic feature of schizoid personality disorder. Affect is typically flat, bland, or constricted during interpersonal interactions.
\u2022 C — Clients commonly have few close relationships and may prefer living independently. Social isolation reflects genuine indifference rather than fear of criticism.
\u2022 D — Preference for solitary activities is consistent with limited interest in social interaction. Clients usually choose occupational and leisure activities that involve minimal interpersonal contact.

INCORRECT OPTIONS
\u2022 A — Seeking reassurance is not characteristic of the typical emotional indifference associated with schizoid personality disorder. Frequent reassurance-seeking is more consistent with dependent personality disorder.
\u2022 E — Suspicious interpretation of coworkers' intentions is more consistent with paranoid personality traits. Schizoid clients are detached rather than distrustful.
\u2022 F — Magical thinking is characteristic of schizotypal personality disorder, not schizoid personality disorder.

CLOSEST DISTRACTOR
A — Seeking reassurance about appearance. Reassurance-seeking reflects dependence and need for approval, which contradicts the emotional indifference and detachment seen in schizoid personality disorder.

NURSING EXAM KEYS REASONING
Schizoid personality disorder involves detachment and restricted affect, not suspiciousness or magical thinking. Differentiate the Cluster A disorders: schizoid = voluntary detachment WITHOUT oddness; paranoid = distrust and suspicion of others' motives; schizotypal = schizoid-like detachment PLUS magical thinking, odd beliefs, and eccentric behavior. A client who prefers being alone but shows no odd beliefs or suspiciousness is schizoid.`
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 32 — STANDALONE MC — Borderline PD: Self-Injury Report
  // ══════════════════════════════════════════════════════════════
  {
    type: 'multiple-choice',
    programType: 'NCLEX-RN',
    category: MH,
    clientNeed: PSI,
    difficulty: 'hard',
    isNextGen: true,

    questionText: `Borderline Personality Disorder — Spouse Reports Self-Injury

The spouse of a client diagnosed with borderline personality disorder tells the nurse:

"My spouse cuts their arms whenever I travel for work. It is just a way of stopping me from leaving. I don't believe there is any real danger."

Which response by the nurse is most appropriate?`,

    options: [
      'A. "You should temporarily cancel your business trips to prevent further self-injury."',
      'B. "Your spouse should receive a prompt clinical assessment to evaluate self-injury and suicide risk."',
      "C. \"It sounds as though your spouse's behavior is causing considerable emotional stress.\"",
      'D. "You should ignore the behavior because responding to it will encourage repetition."'
    ],

    correctAnswer: 'B',

    rationale: `MAJOR CONCEPT
Self-injurious behavior must be assessed regardless of presumed motivation.

CORRECT OPTION
\u2022 B — Self-injury may occur in borderline personality disorder due to emotional dysregulation or fear of abandonment. However, the behavior can cause serious injury and may coexist with suicidal thoughts. The nurse must prioritize safety and recommend prompt assessment.

INCORRECT OPTIONS
\u2022 A — Canceling travel does not address the underlying psychological condition or establish safety. Adjusting the family's routine is not a substitute for clinical evaluation.
\u2022 C — This response demonstrates empathy but does not address the immediate safety concern. Reflecting feelings is therapeutic but incomplete when self-harm is reported.
\u2022 D — Ignoring self-injury may delay necessary intervention and increase the risk of harm. Self-injury should never be dismissed as merely attention-seeking.

CLOSEST DISTRACTOR
C — Acknowledging the spouse's distress. Empathy is appropriate, but safety assessment takes priority over supportive reflection when self-injury is occurring.

NURSING EXAM KEYS REASONING
Safety takes priority over therapeutic exploration when self-injury is reported. Never accept a family member's minimization ("no real danger") as a substitute for assessment — non-suicidal self-injury and suicidal intent can coexist, and only direct evaluation distinguishes them. Assess wound severity, suicidal ideation, and access to means, then refer for prompt clinical evaluation.`
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 33 — STANDALONE MC — Borderline PD: Splitting Behavior
  // ══════════════════════════════════════════════════════════════
  {
    type: 'multiple-choice',
    programType: 'NCLEX-RN',
    category: MH,
    clientNeed: PSI,
    difficulty: 'hard',
    isNextGen: true,

    questionText: `Borderline Personality Disorder — Managing Splitting Behavior

A client diagnosed with borderline personality disorder tells the nurse:

"You are the only nurse who understands me. The others are incompetent. I refuse to let anyone else care for me."

Which nursing action is most appropriate?`,

    options: [
      'A. Explain that the other nurses are equally competent and qualified.',
      'B. Arrange for the preferred nurse to provide care throughout hospitalization.',
      'C. Maintain consistent therapeutic boundaries and reinforce established unit expectations.',
      'D. Assign a different nurse each shift to prevent emotional attachment.'
    ],

    correctAnswer: 'C',

    rationale: `MAJOR CONCEPT
Splitting and boundary management.

CORRECT OPTION
\u2022 C — Splitting involves idealizing one person while devaluing others. Maintaining consistent expectations and boundaries helps prevent manipulation of staff relationships and supports a stable therapeutic environment.

INCORRECT OPTIONS
\u2022 A — Arguing about staff competence may increase conflict without addressing splitting. Defending colleagues engages the client's idealization-devaluation cycle rather than redirecting it.
\u2022 B — Exclusive assignment may reinforce dependence and splitting. Granting the preference rewards the pattern instead of setting limits.
\u2022 D — Frequent unnecessary staff changes may increase abandonment fears and interfere with therapeutic continuity. Arbitrary rotation is inconsistent with a stable treatment environment.

CLOSEST DISTRACTOR
A — Defending the competence of other nurses. Although factually true, this response argues with the client instead of addressing the splitting dynamic.

NURSING EXAM KEYS REASONING
Maintain consistency, professional boundaries, and coordinated communication among staff. Splitting only succeeds when staff members respond inconsistently — all staff must follow the same plan and expectations. The goal is a stable, predictable environment in which the client learns to tolerate ambivalence rather than divide caregivers into "all good" and "all bad."`
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 34 — STANDALONE MC — Dependent PD: Treatment Progress
  // ══════════════════════════════════════════════════════════════
  {
    type: 'multiple-choice',
    programType: 'NCLEX-RN',
    category: MH,
    clientNeed: PSI,
    difficulty: 'hard',
    isNextGen: true,

    questionText: `Dependent Personality Disorder — Evaluating Treatment Progress

A nurse evaluates treatment progress in a client diagnosed with dependent personality disorder.

Which statement best indicates improvement?`,

    options: [
      'A. "My parents could not bring me to the clinic, so I arranged my own transportation."',
      'B. "I am grateful that my therapist continues making decisions for me."',
      'C. "I made a mistake at work, so I probably cannot perform my job correctly."',
      'D. "When my parents travel, I will stay with my cousin because I cannot manage alone."'
    ],

    correctAnswer: 'A',

    rationale: `MAJOR CONCEPT
Promoting independence in dependent personality disorder.

CORRECT OPTION
\u2022 A — Independently arranging transportation demonstrates initiative, problem-solving, and reduced reliance on others. Solving a practical obstacle without assistance directly reflects treatment goals.

INCORRECT OPTIONS
\u2022 B — Continued dependence on the therapist for decisions does not demonstrate improved autonomy. Gratification about dependence signals an unchanged pattern.
\u2022 C — Negative self-evaluation reflects poor confidence. A single mistake does not indicate global incompetence.
\u2022 D — The client continues to express inability to function independently. Arranging substitute caregivers reinforces dependence rather than autonomy.

CLOSEST DISTRACTOR
B — Positive feelings about treatment. Expressing satisfaction does not demonstrate behavioral change; improvement is measured by independent functioning.

NURSING EXAM KEYS REASONING
Effective treatment increases independence and decision-making ability. Look for statements in which the client initiates action, solves problems, and tolerates autonomous functioning. Nursing strategies include offering gradual opportunities for decision-making and reinforcing independent achievements — never taking over tasks or encouraging reliance on others.`
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 35 — STANDALONE MC — OCPD: Response to Schedule Change
  // ══════════════════════════════════════════════════════════════
  {
    type: 'multiple-choice',
    programType: 'NCLEX-RN',
    category: MH,
    clientNeed: PSI,
    difficulty: 'hard',
    isNextGen: true,

    questionText: `Obsessive-Compulsive Personality Disorder — Response to Schedule Change

A client with obsessive-compulsive personality disorder is scheduled for a colonoscopy.

The nurse explains that the procedure has been postponed by two hours because of an equipment malfunction.

Which response is most consistent with this disorder?`,

    options: [
      'A. "The staff deliberately changed my appointment because they dislike me."',
      'B. "I am worried about the procedure because something terrible might happen."',
      'C. "I understand. I can easily rearrange my schedule."',
      'D. "This is unacceptable. I carefully planned my entire day, and I cannot change my schedule."'
    ],

    correctAnswer: 'D',

    rationale: `MAJOR CONCEPT
Rigidity, perfectionism, and excessive need for control.

CORRECT OPTION
\u2022 D — Clients with obsessive-compulsive personality disorder commonly demonstrate inflexibility, excessive attention to schedules, and difficulty tolerating unexpected changes. Disruption of a carefully planned agenda produces disproportionate distress.

INCORRECT OPTIONS
\u2022 A — Suspicious interpretation suggests paranoid traits. Interpreting the change as persecution is not characteristic of obsessive-compulsive personality disorder.
\u2022 B — Anxiety about a medical procedure is not specific to obsessive-compulsive personality disorder. Anticipatory worry occurs across many client populations.
\u2022 C — Flexibility is inconsistent with the rigid pattern described. Easy adaptation to change contradicts the need for order and control.

CLOSEST DISTRACTOR
A — Anger about the appointment change. The anger in this disorder stems from loss of control over plans rather than suspicion of persecution.

NURSING EXAM KEYS REASONING
Obsessive-compulsive personality disorder is characterized by perfectionism, orderliness, rigidity, and control. Distinguish it from obsessive-compulsive disorder: the personality disorder is ego-syntonic rigidity and need for order, while OCD involves ego-dystonic obsessions and compulsions. When caring for these clients, provide advance notice of changes, involve them in scheduling decisions, and allow time to reorganize.`
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 36 — STANDALONE MC — Paranoid PD: Suspicious Statement
  // ══════════════════════════════════════════════════════════════
  {
    type: 'multiple-choice',
    programType: 'NCLEX-RN',
    category: MH,
    clientNeed: PSI,
    difficulty: 'hard',
    isNextGen: true,

    questionText: `Paranoid Personality Disorder — Interpreting Suspicious Statements

A client diagnosed with paranoid personality disorder refuses dinner and states:

"I know the staff have poisoned my food. They are trying to harm me."

Which interpretation is most appropriate?`,

    options: [
      'A. The client is experiencing auditory hallucinations.',
      'B. The client is intentionally attempting to manipulate the nursing staff.',
      "C. The client demonstrates pervasive distrust and interprets others' actions as threatening.",
      'D. The client demonstrates excessive perfectionism and a need for order.'
    ],

    correctAnswer: 'C',

    rationale: `MAJOR CONCEPT
Suspiciousness and mistrust in paranoid personality disorder.

CORRECT OPTION
\u2022 C — Paranoid personality disorder involves pervasive distrust and suspicion of others' motives. The client interprets the provision of food as a possible threat. The nurse should assess the intensity of the belief and evaluate for possible psychosis without arguing or reinforcing the belief.

INCORRECT OPTIONS
\u2022 A — Auditory hallucinations involve hearing sounds or voices without an external source. No such experience is described. A false fixed belief is not a hallucination.
\u2022 B — The statement does not establish deliberate manipulation. Assuming manipulation without assessment delays appropriate care.
\u2022 D — Perfectionism and rigid orderliness are associated with obsessive-compulsive personality disorder, not paranoid personality disorder.

CLOSEST DISTRACTOR
A — Auditory hallucinations. The client describes a false belief about the food, not a sensory perception occurring without an external stimulus.

NURSING EXAM KEYS REASONING
Suspicious beliefs and hallucinations are not the same. A delusion is a fixed false belief; a hallucination is a perception without a stimulus. Assess reality testing and maintain a calm, nonconfrontational approach. Do not argue with the belief and do not confirm it — acknowledge the feeling ("You seem frightened"), keep communication honest and straightforward, and maintain consistency to build trust.`
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 37 — STANDALONE MC — Histrionic PD: Characteristic Behavior
  // ══════════════════════════════════════════════════════════════
  {
    type: 'multiple-choice',
    programType: 'NCLEX-RN',
    category: MH,
    clientNeed: PSI,
    difficulty: 'hard',
    isNextGen: true,

    questionText: `Histrionic Personality Disorder — Characteristic Behavior

Which client behavior is most characteristic of histrionic personality disorder?`,

    options: [
      'A. Frequently violates rules, intimidates others, and shows little remorse.',
      'B. Requires constant reassurance and cannot make decisions independently.',
      'C. Prefers isolation and appears indifferent to praise or criticism.',
      'D. Demonstrates exaggerated emotions, seeks attention, and becomes distressed when others receive recognition.'
    ],

    correctAnswer: 'D',

    rationale: `MAJOR CONCEPT
Excessive emotional expression and attention-seeking.

CORRECT OPTION
\u2022 D — Histrionic personality disorder is characterized by dramatic emotional expression, attention-seeking behavior, and discomfort when not the center of attention. Clients may become upset when recognition is directed toward others.

INCORRECT OPTIONS
\u2022 A — Antisocial personality disorder. Violation of rules, intimidation, and lack of remorse characterize disregard for the rights of others.
\u2022 B — Dependent personality disorder. Excessive reassurance-seeking and inability to make decisions reflect dependence rather than attention-seeking.
\u2022 C — Schizoid personality disorder. Detachment and indifference to praise or criticism are the opposite of histrionic patterns.

CLOSEST DISTRACTOR
B — Seeking reassurance. Both dependent and histrionic clients engage attention, but the histrionic client seeks to be the center of attention, whereas the dependent client seeks to be taken care of.

NURSING EXAM KEYS REASONING
Histrionic personality disorder emphasizes dramatic emotional expression and attention-seeking, whereas dependent personality disorder emphasizes reliance on others. Compare the dramatic-cluster patterns: histrionic = dramatic and attention-seeking; narcissistic = grandiose and admiration-seeking; borderline = unstable relationships with abandonment fear; antisocial = disregard for the rights of others.`
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 38 — NGN MATRIX — Cluster A Personality Disorders
  // (multi-correct columns per row — e.g. row 1 = A, B, C)
  // ══════════════════════════════════════════════════════════════
  {
    type: 'matrix',
    programType: 'NCLEX-RN',
    category: MH,
    clientNeed: PSI,
    difficulty: 'hard',
    isNextGen: true,

    questionText: `Cluster A Personality Disorders — Differentiating Clinical Findings

A nurse is reviewing clinical findings associated with Cluster A personality disorders.

For each finding, identify the disorder or disorders most consistent with the behavior.`,

    correctAnswer: [],
    options: [],

    matrixColumns: [
      'Schizoid personality disorder',
      'Paranoid personality disorder',
      'Schizotypal personality disorder'
    ],

    matrixRows: [
      { rowText: 'Has no close friendships.', correctColumns: [0, 1, 2] },
      { rowText: 'Displays consistently restricted emotional expression.', correctColumns: [0, 2] },
      { rowText: 'Refuses to provide personal information because staff might use it to cause harm.', correctColumns: [1] },
      { rowText: 'Has little interest in dating or intimate relationships.', correctColumns: [0] },
      { rowText: 'Demonstrates social discomfort and unusual interpersonal behavior.', correctColumns: [2] },
      { rowText: 'Believes finding a coin facing downward predicts an unrelated future event.', correctColumns: [2] },
      { rowText: 'Interprets an ordinary store billing error as deliberate mistreatment.', correctColumns: [1] }
    ],

    rationale: `MAJOR CONCEPT
Differentiating Cluster A personality disorders.

CORRECT OPTIONS
\u2022 No close friendships — social isolation may occur in all three disorders, although the underlying reasons differ: schizoid detachment, paranoid distrust, and schizotypal social discomfort. (Schizoid + Paranoid + Schizotypal)
\u2022 Consistently restricted emotional expression — restricted affect is characteristic of schizoid personality disorder and may also occur in schizotypal personality disorder; it is not a defining feature of paranoid personality disorder. (Schizoid + Schizotypal)
\u2022 Refuses to provide personal information because staff might use it to cause harm — pervasive suspicion about others' intentions is characteristic of paranoid personality disorder. (Paranoid)
\u2022 Little interest in dating or intimate relationships — limited desire for intimacy is especially characteristic of schizoid personality disorder. (Schizoid)
\u2022 Social discomfort and unusual interpersonal behavior — social discomfort and eccentric interpersonal behavior suggest schizotypal personality disorder. (Schizotypal)
\u2022 Coin facing downward predicts an unrelated future event — magical thinking, involving unusual connections between unrelated events, is characteristic of schizotypal personality disorder. (Schizotypal)
\u2022 Ordinary store billing error interpreted as deliberate mistreatment — interpreting ordinary mistakes as intentional mistreatment suggests the suspiciousness of paranoid personality disorder. (Paranoid)

INCORRECT OPTIONS
\u2022 Attributing restricted emotional expression to paranoid personality disorder — paranoid personality disorder is defined by distrust and suspiciousness, not restricted affect.
\u2022 Attributing magical thinking or social discomfort to paranoid personality disorder — unusual beliefs and eccentric behavior belong to the schizotypal pattern.
\u2022 Attributing fear that information will be used to cause harm to schizoid or schizotypal personality disorder — this reflects paranoid distrust specifically.

CLOSEST DISTRACTOR
Schizoid versus schizotypal personality disorder. Both may involve social isolation and restricted affect. However, schizotypal personality disorder additionally involves eccentric behavior, unusual beliefs, and cognitive-perceptual disturbances.

NURSING EXAM KEYS REASONING
Schizoid = social detachment and restricted affect. Paranoid = distrust and suspiciousness. Schizotypal = eccentric behavior, magical thinking, and social discomfort. Remember: matrix rows may map to more than one disorder — select every disorder the finding is consistent with, not only the best single fit.`
  }

];

async function main() {
  await mongoose.connect(MONGO_URI);
  console.log('Connected to MongoDB.');

  const admin = await User.findOne({
    email: SUPERADMIN_EMAIL,
    role: { $in: ['admin', 'superadmin'] }
  });

  if (!admin) {
    console.error(`Admin not found: ${SUPERADMIN_EMAIL}`);
    await mongoose.disconnect();
    process.exit(1);
  }
  console.log(`Admin: ${admin.email} (${admin._id})`);

  let inserted = 0;
  let skipped = 0;

  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    const num = i + 31; // Final batch starts at Q31

    const existing = await Question.findOne({
      questionText: q.questionText,
      type: q.type
    });
    if (existing) {
      console.log(`Q${num}: ALREADY EXISTS (${existing._id}) — skipping`);
      skipped++;
      continue;
    }

    const payload = {
      ...q,
      isDraft: false,
      reviewed: true,
      reviewedAt: new Date(),
      reviewedBy: admin._id,
      uploadedBy: admin._id
    };

    if (!APPLY) {
      console.log(`Q${num} [DRY]: ${q.type}${q.caseStudyType ? '/' + q.caseStudyType : ''} | ${q.category} | ${q.clientNeed}`);
      continue;
    }

    const saved = await Question.create(payload);
    console.log(`Q${num}: INSERTED ${saved._id} (${q.type}${q.caseStudyType ? '/' + q.caseStudyType : ''})`);
    inserted++;
  }

  console.log('');
  console.log(`Total questions in batch: ${questions.length}`);
  console.log(`Inserted: ${inserted}, Skipped (dupes): ${skipped}`);

  if (APPLY && inserted > 0) {
    await User.updateOne(
      { _id: admin._id },
      { $inc: { questionsUploaded: inserted } }
    );
    console.log(`Admin question count incremented by ${inserted}.`);
  }

  await mongoose.disconnect();
  console.log('Done.');
}

main().catch(err => {
  console.error('FATAL:', err);
  mongoose.disconnect();
  process.exit(1);
});
