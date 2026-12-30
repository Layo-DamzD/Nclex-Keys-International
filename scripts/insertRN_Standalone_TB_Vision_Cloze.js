/**
 * Insert RN Standalone Cloze Drop-Down: Case 25 — TB Treatment Vision Changes
 * 
 * Case 25 of 50 — Nursing Exam Keys platform
 * Standalone NGN cloze-dropdown question (no CaseStudy document, no linked question).
 * 
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_TB_Vision_Cloze.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_Standalone_TB_Vision_Cloze.js --apply       # insert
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
    type: 'cloze-dropdown',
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

    scenario: `A client diagnosed with pulmonary tuberculosis 6 weeks ago is currently on a four-drug antitubercular regimen. Medical history includes type 2 diabetes mellitus controlled with metformin. No kidney or liver disease, occasional alcohol use, and no known drug allergies.

Medications on the MAR: Isoniazid, Rifampin, Pyrazinamide, Ethambutol, and Pyridoxine.

Nurses Notes 0900: Client reports blurred vision developing over the past several days. States, "Colors don't look right anymore. Red and green are harder for me to tell apart." Denies eye trauma or drainage. Reports mild tingling in both feet intermittently since treatment began. Notes that urine and tears have been orange-red since starting therapy. Denies persistent nausea, right upper quadrant pain, or jaundice.

Vitals: T 36.9°C, HR 82, RR 16, BP 124/76, SpO2 97% on room air.

Labs: AST 35, ALT 38, Total bilirubin 0.8, Cr 0.9, Hgb 13.8.`,

    questionText: 'Complete the sentences by selecting the most appropriate options.',

    clozeTemplate: "The client's new {{blank1}} is most concerning for an adverse effect associated with {{blank2}}. The nurse should {{blank3}}. The client's {{blank4}} is an expected effect associated with rifampin and should be distinguished from the dangerous visual finding.",

    clozeBlanks: [
      {
        key: 'blank1',
        options: [
          'blurred vision with impaired red-green color discrimination',
          'orange-red urine and tears',
          'intermittent tingling of both feet'
        ],
        correctAnswer: 'blurred vision with impaired red-green color discrimination'
      },
      {
        key: 'blank2',
        options: [
          'ethambutol',
          'rifampin',
          'pyridoxine'
        ],
        correctAnswer: 'ethambutol'
      },
      {
        key: 'blank3',
        options: [
          'promptly notify the prescribing clinician and anticipate evaluation of visual function',
          'reassure the client that the visual changes are harmless',
          'instruct the client to discontinue all tuberculosis medications permanently without further evaluation'
        ],
        correctAnswer: 'promptly notify the prescribing clinician and anticipate evaluation of visual function'
      },
      {
        key: 'blank4',
        options: [
          'orange-red discoloration of body fluids',
          'blurred vision',
          'altered color discrimination'
        ],
        correctAnswer: 'orange-red discoloration of body fluids'
      }
    ],

    correctAnswer: {
      blank1: 'blurred vision with impaired red-green color discrimination',
      blank2: 'ethambutol',
      blank3: 'promptly notify the prescribing clinician and anticipate evaluation of visual function',
      blank4: 'orange-red discoloration of body fluids'
    },

    options: [],

    rationale: `NURSING EXAM KEYS REASONING

**Major Concept**: Separating expected medication effects from potentially serious adverse effects. The client takes multiple antitubercular medications — the nurse must identify which drug matches which finding and prioritize the dangerous one.

**Blank 1: Blurred Vision with Impaired Red-Green Color Discrimination**

Among the client's reported symptoms, blurred vision combined with difficulty distinguishing red from green is the most concerning new finding. This is not a vague or nonspecific complaint — impaired red-green color discrimination is a hallmark of optic neuropathy. The client is 6 weeks into antitubercular therapy, which is the typical timeframe for ethambutol-associated optic neuritis to manifest.

The distractor "orange-red urine and tears" is visually dramatic — clients often describe it as "my urine looks like blood" — but it is a well-known, harmless effect of rifampin. The NCLEX tests whether the nurse can resist the temptation to focus on the most dramatic-looking finding and instead identify the one that signals actual tissue toxicity.

The distractor "intermittent tingling of both feet" reflects peripheral neuropathy, which is associated with isoniazid (pyridoxine is co-prescribed to reduce this risk). The client also has type 2 diabetes, which independently causes peripheral neuropathy, making this finding multifactorial. It requires assessment but is not the priority over a developing optic neuropathy.

**Blank 2: Ethambutol**

The NCLEX association is direct: **Ethambutol = Eyes**. Ethambutol causes dose-dependent optic neuropathy (optic neuritis), presenting as decreased visual acuity, blurred vision, loss of color vision (particularly red-green discrimination), and central scotomas. This adverse effect is the reason baseline and serial visual acuity and color vision testing are recommended during ethambutol therapy.

The distractor "rifampin" causes red-orange discoloration of body fluids (urine, tears, sweat, saliva) and can stain soft contact lenses. It does not cause optic neuropathy.

The distractor "pyridoxine" (vitamin B6) is actually the protective agent co-prescribed with isoniazid to prevent peripheral neuropathy — it is not associated with visual disturbances.

**Blank 3: Promptly Notify the Prescribing Clinician and Anticipate Evaluation of Visual Function**

Ethambutol-induced optic neuropathy can progress to permanent vision loss if the drug is continued. The nurse must escalate this finding promptly. The clinician will likely order formal visual acuity testing, color vision testing (Ishihara color plates), and may hold or discontinue ethambutol pending ophthalmology evaluation. This is not a finding the nurse manages independently or reassures the client about.

The distractor "reassure the client that the visual changes are harmless" is dangerous. While the orange-red body fluids are harmless, visual changes on ethambutol are not — they signal optic nerve toxicity.

The distractor "instruct the client to discontinue all tuberculosis medications permanently without further evaluation" is inappropriate on multiple levels. The nurse does not have the authority to discontinue prescribed medications. Abrupt cessation of all TB drugs without clinician guidance risks treatment failure and drug resistance. Only the prescribing clinician should determine which medication to modify.

**Blank 4: Orange-Red Discoloration of Body Fluids**

Rifampin reliably causes red-orange discoloration of urine, tears, sweat, and saliva. This is an expected, benign effect that should be explained to the client at treatment initiation. The clinical significance here is the contrast: the visually alarming orange-red urine is safe, while the subtle visual changes (blurred vision, color discrimination loss) are dangerous.

The distractors "blurred vision" and "altered color discrimination" describe the ethambutol adverse effect, not the expected rifampin effect.

**Key Distinctions**

- **Expected does not mean ignore all symptoms.** The nurse must evaluate each symptom individually against the known effect profile of each medication.
- **Dramatic does not automatically mean dangerous.** Orange-red urine looks alarming but is benign. Subtle visual changes look minor but can indicate permanent nerve damage.
- **Liver labs are normal** (AST 35, ALT 38, bilirubin 0.8) — hepatotoxicity, a concern with isoniazid, rifampin, and pyrazinamide, is not the current priority.
- **Ethambutol = Eyes, Rifampin = Red fluids, Isoniazid = Neuropathy (prevent with pyridoxine), Pyrazinamide = Hepatotoxicity/Uric acid.** These NCLEX associations are high-yield and directly tested.`
  };

  // Summary
  console.log('');
  console.log(`Type: ${questionData.type}`);
  console.log(`Category: ${questionData.category}`);
  console.log(`Client Need: ${questionData.clientNeed}`);
  console.log(`Program: ${questionData.programType}`);
  console.log(`Difficulty: ${questionData.difficulty}`);
  console.log(`Cloze Blanks: ${questionData.clozeBlanks.length}`);
  questionData.clozeBlanks.forEach((b, i) => {
    console.log(`  ${b.key}: ${b.correctAnswer} (from ${b.options.length} options)`);
  });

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
