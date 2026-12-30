/**
 * Insert RN Mental Health Master Question Bank — BATCH 2 (Questions 11–20)
 *
 * Nursing Exam Keys platform — Mental Health / Trauma batch.
 * Types: 8 multiple-choice, 2 SATA.
 *
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_MH_Master_Batch2.js          # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_MH_Master_Batch2.js --apply   # insert
 */

const mongoose = require('mongoose');
const Question = require('../server/models/Question');
const User = require('../server/models/user');

const MONGO_URI = 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys?retryWrites=true&w=majority';
const SUPERADMIN_EMAIL = 'oluwalayomi2011@gmail.com';
const APPLY = process.argv.includes('--apply');

const MH = 'Mental Health';
const PSI = 'Psychosocial Integrity';
const SIC = 'Safety and Infection Control';
const PHARM = 'Pharmacological and Parenteral Therapies';

const questions = [

  // ══════════════════════════════════════════════════════════════
  // QUESTION 11 — STANDALONE MC — PTSD Interpretation (Duration)
  // ══════════════════════════════════════════════════════════════
  {
    type: 'multiple-choice',
    programType: 'NCLEX-RN',
    category: MH,
    clientNeed: PSI,
    difficulty: 'hard',
    isNextGen: true,

    questionText: `PTSD — Interpreting Presentation After Workplace Trauma

A 34-year-old client seeks psychiatric evaluation 6 weeks after witnessing a fatal workplace accident.

The client reports recurrent intrusive memories, exaggerated startle responses, difficulty sleeping, and avoidance of the accident location.

During the interview, the client says, "Whenever I hear machinery operating, I feel as though the accident is happening again."

Which interpretation best explains the client's presentation?`,

    options: [
      'A. The client is experiencing an adjustment reaction because the symptoms followed a stressful event.',
      'B. The client is demonstrating acute stress disorder because intrusive memories are present.',
      'C. The client has developed panic disorder because environmental sounds provoke anxiety.',
      'D. The symptom pattern and duration are consistent with posttraumatic stress disorder.'
    ],

    correctAnswer: 'D',

    rationale: `MAJOR CONCEPT
PTSD involves trauma-related symptoms persisting longer than one month and causing clinically significant distress or impairment.

CORRECT OPTION
\u2022 D — The client experienced a qualifying traumatic event and subsequently developed intrusion symptoms, avoidance, hyperarousal, and sleep disturbance. The vivid sensation of reliving the accident when hearing machinery represents trauma-related re-experiencing. Symptoms have persisted for 6 weeks, exceeding the one-month duration threshold associated with PTSD. The combination of the precipitating trauma, symptom pattern, and duration supports PTSD.

INCORRECT OPTIONS
\u2022 A — Adjustment disorder can occur following stressful life events, but the specific trauma-related symptom cluster makes PTSD the stronger interpretation.
\u2022 B — Acute stress disorder produces trauma-related symptoms lasting from 3 days to one month. The client's symptoms have continued beyond that period.
\u2022 C — Panic disorder involves recurrent unexpected panic attacks and persistent concern or behavioral changes related to those attacks. The client's symptoms are linked to a specific traumatic event and include intrusive re-experiencing.

CLOSEST DISTRACTOR
B — Acute stress disorder. Both disorders may involve intrusion, avoidance, and hyperarousal. Duration is the distinguishing factor.

NURSING EXAM KEYS REASONING
Identify the traumatic event, symptom clusters, and duration. Do not diagnose based on anxiety alone. The trigger-specific re-experiencing ("machinery operating" = trauma reminder) is re-experiencing, not panic — panic disorder attacks are unexpected and not tied to a specific traumatic stimulus.`
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 12 — STANDALONE MC — Adjustment Disorder
  // ══════════════════════════════════════════════════════════════
  {
    type: 'multiple-choice',
    programType: 'NCLEX-RN',
    category: MH,
    clientNeed: PSI,
    difficulty: 'hard',
    isNextGen: true,

    questionText: `Adjustment Disorder — Recognizing the Presentation

The nurse assesses four clients experiencing emotional distress.

Which presentation is most consistent with adjustment disorder?`,

    options: [
      'A. A client who develops tearfulness, anxiety, and difficulty functioning at work 5 weeks after an unexpected divorce, without evidence of another mental disorder.',
      'B. A client who experiences recurrent flashbacks, nightmares, and hypervigilance 4 months after surviving a violent assault.',
      'C. A client who develops intrusive memories, dissociation, and avoidance 12 days after witnessing a fatal accident.',
      'D. A client who experiences significant autobiographical memory loss following prolonged traumatic exposure.'
    ],

    correctAnswer: 'A',

    rationale: `MAJOR CONCEPT
Adjustment disorder involves clinically significant emotional or behavioral symptoms following an identifiable stressor, generally beginning within 3 months.

CORRECT OPTION
\u2022 A — The client develops emotional distress after a recognizable psychosocial stressor. The symptoms interfere with occupational functioning and occur within the expected timeframe. Adjustment disorder is appropriate when the response causes clinically significant distress or impairment and does not meet criteria for another mental disorder.

INCORRECT OPTIONS
\u2022 B — This presentation is more consistent with PTSD because of persistent trauma-related intrusion, avoidance, and hyperarousal lasting longer than one month.
\u2022 C — The duration and symptom cluster are more consistent with acute stress disorder.
\u2022 D — Significant inability to recall important autobiographical information following trauma suggests dissociative amnesia, after other causes have been excluded.

CLOSEST DISTRACTOR
C — The client with symptoms 12 days after an accident. Both conditions may follow stressful experiences. However, the characteristic trauma-specific symptoms and timing favor acute stress disorder.

NURSING EXAM KEYS REASONING
Analyze the nature of the stressor, symptom characteristics, duration, and functional impairment. A divorce is a psychosocial stressor, not a qualifying trauma — with emotional/behavioral symptoms and no intrusion-avoidance cluster, adjustment disorder is the best fit.`
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 13 — STANDALONE MC — Suicide Risk Prioritization
  // ══════════════════════════════════════════════════════════════
  {
    type: 'multiple-choice',
    programType: 'NCLEX-RN',
    category: MH,
    clientNeed: SIC,
    difficulty: 'hard',
    isNextGen: true,

    questionText: `PTSD Clients — Prioritizing Immediate Assessment

A nurse receives reports about four clients diagnosed with PTSD.

Which client requires immediate assessment?`,

    options: [
      'A. A client who refuses to attend a group session because another participant resembles a previous attacker.',
      'B. A client who reports nightmares and sleeps approximately 3 hours each night.',
      'C. A client who recently distributed valuable personal belongings and states, "Soon my family won\'t have to worry about me anymore."',
      'D. A client who experiences increased anxiety after discussing traumatic memories during psychotherapy.'
    ],

    correctAnswer: 'C',

    rationale: `MAJOR CONCEPT
Behavioral and verbal warning signs of suicide require immediate safety assessment.

CORRECT OPTION
\u2022 C — Giving away valued possessions may represent preparatory behavior associated with suicide. The statement suggesting that family members will soon be relieved of responsibility raises additional concern for possible suicidal intent. The nurse must promptly assess suicidal thoughts, intent, plan, access to means, and immediate safety. Protective interventions should follow the assessed level of risk and institutional policy.

INCORRECT OPTIONS
\u2022 A — Avoidance of reminders associated with trauma is a recognized PTSD manifestation. The client needs therapeutic support, but no immediate danger is established.
\u2022 B — Severe sleep disturbance can worsen psychological functioning and requires treatment. However, the findings do not identify an immediate threat comparable to possible suicidal preparation.
\u2022 D — Temporary anxiety during trauma-focused therapy can occur. The nurse should assess distress and coping, but suspected suicide risk takes priority.

CLOSEST DISTRACTOR
B — Severe sleep disturbance. Sleep deprivation can increase psychiatric vulnerability, but giving away belongings combined with a concerning statement presents a more urgent safety issue.

NURSING EXAM KEYS REASONING
When prioritizing psychiatric clients, identify new behaviors suggesting preparation for self-harm. Never dismiss indirect statements about death or disappearance. "Giving away possessions" is a classic NCLEX suicide red flag — it signals putting affairs in order.`
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 14 — STANDALONE MC — Urgent PTSD Report
  // ══════════════════════════════════════════════════════════════
  {
    type: 'multiple-choice',
    programType: 'NCLEX-RN',
    category: MH,
    clientNeed: SIC,
    difficulty: 'hard',
    isNextGen: true,

    questionText: `PTSD Treatment Changes — Immediate Communication

The charge nurse reviews the following changes in clients receiving treatment for PTSD.

Which finding should be communicated immediately to the assigned nurse?`,

    options: [
      'A. A client becomes anxious after hearing a loud noise resembling the traumatic event.',
      'B. A client who previously discussed future plans now states, "Everyone would be better off if I disappeared," and has begun giving away possessions.',
      'C. A client requests individual therapy instead of participating in a group session.',
      'D. A client reports difficulty initiating sleep despite practicing relaxation exercises.'
    ],

    correctAnswer: 'B',

    rationale: `MAJOR CONCEPT
A sudden change toward hopelessness, perceived burdensomeness, and possible preparatory behavior requires urgent suicide-risk evaluation.

CORRECT OPTION
\u2022 B — The combination of concerning verbal statements and giving away possessions may indicate escalating suicide risk. The change from discussing future plans to expressing disappearance or perceived burdensomeness increases the significance of the findings. Immediate assessment is required to determine whether the client has suicidal thoughts, a plan, intent, or access to lethal means.

INCORRECT OPTIONS
\u2022 A — Anxiety following a trauma reminder may reflect hyperarousal or re-experiencing. It requires support but does not independently establish imminent danger.
\u2022 C — Preference for individual therapy may reflect the client's need for emotional safety. This should be explored rather than automatically interpreted as deterioration.
\u2022 D — Insomnia is common in PTSD and warrants intervention, but it is less urgent than possible suicide warning signs.

CLOSEST DISTRACTOR
A — Anxiety following a loud noise. The response may be intense, but the reported behavior in option B suggests a potentially life-threatening risk.

NURSING EXAM KEYS REASONING
Compare current behavior with previous functioning. A new pattern suggesting suicidal preparation outweighs expected PTSD manifestations. "Everyone would be better off if I disappeared" is perceived burdensomeness — one of the strongest predictors of suicidal intent (Joiner's interpersonal theory).`
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 15 — SATA — Trauma-Informed Care
  // ══════════════════════════════════════════════════════════════
  {
    type: 'sata',
    programType: 'NCLEX-RN',
    category: MH,
    clientNeed: PSI,
    difficulty: 'hard',
    isNextGen: true,

    questionText: `Trauma-Informed Care During PTSD Treatment

A client with PTSD begins trauma-focused psychotherapy after experiencing repeated interpersonal violence.

The client reports discomfort when unfamiliar staff enter the room, becomes startled by unexpected touch, and expresses fear of losing control during treatment.

Which nursing interventions demonstrate trauma-informed care?

Select all that apply.`,

    options: [
      'A. Encourage the client to provide a complete description of the traumatic events during the initial meeting.',
      "B. Explain procedures beforehand and obtain the client's agreement before initiating care.",
      'C. Promise that successful treatment will permanently eliminate all memories of the traumatic events.',
      'D. Allow the client to express preferences regarding personal space, seating arrangements, and support persons.',
      'E. Maintain predictable routines and explain changes in the treatment schedule.',
      'F. Collaborate with the client to identify situations that trigger fear and develop individualized coping strategies.'
    ],

    correctAnswer: ['B', 'D', 'E', 'F'],

    rationale: `MAJOR CONCEPT
Trauma-informed care promotes safety, trust, transparency, collaboration, empowerment, and client choice.

CORRECT OPTIONS
\u2022 B — Explaining interventions and obtaining agreement support autonomy and psychological safety. Unexpected procedures may reproduce feelings of helplessness associated with trauma.
\u2022 D — Offering meaningful choices helps restore a sense of control and respects personal boundaries.
\u2022 E — Predictable routines reduce uncertainty and may decrease hypervigilance. Explaining changes prevents avoidable distress.
\u2022 F — Collaborative identification of triggers helps the nurse individualize care and strengthen coping strategies without forcing traumatic disclosure.

INCORRECT OPTIONS
\u2022 A — Forcing detailed disclosure during the initial encounter may increase distress and undermine trust. Trauma processing should occur within an appropriate therapeutic framework.
\u2022 C — PTSD treatment aims to reduce distress, improve functioning, and change responses to traumatic memories. It does not erase autobiographical memories.

CLOSEST DISTRACTOR
A — Encouraging immediate complete disclosure. Discussing trauma can be therapeutically valuable, but timing, consent, and emotional readiness are essential.

NURSING EXAM KEYS REASONING
Trauma-informed nursing care is collaborative rather than coercive. The client should experience increased safety and control throughout treatment. Never promise memory elimination — the goal is changing the response to memories, not erasing them.`
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 16 — STANDALONE MC — Sertraline + Suicidal Disclosure
  // ══════════════════════════════════════════════════════════════
  {
    type: 'multiple-choice',
    programType: 'NCLEX-RN',
    category: MH,
    clientNeed: PHARM,
    difficulty: 'hard',
    isNextGen: true,

    questionText: `Sertraline Therapy — Suicidal Ideation Disclosure

A client with PTSD has been taking sertraline for 10 days.

During a follow-up visit, the client states:

"I have more energy now, but I still feel hopeless. Last night, I thought about swallowing all the tablets in my medication bottle."

Which action should the nurse take first?`,

    options: [
      'A. Explain that sertraline may require several weeks to produce substantial therapeutic improvement.',
      'B. Recommend changing the medication administration time to bedtime.',
      'C. Encourage continued medication adherence and schedule reassessment in one week.',
      'D. Immediately assess suicidal intent, plan, access to medication, and current safety.'
    ],

    correctAnswer: 'D',

    rationale: `MAJOR CONCEPT
Disclosure of suicidal thoughts involving a potential method requires immediate suicide-risk assessment.

CORRECT OPTION
\u2022 D — The client has disclosed a possible suicide method involving available medication. The nurse must immediately determine whether the client intends to act, has formulated a plan, has access to the tablets, and can remain safe. Protective actions and urgent psychiatric evaluation are required according to the assessed risk. Improved energy does not establish improvement in suicidal thinking.

INCORRECT OPTIONS
\u2022 A — SSRIs may require several weeks for substantial therapeutic effects. However, explaining medication onset does not address the immediate safety concern.
\u2022 B — Changing administration time may sometimes help medication tolerability but does not address suicidal ideation.
\u2022 C — Medication adherence is important, but delaying assessment after disclosure of a potential suicide method is unsafe.

CLOSEST DISTRACTOR
A — Explain the delayed onset of sertraline. The statement is pharmacologically reasonable, but education must not delay suicide-risk assessment.

NURSING EXAM KEYS REASONING
When a client identifies a possible suicide method, safety assessment takes priority over medication teaching. Additional pearl: early SSRI treatment can temporarily increase energy before mood improves — this window is when suicide risk may actually rise, because the client gains the energy to act on existing suicidal thoughts.`
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 17 — STANDALONE MC — Acute Stress Disorder (18 days)
  // ══════════════════════════════════════════════════════════════
  {
    type: 'multiple-choice',
    programType: 'NCLEX-RN',
    category: MH,
    clientNeed: PSI,
    difficulty: 'hard',
    isNextGen: true,

    questionText: `Acute Stress Disorder — Post-Collapse Presentation

An adult client survived a building collapse 18 days ago.

Since the incident, the client has experienced intrusive memories, avoidance of crowded buildings, exaggerated startle responses, emotional numbness, and episodes of feeling detached from the body.

The symptoms interfere with the client's ability to return to work.

Which condition is most consistent with the presentation?`,

    options: [
      'A. Acute stress disorder',
      'B. Posttraumatic stress disorder',
      'C. Adjustment disorder with anxiety',
      'D. Depersonalization-derealization disorder'
    ],

    correctAnswer: 'A',

    rationale: `MAJOR CONCEPT
Acute stress disorder occurs after qualifying trauma and involves symptoms lasting from 3 days to one month.

CORRECT OPTION
\u2022 A — The client experienced a traumatic event involving threatened death or serious injury. The presentation includes intrusion, avoidance, arousal, negative mood, and dissociative symptoms. The duration of 18 days falls within the diagnostic timeframe for acute stress disorder. The symptoms also produce clinically significant occupational impairment.

INCORRECT OPTIONS
\u2022 B — PTSD may produce similar symptoms, but its diagnostic duration requirement exceeds one month.
\u2022 C — Adjustment disorder can produce distress following a stressor, but the characteristic trauma-related symptoms favor acute stress disorder.
\u2022 D — Depersonalization-derealization disorder involves experiences of detachment from oneself or the environment. However, the broader symptom cluster is better explained by acute stress disorder.

CLOSEST DISTRACTOR
B — Posttraumatic stress disorder. The symptoms overlap substantially. The major distinguishing cue is duration.

NURSING EXAM KEYS REASONING
Do not diagnose PTSD solely because the client has flashbacks or nightmares. Always analyze the time elapsed since trauma: 3 days to 1 month = acute stress disorder; beyond 1 month = PTSD. Dissociative symptoms (detachment from the body) are permitted within ASD — they do not automatically mean a separate dissociative disorder.`
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 18 — STANDALONE MC — Depersonalization Response
  // ══════════════════════════════════════════════════════════════
  {
    type: 'multiple-choice',
    programType: 'NCLEX-RN',
    category: MH,
    clientNeed: PSI,
    difficulty: 'hard',
    isNextGen: true,

    questionText: `Depersonalization — Therapeutic Nursing Response

A client with PTSD related to childhood abuse tells the nurse:

"Sometimes I feel as though I am outside my body, watching myself speak and move. I know I am actually here, but everything feels strange."

Which nursing response is most therapeutic?`,

    options: [
      'A. "These experiences suggest hallucinations, so we need to focus on correcting your perception."',
      'B. "Try to prevent these episodes by avoiding all thoughts about your childhood."',
      'C. "That sounds like a frightening experience. Can you describe what you can see and hear around you right now?"',
      'D. "You need to remind yourself that the abuse has ended and stop allowing the memories to control you."'
    ],

    correctAnswer: 'C',

    rationale: `MAJOR CONCEPT
Depersonalization is a dissociative experience involving a sense of detachment from oneself, and the therapeutic response combines validation with grounding.

CORRECT OPTION
\u2022 C — The client describes an experience consistent with depersonalization. The nurse acknowledges the distress without judgment and gently redirects attention toward the present environment. Grounding techniques may help the client reconnect with current sensory experiences. The nurse should assess the frequency, triggers, duration, and safety implications of dissociative episodes.

INCORRECT OPTIONS
\u2022 A — Depersonalization does not automatically indicate hallucinations or a primary psychotic disorder. The client's retained awareness that the experience feels strange supports preserved reality testing.
\u2022 B — Encouraging suppression of trauma-related thoughts may reinforce avoidance and interfere with recovery.
\u2022 D — The response is judgmental and minimizes the client's experience. It may increase shame and reduce therapeutic trust.

CLOSEST DISTRACTOR
A — Interpreting the experience as hallucinations. Both dissociation and hallucinations involve unusual subjective experiences, but depersonalization is characterized by detachment from oneself rather than necessarily perceiving external stimuli without a source.

NURSING EXAM KEYS REASONING
Recognize dissociation. Respond with validation, grounding, and assessment rather than confrontation. The phrase "I know I am actually here" is the key cue — intact reality testing rules out psychosis and points to a dissociative experience.`
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 19 — SATA — Medication Safety in PTSD
  // ══════════════════════════════════════════════════════════════
  {
    type: 'sata',
    programType: 'NCLEX-RN',
    category: MH,
    clientNeed: PHARM,
    difficulty: 'hard',
    isNextGen: true,

    questionText: `PTSD Medication Safety — Findings Requiring Follow-Up

A nurse reviews the medication history and coping behaviors of a client receiving treatment for PTSD.

The client has persistent nightmares, insomnia, and a previous diagnosis of alcohol use disorder.

Which findings require additional nursing assessment or teaching?

Select all that apply.`,

    options: [
      'A. The client practices grounding exercises before bedtime.',
      'B. The client reports dizziness when standing after taking prescribed prazosin.',
      'C. The client attends scheduled trauma-focused psychotherapy.',
      'D. The client drinks alcohol every evening to fall asleep.',
      'E. The client plans to discontinue paroxetine abruptly because nightmares have improved.',
      'F. The client requests alprazolam for routine anxiety management because it previously produced rapid relief.'
    ],

    correctAnswer: ['B', 'D', 'E', 'F'],

    rationale: `MAJOR CONCEPT
PTSD medication management requires monitoring for adverse effects, substance misuse, medication discontinuation risks, and potentially inappropriate sedative use.

CORRECT OPTIONS
\u2022 B — Prazosin may produce orthostatic hypotension, dizziness, and syncope. The nurse should assess postural blood pressure, fall risk, and medication tolerance.
\u2022 D — Alcohol may initially cause sedation but can disrupt sleep, worsen PTSD symptoms, and increase the risk of dependence and other complications.
\u2022 E — Abrupt discontinuation of paroxetine may cause antidepressant discontinuation symptoms, including dizziness, nausea, anxiety, and sensory disturbances. Medication changes require prescriber guidance.
\u2022 F — Benzodiazepines are generally not recommended for routine PTSD treatment. The client's alcohol use disorder increases concern about dependence, sedation, and potentially dangerous interactions.

INCORRECT OPTIONS
\u2022 A — Grounding techniques are appropriate coping strategies that may help manage distress and support present-moment awareness.
\u2022 C — Participation in trauma-focused psychotherapy is an evidence-based treatment approach and does not independently indicate a safety concern.

CLOSEST DISTRACTOR
A — Grounding exercises before bedtime. Although some clients require individualized coping techniques, grounding is generally therapeutic rather than a warning sign.

NURSING EXAM KEYS REASONING
Evaluate the combined effects of medications, alcohol use, and client behaviors. A prescribed medication can still produce clinically significant adverse effects. Pearls: paroxetine has one of the highest discontinuation-syndrome rates among SSRIs; prazosin is given at bedtime for trauma nightmares — first-dose orthostatic hypotension is the classic teaching point; benzodiazepines plus alcohol use disorder is a dangerous combination (cross-tolerance, respiratory depression).`
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 20 — STANDALONE MC — Acute Flashback Management
  // ══════════════════════════════════════════════════════════════
  {
    type: 'multiple-choice',
    programType: 'NCLEX-RN',
    category: MH,
    clientNeed: PSI,
    difficulty: 'hard',
    isNextGen: true,

    questionText: `Acute Flashback — Immediate Nursing Action

A hospitalized client with PTSD suddenly crouches behind a chair, covers the head, and shouts:

"They are shooting at us! Everyone needs to get down!"

The client is breathing rapidly, trembling, and appears terrified.

Which action should the nurse take first?`,

    options: [
      'A. Ask the client to describe the traumatic event to identify the source of the flashback.',
      'B. Approach slowly, maintain a safe distance, and use brief, calm statements to orient the client to the present.',
      'C. Place a hand firmly on the client\'s shoulder to interrupt the traumatic memory.',
      'D. Explain that there is no actual danger and that the client\'s behavior is irrational.'
    ],

    correctAnswer: 'B',

    rationale: `MAJOR CONCEPT
During an acute PTSD flashback, nursing priorities include safety, reduced stimulation, calm communication, and grounding.

CORRECT OPTION
\u2022 B — The client is experiencing an episode consistent with traumatic re-experiencing. Approaching slowly and maintaining personal space reduce the likelihood of worsening fear or triggering a defensive response. Calm, brief statements can help the client reconnect with the current environment. The nurse should ensure environmental safety, assess immediate risks, and avoid unnecessary physical contact.

INCORRECT OPTIONS
\u2022 A — Asking for detailed trauma descriptions during an acute flashback may intensify distress. Trauma exploration should occur after stabilization within an appropriate therapeutic setting.
\u2022 C — Unexpected physical contact may be interpreted as threatening, especially when the client is reliving violence. Touch should not be used without considering safety and consent.
\u2022 D — Calling the client's behavior irrational is judgmental and nontherapeutic. It may increase shame, agitation, and mistrust.

CLOSEST DISTRACTOR
C — Touching the client's shoulder. Physical reassurance may seem comforting, but unexpected contact during a flashback can increase fear or provoke a defensive reaction.

NURSING EXAM KEYS REASONING
During acute traumatic re-experiencing: prioritize safety, maintain personal space, use calm simple communication, promote orientation to the present, and avoid confrontation and forced trauma disclosure. Never touch a flashback client without warning — the body may interpret contact as part of the trauma.`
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
    const num = i + 11; // Batch 2 starts at Q11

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
      console.log(`Q${num} [DRY]: ${q.type} | ${q.category} | ${q.clientNeed} | correct: ${JSON.stringify(q.correctAnswer).slice(0, 60)}`);
      continue;
    }

    const saved = await Question.create(payload);
    console.log(`Q${num}: INSERTED ${saved._id} (${q.type})`);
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
