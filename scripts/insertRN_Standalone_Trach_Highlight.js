/**
 * Insert RN Standalone Highlight: Tracheostomy Emergency
 * 
 * Case Study 11 of 50 — Nursing Exam Keys platform
 * Standalone NGN highlight question (no CaseStudy document, no linked question).
 * 
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_Trach_Highlight.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_Trach_Highlight.js --apply       # insert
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

    questionText: `A 63-year-old client is recovering on a step-down unit 5 days after extensive oral surgery for squamous cell carcinoma of the tongue. The client has a tracheostomy because postoperative swelling continues to make the upper airway unreliable. The medical history includes hypertension, type 2 diabetes mellitus, and obstructive sleep apnea. During morning assessment, the client is awake, communicates by writing, and independently uses the call bell. The tracheostomy is secured with ties. Humidified oxygen is delivered through a tracheostomy collar. At 0810, assessment findings include: Heart rate: 88/min, Respiratory rate: 18/min, Blood pressure: 132/76 mmHg, SpO2: 96% on prescribed humidified oxygen. Breath sounds are mildly coarse bilaterally. The client has a strong cough and produces a small amount of thin, pale secretions through the tracheostomy. At 0935, the nurse is assisting another client when the pulse oximetry alarm sounds. On entering the room, the nurse finds the client sitting upright, gripping the bedrails and appearing frightened. The client points repeatedly toward the tracheostomy. The nurse hears a harsh, rattling sound near the tracheostomy opening. The client coughs forcefully several times but produces almost no visible secretion.

The nurse is concerned that the client has a potentially life-threatening tracheostomy obstruction.

Highlight the 6 findings that most strongly support this conclusion.

NURSES' NOTES

The client is restless and diaphoretic.
Respirations are rapid with prominent accessory muscle use.
The tracheostomy tube remains secured at the documented position.
The nurse observes thick, dried secretions around the inner cannula.
Air movement through the tracheostomy is markedly reduced.
Breath sounds are diminished bilaterally.
SpO2 has decreased to 84% despite prescribed oxygen.
Heart rate is 126/min.
Respiratory rate is 32/min.
The client attempts to cough, but the cough produces minimal airflow.
The nurse removes the inner cannula and notes thick mucus partially obstructing its lumen.
After the inner cannula is removed, airflow improves slightly, but the client remains distressed.
The nurse attempts to pass a sterile suction catheter through the tracheostomy tube.
The suction catheter advances only a short distance before meeting resistance.`,

    correctAnswer: 'prominent accessory muscle use|thick, dried secretions around the inner cannula|Air movement through the tracheostomy is markedly reduced|SpO2 has decreased to 84% despite prescribed oxygen|the cough produces minimal airflow|The suction catheter advances only a short distance before meeting resistance',

    options: [],

    rationale: `NURSING EXAM KEYS REASONING

Major Concept: A tracheostomy bypasses the client's normal upper-airway humidification system. Normally, inspired air is warmed and humidified as it travels through the nose and upper airway. A client breathing through a tracheostomy loses much of this natural conditioning. Without adequate humidification and hydration, respiratory secretions may become thick and tenacious. Those secretions can accumulate within the inner cannula or tracheostomy tube and progressively obstruct airflow. A partial obstruction can rapidly become complete.

This client is developing a dangerous pattern: Thick secretions, followed by Reduced airflow, followed by Ineffective cough, followed by Increasing respiratory effort, followed by Hypoxemia.

The inability to pass a suction catheter through the tracheostomy is particularly concerning because it suggests that the airway lumen is obstructed or that another mechanical problem is preventing catheter passage. The nurse must recognize this as an airway emergency rather than treating the falling oxygen saturation as an isolated oxygenation problem.

Correct Findings Explained:

1. Prominent Accessory Muscle Use — Accessory muscle use indicates that the client is requiring substantially more effort to move air. The client is attempting to overcome increased airway resistance. With tracheostomy obstruction, the effective internal diameter of the tube decreases. Even a relatively small reduction in airway diameter can dramatically increase resistance to airflow. The client therefore must generate greater respiratory effort to achieve ventilation. Accessory muscle use is especially concerning when it appears suddenly in a client who was previously breathing comfortably.

2. Thick, Dried Secretions Around the Inner Cannula — This provides an important clue to the likely cause of the obstruction. Tracheostomy clients require adequate humidification because the upper airway is bypassed. Secretions that become excessively thick can accumulate within the inner cannula or tracheostomy tube. The nurse subsequently removes the inner cannula and finds mucus partially obstructing the lumen, further strengthening this interpretation. However, the client's distress does not completely resolve when the inner cannula is removed, suggesting that additional obstruction may remain within the outer tracheostomy tube or lower airway.

3. Air Movement Through the Tracheostomy Is Markedly Reduced — This is a direct airway finding. The client has a tracheostomy through which ventilation should occur. Markedly reduced airflow indicates that air is not moving effectively through the artificial airway. Possible causes include thick mucus, mucus plug, kinking, tube displacement, mechanical obstruction, or blood or secretions within the tube. Because the tube remains at its documented external position and visible thick secretions are present, mucus obstruction becomes particularly likely.

4. SpO2 Decreased to 84% Despite Prescribed Oxygen — This indicates significant hypoxemia. However, the nurse must recognize an important principle: Oxygen cannot correct an airway that is mechanically obstructed. Increasing oxygen concentration may be supportive, but oxygen still needs airflow to reach functioning alveoli. If little or no air can pass through the tracheostomy, simply increasing oxygen delivery around the tube will not solve the underlying problem. The priority is restoration of airway patency while supporting oxygenation.

5. Cough Produces Minimal Airflow — A strong cough requires the ability to move air rapidly through the airway. Earlier, the client had a strong productive cough. Now the client is making visible coughing efforts but generating little airflow. That change is highly concerning. The accompanying findings of thick secretions, reduced tracheostomy airflow, hypoxemia, and inability to advance a suction catheter suggest mechanical obstruction. An apparently forceful cough that produces little airflow should therefore be treated as a warning sign.

6. Suction Catheter Meets Resistance — This is one of the strongest clues in the entire scenario. A suction catheter should normally be capable of passing through a patent tracheostomy tube to the appropriate depth. If the catheter cannot advance, the nurse should consider obstruction by thick secretions, mucus plug, kinking, malposition, partial displacement, or other mechanical blockage. The nurse should not force the catheter through resistance. Forcing it could cause airway trauma and does not safely resolve the underlying problem. Persistent respiratory distress combined with inability to pass the catheter indicates an airway emergency requiring rapid escalation according to tracheostomy emergency procedures.

Findings Not Selected and Why:

Restlessness and Diaphoresis — These findings are concerning but less specific than the selected airway findings. Restlessness may be an early manifestation of hypoxemia. Diaphoresis can occur because of sympathetic activation and severe respiratory distress. However, neither finding specifically identifies tracheostomy obstruction.

Tracheostomy Tube Remains Secured at the Documented Position — This finding does not support obstruction directly. Instead, it helps with the differential. Because the tube appears externally positioned as expected, obvious complete displacement becomes less likely.

Diminished Bilateral Breath Sounds — This is concerning but less specific. Diminished breath sounds can occur with poor airflow caused by tracheostomy obstruction but can also occur with several other respiratory conditions. The more direct finding is the markedly reduced airflow through the tracheostomy itself.

Heart Rate 126/min — Tachycardia reflects physiologic stress. It may result from hypoxemia, anxiety, respiratory distress, pain, or sympathetic activation. It supports deterioration but does not specifically identify airway obstruction.

Respiratory Rate 32/min — Tachypnea is clinically important but nonspecific. Many respiratory emergencies can produce tachypnea. Accessory muscle use combined with poor airflow provides stronger evidence of severe mechanical airway compromise.

Closest Distractor: Restlessness and Diaphoresis. These are genuine warning signs, but the candidate must choose the most discriminating cues rather than highlighting every abnormal finding. The strongest clues are those that establish the mechanism: thick secretions plus reduced airflow plus ineffective cough plus inability to pass the suction catheter with increasing respiratory effort and severe hypoxemia.

Nursing Exam Keys CLINICAL JUDGMENT POINT: When a tracheostomy client suddenly deteriorates, think: Is the tube patent? Do not assume that oxygen therapy will solve every falling SpO2. If the airway is blocked, the oxygen cannot effectively reach the alveoli. A particularly dangerous combination is: Respiratory distress + reduced tracheostomy airflow + inability to pass a suction catheter. That combination should immediately raise concern for an obstructed or mechanically compromised tracheostomy airway.`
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
