/**
 * Insert RN Mental Health Master Question Bank — BATCH 1 (Questions 1–10)
 *
 * Nursing Exam Keys platform — Mental Health / Psychosocial Integrity batch.
 * Types: 2 cloze-dropdown, 2 SATA, 2 matrix, 4 multiple-choice.
 *
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_MH_Master_Batch1.js          # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_MH_Master_Batch1.js --apply   # insert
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

const questions = [

  // ══════════════════════════════════════════════════════════════
  // QUESTION 1 — NGN DROPDOWN (cloze-dropdown, 2 blanks) — PTSD Flashback
  // ══════════════════════════════════════════════════════════════
  {
    type: 'cloze-dropdown',
    programType: 'NCLEX-RN',
    category: MH,
    clientNeed: PSI,
    difficulty: 'hard',
    isNextGen: true,
    isDraft: false,
    reviewed: true,

    questionText: `PTSD — Flashback Following Armed Robbery

Nurses' Notes — 1000:

A 31-year-old client attends an outpatient psychiatric clinic after surviving an armed robbery approximately 9 weeks ago.

The client reports recurring nightmares, difficulty sleeping, persistent nervousness, and increased alertness when walking alone.

Yesterday, while approaching a parking garage, the client heard footsteps behind her. She immediately became frightened, began trembling, and experienced vivid sensations that the robbery was occurring again.

The client states, "For a moment, I was back there. I could see the weapon pointed at me."

Complete the sentence by selecting the most appropriate responses.

The client's episode is most consistent with {{blank1}} associated with {{blank2}}.`,

    clozeTemplate: 'The client\u2019s episode is most consistent with {{blank1}} associated with {{blank2}}.',

    clozeBlanks: [
      {
        key: 'blank1',
        options: ['a panic attack', 'hypervigilance', 'a flashback', 'a dissociative identity disturbance'],
        correctAnswer: 'a flashback'
      },
      {
        key: 'blank2',
        options: ['acute stress disorder', 'specific phobia', 'panic disorder', 'posttraumatic stress disorder'],
        correctAnswer: 'posttraumatic stress disorder'
      }
    ],

    correctAnswer: [],
    options: [],

    rationale: `MAJOR CONCEPT
Trauma-related re-experiencing and symptom duration. A flashback is the vivid reliving of a traumatic event, and symptoms persisting beyond one month after trauma distinguish PTSD from acute stress disorder.

CORRECT OPTIONS
\u2022 Blank 1 — A flashback: A flashback is an intrusive experience during which a person feels or acts as though a previous traumatic event is happening again. The client vividly relives the robbery after hearing footsteps, a stimulus associated with the original trauma.
\u2022 Blank 2 — Posttraumatic stress disorder: PTSD is supported by persistence of trauma-related symptoms beyond one month, including nightmares, hyperarousal, and re-experiencing.

INCORRECT OPTIONS
\u2022 Blank 1 — A panic attack: Panic attacks produce sudden intense fear with trembling, palpitations, and shortness of breath. Although the client experiences fear and trembling, the vivid sensation of reliving the robbery makes a flashback more specific.
\u2022 Blank 1 — Hypervigilance: Hypervigilance is excessive alertness to potential threats. The client's persistent nervousness supports hypervigilance, but the acute episode involves re-experiencing the trauma rather than merely watching for danger.
\u2022 Blank 1 — A dissociative identity disturbance: This involves disruption of identity and is not established by the client's experience. A flashback can involve dissociative features without indicating dissociative identity disorder.
\u2022 Blank 2 — Acute stress disorder: Acute stress disorder occurs after trauma with symptoms lasting from 3 days to 1 month. This client's symptoms have persisted for approximately 9 weeks.
\u2022 Blank 2 — Specific phobia: A specific phobia involves excessive fear of a particular object or situation. It does not explain the recurrent trauma-related nightmares and vivid re-experiencing.
\u2022 Blank 2 — Panic disorder: Panic disorder involves recurrent unexpected panic attacks and persistent concern about future attacks. The described episode is directly linked to a traumatic reminder and includes re-experiencing.

CLOSEST DISTRACTOR
Blank 1: A panic attack; Blank 2: Acute stress disorder. Both are plausible because the client has intense fear following trauma. The distinguishing cues are vivid reliving (flashback, not panic) and symptoms lasting longer than one month (PTSD, not ASD).

NURSING EXAM KEYS REASONING
Identify the most specific symptom rather than choosing an answer based only on anxiety. Reliving trauma suggests a flashback. Trauma symptoms persisting beyond one month support PTSD. Duration is the single most reliable discriminator between acute stress disorder and PTSD — 3 days to 1 month is ASD, beyond 1 month is PTSD.`
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 2 — SATA — PTSD Interventions
  // ══════════════════════════════════════════════════════════════
  {
    type: 'sata',
    programType: 'NCLEX-RN',
    category: MH,
    clientNeed: PSI,
    difficulty: 'hard',
    isNextGen: true,
    isDraft: false,
    reviewed: true,

    questionText: `PTSD — Treatment Plan Following Violent Assault

A nurse develops a treatment plan for a client diagnosed with PTSD following a violent assault.

The client experiences intrusive memories, sleep disturbances, social withdrawal, and anxiety when encountering reminders of the assault.

Which interventions should the nurse incorporate into the client's care plan?

Select all that apply.`,

    options: [
      'A. Encourage the client to avoid discussing the traumatic experience indefinitely.',
      'B. Arrange referral for structured trauma-focused cognitive-behavioral therapy.',
      'C. Recommend reducing contact with supportive family members until anxiety resolves.',
      'D. Teach grounding and controlled breathing techniques for managing distress.',
      'E. Administer prescribed sertraline and monitor therapeutic response.',
      'F. Encourage immediate detailed exposure to traumatic memories without assessing readiness.'
    ],

    correctAnswer: ['B', 'D', 'E'],

    rationale: `MAJOR CONCEPT
Evidence-based PTSD treatment combines trauma-focused psychotherapy, appropriate medication, and supportive coping strategies.

CORRECT OPTIONS
\u2022 B — Trauma-focused cognitive-behavioral therapy is an evidence-based intervention for PTSD. It helps clients process traumatic experiences and modify maladaptive thoughts and responses.
\u2022 D — Grounding and breathing exercises help clients manage distress, remain oriented to the present, and reduce physiological arousal.
\u2022 E — Sertraline is an SSRI used in PTSD treatment. The nurse monitors symptom improvement, adverse effects, and possible suicidal ideation.

INCORRECT OPTIONS
\u2022 A — Encouraging permanent avoidance reinforces a central PTSD symptom and may interfere with recovery. The client should be supported in addressing traumatic memories safely through appropriate therapy.
\u2022 C — Routine social isolation is not therapeutic. Supportive relationships may improve coping and reduce emotional withdrawal.
\u2022 F — Unstructured, forced exposure can increase distress and undermine psychological safety. Trauma processing should occur within a structured therapeutic approach with appropriate consent and readiness.

CLOSEST DISTRACTOR
A — Encouraging avoidance of traumatic discussions. This may appear protective because trauma reminders produce distress. However, permanently reinforcing avoidance differs from respecting the client's readiness and boundaries.

NURSING EXAM KEYS REASONING
Choose interventions that promote recovery, autonomy, safety, and healthy coping. Do not confuse avoiding forced disclosure with encouraging permanent avoidance — trauma-focused therapy is structured and consensual, while avoidance as a lifestyle maintains the disorder. SSRIs (sertraline, paroxetine) are first-line pharmacotherapy for PTSD.`
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 3 — STANDALONE MC — Suicide Risk (Hopelessness)
  // ══════════════════════════════════════════════════════════════
  {
    type: 'multiple-choice',
    programType: 'NCLEX-RN',
    category: MH,
    clientNeed: SIC,
    difficulty: 'hard',
    isNextGen: true,
    isDraft: false,
    reviewed: true,

    questionText: `Suicide Risk After Traumatic Bereavement

A 45-year-old client is admitted to a psychiatric unit following persistent emotional difficulties after a motor vehicle collision that resulted in the death of a close family member.

The client reports recurrent nightmares, difficulty concentrating, increased alcohol consumption, and reduced interest in previously enjoyable activities.

During the assessment, the client states, "I cannot imagine anything getting better. There is nothing left for me."

Which finding requires the nurse's most immediate follow-up?`,

    options: [
      'A. Increased alcohol consumption',
      'B. Recurrent nightmares',
      'C. Difficulty concentrating',
      'D. Expressions of hopelessness'
    ],

    correctAnswer: 'D',

    rationale: `MAJOR CONCEPT
Hopelessness is an important warning sign associated with suicide risk and takes priority over other psychiatric findings.

CORRECT OPTION
\u2022 D — Expressions of hopelessness require prompt suicide-risk assessment, particularly when accompanied by traumatic bereavement, guilt, reduced functioning, and substance misuse. The nurse should directly assess suicidal thoughts, intent, plan, access to means, and previous attempts.

INCORRECT OPTIONS
\u2022 A — Increased alcohol consumption is clinically significant because it may impair judgment, worsen psychiatric symptoms, and produce withdrawal risk. However, the client's hopelessness raises a more immediate concern for possible self-harm.
\u2022 B — Recurrent nightmares are common PTSD manifestations. They require treatment but do not independently establish an immediate safety threat.
\u2022 C — Difficulty concentrating may result from hyperarousal, sleep disturbance, or depressive symptoms. It is less urgent than assessing possible suicide risk.

CLOSEST DISTRACTOR
A — Increased alcohol consumption. Alcohol misuse can increase suicide risk and cause serious complications. However, the client's direct expression of hopelessness makes immediate safety assessment particularly important.

NURSING EXAM KEYS REASONING
When psychiatric findings compete for priority, identify cues suggesting possible imminent harm. Hopelessness does not prove suicidal intent, but it requires direct assessment. Asking directly about suicidal thoughts does not plant the idea — it opens the door to safety. The formula: hopelessness plus traumatic loss plus substance use equals assess for suicide now.`
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 4 — NGN MATRIX — Trauma-Informed Nursing Care
  // ══════════════════════════════════════════════════════════════
  {
    type: 'matrix',
    programType: 'NCLEX-RN',
    category: MH,
    clientNeed: PSI,
    difficulty: 'hard',
    isNextGen: true,
    isDraft: false,
    reviewed: true,

    questionText: `PTSD — Trauma-Informed Nursing Interventions

A client hospitalized for PTSD reports nightmares, irritability, social withdrawal, and persistent guilt following a traumatic accident.

During the evening assessment, the client becomes tearful and states, "Sometimes I feel as if the accident is happening again."

For each nursing intervention, determine whether it is appropriate or inappropriate.`,

    correctAnswer: [],
    options: [],

    matrixColumns: [
      'Appropriate',
      'Inappropriate'
    ],

    matrixRows: [
      { rowText: 'Remain nearby during a flashback and use calm, brief orientation statements', correctColumns: [0] },
      { rowText: 'Encourage the client to identify trusted support persons', correctColumns: [0] },
      { rowText: 'Delay suicide-risk assessment until the client voluntarily discusses suicidal thoughts', correctColumns: [1] },
      { rowText: "Assess the client's ability to maintain hygiene, nutrition, sleep, and daily functioning", correctColumns: [0] },
      { rowText: 'Insist that the client describe the traumatic accident in detail during the current interaction', correctColumns: [1] },
      { rowText: "Teach relaxation and grounding strategies according to the client's tolerance", correctColumns: [0] }
    ],

    rationale: `MAJOR CONCEPT
Trauma-informed care emphasizes safety, therapeutic communication, choice, collaboration, and avoidance of retraumatization.

CORRECT OPTIONS
\u2022 Remain nearby during a flashback and use calm, brief orientation statements — during flashbacks, calm reassurance, safety, and present-time orientation can reduce distress. The nurse should avoid startling the client or initiating unwanted physical contact.
\u2022 Encourage the client to identify trusted support persons — identifying trusted individuals and supportive relationships can reduce isolation and strengthen coping.
\u2022 Assess the client's ability to maintain hygiene, nutrition, sleep, and daily functioning — PTSD and coexisting depression may interfere with activities of daily living. Assessing functional status helps determine nursing needs.
\u2022 Teach relaxation and grounding strategies according to the client's tolerance — relaxation and grounding techniques can reduce anxiety and hyperarousal. Strategies should be individualized because certain body-focused exercises may be uncomfortable for trauma survivors.

INCORRECT OPTIONS
\u2022 Delay suicide-risk assessment until the client voluntarily discusses suicidal thoughts — the nurse should not wait for spontaneous disclosure when suicide risk factors are present. Direct, compassionate questioning is an essential safety intervention.
\u2022 Insist that the client describe the traumatic accident in detail during the current interaction — forcing detailed trauma disclosure may intensify distress and compromise trust. The nurse should allow voluntary discussion and respect the client's emotional readiness.

CLOSEST DISTRACTOR
Insisting on discussing the traumatic event. Processing trauma is important in treatment, but forcing disclosure during an acute nursing interaction is not trauma-informed care.

NURSING EXAM KEYS REASONING
Support the client's sense of control. Promote safety without forcing emotional disclosure. Assess suicide risk directly when warning signs are present — waiting for spontaneous disclosure is never the answer. During a flashback, the nurse grounds the client in the present ("You are safe. This is the hospital. It is 2026.") rather than asking questions about the trauma.`
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 5 — NGN DROPDOWN (cloze-dropdown, 2 blanks) — Acute Panic
  // ══════════════════════════════════════════════════════════════
  {
    type: 'cloze-dropdown',
    programType: 'NCLEX-RN',
    category: MH,
    clientNeed: PSI,
    difficulty: 'hard',
    isNextGen: true,
    isDraft: false,
    reviewed: true,

    questionText: `Acute Panic Episode — Trauma-Related Nightmare

Nurses' Notes:

Day 1, 2100:
Client reports anxiety and nightmares associated with a previous traumatic event. The client avoids discussing details of the experience.

Day 3, 1200:
Client attends a scheduled psychotherapy session.

Day 3, 1700:
Client awakens suddenly from a nightmare, trembling, crying, and reporting intense fear.

Assessment reveals:
Heart rate: 116/min
Respiratory rate: 24/min
Blood pressure: 154/92 mm Hg

The client repeatedly states, "Something terrible is about to happen."

Complete the sentence.

During the acute episode, the nurse should first {{blank1}} and then {{blank2}}.`,

    clozeTemplate: 'During the acute episode, the nurse should first {{blank1}} and then {{blank2}}.',

    clozeBlanks: [
      {
        key: 'blank1',
        options: [
          "explore the client's trauma-related triggers",
          'ask the client to contact a family member',
          'remain with the client and maintain safety',
          'begin detailed teaching about anxiety prevention'
        ],
        correctAnswer: 'remain with the client and maintain safety'
      },
      {
        key: 'blank2',
        options: [
          'provide brief reassurance using calm communication',
          'encourage the client to analyze the nightmare',
          'explain the long-term treatment plan',
          'ask the client to participate immediately in group therapy'
        ],
        correctAnswer: 'provide brief reassurance using calm communication'
      }
    ],

    correctAnswer: [],
    options: [],

    rationale: `MAJOR CONCEPT
Acute panic management prioritizes immediate safety, supportive presence, and simple communication before any education or exploration.

CORRECT OPTIONS
\u2022 Blank 1 — Remain with the client and maintain safety: Remaining with the client provides support during overwhelming anxiety. The nurse must also assess physical symptoms to identify possible medical emergencies.
\u2022 Blank 2 — Provide brief reassurance using calm communication: Brief reassurance helps reduce fear and reinforces safety. During severe panic, concentration and information processing may be impaired, so the nurse should use simple statements and avoid overwhelming the client.

INCORRECT OPTIONS
\u2022 Blank 1 — Explore the client's trauma-related triggers: Exploring triggers is useful after the acute episode. During panic, the client may be unable to process detailed questions.
\u2022 Blank 1 — Ask the client to contact a family member: Contacting a support person may be helpful later but should not replace immediate nursing assessment and support.
\u2022 Blank 1 — Begin detailed teaching about anxiety prevention: Teaching prevention strategies during severe panic is ineffective because concentration is reduced.
\u2022 Blank 2 — Encourage the client to analyze the nightmare: Analyzing the nightmare may intensify distress and is inappropriate during acute panic.
\u2022 Blank 2 — Explain the long-term treatment plan: Long-term treatment explanations should occur after stabilization.
\u2022 Blank 2 — Ask the client to participate immediately in group therapy: Immediate group therapy may increase stimulation and anxiety.

CLOSEST DISTRACTOR
Blank 1: Ask the client to contact a family member. Support systems are beneficial, but immediate nursing presence and safety take priority.

NURSING EXAM KEYS REASONING
During panic, stabilize first and educate later. Use calm communication, reduce stimulation, and assess safety. The sequence is: stay with the client, speak in short simple sentences, acknowledge the fear, and never say "calm down" — instead name and validate ("I can see this is frightening. I am staying with you."). Teaching, trigger exploration, and group exposure come only after the panic subsides.`
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 6 — NGN MATRIX — Evaluation of PTSD Treatment
  // ══════════════════════════════════════════════════════════════
  {
    type: 'matrix',
    programType: 'NCLEX-RN',
    category: MH,
    clientNeed: PSI,
    difficulty: 'hard',
    isNextGen: true,
    isDraft: false,
    reviewed: true,

    questionText: `PTSD — Evaluating Treatment Progress

A client with PTSD has received trauma-focused psychotherapy and prescribed medication for several weeks.

The nurse evaluates the client's progress by reviewing the following statements.

Identify whether each statement suggests improvement or continued difficulty.`,

    correctAnswer: [],
    options: [],

    matrixColumns: [
      'Improvement',
      'Continued difficulty'
    ],

    matrixRows: [
      { rowText: '"I can now sleep most nights without waking repeatedly."', correctColumns: [0] },
      { rowText: '"I am willing to discuss some of my nightmares with my therapist."', correctColumns: [0] },
      { rowText: '"I have decided never to travel near the location of the accident because I cannot tolerate remembering it."', correctColumns: [1] },
      { rowText: '"When I feel overwhelmed, I write down my thoughts and practice grounding."', correctColumns: [0] },
      { rowText: '"I still become irritated occasionally, but I can usually control my reactions."', correctColumns: [0] }
    ],

    rationale: `MAJOR CONCEPT
Treatment effectiveness is evaluated through symptom reduction, healthier coping, emotional regulation, and improved functioning.

CORRECT OPTIONS
\u2022 "I can now sleep most nights without waking repeatedly" — better sleep suggests reduced nighttime distress and improved symptom control. IMPROVEMENT.
\u2022 "I am willing to discuss some of my nightmares with my therapist" — voluntary willingness to discuss traumatic experiences suggests increased trust and readiness to engage in therapy. IMPROVEMENT.
\u2022 "When I feel overwhelmed, I write down my thoughts and practice grounding" — journaling and grounding represent constructive coping strategies. IMPROVEMENT.
\u2022 "I still become irritated occasionally, but I can usually control my reactions" — improved impulse control and emotional regulation demonstrate progress even when some symptoms remain. IMPROVEMENT.

INCORRECT OPTIONS
\u2022 "I have decided never to travel near the location of the accident because I cannot tolerate remembering it" — permanent avoidance of trauma-related reminders may indicate persistent PTSD avoidance symptoms. Although avoiding a particular location is not automatically pathological, the client's explanation suggests fear-driven avoidance requiring further assessment. CONTINUED DIFFICULTY.

CLOSEST DISTRACTOR
Avoiding the accident location. The decision may appear to be a reasonable safety measure. However, when avoidance is driven by persistent trauma-related fear and interferes with functioning, it may reflect continued PTSD symptoms.

NURSING EXAM KEYS REASONING
Improvement does not require complete disappearance of symptoms. Look for improved functioning, emotional control, and healthier coping. The keyword in the avoidance statement is "never... because I cannot tolerate remembering" — that is fear-driven avoidance (PTSD symptom cluster), not a rational lifestyle choice.`
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 7 — SATA — Acute Stress Disorder
  // ══════════════════════════════════════════════════════════════
  {
    type: 'sata',
    programType: 'NCLEX-RN',
    category: MH,
    clientNeed: PSI,
    difficulty: 'hard',
    isNextGen: true,
    isDraft: false,
    reviewed: true,

    questionText: `Acute Stress Disorder — Nursing Interventions

A client is diagnosed with acute stress disorder following a violent incident that occurred 12 days ago.

The client reports intrusive memories, anxiety, sleep disturbance, and difficulty interacting with family members.

Which nursing interventions are appropriate?

Select all that apply.`,

    options: [
      'A. Advise the client to suppress distressing memories whenever they occur.',
      'B. Assess whether the client is using alcohol or other substances to manage distress.',
      'C. Explain that discussing emotional reactions may interfere with recovery.',
      "D. Explore how the traumatic experience has affected the client's relationships and daily functioning.",
      'E. Assess for suicidal thoughts when significant psychological distress is present.',
      'F. Explain that stress reactions can occur after trauma while emphasizing the importance of assessment and treatment.'
    ],

    correctAnswer: ['B', 'D', 'E', 'F'],

    rationale: `MAJOR CONCEPT
Acute stress disorder management emphasizes safety assessment, supportive communication, healthy coping, and early intervention.

CORRECT OPTIONS
\u2022 B — Substance-use assessment identifies potentially harmful coping mechanisms that may worsen symptoms and interfere with recovery.
\u2022 D — Assessing relationships and daily functioning helps identify the effects of trauma and available support systems.
\u2022 E — Significant distress following trauma warrants assessment for possible suicidal ideation and self-harm risk.
\u2022 F — Explaining that trauma reactions can occur helps reduce fear and shame without minimizing the client's symptoms.

INCORRECT OPTIONS
\u2022 A — Thought suppression may reinforce avoidance and does not provide an effective long-term approach to trauma recovery.
\u2022 C — Discouraging emotional expression is nontherapeutic. Clients should be allowed to discuss experiences voluntarily without pressure.

CLOSEST DISTRACTOR
A — Suppress distressing memories. Although avoiding painful memories may temporarily reduce anxiety, persistent avoidance can interfere with recovery.

NURSING EXAM KEYS REASONING
Prioritize safety, healthy coping, emotional support, and appropriate referral. Do not minimize distress or encourage permanent avoidance. Normalize the reaction ("stress reactions after trauma are real and treatable") without dismissing the severity. In any acute trauma presentation, suicide-risk assessment and substance-use screening are always appropriate.`
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 8 — STANDALONE MC — Psychiatric Prioritization
  // ══════════════════════════════════════════════════════════════
  {
    type: 'multiple-choice',
    programType: 'NCLEX-RN',
    category: MH,
    clientNeed: SIC,
    difficulty: 'hard',
    isNextGen: true,
    isDraft: false,
    reviewed: true,

    questionText: `Psychiatric Unit — Prioritizing Assessments

The psychiatric nurse receives reports about four clients.

Which client requires assessment first?`,

    options: [
      'A. A client with obsessive-compulsive disorder who has spent 45 minutes repeatedly arranging personal belongings.',
      'B. A client with major depressive disorder who has refused two consecutive meals but remains medically stable.',
      'C. A client with bipolar I disorder who slept 4 hours overnight and continues to demonstrate increased activity.',
      'D. A client with PTSD who reports persistent hopelessness and states that life no longer seems worthwhile.'
    ],

    correctAnswer: 'D',

    rationale: `MAJOR CONCEPT
Potential suicide risk takes priority over non-life-threatening psychiatric manifestations.

CORRECT OPTION
\u2022 D — Hopelessness and statements suggesting that life lacks value require prompt assessment for suicidal thoughts, intent, plan, and access to means. The nurse should identify immediate safety concerns before addressing less urgent symptoms.

INCORRECT OPTIONS
\u2022 A — Compulsive behavior may interfere with functioning but does not indicate an immediate threat in the information provided.
\u2022 B — Refusal of meals requires nutritional and medical assessment. However, in the absence of acute physiological instability, possible suicide risk is more urgent.
\u2022 C — Reduced sleep and increased activity are compatible with mania. These symptoms require management, but the report does not identify an immediate danger greater than the concern raised by hopelessness.

CLOSEST DISTRACTOR
B — A client refusing two meals. Poor nutritional intake may become dangerous, but the client is currently described as medically stable.

NURSING EXAM KEYS REASONING
Prioritize immediate safety threats. Do not assume that common psychiatric symptoms are harmless, but distinguish expected manifestations from warning signs requiring urgent assessment. In psychiatric prioritization, the hierarchy is: suicide/homicide risk first, then physiological instability, then everything else. Words like "hopeless" and "life is not worthwhile" are suicide red flags regardless of the admitting diagnosis.`
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 9 — STANDALONE MC — PTSD Clinical Manifestations
  // ══════════════════════════════════════════════════════════════
  {
    type: 'multiple-choice',
    programType: 'NCLEX-RN',
    category: MH,
    clientNeed: PSI,
    difficulty: 'hard',
    isNextGen: true,
    isDraft: false,
    reviewed: true,

    questionText: `PTSD — Interpreting Assessment Findings

A nurse assesses a client several months after a traumatic assault.

The client reports intrusive memories and states, "Sometimes I feel as though I am back at the scene."

The client also avoids social gatherings and describes feeling emotionally disconnected from close friends.

Which interpretation best explains the findings?`,

    options: [
      'A. The client demonstrates trauma-related intrusion and negative alterations in mood and social connectedness.',
      'B. The client demonstrates a primary manic episode with increased goal-directed activity.',
      'C. The findings primarily indicate a personality disorder characterized by a need for admiration.',
      'D. The findings establish a primary psychotic disorder with persistent hallucinations.'
    ],

    correctAnswer: 'A',

    rationale: `MAJOR CONCEPT
PTSD may involve intrusion symptoms, avoidance, negative changes in cognition and mood, and altered arousal.

CORRECT OPTION
\u2022 A — Reliving the traumatic event represents intrusion. Emotional detachment and withdrawal may reflect negative alterations in mood and cognition. These manifestations are consistent with PTSD when associated with a qualifying traumatic event and appropriate symptom duration.

INCORRECT OPTIONS
\u2022 B — Mania typically involves elevated or irritable mood, increased activity, decreased need for sleep, and impaired judgment. These findings are not established in the scenario.
\u2022 C — A persistent need for admiration and grandiosity is associated with narcissistic personality disorder, not the described trauma-related symptoms.
\u2022 D — Primary psychotic disorders may involve hallucinations and delusions. The client's experience is linked to trauma re-experiencing and does not establish a primary psychotic disorder.

CLOSEST DISTRACTOR
D — Primary psychotic disorder. The client's statement about being back at the scene may be confused with a hallucination. However, trauma-related re-experiencing is more consistent with a flashback.

NURSING EXAM KEYS REASONING
Identify symptom clusters and their relationship to the precipitating event. Do not classify every altered perception as primary psychosis. The PTSD diagnostic clusters are: (1) intrusion — flashbacks, nightmares, intrusive memories; (2) avoidance; (3) negative alterations in cognition and mood — detachment, guilt; (4) hyperarousal — hypervigilance, exaggerated startle. A flashback is triggered, reality-connected distress — not a hallucination.`
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 10 — STANDALONE MC — Adjustment Disorder
  // ══════════════════════════════════════════════════════════════
  {
    type: 'multiple-choice',
    programType: 'NCLEX-RN',
    category: MH,
    clientNeed: PSI,
    difficulty: 'hard',
    isNextGen: true,
    isDraft: false,
    reviewed: true,

    questionText: `Adjustment Disorder — Recognizing the Presentation

A nurse reviews four clients referred for psychiatric assessment.

Which presentation is most consistent with adjustment disorder?`,

    options: [
      'A. A client who experiences recurrent flashbacks and hypervigilance 3 months after surviving an armed assault.',
      'B. A client who develops marked emotional distress, tearfulness, and impaired social functioning 5 weeks after an unexpected relationship breakup.',
      'C. A client who develops intrusive memories, dissociation, and nightmares 14 days after a life-threatening accident.',
      'D. A client who experiences significant gaps in autobiographical memory following prolonged exposure to interpersonal violence.'
    ],

    correctAnswer: 'B',

    rationale: `MAJOR CONCEPT
Adjustment disorder involves clinically significant emotional or behavioral symptoms following an identifiable stressor, generally beginning within 3 months.

CORRECT OPTION
\u2022 B — The client's symptoms developed after an identifiable relationship stressor and are associated with impaired social functioning. The presentation is consistent with adjustment disorder when the distress is clinically significant and is not better explained by another mental disorder.

INCORRECT OPTIONS
\u2022 A — Flashbacks and hypervigilance persisting for several months after a qualifying traumatic event are more suggestive of PTSD.
\u2022 C — Trauma-related symptoms occurring 14 days after a life-threatening event are more consistent with acute stress disorder, provided the required diagnostic criteria are met.
\u2022 D — Significant inability to recall autobiographical information following trauma suggests dissociative amnesia and requires assessment for other possible causes.

CLOSEST DISTRACTOR
C — Trauma-related symptoms 14 days after an accident. Both adjustment disorder and acute stress disorder can occur after stressful experiences. However, acute stress disorder is associated with qualifying trauma and a characteristic symptom pattern lasting from 3 days to 1 month.

NURSING EXAM KEYS REASONING
Differentiate psychiatric conditions using three major cues: (1) nature of the precipitating event, (2) pattern of symptoms, (3) duration and degree of functional impairment. Adjustment disorder is not diagnosed solely because symptoms follow a stressful event — other psychiatric conditions must be considered. The breakup is a stressor, not a qualifying trauma, and the symptom pattern lacks intrusion/avoidance clusters.`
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
    const num = i + 1;

    // Duplicate check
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
      console.log(`Q${num} [DRY]: ${q.type} | ${q.category} | ${q.clientNeed} | correct: ${JSON.stringify(q.correctAnswer).slice(0, 60)}${q.type === 'cloze-dropdown' ? ' (cloze)' : ''}`);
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
