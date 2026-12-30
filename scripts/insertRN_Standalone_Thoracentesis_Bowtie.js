/**
 * Insert RN Standalone Bow-Tie: Thoracentesis Complications — Iatrogenic Pneumothorax
 * 
 * Case Study 13 of 50 — Nursing Exam Keys platform
 * Standalone NGN bow-tie question (no CaseStudy document, no linked question).
 * 
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_Thoracentesis_Bowtie.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_Thoracentesis_Bowtie.js --apply       # insert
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
    type: 'case-study',
    caseStudyType: 'bowtie',
    programType: 'NCLEX-RN',
    category: 'Adult Health',
    clientNeed: 'Reduction of Risk Potential',
    difficulty: 'hard',
    isNextGen: true,
    isDraft: false,
    reviewed: true,
    reviewedAt: new Date(),
    reviewedBy: admin._id,
    uploadedBy: admin._id,

    scenario: `A 67-year-old client is admitted with progressive dyspnea related to a large right-sided pleural effusion. The medical history includes hypertension, chronic kidney disease, and recently diagnosed metastatic lung cancer. During the previous week, the client noticed increasing difficulty walking from the bedroom to the bathroom without stopping to catch the breath. The client also reports a nonproductive cough and a sensation of heaviness along the right side of the chest. A chest radiograph demonstrates a large right pleural effusion. At 1015, the client undergoes an ultrasound-guided right thoracentesis. The client is positioned sitting upright and leaning over the bedside table. A total of 1,100 mL of pleural fluid is removed. The client tolerates the procedure initially and states, "My chest feels lighter already." The nurse applies a sterile dressing to the puncture site and assists the client into a comfortable upright position. Twenty minutes later, the client activates the call bell. When the nurse enters the room, the client is sitting forward and appears frightened. The client says, "I suddenly can't get a full breath. It hurts on the right when I breathe in." The client then becomes increasingly restless.

CURRENT ASSESSMENT:
Temperature: 37.0\u00B0C (98.6\u00B0F)
Heart rate: 118/min
Respiratory rate: 30/min
Blood pressure: 128/74 mmHg
SpO2: 87% on room air; preprocedure SpO2 was 94%
The client has increased work of breathing. Chest expansion is reduced on the right. Breath sounds are markedly diminished over the right upper and middle lung fields compared with the postprocedure assessment. No significant bleeding is visible at the thoracentesis site. The dressing is intact. The client reports sudden sharp right-sided chest pain rated 7/10 that worsens with inspiration. The trachea appears midline. The client remains alert but increasingly anxious.`,

    questionText: `The Client Who Becomes Breathless After Thoracentesis — Complete the bow-tie by selecting: 1 condition the client is most likely experiencing, 2 actions the nurse should take, 2 parameters the nurse should monitor`,

    options: [],

    questions: [
      {
        type: 'bowtie',
        questionText: 'The Client Who Becomes Breathless After Thoracentesis — Complete the bow-tie by selecting: 1 condition the client is most likely experiencing, 2 actions the nurse should take, 2 parameters the nurse should monitor',

        bowtieCondition: [
          'Recurrent accumulation of the pleural effusion',
          'Iatrogenic pneumothorax',
          'Pulmonary embolism',
          'Hemothorax causing hemorrhagic shock'
        ],

        bowtieActions: [
          'Apply supplemental oxygen and position the client to optimize ventilation',
          'Notify the provider immediately and prepare for urgent chest imaging and possible pleural intervention',
          'Encourage forceful coughing every minute until breath sounds become equal',
          'Remove the thoracentesis dressing and probe the puncture site',
          'Place the client flat and restrict oxygen until the diagnosis is confirmed',
          'Encourage ambulation to promote re-expansion of the affected lung'
        ],

        bowtieParameters: [
          'Oxygen saturation and respiratory effort',
          'Breath sounds and symmetry of chest expansion',
          'Bowel sounds and abdominal circumference',
          'Serum sodium concentration',
          'Lower-extremity deep tendon reflexes',
          'Oral intake and stool frequency'
        ],

        correctAnswer: {
          condition: 1,
          actions: [0, 1],
          parameters: [0, 1]
        },

        options: [],
        difficulty: 'hard',
        clientNeed: 'Reduction of Risk Potential',
        category: 'Adult Health',

        rationale: `NURSING EXAM KEYS REASONING

Major Concept: Thoracentesis can improve dyspnea by removing fluid that has accumulated within the pleural space and compressed the underlying lung. However, the procedure carries complications. One important complication is pneumothorax. Air may enter the pleural space if the visceral pleura or lung is inadvertently injured during the procedure. When air accumulates between the visceral and parietal pleura, normal negative intrapleural pressure is disrupted. The affected lung may partially or completely collapse.

The critical pattern in this client is: Recent thoracentesis, plus Sudden dyspnea, plus Pleuritic chest pain, plus Acute oxygen desaturation, plus Unilateral reduction in chest expansion, plus Markedly diminished unilateral breath sounds. That cluster strongly supports pneumothorax.

Correct \u2014 Iatrogenic Pneumothorax (Condition index 1)
The timing is highly significant. The client initially improves after removal of the pleural fluid. Then, only 20 minutes later, respiratory status abruptly deteriorates. Pneumothorax following thoracentesis may result when air enters the pleural space. The right-sided findings correspond with the side of the thoracentesis, strengthening the relationship between the procedure and the new deterioration.

Why NOT Recurrent Pleural Effusion (index 0): Recurrence severe enough to produce this degree of respiratory deterioration would not typically occur suddenly within 20 minutes after 1,100 mL of fluid was removed. The timing and symptom pattern are more consistent with an acute procedural complication.

Why NOT Pulmonary Embolism (index 2): This is the CLOSEST DISTRACTOR. Both PE and pneumothorax can present with sudden dyspnea, pleuritic chest pain, tachycardia, tachypnea, and hypoxemia. However, PE does not usually cause a dramatic new unilateral reduction in chest expansion with markedly diminished breath sounds on the same side as a recent thoracic procedure. The immediate post-thoracentesis timing makes pneumothorax more likely.

Why NOT Hemothorax (index 3): The client has a blood pressure of 128/74 mmHg and remains alert. There is no current evidence of hemodynamic collapse or hemorrhagic shock.

Correct Actions:
A. Apply Supplemental Oxygen and Position to Optimize Ventilation (index 0): The SpO2 has fallen from 94% to 87%. The nurse should immediately support oxygenation. Positioning upright promotes maximal lung expansion. Oxygen treats the hypoxemia but does not remove pleural air, so it should occur while definitive evaluation is being mobilized.

B. Notify Provider and Prepare for Urgent Chest Imaging and Possible Pleural Intervention (index 1): This requires prompt escalation. Chest imaging may confirm pneumothorax. Management depends on size, symptoms, severity, and stability. This client is symptomatic and hypoxemic, so the nurse should anticipate urgent evaluation and possible pleural drainage.

Incorrect Actions: Forceful coughing (index 2) will not evacuate pleural air and may worsen pain. Removing the dressing and probing (index 3) is inappropriate and potentially harmful. Placing flat and restricting oxygen (index 4) is inappropriate for a hypoxemic client. Encouraging ambulation (index 5) is not the priority for an acutely hypoxemic client.

Correct Parameters:
A. Oxygen Saturation and Respiratory Effort (index 0): Continuously evaluate whether gas exchange is worsening. Monitor for declining SpO2, increasing respiratory rate, increasing accessory muscle use, cyanosis, and decreasing level of consciousness.

B. Breath Sounds and Symmetry of Chest Expansion (index 1): These findings help evaluate the affected lung. Monitor for further reduction or complete loss of right-sided breath sounds and worsening asymmetry.

Incorrect Parameters: Bowel sounds/abdominal circumference (index 2), serum sodium (index 3), deep tendon reflexes (index 4), and oral intake/stool frequency (index 5) do not assess the acute pleural complication.

Nursing Exam Keys CLINICAL JUDGMENT POINT: Do not automatically label every pneumothorax as a tension pneumothorax. That distinction matters. Pneumothorax means air has entered the pleural space and impaired lung expansion. Tension pneumothorax means accumulating pleural pressure has progressed to compromise mediastinal structures, venous return, and circulation. This client has strong evidence of post-thoracentesis pneumothorax, but the current blood pressure and overall hemodynamic picture do not yet demonstrate tension physiology. The nurse's job is to recognize the complication before the client reaches cardiovascular collapse.`
      }
    ],

    rationale: `NURSING EXAM KEYS REASONING

Major Concept: Thoracentesis can improve dyspnea by removing fluid that has accumulated within the pleural space and compressed the underlying lung. However, the procedure carries complications. One important complication is pneumothorax. Air may enter the pleural space if the visceral pleura or lung is inadvertently injured during the procedure. When air accumulates between the visceral and parietal pleura, normal negative intrapleural pressure is disrupted. The affected lung may partially or completely collapse.

The critical pattern in this client is: Recent thoracentesis, plus Sudden dyspnea, plus Pleuritic chest pain, plus Acute oxygen desaturation, plus Unilateral reduction in chest expansion, plus Markedly diminished unilateral breath sounds. That cluster strongly supports pneumothorax.

Correct \u2014 Iatrogenic Pneumothorax (Condition index 1)
The timing is highly significant. The client initially improves after removal of the pleural fluid. Then, only 20 minutes later, respiratory status abruptly deteriorates. Pneumothorax following thoracentesis may result when air enters the pleural space. The right-sided findings correspond with the side of the thoracentesis, strengthening the relationship between the procedure and the new deterioration.

Why NOT Recurrent Pleural Effusion (index 0): Recurrence severe enough to produce this degree of respiratory deterioration would not typically occur suddenly within 20 minutes after 1,100 mL of fluid was removed. The timing and symptom pattern are more consistent with an acute procedural complication.

Why NOT Pulmonary Embolism (index 2): This is the CLOSEST DISTRACTOR. Both PE and pneumothorax can present with sudden dyspnea, pleuritic chest pain, tachycardia, tachypnea, and hypoxemia. However, PE does not usually cause a dramatic new unilateral reduction in chest expansion with markedly diminished breath sounds on the same side as a recent thoracic procedure. The immediate post-thoracentesis timing makes pneumothorax more likely.

Why NOT Hemothorax (index 3): The client has a blood pressure of 128/74 mmHg and remains alert. There is no current evidence of hemodynamic collapse or hemorrhagic shock.

Correct Actions:
A. Apply Supplemental Oxygen and Position to Optimize Ventilation (index 0): The SpO2 has fallen from 94% to 87%. The nurse should immediately support oxygenation. Positioning upright promotes maximal lung expansion. Oxygen treats the hypoxemia but does not remove pleural air, so it should occur while definitive evaluation is being mobilized.

B. Notify Provider and Prepare for Urgent Chest Imaging and Possible Pleural Intervention (index 1): This requires prompt escalation. Chest imaging may confirm pneumothorax. Management depends on size, symptoms, severity, and stability. This client is symptomatic and hypoxemic, so the nurse should anticipate urgent evaluation and possible pleural drainage.

Incorrect Actions: Forceful coughing (index 2) will not evacuate pleural air and may worsen pain. Removing the dressing and probing (index 3) is inappropriate and potentially harmful. Placing flat and restricting oxygen (index 4) is inappropriate for a hypoxemic client. Encouraging ambulation (index 5) is not the priority for an acutely hypoxemic client.

Correct Parameters:
A. Oxygen Saturation and Respiratory Effort (index 0): Continuously evaluate whether gas exchange is worsening. Monitor for declining SpO2, increasing respiratory rate, increasing accessory muscle use, cyanosis, and decreasing level of consciousness.

B. Breath Sounds and Symmetry of Chest Expansion (index 1): These findings help evaluate the affected lung. Monitor for further reduction or complete loss of right-sided breath sounds and worsening asymmetry.

Incorrect Parameters: Bowel sounds/abdominal circumference (index 2), serum sodium (index 3), deep tendon reflexes (index 4), and oral intake/stool frequency (index 5) do not assess the acute pleural complication.

Nursing Exam Keys CLINICAL JUDGMENT POINT: Do not automatically label every pneumothorax as a tension pneumothorax. That distinction matters. Pneumothorax means air has entered the pleural space and impaired lung expansion. Tension pneumothorax means accumulating pleural pressure has progressed to compromise mediastinal structures, venous return, and circulation. This client has strong evidence of post-thoracentesis pneumothorax, but the current blood pressure and overall hemodynamic picture do not yet demonstrate tension physiology. The nurse's job is to recognize the complication before the client reaches cardiovascular collapse.`
  };

  const bowtieQ = questionData.questions[0];

  // Summary
  console.log('');
  console.log(`Type: ${questionData.type}`);
  console.log(`Case Study Type: ${questionData.caseStudyType}`);
  console.log(`Category: ${questionData.category}`);
  console.log(`Client Need: ${questionData.clientNeed}`);
  console.log(`Program: ${questionData.programType}`);
  console.log(`Difficulty: ${questionData.difficulty}`);
  console.log(`Bow-Tie Condition options: ${bowtieQ.bowtieCondition.length} (correct index: ${bowtieQ.correctAnswer.condition})`);
  console.log(`Bow-Tie Action options: ${bowtieQ.bowtieActions.length} (correct indices: [${bowtieQ.correctAnswer.actions}])`);
  console.log(`Bow-Tie Parameter options: ${bowtieQ.bowtieParameters.length} (correct indices: [${bowtieQ.correctAnswer.parameters}])`);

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
