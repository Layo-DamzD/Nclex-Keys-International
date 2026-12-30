/**
 * Insert RN Mental Health Master Question Bank — BATCH 3 (Questions 21–30)
 *
 * Nursing Exam Keys platform — Mental Health batch: personality disorders, coping,
 * therapeutic communication, prazosin safety, dissociation.
 * Types: 6 multiple-choice, 1 SATA, 2 matrix, 1 bow-tie (case-study), 1 highlight.
 *
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_MH_Master_Batch3.js          # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_MH_Master_Batch3.js --apply   # insert
 */

const mongoose = require('mongoose');
const Question = require('../server/models/Question');
const User = require('../server/models/user');

const MONGO_URI = 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys?retryWrites=true&w=majority';
const SUPERADMIN_EMAIL = 'oluwalayomi2011@gmail.com';
const APPLY = process.argv.includes('--apply');

const MH = 'Mental Health';
const PHARM_CAT = 'Pharmacology';
const PSI = 'Psychosocial Integrity';
const SIC = 'Safety and Infection Control';
const PHARM = 'Pharmacological and Parenteral Therapies';

const questions = [

  // ══════════════════════════════════════════════════════════════
  // QUESTION 21 — STANDALONE MC — PTSD and Substance Use
  // ══════════════════════════════════════════════════════════════
  {
    type: 'multiple-choice',
    programType: 'NCLEX-RN',
    category: MH,
    clientNeed: PSI,
    difficulty: 'hard',
    isNextGen: true,

    questionText: `PTSD and Alcohol Use — Interpreting Coping Behavior

A client receiving treatment for posttraumatic stress disorder reports increasing difficulty leaving home after surviving a violent assault.

During the assessment, the client states:

"I know drinking is not good for me, but two glasses of alcohol calm my nerves enough to get on the bus. Without alcohol, I cannot face being around strangers."

Which interpretation best explains the client's behavior?`,

    options: [
      'A. Alcohol consumption demonstrates improvement because the client can now tolerate previously avoided situations.',
      'B. The client\'s alcohol consumption indicates that bipolar disorder has developed alongside PTSD.',
      'C. Alcohol provides an appropriate short-term treatment for trauma-related anxiety until psychotherapy becomes effective.',
      'D. The client is using alcohol as a maladaptive coping mechanism that may reinforce psychological dependence and interfere with recovery.'
    ],

    correctAnswer: 'D',

    rationale: `MAJOR CONCEPT
Substance use may temporarily reduce perceived anxiety while worsening long-term psychological functioning and increasing the risk of substance use disorder.

CORRECT OPTION
\u2022 D — The client is relying on alcohol to tolerate trauma-associated anxiety. Although alcohol may temporarily produce sedation and reduce subjective distress, repeated use for emotional relief can reinforce dependence on alcohol as a coping strategy. Alcohol can also disrupt sleep, worsen mood symptoms, impair judgment, and interfere with engagement in evidence-based PTSD treatment. The nurse should assess the quantity and frequency of alcohol consumption, possible dependence, withdrawal risk, and alternative coping strategies.

INCORRECT OPTIONS
\u2022 A — Improved functioning should involve developing safe, sustainable coping strategies. Being able to leave home only after consuming alcohol does not demonstrate effective recovery.
\u2022 B — Alcohol consumption alone does not establish bipolar disorder. There is no evidence of mania or hypomania.
\u2022 C — Alcohol is not a recommended treatment for PTSD-related anxiety. Its temporary calming effect does not outweigh the risks of dependence, impaired functioning, and worsening symptoms.

CLOSEST DISTRACTOR
A — Alcohol allows the client to leave home. The client appears more functional, but the improvement depends on a potentially harmful substance.

NURSING EXAM KEYS REASONING
Do not confuse temporary symptom relief with therapeutic improvement. Evaluate whether the coping mechanism improves long-term safety, independence, and functioning. Self-medication with alcohol is one of the most common comorbidities in PTSD — screen every PTSD client for substance use (CAGE audit) without judgment.`
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 22 — STANDALONE MC — Trauma-Related Guilt
  // ══════════════════════════════════════════════════════════════
  {
    type: 'multiple-choice',
    programType: 'NCLEX-RN',
    category: MH,
    clientNeed: PSI,
    difficulty: 'hard',
    isNextGen: true,

    questionText: `Survivor Guilt — Therapeutic Communication

A client receiving treatment for PTSD survived a motor vehicle collision in which a close friend died.

During a counseling session, the client states:

"If I had insisted that we leave earlier, my friend would still be alive. I keep thinking that I caused everything."

Which response by the nurse is most therapeutic?`,

    options: [
      'A. "You should concentrate on the fact that you survived rather than continue thinking about the accident."',
      'B. "It sounds as though you feel responsible. Can we explore what was within your control and what may have been outside your control?"',
      'C. "You must understand that accidents happen, and blaming yourself will not change the outcome."',
      'D. "Many survivors experience guilt, but these feelings usually disappear once they stop discussing the traumatic event."'
    ],

    correctAnswer: 'B',

    rationale: `MAJOR CONCEPT
Trauma-related guilt may involve distorted beliefs about personal responsibility, and therapeutic communication should acknowledge feelings before encouraging examination of those beliefs.

CORRECT OPTION
\u2022 B — The nurse first acknowledges the client's perceived responsibility without immediately agreeing or disagreeing. The response then encourages exploration of the client's interpretation of the event. This approach supports cognitive restructuring, which helps clients identify beliefs that may be inaccurate, exaggerated, or excessively self-critical. It also preserves the therapeutic relationship by allowing the client to examine the experience rather than accepting an imposed conclusion.

INCORRECT OPTIONS
\u2022 A — Redirecting the client toward gratitude minimizes the client's grief and guilt. It discourages exploration of distressing thoughts.
\u2022 C — Although intended as reassurance, this response tells the client how to think and may make the client feel misunderstood.
\u2022 D — Avoiding discussion of trauma does not necessarily resolve trauma-related guilt. Persistent avoidance may maintain PTSD symptoms.

CLOSEST DISTRACTOR
C — Explaining that accidents happen. The statement may appear reassuring, but it does not help the client explore the underlying belief about responsibility.

NURSING EXAM KEYS REASONING
Acknowledge feelings before examining beliefs. Avoid dismissive reassurance, judgment, and instructions to forget traumatic experiences. The NCLEX pattern for therapeutic communication: reflect the feeling first ("It sounds as though..."), then invite exploration — never correct, minimize, or instruct the client to stop feeling.`
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 23 — SATA — PTSD Discharge Planning
  // ══════════════════════════════════════════════════════════════
  {
    type: 'sata',
    programType: 'NCLEX-RN',
    category: MH,
    clientNeed: PSI,
    difficulty: 'hard',
    isNextGen: true,

    questionText: `PTSD — Discharge Planning Interventions

A nurse is preparing discharge instructions for a client who has been hospitalized for worsening PTSD symptoms.

The client has experienced recurrent panic episodes, avoidance of public transportation, nightmares, and difficulty maintaining social relationships.

Which interventions should the nurse include in the discharge plan?

Select all that apply.`,

    options: [
      'A. Advise the client to avoid all situations associated with anxiety indefinitely.',
      'B. Arrange continued trauma-focused psychotherapy after discharge.',
      'C. Encourage the client to discontinue antidepressant therapy once sleep improves.',
      'D. Develop an individualized safety plan that identifies warning signs and appropriate crisis resources.',
      'E. Teach the client to recognize trauma-related triggers and practice grounding techniques.',
      'F. Assess available social support and identify barriers that may prevent attendance at follow-up appointments.'
    ],

    correctAnswer: ['B', 'D', 'E', 'F'],

    rationale: `MAJOR CONCEPT
Effective PTSD discharge planning integrates continuity of treatment, individualized coping strategies, safety planning, and practical support.

CORRECT OPTIONS
\u2022 B — Continued trauma-focused psychotherapy helps clients process traumatic experiences, modify maladaptive beliefs, and reduce avoidance behaviors. Maintaining treatment after discharge supports recovery.
\u2022 D — A personalized safety plan helps the client recognize escalating distress and identify appropriate coping steps, supportive contacts, and crisis resources. It is especially important when suicide risk is present.
\u2022 E — Recognizing triggers allows clients to identify situations that increase distress. Grounding techniques can help restore present-moment awareness during flashbacks, dissociation, or overwhelming anxiety.
\u2022 F — Social support and access to treatment influence recovery. Transportation difficulties, financial limitations, and limited family support may interfere with attendance and treatment adherence.

INCORRECT OPTIONS
\u2022 A — Permanent avoidance may reinforce PTSD symptoms and restrict daily functioning. When clinically appropriate, gradual exposure to trauma reminders should occur within an individualized therapeutic plan.
\u2022 C — Antidepressants should not be stopped simply because one symptom improves. Abrupt discontinuation may cause withdrawal-like symptoms or recurrence of psychiatric symptoms. Medication changes require prescriber guidance.

CLOSEST DISTRACTOR
A — Avoiding anxiety-provoking situations. Avoidance may temporarily reduce distress, but indefinite avoidance can maintain PTSD-related impairment.

NURSING EXAM KEYS REASONING
A safe discharge plan must address what the client will do when symptoms recur, how treatment will continue, and what support is available. A suicide safety plan is not optional for psychiatric discharges — it is a standard of care.`
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 24 — STANDALONE MC — Prazosin Orthostatic Hypotension
  // ══════════════════════════════════════════════════════════════
  {
    type: 'multiple-choice',
    programType: 'NCLEX-RN',
    category: PHARM_CAT,
    clientNeed: PHARM,
    difficulty: 'hard',
    isNextGen: true,

    questionText: `Prazosin — Orthostatic Hypotension

A client with PTSD recently began taking prazosin for trauma-related nightmares.

The nurse reviews the following findings.

At 0600:
Blood pressure while lying: 126/78 mm Hg
Heart rate: 82/min
The client denies dizziness.

At 0700:
Blood pressure immediately after standing: 94/60 mm Hg
Heart rate: 112/min
The client reports blurred vision, dizziness, and feeling faint.

Which nursing action is most appropriate?`,

    options: [
      'A. Assist the client into a safe seated or lying position, implement fall precautions, reassess vital signs, and notify the prescribing clinician.',
      'B. Encourage the client to walk slowly around the unit to improve circulation and reduce dizziness.',
      'C. Administer the next scheduled prazosin dose early to help the client adjust to the medication.',
      'D. Explain that the symptoms are expected during treatment and require no additional assessment.'
    ],

    correctAnswer: 'A',

    rationale: `MAJOR CONCEPT
Prazosin blocks alpha-1 adrenergic receptors and may cause orthostatic hypotension, particularly during initiation or dose increases.

CORRECT OPTION
\u2022 A — The client demonstrates a significant postural blood pressure decrease associated with symptoms of cerebral hypoperfusion. The systolic blood pressure decreases by 32 mm Hg, and the diastolic pressure decreases by 18 mm Hg. A systolic decrease of at least 20 mm Hg or a diastolic decrease of at least 10 mm Hg within 3 minutes of standing supports orthostatic hypotension. The immediate priority is preventing a fall or syncopal injury. The nurse should assist the client to a safe position, reassess blood pressure and symptoms, implement fall precautions, and notify the prescriber for medication review.

INCORRECT OPTIONS
\u2022 B — Walking while dizzy increases the risk of falls and syncope. Activity should not be encouraged until the client is stable.
\u2022 C — Administering additional prazosin may worsen hypotension because of further peripheral vasodilation.
\u2022 D — Although dizziness is a recognized adverse effect, symptomatic hypotension is clinically significant and must not be dismissed.

CLOSEST DISTRACTOR
D — Explaining that dizziness is expected. An adverse effect may be predictable without being safe to ignore.

NURSING EXAM KEYS REASONING
Medication adverse effect plus symptomatic vital-sign deterioration requires assessment and protective intervention. Remember the orthostatic definition: drop of \u226520 systolic OR \u226510 diastolic within 3 minutes of standing. Compensatory tachycardia (82 \u2192 112) confirms true volume/pressure instability. First-line response to symptomatic orthostasis is always: lower the client, safety, reassess, notify.`
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 25 — MATRIX — PTSD Coping Evaluation
  // ══════════════════════════════════════════════════════════════
  {
    type: 'matrix',
    programType: 'NCLEX-RN',
    category: MH,
    clientNeed: PSI,
    difficulty: 'hard',
    isNextGen: true,

    questionText: `PTSD — Evaluating Coping Strategies

A nurse evaluates the progress of a client receiving outpatient treatment for PTSD.

For each client statement, determine whether it demonstrates effective or ineffective coping.`,

    correctAnswer: [],
    options: [],

    matrixColumns: [
      'Effective coping',
      'Ineffective coping'
    ],

    matrixRows: [
      { rowText: '"When I begin feeling detached from my surroundings, I name five objects I can see and concentrate on my breathing."', correctColumns: [0] },
      { rowText: '"I have stopped attending work because avoiding everything stressful is the only way to prevent another episode."', correctColumns: [1] },
      { rowText: '"I record the frequency of my nightmares and discuss the patterns with my therapist."', correctColumns: [0] },
      { rowText: '"When my anxiety becomes intense, I take an additional dose of my prescribed medication without contacting my provider."', correctColumns: [1] },
      { rowText: '"I have gradually resumed meeting supportive friends in environments where I feel comfortable."', correctColumns: [0] },
      { rowText: '"I drink alcohol before bedtime because it prevents me from thinking about the traumatic event."', correctColumns: [1] }
    ],

    rationale: `MAJOR CONCEPT
Effective PTSD coping promotes safety, emotional regulation, treatment participation, and improved functioning.

CORRECT OPTIONS
\u2022 Grounding and controlled breathing (5 objects + breathing) — manages dissociative symptoms and emotional distress while supporting present-moment awareness without introducing additional health risks. EFFECTIVE.
\u2022 Recording nightmare frequency and discussing patterns with the therapist — monitoring symptoms supports collaborative treatment planning and active participation in care. EFFECTIVE.
\u2022 Gradually resuming contact with supportive friends — demonstrates improved social functioning and willingness to engage in meaningful activities. EFFECTIVE.

INCORRECT OPTIONS
\u2022 Stopped attending work to avoid all stress — persistent avoidance restricts occupational functioning and may reinforce trauma-related fear. Complete withdrawal is not a sustainable recovery strategy. INEFFECTIVE.
\u2022 Taking an additional medication dose without contacting the provider — self-adjusting prescribed doses creates risks of adverse effects, toxicity, and unsafe medication use. INEFFECTIVE.
\u2022 Drinking alcohol to prevent thinking about the trauma — alcohol use to suppress traumatic memories may worsen sleep disturbances, impair emotional regulation, and increase the risk of substance use disorder. INEFFECTIVE.

CLOSEST DISTRACTOR
Avoiding all stressful situations. Avoidance may provide immediate relief, but long-term recovery requires improved coping and functioning rather than progressive restriction of daily activities.

NURSING EXAM KEYS REASONING
Evaluate coping according to safety, independence, symptom management, and daily functioning. The pattern: grounding, symptom tracking, therapy participation, and gradual re-engagement are always effective; avoidance, self-directed medication changes, and substance use are always ineffective.`
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 26 — NGN BOW-TIE — PTSD Dissociative Episode
  // ══════════════════════════════════════════════════════════════
  {
    type: 'case-study',
    caseStudyType: 'bowtie',
    programType: 'NCLEX-RN',
    category: MH,
    clientNeed: PSI,
    difficulty: 'hard',
    isNextGen: true,

    scenario: `PTSD — Dissociative Episode on an Inpatient Unit

A 35-year-old client with PTSD is hospitalized following worsening trauma-related symptoms.

At 1800:
The client is alert, oriented, and communicating appropriately.

At 1830:
A loud noise occurs outside the room.

The client becomes frightened, begins trembling, and states:
"Everything feels unreal. I feel like I am back at the accident."

The client remains responsive when the nurse speaks.`,

    questionText: 'PTSD — Dissociative Episode: Complete the bow-tie by selecting: 1 most likely condition, 2 appropriate nursing actions, 2 parameters to monitor',

    options: [],

    questions: [
      {
        type: 'bowtie',
        questionText: 'PTSD — Dissociative Episode: Complete the bow-tie by selecting: 1 most likely condition, 2 appropriate nursing actions, 2 parameters to monitor',

        bowtieCondition: [
          'Acute manic episode',
          'Alcohol withdrawal delirium',
          'Trauma-related dissociative episode',
          'Neuroleptic malignant syndrome'
        ],

        bowtieActions: [
          'Ask the client to recount the traumatic event immediately.',
          'Use calm grounding statements to help the client reconnect with the present environment.',
          'Leave the client alone until the episode ends.',
          'Reduce environmental stimulation and remain available to provide reassurance and support.',
          "Challenge the client's experience by explaining that the perceived danger is imaginary."
        ],

        bowtieParameters: [
          'Serum cholesterol concentration',
          'Orientation and level of awareness',
          'Hair growth pattern',
          'Ability to maintain safety and respond to grounding',
          'Long-term bone mineral density'
        ],

        correctAnswer: {
          condition: 2,
          actions: [1, 3],
          parameters: [1, 3]
        },

        options: [],
        difficulty: 'hard',
        clientNeed: PSI,
        category: MH,

        rationale: `MAJOR CONCEPT
Trauma-related dissociation may involve derealization, depersonalization, or altered awareness triggered by trauma reminders.

CORRECT OPTIONS
\u2022 Condition: Trauma-related dissociative episode — the client experiences a sudden sensation that the environment is unreal and that the traumatic incident is recurring. The episode follows a recognizable trauma reminder (loud noise), supporting a dissociative or re-experiencing response.
\u2022 Action: Use calm grounding statements to help the client reconnect with the present environment.
\u2022 Action: Reduce environmental stimulation and remain available to provide reassurance and support.
\u2022 Parameter: Orientation and level of awareness — helps determine the severity and progression of the episode.
\u2022 Parameter: Ability to maintain safety and respond to grounding — the nurse must evaluate whether the client remains safe and responsive to interventions.

INCORRECT OPTIONS
\u2022 Condition: Acute manic episode — mania generally involves elevated or irritable mood, increased energy, decreased need for sleep, and other characteristic behavioral changes.
\u2022 Condition: Alcohol withdrawal delirium — involves a withdrawal history, autonomic hyperactivity, and disturbance of attention and awareness.
\u2022 Condition: Neuroleptic malignant syndrome — typically involves severe rigidity, hyperthermia, autonomic instability, and exposure to dopamine-blocking medication.
\u2022 Action: Ask the client to recount the traumatic event immediately — immediate forced trauma disclosure may intensify distress.
\u2022 Action: Leave the client alone until the episode ends — leaving the client unsupported may increase fear and compromise safety.
\u2022 Action: Challenge the client's experience by explaining that the perceived danger is imaginary — confrontational statements can undermine trust and increase agitation.
\u2022 Parameters: Serum cholesterol, hair growth pattern, bone mineral density — do not address the client's immediate psychological state or safety.

CLOSEST DISTRACTOR
Alcohol withdrawal delirium — both conditions can involve fear and altered perception, but the trauma trigger and retained responsiveness support a trauma-related episode.

NURSING EXAM KEYS REASONING
Identify the triggering event, altered perception, level of awareness, and immediate safety needs. "Everything feels unreal" is derealization; "I feel like I am back at the accident" is a flashback-type re-experiencing. Grounding + reduced stimulation is the universal intervention pair for dissociation. The client staying responsive to the nurse is the key safety cue.`
      }
    ],

    rationale: `MAJOR CONCEPT
Trauma-related dissociation may involve derealization, depersonalization, or altered awareness triggered by trauma reminders.

CORRECT OPTIONS
\u2022 Condition: Trauma-related dissociative episode — the client experiences a sudden sensation that the environment is unreal and that the traumatic incident is recurring. The episode follows a recognizable trauma reminder (loud noise), supporting a dissociative or re-experiencing response.
\u2022 Action: Use calm grounding statements to help the client reconnect with the present environment.
\u2022 Action: Reduce environmental stimulation and remain available to provide reassurance and support.
\u2022 Parameter: Orientation and level of awareness — helps determine the severity and progression of the episode.
\u2022 Parameter: Ability to maintain safety and respond to grounding — the nurse must evaluate whether the client remains safe and responsive to interventions.

INCORRECT OPTIONS
\u2022 Condition: Acute manic episode — mania generally involves elevated or irritable mood, increased energy, decreased need for sleep, and other characteristic behavioral changes.
\u2022 Condition: Alcohol withdrawal delirium — involves a withdrawal history, autonomic hyperactivity, and disturbance of attention and awareness.
\u2022 Condition: Neuroleptic malignant syndrome — typically involves severe rigidity, hyperthermia, autonomic instability, and exposure to dopamine-blocking medication.
\u2022 Action: Ask the client to recount the traumatic event immediately — immediate forced trauma disclosure may intensify distress.
\u2022 Action: Leave the client alone until the episode ends — leaving the client unsupported may increase fear and compromise safety.
\u2022 Action: Challenge the client's experience by explaining that the perceived danger is imaginary — confrontational statements can undermine trust and increase agitation.
\u2022 Parameters: Serum cholesterol, hair growth pattern, bone mineral density — do not address the client's immediate psychological state or safety.

CLOSEST DISTRACTOR
Alcohol withdrawal delirium — both conditions can involve fear and altered perception, but the trauma trigger and retained responsiveness support a trauma-related episode.

NURSING EXAM KEYS REASONING
Identify the triggering event, altered perception, level of awareness, and immediate safety needs. "Everything feels unreal" is derealization; "I feel like I am back at the accident" is a flashback-type re-experiencing. Grounding + reduced stimulation is the universal intervention pair for dissociation. The client staying responsive to the nurse is the key safety cue.`
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 27 — STANDALONE MC — Suicide Risk With Firearm
  // ══════════════════════════════════════════════════════════════
  {
    type: 'multiple-choice',
    programType: 'NCLEX-RN',
    category: MH,
    clientNeed: SIC,
    difficulty: 'hard',
    isNextGen: true,

    questionText: `Venlafaxine Therapy — Immediate Follow-Up Finding

A client receiving venlafaxine and weekly psychotherapy for PTSD reports worsening insomnia and anxiety.

Which additional assessment finding requires the most immediate nursing follow-up?`,

    options: [
      'A. The client reports mild nausea shortly after taking the morning medication.',
      'B. The client avoids television programs depicting physical violence.',
      'C. The client feels emotionally distressed for several hours following psychotherapy.',
      'D. The client states, "I recently obtained a firearm because I cannot keep living with these memories."'
    ],

    correctAnswer: 'D',

    rationale: `MAJOR CONCEPT
Access to a lethal means combined with statements suggesting hopelessness or suicidal intent represents an urgent safety concern.

CORRECT OPTION
\u2022 D — The client describes severe psychological distress and recent acquisition of a potentially lethal means. The statement raises concern for suicidal ideation and possible preparation. The nurse must immediately assess suicidal thoughts, intent, plan, access to the firearm, and immediate safety. Urgent protective interventions should be initiated according to the assessment and institutional protocol.

INCORRECT OPTIONS
\u2022 A — Mild nausea may occur with venlafaxine and warrants monitoring, but it is not the highest-priority finding.
\u2022 B — Avoidance of trauma-related reminders is a recognized PTSD symptom. It requires therapeutic attention but does not independently establish immediate danger.
\u2022 C — Emotional distress may occur during trauma-focused psychotherapy. The nurse should assess coping and symptom severity, but possible suicide risk takes priority.

CLOSEST DISTRACTOR
C — Increased distress following psychotherapy. This may indicate difficulty tolerating treatment, but the acquisition of a lethal means accompanied by a concerning statement requires more urgent intervention.

NURSING EXAM KEYS REASONING
Suicide-risk assessment takes priority over expected psychiatric symptoms and nonurgent medication adverse effects. Access to a firearm multiplies suicide lethality more than any other single factor — "recently obtained" signals active preparation, which escalates the risk level from ideation to potential plan.`
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 28 — HIGHLIGHT — Borderline Personality Disorder
  // ══════════════════════════════════════════════════════════════
  {
    type: 'highlight',
    programType: 'NCLEX-RN',
    category: MH,
    clientNeed: PSI,
    difficulty: 'hard',
    isNextGen: true,

    questionText: `Borderline Personality Disorder — Recognizing Characteristic Findings

A 24-year-old client is admitted to an inpatient psychiatric unit.

NURSES' NOTES

At 1500:
The client is admitted after deliberately cutting the forearm, requiring sutures, and reporting suicidal thoughts with a plan to overdose.
The client reports frequent interpersonal conflict at work associated with difficulty controlling emotional reactions.
The client is dressed flamboyantly and speaks rapidly.
During the interview, the client begins crying after discussing a missed telephone call from the therapist.
The client states: "She did not answer because she is going to abandon me like everyone else. I hate her now."
The client reports spending several hours organizing personal belongings until everything appears perfect.
The client also states that romantic relationships are currently unimportant.

Highlight the 4 findings most consistent with borderline personality disorder.`,

    correctAnswer: 'deliberately cutting the forearm|suicidal thoughts with a plan to overdose|difficulty controlling emotional reactions|going to abandon me like everyone else',

    options: [],

    rationale: `MAJOR CONCEPT
Borderline personality disorder is characterized by instability in emotions, interpersonal relationships, self-image, and behavior, often accompanied by impulsivity and self-injury.

CORRECT OPTIONS
\u2022 Deliberate self-injury (deliberately cutting the forearm) — self-injury may occur in borderline personality disorder and requires careful assessment regardless of the client's stated intention.
\u2022 Suicidal ideation with a plan (suicidal thoughts with a plan to overdose) — suicidal thoughts and behavior are important clinical concerns in borderline personality disorder. A disclosed overdose plan requires immediate safety assessment.
\u2022 Emotional instability affecting interpersonal functioning (difficulty controlling emotional reactions) — difficulty regulating emotions can contribute to intense reactions, interpersonal conflict, and impaired occupational functioning.
\u2022 Intense fear of abandonment with rapidly shifting feelings (going to abandon me like everyone else. I hate her now) — fear of abandonment and rapid changes between idealization and devaluation are characteristic interpersonal patterns.

INCORRECT OPTIONS
\u2022 Flamboyant dressing and rapid speech — attention-seeking presentation is more characteristic of histrionic personality traits.
\u2022 Spending hours organizing belongings until everything appears perfect — excessive perfectionism and rigid organization are more suggestive of obsessive-compulsive personality traits.
\u2022 Romantic relationships are currently unimportant — lack of interest in relationships alone is not sufficient to identify borderline personality disorder.

CLOSEST DISTRACTOR
Flamboyant appearance and rapid speech. These behaviors may coexist with borderline personality disorder but are less diagnostically specific than abandonment fears, self-harm, and emotional instability.

NURSING EXAM KEYS REASONING
Cluster the findings involving self-injury, emotional regulation, and unstable relationships. Do not identify a personality disorder from appearance alone. The BPD tetrad to memorize: self-harm, suicidality, emotional dysregulation, abandonment fear with splitting (idealization \u2194 devaluation: "I hate her now" seconds after crying over the missed call).`
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 29 — STANDALONE MC — Histrionic Personality Disorder
  // ══════════════════════════════════════════════════════════════
  {
    type: 'multiple-choice',
    programType: 'NCLEX-RN',
    category: MH,
    clientNeed: PSI,
    difficulty: 'hard',
    isNextGen: true,

    questionText: `Personality Disorders — Recognizing Histrionic Patterns

The nurse assesses four clients with longstanding interpersonal difficulties.

Which client demonstrates behavior most consistent with histrionic personality disorder?`,

    options: [
      'A. A client insists that personal belongings must be arranged in a precise order and becomes distressed when staff change the arrangement.',
      'B. A client dramatically announces during a group meal that a psychiatrist met earlier that morning is "the most wonderful person alive" and "already my closest friend."',
      'C. A client repeatedly questions staff motives, searches the room for surveillance devices, and refuses to disclose personal information.',
      'D. A client frequently describes personal achievements, expects special treatment, and dismisses others as intellectually inferior.'
    ],

    correctAnswer: 'B',

    rationale: `MAJOR CONCEPT
Histrionic personality disorder involves excessive emotional expression and attention-seeking behavior.

CORRECT OPTION
\u2022 B — The client demonstrates dramatic public behavior intended to attract attention. The client also describes a newly established professional relationship as unusually close and emotionally significant. Individuals with histrionic personality disorder may overestimate the intimacy of relationships and demonstrate exaggerated emotional expression.

INCORRECT OPTIONS
\u2022 A — Rigid perfectionism, excessive orderliness, and inflexibility are associated with obsessive-compulsive personality disorder.
\u2022 C — Persistent distrust, suspiciousness, and interpretation of others' actions as threatening are characteristic of paranoid personality disorder.
\u2022 D — Grandiosity, entitlement, and devaluation of others are associated with narcissistic personality disorder.

CLOSEST DISTRACTOR
D — Narcissistic personality disorder. Both disorders may involve attention-seeking behavior. However, histrionic personality disorder emphasizes dramatic emotional expression and perceived relationship intimacy, whereas narcissistic personality disorder emphasizes grandiosity, admiration, and entitlement.

NURSING EXAM KEYS REASONING
Differentiate personality disorders by their dominant interpersonal patterns rather than isolated behaviors. Quick cluster map: dramatic/emotional cluster (B) = histrionic — "life of the party" who calls a stranger their best friend; grandiose/entitled = narcissistic; rigid/perfectionistic = obsessive-compulsive; suspicious/distrustful = paranoid.`
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 30 — MATRIX — Cluster A Personality Disorders
  // ══════════════════════════════════════════════════════════════
  {
    type: 'matrix',
    programType: 'NCLEX-RN',
    category: MH,
    clientNeed: PSI,
    difficulty: 'hard',
    isNextGen: true,

    questionText: `Cluster A Personality Disorders — Matching Findings

The nurse evaluates clients with longstanding personality characteristics.

For each finding, identify the personality disorder most strongly associated with the behavior.

Some findings may be associated with more than one disorder.`,

    correctAnswer: [],
    options: [],

    matrixColumns: [
      'Schizoid personality disorder',
      'Paranoid personality disorder',
      'Schizotypal personality disorder'
    ],

    matrixRows: [
      { rowText: 'The client has no close friends and generally prefers being alone', correctColumns: [0, 2] },
      { rowText: 'The client displays restricted emotional expression and appears indifferent to praise or criticism', correctColumns: [0] },
      { rowText: 'The client refuses to provide an address, stating, "I do not trust anyone here with that information"', correctColumns: [1] },
      { rowText: 'The client reports little interest in dating or developing intimate relationships', correctColumns: [0] },
      { rowText: 'The client appears socially anxious, behaves awkwardly, and avoids eye contact', correctColumns: [2] },
      { rowText: 'The client states, "I found a coin facing downward, so I know something terrible will happen on my way home"', correctColumns: [2] },
      { rowText: 'The client interprets an incorrect store discount as deliberate evidence that employees are trying to cheat and humiliate the client', correctColumns: [1] }
    ],

    rationale: `MAJOR CONCEPT
Cluster A personality disorders involve unusual or eccentric interpersonal and cognitive patterns.

CORRECT OPTIONS
\u2022 No close friends, prefers being alone — schizoid AND schizotypal personality disorders may both involve limited close relationships. Schizoid emphasizes detachment, while schizotypal may involve social discomfort and unusual beliefs. (Schizoid + Schizotypal)
\u2022 Restricted emotional expression, indifferent to praise or criticism — characteristic of schizoid personality disorder. (Schizoid)
\u2022 Refuses to provide an address because of distrust — persistent distrust and reluctance to disclose information because of suspected harmful intentions support paranoid personality disorder. (Paranoid)
\u2022 Little interest in dating or intimate relationships — limited desire for intimacy is characteristic of schizoid personality disorder. (Schizoid)
\u2022 Socially anxious, awkward, avoids eye contact — social discomfort and unusual interpersonal behavior support schizotypal personality disorder. Avoiding eye contact alone is nonspecific and should be interpreted within the broader presentation. (Schizotypal)
\u2022 Coin facing downward predicts something terrible — assigning unusual predictive meaning to an ordinary event represents magical thinking, a characteristic feature of schizotypal personality disorder. (Schizotypal)
\u2022 Incorrect discount interpreted as deliberate cheating and humiliation — interpreting a routine error as deliberate mistreatment supports suspiciousness associated with paranoid personality disorder. (Paranoid)

CLOSEST DISTRACTOR
Schizoid versus schizotypal personality disorder. Both may involve social isolation. Schizoid primarily involves detachment and limited interest in relationships. Schizotypal involves interpersonal difficulties accompanied by unusual beliefs, perceptions, or eccentric behavior.

NURSING EXAM KEYS REASONING
Schizoid: social detachment and restricted emotional expression — content WITHOUT people. Paranoid: distrust and suspicious interpretation of others' motives. Schizotypal: eccentric behavior, magical thinking, odd beliefs, and social discomfort — "schizoid plus oddness." A personality disorder diagnosis requires a persistent, pervasive pattern rather than one isolated behavior.`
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
    const num = i + 21; // Batch 3 starts at Q21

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
