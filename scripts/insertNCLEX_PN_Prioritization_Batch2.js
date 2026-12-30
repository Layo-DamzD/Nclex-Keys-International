/**
 * insertNCLEX_PN_Prioritization_Batch2.js
 * ─────────────────────────────────────────
 * Inserts 10 NCLEX-PN prioritization questions (Batch 2) into the Question
 * collection. LPN/LVN "who to assess first / requires immediate follow-up"
 * scenarios across Adult Health, Pharmacology, Maternal & Newborn Health,
 * Pediatrics, Mental Health, and Safety/Infection Control.
 *
 * All questions:
 *   - type: 'multiple-choice'
 *   - programType: 'NCLEX-PN'
 *   - isDraft: false
 *   - reviewed: true (ready for student use)
 *
 * RATIONALE FORMAT (aligned to user's case-study screenshot):
 *   **MAJOR CONCEPT**           ← bold-heading section
 *   <paragraph>
 *
 *   **CORRECT**                 ← NOT "CORRECT OPTION: X"
 *   **B. <option text>**        ← option text inline-bolded
 *   <paragraph explanation>
 *
 *   **INCORRECT**               ← NOT "INCORRECT OPTIONS"
 *   - **A. <text>** — <one-line explanation>   ← compact bullet with em-dash
 *   - **C. <text>** — <one-line explanation>
 *   - **D. <text>** — <one-line explanation>
 *
 *   **CLOSEST DISTRACTOR**
 *   A. <option text>
 *   <paragraph explanation>
 *
 *   **NURSING EXAM KEYS REASONING**
 *   <intro text>
 *
 *   1. <numbered point>
 *   2. <numbered point>
 *
 *   <closing paragraph>
 *
 * NOTE on "scenario" field: These are standalone prioritization MCQs (not
 * case studies), so the Question.scenario field is left EMPTY. The patient
 * context lives inside questionText and options only. For real CaseStudy
 * documents, the CaseStudy.scenario field must be a SHORT patient intro
 * (background only); per-section data (Nurses' Notes, Vitals, Labs, etc.)
 * must live in the sections[] array — NOT concatenated into scenario.
 *
 * Idempotent: skips insertion if a question with the same questionText
 * already exists (so re-running won't create duplicates).
 *
 * USAGE:
 *   node scripts/insertNCLEX_PN_Prioritization_Batch2.js              # dry-run
 *   node scripts/insertNCLEX_PN_Prioritization_Batch2.js --apply       # insert
 */

const path = require('node:path');
require(path.resolve(__dirname, '../server/node_modules/dotenv')).config({
  path: path.resolve(__dirname, '../server/.env'),
});
const mongoose = require(path.resolve(__dirname, '../server/node_modules/mongoose'));

const argv = process.argv.slice(2);
const APPLY = argv.includes('--apply');

const log = (...args) => console.log(`[insert-pn-batch2]`, ...args);

