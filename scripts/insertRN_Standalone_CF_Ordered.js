/**
 * Insert RN Standalone Drag-Drop (Ordered Response): Cystic Fibrosis — Respiratory Treatment Sequencing
 * 
 * Case Study 37 of 50 — Nursing Exam Keys platform
 * Standalone NGN drag-drop / ordered response question (no CaseStudy document, no linked question).
 * 
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_CF_Ordered.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_CF_Ordered.js --apply       # insert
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
    type: 'drag-drop',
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

    questionText: `A 24-year-old client with cystic fibrosis is hospitalized for a pulmonary exacerbation with increased cough and thick secretions. Several prescribed respiratory therapies are scheduled for the morning, and the nurse must determine the safest sequence of care.

MEDICAL HISTORY:
Primary diagnosis: Cystic fibrosis
Current problem: Pulmonary exacerbation
Chronic respiratory findings: Bronchiectasis with recurrent thick secretions
Previous respiratory cultures: Recurrent Pseudomonas aeruginosa
GI history: Pancreatic insufficiency
Home therapy: Airway-clearance therapy twice daily
Oxygen use: None at baseline

NURSES' NOTES — 0800:
Client reports increased cough and difficulty clearing thick sputum. States, \u201CMy chest feels packed with mucus this morning.\u201D Client is awake, oriented, and able to participate in airway-clearance therapy. Breakfast tray has arrived but has not been eaten.

VITAL SIGNS — 0800:
Temperature: 38.0°C
Heart rate: 104/min
Respiratory rate: 24/min
Blood pressure: 118/72 mmHg
SpO2: 92% on room air

RESPIRATORY ASSESSMENT — 0800:
Breath sounds: Coarse crackles bilaterally
Wheezing: Mild expiratory wheezing
Cough: Frequent
Sputum: Increased amount; thick, green
Work of breathing: Mildly increased
Chest expansion: Symmetric
Mental status: Alert and oriented

MEDICATION ADMINISTRATION RECORD — 0800:
Albuterol nebulization: Due
Nebulized hypertonic saline: Due
Airway-clearance therapy: Due
Inhaled antibiotic: Due
Pancreatic enzymes: Due with breakfast
IV antibiotic: Scheduled separately

PROVIDER ORDERS:
Albuterol nebulization: Administer before airway-clearance regimen
Hypertonic saline nebulization: Administer before airway clearance
Airway-clearance therapy: Perform after prescribed pre-treatment nebulizers
Inhaled antibiotic: Administer after airway clearance
Pancreatic enzymes: Administer with meals/snacks as prescribed

The nurse prepares the client's morning respiratory therapies.

Place the interventions in the best sequence.`,

    options: [
      'A. Administer the prescribed inhaled antibiotic.',
      'B. Perform prescribed airway-clearance therapy.',
      'C. Administer the prescribed bronchodilator.',
      'D. Administer nebulized hypertonic saline.'
    ],

    correctAnswer: 'C|D|B|A',

    rationale: `**Major Concept**

Cystic fibrosis produces abnormally thick respiratory secretions that are difficult to mobilize and clear. The nurse should not view these therapies as four unrelated tasks. Each intervention prepares the respiratory system for the next one.

Open the airways
↓
Hydrate/mobilize the mucus
↓
Clear the mucus
↓
Deliver the inhaled antimicrobial after the airways are cleared.

The provider's orders in this case also explicitly establish this sequence.

**Correct Step 1 — Administer the Bronchodilator (C)**

The client has mild expiratory wheezing, and the prescribed albuterol is ordered before the airway-clearance regimen. Bronchodilation helps reduce bronchoconstriction and can improve airflow before subsequent inhaled therapy and airway clearance. If the airways are narrowed, moving secretions through them becomes more difficult. Open first.

**Correct Step 2 — Administer Nebulized Hypertonic Saline (D)**

Hypertonic saline is administered before airway clearance according to the client's orders. Its purpose is to increase hydration of airway secretions and improve mucus clearance. In cystic fibrosis, airway secretions become abnormally thick and tenacious. Hydrating the airway surface can make those secretions easier to mobilize during the next step. Loosen before clearing.

**Correct Step 3 — Perform Airway-Clearance Therapy (B)**

Now the nurse helps mobilize and remove the secretions. Depending on the prescribed regimen, airway-clearance methods may include techniques or devices that promote movement of mucus toward the larger airways so it can be expectorated. This client is currently awake, oriented, and able to participate. The goal is not merely to make the mucus move — the goal is to get it out.

**Correct Step 4 — Administer the Inhaled Antibiotic (A)**

The prescribed inhaled antibiotic comes after airway clearance in this client's regimen. The nurse first reduces the mucus burden and improves airway access. Then the prescribed inhaled antimicrobial can be delivered after the airway-clearance treatment rather than immediately before mucus is actively mobilized and expelled. Clear first, then deliver the inhaled antibiotic as ordered.

**Why Other Sequences Are Incorrect**

- **Inhaled Antibiotic First**: Ignores the prescribed sequence and administers the inhaled medication before the airway-clearance process. The client's thick secretions have not yet been mobilized and removed.
- **Airway Clearance Before Bronchodilator**: Skips the ordered pretreatment. The client also has mild wheezing, making bronchodilation particularly relevant before the airway-clearance regimen.
- **Hypertonic Saline After Airway Clearance**: Reverses the intended relationship. The hypertonic saline is being used to facilitate mucus clearance and should therefore precede the airway-clearance session according to these orders.

**Closest Distractor**

Hypertonic Saline Before the Bronchodilator. A candidate may reason, \u201CThe mucus is thick, so loosen it immediately.\u201D But look at the entire chart. The client also has expiratory wheezing. And the provider specifically prescribed albuterol before the airway-clearance regimen. The bronchodilator comes first.

**Nursing Exam Keys Reasoning**

Ask: What is the REAL problem? The client has mucus that is thick, difficult to mobilize, and difficult to clear.

Now ask what each intervention accomplishes:
- Bronchodilator — OPEN the airways.
- Hypertonic saline — HYDRATE AND MOBILIZE the secretions.
- Airway clearance — MOVE AND REMOVE the mucus.
- Inhaled antibiotic — DELIVER ANTIMICROBIAL THERAPY after the airway-clearance portion of this prescribed regimen.

That gives you the sequence without relying on random memorization.

**Nursing Exam Keys Pathophysiology**

Cystic fibrosis results from dysfunction of the CFTR protein. Abnormal chloride and water movement across epithelial surfaces contributes to dehydrated, thick secretions. In the respiratory system: thick mucus accumulates → mucociliary clearance becomes impaired → secretions remain in the airways → bacteria can persist → recurrent infection and inflammation develop → airway damage progresses → bronchiectasis can develop. This creates a cycle: mucus → infection → inflammation → airway injury → more secretion problems. Airway clearance is therefore a major component of respiratory management.

**Nursing Exam Keys Pseudomonas Pearl**

The client's history of recurrent Pseudomonas aeruginosa is clinically important. Chronic or recurrent respiratory infection with organisms such as Pseudomonas can occur in cystic fibrosis because abnormal mucus clearance creates an environment in which organisms can persist. But do not make this mistake: green sputum does not automatically mean Pseudomonas. Sputum appearance alone cannot identify the organism. Culture data and the clinical picture guide antimicrobial management.

**Nursing Exam Keys Nutrition Connection**

Notice another medication on the MAR: pancreatic enzymes. Cystic fibrosis is not only a lung disease. Thick secretions can obstruct pancreatic ducts and contribute to pancreatic insufficiency. The client may therefore have difficulty digesting and absorbing nutrients, particularly fats. Pancreatic enzyme replacement is administered with meals or snacks as prescribed so the enzymes are available when food reaches the gastrointestinal tract. That means the nurse should coordinate the client's respiratory treatments, breakfast, and enzyme administration thoughtfully.

**Nursing Exam Keys Priority Trap**

Do not become so focused on completing scheduled treatments that you stop assessing the client. This client is currently stable enough to participate in the planned regimen. But suppose the chart instead showed SpO2 rapidly falling, severe respiratory distress, altered mental status, exhaustion, or inability to clear the airway. Then the priority changes. You would no longer ask, \u201CWhich scheduled nebulizer comes first?\u201D You would ask, \u201CWhat does this client need right now to maintain airway and breathing?\u201D Scheduled sequencing applies to a sufficiently stable client. Instability always changes priority.

**Nursing Exam Keys Final Takeaway**

For the regimen prescribed in this case, remember: OPEN → HYDRATE → CLEAR → TREAT

Bronchodilator
↓
Hypertonic saline
↓
Airway-clearance therapy
↓
Inhaled antibiotic

Do not memorize medications as isolated facts. Ask what each treatment is trying to accomplish and how one intervention prepares the respiratory system for the next.`
  };

  // Summary
  console.log('');
  console.log(`Type: ${questionData.type}`);
  console.log(`Category: ${questionData.category}`);
  console.log(`Client Need: ${questionData.clientNeed}`);
  console.log(`Program: ${questionData.programType}`);
  console.log(`Difficulty: ${questionData.difficulty}`);
  console.log(`Options: ${questionData.options.length}`);
  console.log(`Correct answer segments: ${questionData.correctAnswer.split('|').length}`);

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
