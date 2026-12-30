/**
 * Insert RN Standalone SATA: Total Laryngectomy / Airway Emergency
 * 
 * Case 17 — Nursing Exam Keys platform
 * Standalone NGN SATA question (no CaseStudy document, no linked question).
 * 
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_Laryngectomy_SATA.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_Laryngectomy_SATA.js --apply       # insert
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
    type: 'sata',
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

    questionText: `A 64-year-old client is recovering on a surgical step-down unit 3 days after a total laryngectomy with permanent tracheal stoma for advanced laryngeal cancer. The medical history includes hypertension, type 2 diabetes mellitus, and a 35-pack-year smoking history. During handoff, the nurse reports that the client communicates using a writing board and has been learning postoperative stoma care. The nurse also reports: "The client doesn't have a tracheostomy tube. The surgeon says the stoma is the permanent airway." Humidified oxygen is being delivered over the stoma. A bedside sign reads: TOTAL LARYNGECTOMY — AIRWAY VIA NECK STOMA. Emergency suction equipment and appropriate airway supplies are available at the bedside. At 1430, the nurse assists the client to a chair. Twenty minutes later, the client suddenly becomes restless and begins pointing urgently toward the neck. A newly hired staff member enters first and sees the client's oxygen saturation falling. Believing the client has a conventional tracheostomy, the staff member removes the oxygen device from the stoma and places a nonrebreather mask over the client's nose and mouth. The client becomes increasingly distressed. When the primary nurse arrives, the client is cyanotic around the lips and appears panicked. Heart rate: 128/min. Respiratory rate: 32/min with visible respiratory effort through the stoma. Blood pressure: 154/88 mmHg. SpO2: 78%. The client is awake but extremely restless. Very little air movement is felt at the stoma. Thick, dried secretions are visible near the stoma opening. The client attempts to cough, but only a small amount of air and thick mucus exit through the stoma. The oral cavity is clear. No airflow is felt from the nose or mouth during respiratory effort. Breath sounds are markedly diminished bilaterally.

Which actions should the nurse take immediately? Select all that apply.`,

    options: [
      'A. Reapply high-concentration humidified oxygen directly over the neck stoma.',
      'B. Assess the stoma for obstruction and suction the airway using appropriate technique.',
      'C. Activate rapid-response/emergency assistance because the client has severe hypoxemia and signs of airway compromise.',
      'D. Continue oxygen by face mask because oxygen delivered through the mouth can enter the lungs.',
      'E. Prepare for emergency ventilation through the stoma if spontaneous ventilation becomes inadequate.',
      'F. Attempt oral endotracheal intubation if the oxygen saturation continues to decrease.'
    ],

    correctAnswer: ['A', 'B', 'C', 'E'],

    rationale: `**Major Concept**

This question depends on one anatomical fact: A client who has undergone a total laryngectomy breathes through the neck stoma. During a total laryngectomy, the larynx is removed and the trachea is surgically separated from the upper airway and brought forward to create a permanent neck stoma. Therefore, the client's pulmonary airway is no longer connected to the nose and mouth. This is fundamentally different from a conventional tracheostomy. In a client with a tracheostomy, the upper airway may remain anatomically connected to the lungs depending on the underlying condition and airway configuration. In a client with a total laryngectomy, the stoma IS the airway. That distinction determines nearly every answer in this question.

**Correct — A. Reapply High-Concentration Humidified Oxygen Directly Over the Neck Stoma**

This is an immediate priority. The client's SpO2 is 78%. The oxygen source must be directed to the route that actually communicates with the lungs. For this client, that route is the stoma. A face mask over the nose and mouth cannot effectively oxygenate a total laryngectomy client whose upper airway is no longer connected to the tracheobronchial tree. Humidification is particularly important because the normal upper airway is bypassed. Without adequate humidification, secretions can become thick and form crusts or mucus plugs. That is exactly what the nurse sees in this case.

**Correct — B. Assess the Stoma for Obstruction and Suction the Airway**

The nurse must address the suspected mechanical obstruction. The critical cues are: very little airflow through the stoma, visible thick dried secretions, ineffective cough, severe desaturation, markedly diminished breath sounds. These findings strongly suggest that secretions are interfering with airflow. Appropriate suctioning may remove mucus and restore airway patency. The purpose is not merely to clean the stoma. The purpose is to restore airflow through the client's only pulmonary airway.

**Correct — C. Activate Rapid-Response/Emergency Assistance**

This client is severely unstable. SpO2 is 78%. The client is cyanotic, restless, and experiencing significant respiratory distress. Air movement through the stoma is minimal. The nurse should simultaneously initiate immediate airway interventions and mobilize additional emergency resources. Severe airway compromise can progress rapidly to profound hypoxemia, bradycardia, loss of consciousness, and cardiac arrest.

**Correct — E. Prepare for Emergency Ventilation Through the Stoma**

If the client cannot maintain adequate spontaneous ventilation, assisted ventilation must be provided through the airway that communicates with the lungs. For a total laryngectomy client, that is the neck stoma. The central NCLEX concept is straightforward: Ventilate the lungs through the stoma, not through the mouth.

**Incorrect — D. Continue Oxygen by Face Mask**

This is incorrect and potentially dangerous because it delays effective oxygen delivery. The client does not have a patent anatomical pathway from the nose and mouth to the lungs after total laryngectomy. The client could receive an apparently perfect face-mask seal while continuing to become profoundly hypoxemic. This is why identification of a laryngectomy stoma is so important during an emergency.

**Incorrect — F. Attempt Oral Endotracheal Intubation**

After a total laryngectomy, the mouth and pharynx no longer provide a route into the trachea. An oral endotracheal tube cannot be passed through the mouth into the lungs because the normal upper-airway-to-trachea connection has been surgically separated. Attempting oral intubation wastes critical time during a severe hypoxemic emergency and can cause trauma. If an advanced airway is required, appropriately trained personnel manage the airway through the stoma.

**CLOSEST DISTRACTOR — D. Continue Oxygen by Face Mask**

This distractor is intentionally dangerous because it relies on a deeply learned emergency response: Hypoxemia → apply oxygen mask. That action is usually reasonable. But NCLEX questions test whether the candidate can adapt standard interventions to altered anatomy. The nurse must first ask: Where is this client's airway? For this client, the nose and mouth are NOT connected to the lungs. The neck stoma IS connected directly to the trachea and lungs. The face mask is therefore positioned over a route that cannot ventilate the lungs.

**NURSING EXAM KEYS REASONING**

Do not confuse these two clients:

Tracheostomy Client: The trachea contains a surgically created opening. The larynx may still be present. Depending on the underlying condition and anatomy, the upper airway may remain connected to the lower respiratory tract.

Total Laryngectomy Client: The larynx has been removed. The trachea has been permanently redirected to the neck. The upper and lower airways are separated. The client is a neck breather.

Therefore: Oxygen → stoma. Suction → stoma. Emergency ventilation → stoma. Advanced airway access → through the stoma. NOT through the mouth.

The client developed the emergency because: Total laryngectomy → upper airway bypassed → loss of normal warming and humidification → secretions become thick → dried mucus accumulates → airflow decreases → cough becomes ineffective → ventilation deteriorates → SpO2 falls → cyanosis develops. This is why humidification is not simply a comfort measure in these clients. It contributes directly to airway maintenance.

**Nursing Exam Keys PRIORITY**

When you see a postoperative client with a neck opening, do not automatically assume tracheostomy. Determine whether the client has a tracheostomy or a total laryngectomy. That anatomical distinction can completely change emergency airway management.`
  };

  // Summary
  console.log('');
  console.log(`Type: ${questionData.type}`);
  console.log(`Category: ${questionData.category}`);
  console.log(`Client Need: ${questionData.clientNeed}`);
  console.log(`Program: ${questionData.programType}`);
  console.log(`Difficulty: ${questionData.difficulty}`);
  console.log(`Options: ${questionData.options.length}`);
  console.log(`Correct Answers: [${questionData.correctAnswer.join(', ')}]`);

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