// ── Rationale composer — screenshot-aligned format ──────────────────────
// Mirrors the visual structure shown in the user's case-study screenshots:
// bold section headers, inline bolded option text, compact em-dash bullets
// for incorrect options, numbered takeaways under NURSING EXAM KEYS REASONING.
function composeRationale({
  majorConcept,
  correctLetter,
  correctOptionText,
  correctExplanation,
  incorrectOptions,        // [{ letter, text, explanation }]
  closestDistractor,       // { letter, text, explanation }
  nclexKeysIntro,          // string (optional)
  nclexKeysPoints,         // array of strings (rendered as numbered list)
  nclexKeysClosing,        // string (optional)
}) {
  const lines = [];
  // MAJOR CONCEPT
  lines.push('**MAJOR CONCEPT**');
  lines.push('');
  lines.push(majorConcept);
  lines.push('');
  // CORRECT
  lines.push('**CORRECT**');
  lines.push('');
  lines.push(`**${correctLetter.toUpperCase()}. ${correctOptionText}**`);
  lines.push('');
  lines.push(correctExplanation);
  lines.push('');
  // INCORRECT
  lines.push('**INCORRECT**');
  lines.push('');
  for (const opt of incorrectOptions) {
    lines.push(`- **${opt.letter.toUpperCase()}. ${opt.text}** — ${opt.explanation}`);
  }
  lines.push('');
  // CLOSEST DISTRACTOR
  lines.push('**CLOSEST DISTRACTOR**');
  lines.push('');
  lines.push(`${closestDistractor.letter.toUpperCase()}. ${closestDistractor.text}`);
  lines.push('');
  lines.push(closestDistractor.explanation);
  lines.push('');
  // NURSING EXAM KEYS REASONING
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

// ── The 10 questions ────────────────────────────────────────────────────
const questions = [
  // ── Q1 — Adult Health / Cardiovascular ─────────────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN is caring for four clients on a medical-surgical unit. Which client should the nurse assess first?',
    options: [
      'A client with chronic heart failure who has 2+ bilateral ankle edema at the end of the day.',
      'A client with atrial fibrillation whose apical pulse is 112/min and irregular while resting.',
      'A client 24 hours after myocardial infarction who has developed new dyspnea and bilateral inspiratory crackles.',
      'A client with stable angina who reports chest pressure rated 2/10 after walking and states that it resolves with rest.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'A client who develops new respiratory findings after a myocardial infarction may be experiencing acute left ventricular dysfunction. When the damaged left ventricle cannot pump effectively, pressure backs up into the pulmonary circulation, fluid accumulates in the lungs, and oxygenation deteriorates. In prioritization questions, new signs of impaired oxygenation after an acute cardiac event take precedence over stable chronic findings.',
      correctLetter: 'C',
      correctOptionText:
        'A client 24 hours after myocardial infarction who has developed new dyspnea and bilateral inspiratory crackles.',
      correctExplanation:
        'New dyspnea and bilateral crackles following myocardial infarction suggest impaired left ventricular function with developing pulmonary congestion. The client is at risk for worsening hypoxemia, pulmonary edema, and cardiogenic collapse. The nurse should promptly assess respiratory effort, oxygen saturation, lung sounds, and vital signs, and escalate to the RN or provider per facility protocol.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with chronic heart failure who has 2+ bilateral ankle edema at the end of the day.',
          explanation:
            'Dependent edema is expected in chronic heart failure from fluid retention and venous congestion; monitor weight, lung sounds, and intake/output, but it is not the same immediate threat as new post-MI pulmonary findings.',
        },
        {
          letter: 'B',
          text: 'A client with atrial fibrillation whose apical pulse is 112/min and irregular while resting.',
          explanation:
            'Atrial fibrillation produces an irregular rhythm with a mildly elevated ventricular rate; assess for hypotension, chest pain, or dizziness, but no hemodynamic compromise is described.',
        },
        {
          letter: 'D',
          text: 'A client with stable angina who reports chest pressure rated 2/10 after walking and states that it resolves with rest.',
          explanation:
            'Stable angina typically occurs with exertion and improves with rest or nitroglycerin; the described pattern is consistent with the client\u2019s known condition and is not unstable ischemia.',
        },
      ],
      closestDistractor: {
        letter: 'B',
        text: 'A client with atrial fibrillation whose apical pulse is 112/min and irregular while resting.',
        explanation:
          'An irregular tachyarrhythmia may reduce cardiac output and warrants assessment. However, the post-MI client has new dyspnea and crackles, indicating possible acute ventricular failure with pulmonary congestion \u2014 the threat to oxygenation makes option C the priority.',
      },
      nclexKeysIntro:
        'Look for the client who has changed from baseline or developed a complication. The pattern recognition shortcut is:',
      nclexKeysPoints: [
        'MI + new dyspnea + crackles = possible acute left ventricular failure.',
        'Chronic edema, mild asymptomatic tachycardia, and predictable exertional angina are lower priorities than new respiratory compromise.',
      ],
      nclexKeysClosing:
        'When comparing stable chronic findings against a new acute change, the new change wins every time.',
    }),
  },

  // ── Q2 — Adult Health / Respiratory ────────────────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN receives report on four clients. Which client should be assessed first?',
    options: [
      'A client with COPD whose oxygen saturation is 90% on the prescribed 2 L/min nasal cannula and whose baseline is 89%–91%.',
      'A client with pneumonia who has a temperature of 38.4°C (101.1°F) after receiving the first dose of an antibiotic.',
      'A client with asthma whose wheezing has diminished while accessory-muscle use and difficulty speaking have increased.',
      'A client with chronic bronchitis who produces thick yellow sputum each morning.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Decreasing wheezing in a client with worsening respiratory distress can indicate severely reduced airflow rather than improvement. As bronchoconstriction worsens, the client may no longer move enough air through narrowed airways to create audible wheezing. Increasing accessory-muscle use and difficulty speaking are signs of significant respiratory compromise and may precede respiratory failure.',
      correctLetter: 'C',
      correctOptionText:
        'A client with asthma whose wheezing has diminished while accessory-muscle use and difficulty speaking have increased.',
      correctExplanation:
        'This combination is highly concerning. The client is working harder to breathe but moving less air, and difficulty speaking indicates that respiratory reserve is significantly impaired. A progressively quiet chest in severe asthma is an ominous sign because minimal airflow produces minimal wheezing. Assess respiratory rate, breath sounds, oxygen saturation, mental status, ability to speak, and response to prescribed rescue therapy immediately.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with COPD whose oxygen saturation is 90% on the prescribed 2 L/min nasal cannula and whose baseline is 89%–91%.',
          explanation:
            'The saturation is within the documented baseline range; chronic lung disease clients tolerate lower saturations, and no worsening symptoms are reported.',
        },
        {
          letter: 'B',
          text: 'A client with pneumonia who has a temperature of 38.4°C (101.1°F) after receiving the first dose of an antibiotic.',
          explanation:
            'Fever is expected with acute bacterial infection and does not usually resolve immediately after the first antibiotic dose; continue monitoring temperature, oxygenation, and response to therapy.',
        },
        {
          letter: 'D',
          text: 'A client with chronic bronchitis who produces thick yellow sputum each morning.',
          explanation:
            'Chronic productive cough and increased mucus are characteristic of chronic bronchitis; yellow sputum may warrant infection evaluation if it represents a change, but it is less urgent than impending respiratory failure.',
        },
      ],
      closestDistractor: {
        letter: 'A',
        text: 'A client with COPD whose oxygen saturation is 90% on prescribed oxygen.',
        explanation:
          'A saturation of 90% may appear abnormal compared with healthy adults, making this option tempting. However, prioritization depends on the client\u2019s baseline \u2014 because 90% is within the documented baseline of 89%\u201391%, the client is currently stable.',
      },
      nclexKeysIntro:
        'Do not prioritize numbers without context. The baseline tells you whether a number is alarming or expected:',
      nclexKeysPoints: [
        'Baseline COPD saturation may be acceptable at 90%.',
        'Asthma + increased work of breathing + difficulty speaking + quieter wheezing = severely reduced airflow.',
        'A quieter chest can mean the client is getting worse, not better.',
      ],
      nclexKeysClosing:
        'Always interpret breath sounds in context \u2014 diminishing wheezing paired with worsening distress is deterioration, not improvement.',
    }),
  },

  // ── Q3 — Pharmacology / Medication Safety ──────────────────────────
  {
    category: 'Pharmacology',
    clientNeed: 'Pharmacological and Parenteral Therapies',
    difficulty: 'easy',
    questionText:
      'The LPN/LVN is evaluating clients after scheduled medications. Which client requires immediate follow-up?',
    options: [
      'A client receiving lisinopril who reports an occasional dry cough.',
      'A client receiving furosemide who has voided 900 mL during the past 4 hours.',
      'A client receiving morphine who is difficult to arouse and has respirations of 8/min.',
      'A client receiving metformin who reports decreased appetite and mild nausea.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Opioids can suppress the central nervous system and respiratory center. Respiratory depression accompanied by decreased level of consciousness is a potentially life-threatening adverse effect. A respiratory rate of 8/min with difficulty arousing the client indicates clinically significant opioid toxicity until proven otherwise.',
      correctLetter: 'C',
      correctOptionText:
        'A client receiving morphine who is difficult to arouse and has respirations of 8/min.',
      correctExplanation:
        'The combination of bradypnea and decreased responsiveness indicates opioid-induced respiratory depression. The client is at risk for progressive hypoventilation, carbon dioxide retention, hypoxemia, respiratory arrest, and cardiac arrest. Immediately assess airway patency, respiratory effort, oxygen saturation, level of consciousness, and other vital signs; support ventilation, administer oxygen as indicated, notify the RN/provider, and prepare for naloxone per prescription and facility protocol.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client receiving lisinopril who reports an occasional dry cough.',
          explanation:
            'A persistent dry cough is a recognized ACE-inhibitor effect from increased bradykinin; not an emergency unless facial, tongue, or airway swelling suggests angioedema.',
        },
        {
          letter: 'B',
          text: 'A client receiving furosemide who has voided 900 mL during the past 4 hours.',
          explanation:
            'Substantial urine output may represent the therapeutic response to a loop diuretic; monitor blood pressure, hydration, and electrolytes, but increased urination alone is not an emergency.',
        },
        {
          letter: 'D',
          text: 'A client receiving metformin who reports decreased appetite and mild nausea.',
          explanation:
            'Gastrointestinal effects such as nausea and decreased appetite may occur with metformin; require monitoring and supportive care, not emergency intervention, unless severe weakness, somnolence, or acidosis signs develop.',
        },
      ],
      closestDistractor: {
        letter: 'B',
        text: 'A client receiving furosemide who has voided 900 mL during the past 4 hours.',
        explanation:
          'The urine volume may seem high, but the medication is intended to produce diuresis. Without hypotension, dizziness, electrolyte abnormalities, or signs of excessive volume depletion, the finding is not more urgent than respiratory depression.',
      },
      nclexKeysIntro:
        'Separate expected medication effects from dangerous adverse effects:',
      nclexKeysPoints: [
        'Lisinopril \u2192 dry cough can occur (watch for angioedema).',
        'Furosemide \u2192 increased urination is expected.',
        'Metformin \u2192 mild GI upset can occur.',
        'Morphine \u2192 RR 8/min + difficult to arouse = respiratory depression.',
      ],
      nclexKeysClosing: 'Breathing is always the priority.',
    }),
  },

  // ── Q4 — Adult Health / Neurological ───────────────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN is caring for four clients. Which finding should be reported to the RN immediately?',
    options: [
      'A client with Parkinson disease who has difficulty initiating movement when getting out of bed.',
      'A client recovering from an ischemic stroke who coughs repeatedly while drinking water.',
      'A client with multiple sclerosis who reports increased fatigue late in the afternoon.',
      'A client with peripheral neuropathy who reports numbness in both feet.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'Stroke can impair swallowing by disrupting the neurological pathways that coordinate the muscles of the mouth, pharynx, and esophagus. Coughing during oral intake is a warning sign of dysphagia and possible aspiration. Aspiration can cause acute airway compromise or lead to aspiration pneumonia.',
      correctLetter: 'B',
      correctOptionText:
        'A client recovering from an ischemic stroke who coughs repeatedly while drinking water.',
      correctExplanation:
        'Repeated coughing while drinking indicates that liquid may be entering or approaching the airway. Thin liquids are particularly difficult for clients with dysphagia because they move rapidly through the oropharynx. Stop oral intake until swallowing safety can be reassessed, and promptly communicate the finding to the RN so aspiration precautions and a swallowing evaluation can be implemented.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with Parkinson disease who has difficulty initiating movement when getting out of bed.',
          explanation:
            'Bradykinesia and difficulty initiating voluntary movement are characteristic of Parkinson disease; provide mobility assistance and fall precautions, but it is an expected manifestation, not acute deterioration.',
        },
        {
          letter: 'C',
          text: 'A client with multiple sclerosis who reports increased fatigue late in the afternoon.',
          explanation:
            'Fatigue is common in MS and often worsens as the day progresses; teach energy-conservation strategies, but it does not threaten airway or neurological stability.',
        },
        {
          letter: 'D',
          text: 'A client with peripheral neuropathy who reports numbness in both feet.',
          explanation:
            'Distal numbness is a chronic manifestation of peripheral neuropathy; provide foot care, skin protection, and fall prevention, but it does not represent an immediate aspiration risk.',
        },
      ],
      closestDistractor: {
        letter: 'D',
        text: 'A client with peripheral neuropathy who reports numbness in both feet.',
        explanation:
          'Loss of sensation increases the risk for unnoticed injury and falls. However, aspiration following stroke can quickly compromise respiratory function, making option B the more urgent finding.',
      },
      nclexKeysIntro:
        'Stroke questions often hide aspiration risk in feeding or drinking findings:',
      nclexKeysPoints: [
        'Coughing, choking, wet voice, drooling, or pocketing food after stroke = suspect dysphagia.',
        'Airway protection comes before chronic neurological symptoms.',
        'Stop oral intake, keep NPO until swallow evaluation, and notify the RN.',
      ],
      nclexKeysClosing:
        'In neurological prioritization, anything that threatens the airway outranks chronic sensory or motor findings.',
    }),
  },

  // ── Q5 — Maternal & Newborn Health / Postpartum Care ──────────────
  {
    category: 'Maternal & Newborn Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN is assisting with care of four postpartum clients. Which client should the nurse assess first?',
    options: [
      'A client 10 hours after vaginal birth who has moderate lochia rubra and a firm midline fundus.',
      'A client 24 hours after cesarean birth who reports incisional pain rated 6/10 when coughing.',
      'A client 2 hours after vaginal birth whose fundus is boggy despite uterine massage and who continues to saturate perineal pads.',
      'A client 36 hours postpartum who reports bilateral breast fullness and tenderness.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'A boggy uterus with continued heavy vaginal bleeding suggests uterine atony, the most common cause of early postpartum hemorrhage. Normally the uterus contracts firmly after delivery and compresses open blood vessels at the placental site. When the uterus remains poorly contracted, significant blood loss can occur rapidly.',
      correctLetter: 'C',
      correctOptionText:
        'A client 2 hours after vaginal birth whose fundus is boggy despite uterine massage and who continues to saturate perineal pads.',
      correctExplanation:
        'Persistent uterine bogginess despite massage suggests that simple initial measures have not restored effective uterine tone, and continued saturation of perineal pads indicates ongoing significant bleeding. The client is at risk for hypovolemia, hypotension, tachycardia, decreased tissue perfusion, and shock. Continue immediate postpartum hemorrhage interventions within scope and promptly notify the RN/provider.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client 10 hours after vaginal birth who has moderate lochia rubra and a firm midline fundus.',
          explanation:
            'A firm, midline uterus with moderate lochia rubra is an expected early postpartum finding; the firm fundus indicates effective uterine contraction, with no evidence of atony or excessive bleeding.',
        },
        {
          letter: 'B',
          text: 'A client 24 hours after cesarean birth who reports incisional pain rated 6/10 when coughing.',
          explanation:
            'Pain with coughing after abdominal surgery is common because coughing increases pressure on the incision; provide pain management, splinting instruction, and reassessment, but pain does not take priority over uncontrolled hemorrhage.',
        },
        {
          letter: 'D',
          text: 'A client 36 hours postpartum who reports bilateral breast fullness and tenderness.',
          explanation:
            'Bilateral fullness and tenderness without fever, localized redness, or systemic symptoms are generally associated with normal lactation changes or engorgement; the client is stable.',
        },
      ],
      closestDistractor: {
        letter: 'B',
        text: 'A client 24 hours after cesarean birth who reports pain rated 6/10.',
        explanation:
          'Moderate postoperative pain should be treated, but ongoing hemorrhage threatens circulation and can progress to shock rapidly.',
      },
      nclexKeysIntro:
        'Postpartum priority pattern recognition:',
      nclexKeysPoints: [
        'Boggy uterus + heavy bleeding = postpartum hemorrhage until proven otherwise.',
        'If massage does not correct the bogginess and bleeding continues, urgency increases.',
        'Circulation takes priority over pain and expected postpartum changes.',
      ],
      nclexKeysClosing:
        'Always assess fundal firmness, location, and lochia together in the early postpartum period \u2014 a firm fundus rules out atony; a boggy fundus with heavy lochia demands immediate action.',
    }),
  },

  // ── Q6 — Pediatrics / Respiratory Disorders ───────────────────────
  {
    category: 'Pediatrics',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN is caring for four children. Which child requires immediate attention?',
    options: [
      'A 2-year-old with croup who has stridor when crying but is quiet at rest.',
      'A 4-year-old with epiglottitis who is sitting upright, drooling, and becoming increasingly restless.',
      'A 7-year-old with pneumonia who has a temperature of 38.2°C (100.8°F) and decreased appetite.',
      'A 10-year-old with cystic fibrosis who produces thick sputum during chest physiotherapy.',
    ],
    correctAnswer: 'B',
    rationale: composeRationale({
      majorConcept:
        'Epiglottitis can cause rapidly progressive upper-airway obstruction. Classic warning signs include drooling, difficulty swallowing, tripod or upright positioning, muffled speech, respiratory distress, and increasing restlessness. Restlessness may reflect worsening hypoxemia. Airway manipulation should be avoided unless personnel are prepared for emergency airway management.',
      correctLetter: 'B',
      correctOptionText:
        'A 4-year-old with epiglottitis who is sitting upright, drooling, and becoming increasingly restless.',
      correctExplanation:
        'Drooling indicates inability or unwillingness to swallow secretions because swallowing is painful or obstructed. Sitting upright helps maximize airway patency, and increasing restlessness suggests deterioration and possible hypoxemia. Because complete airway obstruction can develop suddenly, this child requires immediate attention and rapid escalation for airway management. Keep the child calm, allow the preferred position, and avoid unnecessary examination of the throat.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A 2-year-old with croup who has stridor when crying but is quiet at rest.',
          explanation:
            'Stridor only with agitation is less severe than stridor at rest; observe and give prescribed treatment, but absence of stridor at rest suggests obstruction is not currently severe.',
        },
        {
          letter: 'C',
          text: 'A 7-year-old with pneumonia who has a temperature of 38.2°C (100.8°F) and decreased appetite.',
          explanation:
            'Fever and reduced appetite are common with pneumonia; monitor for increasing work of breathing, hypoxemia, dehydration, and worsening infection, but the current findings do not suggest imminent airway obstruction.',
        },
        {
          letter: 'D',
          text: 'A 10-year-old with cystic fibrosis who produces thick sputum during chest physiotherapy.',
          explanation:
            'Thick secretions are characteristic of CF, and chest physiotherapy is intended to mobilize them; producing sputum during treatment indicates airway clearance, not acute deterioration.',
        },
      ],
      closestDistractor: {
        letter: 'A',
        text: 'A 2-year-old with croup who has stridor when crying.',
        explanation:
          'Both croup and epiglottitis can involve upper-airway obstruction. However, stridor only when crying is less severe than drooling, upright positioning, and increasing restlessness in epiglottitis, which suggest a much greater risk of sudden complete obstruction.',
      },
      nclexKeysIntro:
        'Pediatric airway problems can deteriorate rapidly:',
      nclexKeysPoints: [
        'Epiglottitis + drooling + tripod/upright position + restlessness = airway emergency.',
        'Do not inspect the throat aggressively \u2014 it can precipitate complete obstruction.',
        'Protect the airway first; keep the child calm and in the preferred position.',
      ],
      nclexKeysClosing:
        'In pediatric respiratory prioritization, the child showing signs of impending obstruction (drooling, tripod, worsening distress) always outranks the child with stable stridor or expected disease manifestations.',
    }),
  },

  // ── Q7 — Mental Health / Suicide Prevention ────────────────────────
  {
    category: 'Mental Health',
    clientNeed: 'Psychosocial Integrity',
    difficulty: 'hard',
    questionText:
      'The LPN/LVN receives report on four clients on an inpatient mental health unit. Which client should be assessed first?',
    options: [
      'A client with schizophrenia who states that people on television can read the client\'s thoughts.',
      'A client experiencing mania who has slept 4 hours during the past 24 hours.',
      'A client with major depressive disorder who states, “My family will be better off soon because everything has finally been arranged.”',
      'A client with obsessive-compulsive disorder who has spent 40 minutes washing both hands.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Statements suggesting that others will be better off without the client, or that personal affairs have been \u201Carranged,\u201D may indicate suicidal thinking and preparation. Suicide risk takes priority over other psychiatric symptoms because of the immediate threat to life. Indirect statements must be taken seriously and assessed directly.',
      correctLetter: 'C',
      correctOptionText:
        'A client with major depressive disorder who states, “My family will be better off soon because everything has finally been arranged.”',
      correctExplanation:
        'This statement contains multiple suicide warning signs. The belief that family members would be better off may reflect hopelessness or perceived burdensomeness, and the phrase \u201Ceverything has finally been arranged\u201D may indicate preparation such as giving away possessions, settling affairs, or writing a note. Assess directly for suicidal thoughts, plan, intent, access to means, and recent preparatory behavior. Immediate safety precautions may be required depending on the findings.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with schizophrenia who states that people on television can read the client\'s thoughts.',
          explanation:
            'This reflects a psychotic belief (thought broadcasting or media delusion); requires psychiatric assessment, but the statement does not indicate an immediate intention to harm self or others.',
        },
        {
          letter: 'B',
          text: 'A client experiencing mania who has slept 4 hours during the past 24 hours.',
          explanation:
            'Decreased need for sleep is common during mania; reduce stimulation, promote rest, support nutrition, and prevent exhaustion, but no immediate life-threatening behavior is described.',
        },
        {
          letter: 'D',
          text: 'A client with obsessive-compulsive disorder who has spent 40 minutes washing both hands.',
          explanation:
            'Repetitive handwashing is consistent with compulsive behavior; it may interfere with function and cause skin damage over time, but it does not pose the same immediate risk as possible suicidal intent.',
        },
      ],
      closestDistractor: {
        letter: 'A',
        text: 'A client with schizophrenia who believes people on television can read the client\'s thoughts.',
        explanation:
          'Psychosis may create safety concerns, but not every delusion creates an immediate danger. Option C contains language strongly suggestive of suicide preparation and therefore requires priority assessment.',
      },
      nclexKeysIntro:
        'Mental health priority questions are safety questions. Do not wait for the client to say, \u201CI am going to kill myself.\u201D Watch for:',
      nclexKeysPoints: [
        'Statements about being a burden or others being better off.',
        'Saying goodbye, arranging affairs, or giving away valuables.',
        'Sudden unusual calmness after a period of distress.',
      ],
      nclexKeysClosing:
        'Potential suicide overrides non-dangerous psychosis, mania, and compulsions \u2014 every time.',
    }),
  },

  // ── Q8 — Adult Health / Endocrine ──────────────────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'easy',
    questionText:
      'The LPN/LVN is caring for four clients with diabetes mellitus. Which client should the nurse assess first?',
    options: [
      'A client with a premeal blood glucose of 238 mg/dL awaiting prescribed correction insulin.',
      'A client whose blood glucose is 68 mg/dL and who is awake, oriented, and requesting juice.',
      'A client whose blood glucose is 52 mg/dL and who has become confused and diaphoretic.',
      'A client with peripheral neuropathy who reports burning pain in both feet.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Symptomatic hypoglycemia is an acute neurological emergency because the brain depends on a continuous supply of glucose. Confusion and diaphoresis indicate that the client\u2019s low blood glucose is already producing clinically significant neuroglycopenic and autonomic manifestations. Severe or worsening hypoglycemia can progress to seizures, loss of consciousness, coma, and death.',
      correctLetter: 'C',
      correctOptionText:
        'A client whose blood glucose is 52 mg/dL and who has become confused and diaphoretic.',
      correctExplanation:
        'A glucose level of 52 mg/dL is significantly low and the client is symptomatic. Confusion indicates inadequate glucose delivery to the brain, and diaphoresis reflects the adrenergic response to hypoglycemia. This client requires immediate treatment according to level of consciousness and ability to swallow safely. Do not delay treatment while focusing on less urgent glucose abnormalities.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A client with a premeal blood glucose of 238 mg/dL awaiting prescribed correction insulin.',
          explanation:
            'Hyperglycemia of 238 mg/dL with correction insulin already prescribed is less urgent than symptomatic hypoglycemia, unless DKA, HHS, severe dehydration, or altered mental status signs are present.',
        },
        {
          letter: 'B',
          text: 'A client whose blood glucose is 68 mg/dL and who is awake, oriented, and requesting juice.',
          explanation:
            'A glucose below 70 mg/dL meets hypoglycemia threshold and requires treatment, but this client is awake, oriented, recognizes the problem, and is requesting an appropriate rapid-acting carbohydrate \u2014 less urgent than the confused, diaphoretic client.',
        },
        {
          letter: 'D',
          text: 'A client with peripheral neuropathy who reports burning pain in both feet.',
          explanation:
            'Burning pain is a common chronic manifestation of diabetic peripheral neuropathy; provide pain management, foot care education, and ongoing monitoring, but it is not an immediate glucose emergency.',
        },
      ],
      closestDistractor: {
        letter: 'B',
        text: 'A client whose glucose is 68 mg/dL and who is requesting juice.',
        explanation:
          'Both clients are hypoglycemic \u2014 the distinction is severity. The client at 52 mg/dL has altered neurological function, making immediate intervention more urgent.',
      },
      nclexKeysIntro:
        'When two clients are hypoglycemic, assess severity and symptoms:',
      nclexKeysPoints: [
        '68 mg/dL + alert = treat promptly with oral rapid-acting carbohydrate.',
        '52 mg/dL + confusion + diaphoresis = more severe and higher priority.',
        'Neurological changes from hypoglycemia are an emergency.',
      ],
      nclexKeysClosing:
        'The brain cannot store glucose \u2014 every minute of untreated neuroglycopenia risks permanent harm. Treat the confused hypoglycemic client first.',
    }),
  },

  // ── Q9 — Adult Health / Renal ──────────────────────────────────────
  {
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN reviews morning findings for four clients. Which finding requires the most immediate follow-up?',
    options: [
      'A client with chronic kidney disease whose potassium level has increased from 5.1 to 6.2 mEq/L.',
      'A client receiving hemodialysis who reports fatigue after yesterday\'s treatment.',
      'A client with nephrotic syndrome who has 2+ bilateral lower-extremity edema.',
      'A client with a urinary tract infection who reports burning during urination.',
    ],
    correctAnswer: 'A',
    rationale: composeRationale({
      majorConcept:
        'The kidneys are responsible for excreting potassium. Clients with chronic kidney disease are at increased risk for hyperkalemia because reduced renal function limits potassium elimination. A potassium level of 6.2 mEq/L is significantly elevated and can cause dangerous cardiac conduction disturbances and potentially lethal dysrhythmias.',
      correctLetter: 'A',
      correctOptionText:
        'A client with chronic kidney disease whose potassium level has increased from 5.1 to 6.2 mEq/L.',
      correctExplanation:
        'The rising potassium is concerning because hyperkalemia directly affects cardiac membrane conduction. The client may develop peaked T waves, widened QRS complexes, prolonged PR intervals, bradyarrhythmias, ventricular dysrhythmias, or cardiac arrest. The increase from 5.1 to 6.2 mEq/L also demonstrates a worsening trend. Assess the client, verify cardiac monitoring is in place, review medications and renal status, and report the result according to protocol.',
      incorrectOptions: [
        {
          letter: 'B',
          text: 'A client receiving hemodialysis who reports fatigue after yesterday\'s treatment.',
          explanation:
            'Fatigue after hemodialysis is common from fluid shifts, anemia, and underlying renal disease; warrants assessment, but isolated post-dialysis fatigue is not as immediately dangerous as severe hyperkalemia.',
        },
        {
          letter: 'C',
          text: 'A client with nephrotic syndrome who has 2+ bilateral lower-extremity edema.',
          explanation:
            'Edema in nephrotic syndrome results from hypoalbuminemia and reduced oncotic pressure; monitor weight, skin integrity, fluid status, and renal function, but isolated peripheral edema is not the highest priority.',
        },
        {
          letter: 'D',
          text: 'A client with a urinary tract infection who reports burning during urination.',
          explanation:
            'Dysuria is an expected manifestation of a lower UTI; give prescribed treatment and monitor for ascending infection signs (fever, flank pain, systemic symptoms), but it does not pose an immediate threat to cardiac stability.',
        },
      ],
      closestDistractor: {
        letter: 'C',
        text: 'A client with nephrotic syndrome who has 2+ bilateral edema.',
        explanation:
          'Fluid retention can become clinically significant, particularly if pulmonary edema develops. However, isolated peripheral edema is less immediately dangerous than potassium of 6.2 mEq/L, which can precipitate fatal dysrhythmias.',
      },
      nclexKeysIntro:
        'With renal clients, always watch potassium:',
      nclexKeysPoints: [
        'CKD + rising K\u207A + level above 6 mEq/L = dangerous hyperkalemia.',
        'Think cardiac conduction and lethal dysrhythmias.',
        'Laboratory abnormalities that can stop the heart outrank expected chronic findings.',
      ],
      nclexKeysClosing:
        'A potassium above 6.0 mEq/L in a CKD client is a "call the provider now" finding \u2014 verify ECG, restrict K\u207A intake, and prepare for calcium gluconate, insulin/dextrose, kayexalate, or dialysis per prescription.',
    }),
  },

  // ── Q10 — Safety and Infection Control / Isolation Precautions ────
  // Note: "Safety and Infection Control" is a Client Need (not a subject
  // category in the 13-enum). Mapped to 'Fundamentals' as the closest
  // subject category that covers infection control content.
  {
    category: 'Fundamentals',
    clientNeed: 'Safety and Infection Control',
    difficulty: 'medium',
    questionText:
      'The LPN/LVN observes four staff members providing care. Which situation requires immediate intervention?',
    options: [
      'A UAP wears gloves while emptying a urinary drainage bag.',
      'A nurse wears an N95 respirator when entering the room of a client with pulmonary tuberculosis.',
      'A UAP leaves the room of a client with C. difficile, removes gloves, and cleans the hands only with alcohol-based hand rub.',
      'A nurse places dedicated equipment in the room of a client on contact precautions.',
    ],
    correctAnswer: 'C',
    rationale: composeRationale({
      majorConcept:
        'Clostridioides difficile produces spores that can remain on the hands and environmental surfaces. Alcohol-based hand sanitizer does not reliably eliminate C. difficile spores. After caring for a client with suspected or confirmed C. difficile, hand hygiene with soap and water is particularly important because the mechanical action helps remove spores from the hands. Contact precautions are also required.',
      correctLetter: 'C',
      correctOptionText:
        'A UAP leaves the room of a client with C. difficile, removes gloves, and cleans the hands only with alcohol-based hand rub.',
      correctExplanation:
        'This action can contribute to transmission of C. difficile spores to other clients, staff, equipment, and environmental surfaces. The UAP should perform hand hygiene with soap and water after glove removal when caring for a client with C. difficile, especially during outbreaks or when hands may be contaminated with spores. The nurse should intervene before the UAP has contact with other clients or surfaces.',
      incorrectOptions: [
        {
          letter: 'A',
          text: 'A UAP wears gloves while emptying a urinary drainage bag.',
          explanation:
            'Appropriate \u2014 emptying a urinary drainage bag creates potential exposure to urine and contaminated equipment; gloves are indicated under standard precautions, with hand hygiene before and after glove use.',
        },
        {
          letter: 'B',
          text: 'A nurse wears an N95 respirator when entering the room of a client with pulmonary tuberculosis.',
          explanation:
            'Appropriate \u2014 pulmonary TB requires airborne precautions and a properly fitted particulate respirator (N95 or higher); the client should also be in an airborne infection isolation room when available.',
        },
        {
          letter: 'D',
          text: 'A nurse places dedicated equipment in the room of a client on contact precautions.',
          explanation:
            'Appropriate \u2014 dedicated or disposable equipment decreases transmission risk through shared devices; if equipment must be shared, clean and disinfect it appropriately before use with another client.',
        },
      ],
      closestDistractor: {
        letter: 'B',
        text: 'A nurse wears an N95 respirator for pulmonary tuberculosis.',
        explanation:
          'The N95 may appear more intensive than routine precautions, but it is exactly the correct respiratory protection for airborne tuberculosis. The unsafe practice is relying only on alcohol-based hand rub after caring for a client with C. difficile.',
      },
      nclexKeysIntro:
        'Know the isolation exceptions:',
      nclexKeysPoints: [
        'Tuberculosis \u2192 airborne \u2192 N95.',
        'Contact precautions \u2192 dedicated equipment.',
        'Urine exposure \u2192 gloves (standard precautions).',
        'C. difficile \u2192 contact precautions + soap-and-water hand hygiene (alcohol-based rub does not kill spores).',
      ],
      nclexKeysClosing:
        'The single hand-hygiene exception every LPN/LVN must know: C. difficile spores survive alcohol-based hand rub \u2014 soap and water is required.',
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
  console.error('[insert-pn-batch2][ERROR]', e);
  process.exit(1);
});
