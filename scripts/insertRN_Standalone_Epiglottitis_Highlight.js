/**
 * Insert RN Standalone Highlight: Acute Epiglottitis / Upper Airway Obstruction
 * 
 * Case 20 — Nursing Exam Keys platform
 * Standalone NGN highlight question (no CaseStudy document, no linked question).
 * 
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_Epiglottitis_Highlight.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_Epiglottitis_Highlight.js --apply       # insert
 */

const mongoose = require('mongoose');
const Question = require('../server/models/Question');
const User = require('../server/models/user');

const MONGO_URI = 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys?retryWrites=true&w=majority';
const SUPERADMIN_EMAIL = 'oluwalayomi2011@gmail.com';
const APPLY = process.argv.includes('--apply');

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

  const questionData = {
    type: 'highlight',
    programType: 'NCLEX-RN',
    category: 'Adult Health',
    clientNeed: 'Physiological Adaptation',
    difficulty: 'hard',
    isNextGen: true,
    isDraft: false,
    reviewed: true,
    reviewedAt: new Date(),
    reviewedBy: admin._id,
    uploadedBy: admin._id,

    questionText: `A 32-year-old client is rushed to the emergency department by a roommate because of rapidly worsening throat pain and difficulty breathing. The client has no history of chronic respiratory disease. Medical history includes seasonal allergies and gastroesophageal reflux disease. The roommate tells the triage nurse, "He complained that his throat hurt this morning, but a few hours ago everything suddenly got much worse. Now he barely wants to talk." Earlier in the day, the client visited an urgent care clinic and was told that the symptoms were probably viral pharyngitis. No throat culture was obtained. At the emergency department, the client walks into the triage area leaning forward, keeps the mouth slightly open, and appears frightened. The nurse asks the client to sit back against the examination chair. The client immediately shakes the head and writes on a phone, "I breathe better sitting forward."

Highlight the 7 findings that most strongly indicate impending upper airway compromise and require immediate escalation of care.

NURSES' NOTES

The client is sitting upright and leaning forward with the neck extended. The client appears anxious and avoids speaking because swallowing and phonation worsen the throat pain. Temperature is 39.1\u00B0C (102.4\u00B0F), heart rate 126/min, respiratory rate 30/min, blood pressure 138/82 mmHg, and SpO2 is 91% on room air. The client frequently spits saliva into a basin and appears unable to swallow secretions comfortably. Voice is muffled and described by the roommate as "different from normal." A faint high-pitched inspiratory sound is audible when the client takes a deeper breath. Breath sounds are otherwise clear bilaterally. No wheezing is heard. The client reports severe throat pain rated 9/10 but has only minimal visible redness of the anterior oral cavity. No obvious tonsillar exudate is seen. The client repeatedly reaches toward the throat and becomes increasingly restless when asked to recline.`,

    correctAnswer: 'Sitting upright and leaning forward with the neck extended|SpO2 91% on room air|Frequently spits saliva into a basin and appears unable to swallow secretions comfortably|Voice is muffled|A faint high-pitched inspiratory sound is audible|Severe throat pain rated 9/10 but has only minimal visible redness|Becomes increasingly restless when asked to recline',

    options: [],

    rationale: `**Major Concept**

This client does not simply have a painful throat. The pattern suggests acute supraglottic inflammation with impending upper airway obstruction, highly concerning for acute epiglottitis or another rapidly progressive supraglottic process. The critical issue is not whether the throat infection is viral or bacterial. The critical issue is: Can the client continue moving air through the upper airway? As swelling develops around the epiglottis and surrounding supraglottic tissues, the diameter of the upper airway narrows. Airflow resistance increases dramatically. A client may compensate for a period of time by sitting upright, extending the neck, and increasing respiratory effort. But relatively small additional increases in edema can cause a severe reduction in airflow.

**Correct \u2014 Sitting Upright and Leaning Forward With the Neck Extended**

This is an extremely important cue. The client is instinctively choosing a position that helps maximize upper-airway patency. The classic tripod-type posture should not be dismissed as anxiety or discomfort. A client who refuses to lie down because breathing becomes more difficult may be using positioning to preserve an already compromised airway. Forcing the client supine could worsen obstruction.

**Correct \u2014 SpO2 91% on Room Air**

The oxygen saturation indicates impaired oxygenation. More importantly, this is occurring in a client with signs of upper-airway narrowing. Hypoxemia suggests that the obstruction is beginning to interfere with effective gas exchange.

**Correct \u2014 Inability to Swallow Secretions / Frequent Spitting**

The client is avoiding swallowing because the inflamed upper-airway structures make swallowing painful and difficult. Pooling secretions may occur as obstruction worsens. Drooling or repeatedly spitting secretions in an acutely ill client with severe throat pain should immediately raise concern for significant upper-airway disease.

**Correct \u2014 Muffled Voice**

A change in voice quality suggests involvement of structures around the pharynx and larynx. A muffled or altered voice in combination with severe throat pain, difficulty swallowing, drooling, stridor, and positional breathing difficulty is significantly more concerning than ordinary uncomplicated pharyngitis.

**Correct \u2014 High-Pitched Inspiratory Sound**

This describes stridor. Stridor is caused by turbulent airflow through a narrowed upper airway. It is fundamentally different from wheezing. Stridor is usually louder during inspiration and suggests narrowing of the upper airway. Wheezing is more often associated with lower-airway narrowing such as asthma or COPD. This client has clear lung fields without wheezing, which helps localize the problem above the intrathoracic bronchi.

**Correct \u2014 Severe Throat Pain With Minimal Visible Oral Findings**

The client describes extreme throat pain, yet routine inspection of the visible oral cavity does not reveal findings severe enough to explain the symptoms. That discrepancy should make the nurse consider pathology deeper within the upper airway. The epiglottis and supraglottic structures cannot be adequately assessed by simply looking at the anterior mouth.

**Correct \u2014 Increasing Restlessness When Asked to Recline**

Restlessness may be an early manifestation of hypoxemia. It also shows that the client experiences worsening breathing difficulty when the current airway-preserving position is disrupted. The client is effectively telling the nurse: This position is helping me breathe.

**Findings Not Highlighted**

Temperature 39.1\u00B0C supports an acute inflammatory or infectious process but is less directly related to the immediate airway threat. Heart rate 126/min reflects physiologic stress but is nonspecific. Respiratory rate 30/min is important but less specific for upper-airway obstruction compared with stridor, secretion intolerance, and positional difficulty. Clear breath sounds do not reassure the nurse \u2014 the obstruction is above the lower airways. Absence of wheezing actually helps direct the nurse away from lower-airway bronchospasm.

**CLOSEST DISTRACTOR \u2014 Severe Streptococcal Pharyngitis**

Streptococcal pharyngitis can cause fever, severe throat pain, difficulty swallowing, and tender cervical lymph nodes. But uncomplicated pharyngitis should not typically cause stridor, inability to handle secretions, tripod-type positioning, hypoxemia, marked voice alteration, and worsening breathing when supine. Those findings move the problem from painful throat infection to potential airway emergency.

**NURSING EXAM KEYS REASONING**

The major trap is anchoring on: Sore throat + fever = pharyngitis. Instead, build the pattern: Severe rapidly progressive throat pain, difficulty swallowing secretions, muffled voice, tripod-type posture, stridor, increasing positional respiratory difficulty, hypoxemia \u2192 Upper-airway obstruction until proven otherwise.

**Nursing Exam Keys CLINICAL JUDGMENT POINT**

One of the most dangerous mistakes in respiratory assessment is assuming that loud respiratory distress must come from the lungs. This client's lungs may sound relatively clear. The problem is higher. Think anatomically: Nose and mouth \u2192 Pharynx \u2192 Supraglottic structures and epiglottis (OBSTRUCTION HERE) \u2192 Laryngeal opening \u2192 Trachea \u2192 Bronchi and lungs. If airflow cannot pass through the upper airway, normal lower-airway breath sounds will eventually disappear because very little air is reaching the lungs.

**Nursing Exam Keys DETERIORATION WARNING**

Stridor itself is alarming. But an even more dangerous change can occur if a client with severe upper-airway obstruction becomes less noisy, more fatigued, more somnolent, cyanotic, unable to speak, or develops markedly reduced air movement. Do not automatically interpret decreasing stridor as improvement. If the airway becomes almost completely obstructed, there may no longer be enough airflow to generate loud stridor. Quiet can be catastrophic. Always ask: Is the client truly improving, or is the client losing the ability to compensate?`
  };

  // Summary
  console.log('');
  console.log(`Type: ${questionData.type}`);
  console.log(`Category: ${questionData.category}`);
  console.log(`Client Need: ${questionData.clientNeed}`);
  console.log(`Program: ${questionData.programType}`);
  console.log(`Difficulty: ${questionData.difficulty}`);
  console.log(`Correct Answer (pipe-joined phrases): ${questionData.correctAnswer}`);

  // Check duplicate
  const existing = await Question.findOne({
    questionText: questionData.questionText,
    type: questionData.type
  });
  if (existing) {
    console.log('');
    console.log(`ALREADY EXISTS: ${existing._id}`);
    await mongoose.disconnect();
    return;
  }

  if (!APPLY) {
    console.log('');
    console.log('Dry-run complete. Use --apply to insert.');
    await mongoose.disconnect();
    return;
  }

  // Insert
  const saved = await Question.create(questionData);
  console.log('');
  console.log(`INSERTED! Question ID: ${saved._id}`);

  // Update admin question count
  await User.updateOne(
    { _id: admin._id },
    { $inc: { questionsUploaded: 1 } }
  );
  console.log('Admin question count incremented by 1.');

  await mongoose.disconnect();
  console.log('Done.');
}

main().catch(err => {
  console.error('FATAL:', err);
  mongoose.disconnect();
  process.exit(1);
});
