/**
 * Insert Nursing Exam Keys — Generate Solutions Master Batch (2 NGN Bow-Tie + 15 SATA)
 *
 * Nursing Exam Keys platform — clientNeed: "Generate Solutions" (and the two
 * bow-tie items use the matching physiological/safety client needs of the scenario).
 *
 * Structure:
 *  • Q1  NGN bow-tie — Euglycemic DKA in Pregnancy (case-study wrapper)
 *  • Q2  NGN bow-tie — Perforated Appendicitis & Peritonitis (case-study wrapper)
 *  • Q3–Q17 SATA — Generate Solutions scenarios (DKA, pulm edema, severe
 *    preeclampsia, upper GI bleed, epiglottitis, sepsis, stroke, SIADH,
 *    thyroidectomy hematoma, hyperkalemia, C. diff, TB, neutropenia,
 *    CLABSI prevention, meningococcal meningitis)
 *
 * Bow-tie shape (matches platform grading in studentController.js):
 *   correctAnswer = { condition, actionLeft, actionRight, parameterLeft, parameterRight }
 *   each value is the FULL option string (including "A. " prefix).
 *
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertGenerateSolutions_MasterBatch.js          # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertGenerateSolutions_MasterBatch.js --apply   # insert
 */

const mongoose = require('mongoose');
const Question = require('../server/models/Question');
const User = require('../server/models/user');

const MONGO_URI = 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys?retryWrites=true&w=majority';
const SUPERADMIN_EMAIL = 'oluwalayomi2011@gmail.com';
const APPLY = process.argv.includes('--apply');

// Canonical platform constants (see Question.js enum)
const GS    = 'Generate Solutions';     // clientNeed for SATA items
const PSI   = 'Physiological Adaptation';
const PA    = 'Physiological Adaptation';
const SIC   = 'Safety and Infection Control';
const ADULT = 'Adult Health';
const MAT   = 'Maternal & Newborn Health';
const PEDS  = 'Pediatrics';

const questions = [

  // ══════════════════════════════════════════════════════════════
  // QUESTION 1 — NGN BOW-TIE — Euglycemic DKA in Pregnancy
  // ══════════════════════════════════════════════════════════════
  {
    type: 'case-study',
    caseStudyType: 'bowtie',
    programType: 'NCLEX-RN',
    category: MAT,
    clientNeed: GS,
    difficulty: 'hard',
    isNextGen: true,

    scenario: `A 29-year-old client, gravida 2 para 1, at 27 weeks of gestation presents to the obstetric emergency unit with a 2-day history of nausea, urinary frequency, lower abdominal discomfort, and progressively decreased oral intake.

The client has type 1 diabetes mellitus managed with an insulin pump.

The client states: "My pump site came loose sometime during the night. I replaced it this morning, but I also took less insulin because I haven't been eating much."

The client estimates that insulin delivery may have been interrupted for approximately 8 hours.

ASSESSMENT FINDINGS
• Temperature: 38.1°C (100.6°F)
• Heart rate: 118/min
• Blood pressure: 102/64 mm Hg
• Respiratory rate: 26/min and deep
• SpO₂: 98% on room air
• Dry oral mucous membranes
• Mild suprapubic tenderness
• Mild right costovertebral-angle tenderness
• Fetal heart rate: 168/min
The client reports fetal movements are present but have become less frequent than usual.

LABORATORY RESULTS
• Blood glucose: 186 mg/dL
• Sodium: 132 mEq/L
• Potassium: 4.8 mEq/L
• Bicarbonate: 14 mEq/L
• Anion gap: 19 mEq/L
• Venous pH: 7.27
• Serum beta-hydroxybutyrate: 4.2 mmol/L
• Lactate: 1.6 mmol/L

URINALYSIS
• Leukocyte esterase: Positive
• Nitrites: Positive
• WBCs: 25–30/high-power field
• Ketones: Moderate`,

    questionText: 'Complete the bow-tie: select ONE most likely condition, TWO priority nursing actions, and TWO parameters to monitor.',

    options: [],

    questions: [
      {
        type: 'bowtie',
        questionText: 'Complete the bow-tie: select ONE most likely condition, TWO priority nursing actions, and TWO parameters to monitor.',

        bowtieCondition: [
          'A. Acute pyelonephritis with dehydration and secondary starvation ketosis',
          'B. Euglycemic diabetic ketoacidosis precipitated by interrupted insulin delivery and urinary infection',
          'C. Pregnancy-associated starvation ketoacidosis caused primarily by reduced carbohydrate intake',
          'D. Sepsis-associated high-anion-gap metabolic acidosis caused by pyelonephritis'
        ],

        bowtieActions: [
          'A. Initiate prescribed isotonic IV fluid replacement and reassess maternal hemodynamic status and urine output frequently.',
          'B. Prepare to initiate IV insulin according to the DKA protocol, with dextrose added as prescribed to permit continued insulin therapy while preventing hypoglycemia.',
          'C. Administer a subcutaneous rapid-acting insulin correction dose based only on the current blood glucose of 186 mg/dL.',
          'D. Withhold insulin until the blood glucose rises above 250 mg/dL because insulin treatment at the current glucose level may cause hypoglycemia.'
        ],

        bowtieParameters: [
          'A. Serial serum beta-hydroxybutyrate, bicarbonate, and anion gap',
          'B. Maternal serum potassium and cardiac rhythm',
          'C. Urine nitrites until the result becomes negative',
          'D. Fetal heart rate as the sole indicator that maternal ketoacidosis has resolved'
        ],

        correctAnswer: {
          condition: 'B. Euglycemic diabetic ketoacidosis precipitated by interrupted insulin delivery and urinary infection',
          actionLeft: 'A. Initiate prescribed isotonic IV fluid replacement and reassess maternal hemodynamic status and urine output frequently.',
          actionRight: 'B. Prepare to initiate IV insulin according to the DKA protocol, with dextrose added as prescribed to permit continued insulin therapy while preventing hypoglycemia.',
          parameterLeft: 'A. Serial serum beta-hydroxybutyrate, bicarbonate, and anion gap',
          parameterRight: 'B. Maternal serum potassium and cardiac rhythm'
        },

        options: [],
        difficulty: 'hard',
        clientNeed: GS,
        category: MAT,

        rationale: `MAJOR CONCEPT
Diabetic ketoacidosis during pregnancy may occur at substantially lower glucose concentrations than classic DKA outside pregnancy. Pregnancy is a relatively ketogenic state, and current diabetes standards recognize that pregnant clients can develop euglycemic DKA with glucose below 200 mg/dL. The decisive pattern is type 1 diabetes + loss of basal insulin + metabolic acidemia + ketonemia + elevated anion gap — NOT the absolute glucose value.

CORRECT CONDITION
B — Euglycemic DKA precipitated by interrupted insulin delivery and urinary infection. The glucose of 186 mg/dL does not exclude DKA. The strongest pattern is type 1 diabetes + 8-hour insulin interruption + pH 7.27 + HCO₃⁻ 14 + anion gap 19 + beta-hydroxybutyrate 4.2 mmol/L. The UTI (fever, nitrites, pyuria, CVA tenderness) is a likely precipitating illness, not a competing diagnosis.

CORRECT ACTIONS
A — Initiate prescribed isotonic IV fluid replacement with frequent reassessment. DKA causes volume depletion (tachycardia, dry mucosa, relative hypotension, osmotic diuresis); restoring intravascular volume supports maternal blood pressure, renal perfusion, glucose/ketone clearance, and uteroplacental perfusion.
B — Prepare IV insulin per DKA protocol with dextrose added as prescribed. Insulin is essential because the fundamental problem is insulin deficiency driving lipolysis and ketogenesis; in euglycemic DKA, dextrose is commonly required EARLIER so insulin can continue until ketoacidosis resolves rather than being stopped when glucose normalizes.

INCORRECT ACTIONS
C — A glucose-based subcutaneous correction dose treats the number, not the metabolic emergency; established DKA requires protocol-directed IV insulin with close metabolic monitoring.
D — Withholding insulin until glucose exceeds 250 mg/dL is the major NCLEX trap; it permits ongoing lipolysis, ketone production, acidosis, maternal deterioration, and fetal compromise.

CORRECT PARAMETERS
A — Serial beta-hydroxybutyrate, bicarbonate, and anion gap directly track resolution of ketoacidosis (the actual treatment target). A glucose falling to 110–120 mg/dL does NOT prove DKA has resolved if ketonemia or acidosis persists.
B — Maternal potassium and cardiac rhythm. DKA produces total-body potassium depletion despite a normal/elevated initial serum K⁺; once insulin is given, K⁺ shifts intracellularly and serum K⁺ may fall rapidly, risking lethal dysrhythmias.

INCORRECT PARAMETERS
C — Urine nitrites support the diagnosis of UTI but do not monitor minute-to-minute metabolic recovery from DKA.
D — Fetal heart rate alone is the deliberate distractor: fetal surveillance is essential, but the word ALONE is the problem — maternal DKA resolution must be documented through maternal metabolic parameters, not inferred from the fetal tracing.

CLOSEST DISTRACTOR
A — Acute pyelonephritis with dehydration and starvation ketosis. The UTI is genuine, but the metabolic pattern (pH 7.27, HCO₃⁻ 14, anion gap 19, beta-hydroxybutyrate 4.2 in a type-1 diabetic with insulin interruption) is much more consistent with DKA than uncomplicated starvation ketosis. Interpret the infection as a precipitant, not the sole diagnosis.

NURSING EXAM KEYS REASONING
Do NOT anchor on glucose. In pregnancy, DKA can occur with glucose below 200 mg/dL. Build the pattern: Type 1 DM + insulin interruption + pH 7.27 + HCO₃⁻ 14 + anion gap 19 + beta-hydroxybutyrate 4.2 = DKA despite glucose 186 mg/dL. Treatment priorities: fluids restore volume, IV insulin stops ketogenesis, dextrose lets insulin continue safely, and serial ketones/bicarbonate/anion gap plus potassium define recovery — not glucose alone.`
      }
    ]
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 2 — NGN BOW-TIE — Perforated Appendicitis with Peritonitis
  // ══════════════════════════════════════════════════════════════
  {
    type: 'case-study',
    caseStudyType: 'bowtie',
    programType: 'NCLEX-RN',
    category: ADULT,
    clientNeed: GS,
    difficulty: 'hard',
    isNextGen: true,

    scenario: `A 38-year-old client presents to the emergency department with abdominal pain that began approximately 18 hours ago.

The client reports that the pain initially felt poorly localized around the umbilicus and was associated with nausea and loss of appetite. Several hours later, the pain became more intense in the right lower quadrant.

During the past hour, the client experienced a brief decrease in localized pain followed by the sudden onset of severe, diffuse abdominal pain.

ASSESSMENT FINDINGS
• Temperature: 39.2°C (102.6°F)
• Heart rate: 132/min
• Blood pressure: 86/48 mm Hg
• Respiratory rate: 30/min
• Oxygen saturation: 95% on room air
• Abdomen rigid with involuntary guarding
• Generalized rebound tenderness
• Hypoactive bowel sounds
• Persistent nausea and vomiting
• Urine output: 15 mL/hr
• Skin cool at the extremities
• Client appears restless and acutely ill

LABORATORY RESULTS
• WBC: 22,400/mm³
• Serum lactate: 4.6 mmol/L
• Serum lipase: 165 U/L (reference 10–60 U/L)
• Serum amylase: 145 U/L (reference 30–110 U/L)
The client has no known history of gallstones, chronic pancreatitis, or heavy alcohol use.`,

    questionText: 'Complete the bow-tie: select ONE most likely condition, TWO priority nursing actions, and TWO parameters to monitor.',

    options: [],

    questions: [
      {
        type: 'bowtie',
        questionText: 'Complete the bow-tie: select ONE most likely condition, TWO priority nursing actions, and TWO parameters to monitor.',

        bowtieCondition: [
          'A. Acute pancreatitis with systemic inflammatory response and intravascular volume depletion',
          'B. Perforated appendicitis with generalized secondary peritonitis and sepsis-related hypoperfusion',
          'C. Acute uncomplicated appendicitis with localized peritoneal inflammation',
          'D. Severe acute pancreatitis with paralytic ileus and early distributive shock'
        ],

        bowtieActions: [
          'A. Initiate rapid prescribed isotonic IV crystalloid resuscitation while reassessing blood pressure, perfusion, and fluid response.',
          'B. Administer prescribed broad-spectrum IV antibiotics promptly and prepare the client for urgent surgical evaluation and source control.',
          'C. Administer prescribed pancreatic enzyme replacement and maintain the client on a low-fat diet when nausea improves.',
          'D. Apply continuous abdominal heat to decrease guarding and improve bowel motility.'
        ],

        bowtieParameters: [
          'A. Mean arterial pressure and other trends in systemic perfusion',
          'B. Hourly urine output and indicators of renal perfusion',
          'C. Serial serum amylase as the primary measure of successful resuscitation',
          'D. Return of bowel sounds as the primary indicator that the infection is resolving'
        ],

        correctAnswer: {
          condition: 'B. Perforated appendicitis with generalized secondary peritonitis and sepsis-related hypoperfusion',
          actionLeft: 'A. Initiate rapid prescribed isotonic IV crystalloid resuscitation while reassessing blood pressure, perfusion, and fluid response.',
          actionRight: 'B. Administer prescribed broad-spectrum IV antibiotics promptly and prepare the client for urgent surgical evaluation and source control.',
          parameterLeft: 'A. Mean arterial pressure and other trends in systemic perfusion',
          parameterRight: 'B. Hourly urine output and indicators of renal perfusion'
        },

        options: [],
        difficulty: 'hard',
        clientNeed: GS,
        category: ADULT,

        rationale: `MAJOR CONCEPT
The most important diagnostic clue is the PROGRESSION of the pain pattern. Classic appendicitis begins with vague periumbilical pain (visceral afferent stimulation), then localizes to the right lower quadrant as inflammation reaches the parietal peritoneum. Perforation releases enteric contents into the peritoneal cavity, producing diffuse pain, generalized rebound tenderness, involuntary guarding, rigidity, paralytic ileus, fever, marked leukocytosis, and sepsis with hemodynamic instability.

CORRECT CONDITION
B — Perforated appendicitis with generalized secondary peritonitis and sepsis-related hypoperfusion. The trajectory periumbilical → RLQ → sudden generalized pain is far more characteristic of appendicitis progressing to perforation than pancreatitis. The rigid abdomen + involuntary guarding + generalized rebound + BP 86/48 + HR 132 + lactate 4.6 + UOP 15 mL/hr indicate diffuse peritoneal irritation with systemic hypoperfusion.

CORRECT ACTIONS
A — Rapid prescribed isotonic IV crystalloid resuscitation with frequent reassessment. Multiple signs of inadequate tissue perfusion (BP 86/48, HR 132, lactate 4.6, UOP 15 mL/hr, cool extremities, restlessness); resuscitation restores circulating volume and organ perfusion, but response must be reassessed — both under-resuscitation and excessive fluid can cause harm.
B — Broad-spectrum IV antibiotics + urgent surgical evaluation for source control. A perforated appendix releases enteric organisms (gram-negative + anaerobic) into the peritoneal cavity; antibiotics alone do not eliminate a perforated intra-abdominal source — definitive source control is required.

INCORRECT ACTIONS
C — Pancreatic enzyme replacement is for pancreatic exocrine insufficiency (chronic pancreatitis, malabsorption); it does not treat acute pancreatitis, appendicitis, peritonitis, or septic shock.
D — Abdominal heat does not treat perforation, infection, or shock; comfort measures must never delay definitive evaluation of an acute surgical abdomen.

CORRECT PARAMETERS
A — Mean arterial pressure and systemic perfusion trends. Approximate MAP = (86 + 2×48)/3 ≈ 61 mm Hg — concerning for inadequate organ perfusion; interpret alongside mental status, skin temperature, capillary refill, heart rate, BP trends, and lactate trends.
B — Hourly urine output and renal perfusion indicators. UOP 15 mL/hr is markedly concerning (reduced renal blood flow, hypovolemia, shock, developing AKI); bedside indicator of adequacy of perfusion — monitor UOP, creatinine, electrolytes, fluid balance, response to resuscitation.

INCORRECT PARAMETERS
C — Serial serum amylase does not measure tissue perfusion and does not determine whether shock is improving.
D — Return of bowel sounds as the PRIMARY indicator of infection control: peritonitis causes paralytic ileus, but bowel activity is not a reliable primary marker of sepsis resolution or restored perfusion.

CLOSEST DISTRACTOR
A — Acute pancreatitis with SIRS and intravascular volume depletion. A strong distractor because the client has vomiting, hypotension, tachycardia, elevated lipase (~2.75× ULN), and reduced bowel sounds. However, pancreatitis classically produces severe epigastric pain radiating to the back, NOT periumbilical pain migrating to the RLQ then becoming generalized. NCLEX requires identifying the finding with the greatest diagnostic specificity — the pain trajectory.

NURSING EXAM KEYS REASONING
Do NOT let an abnormal lab value (elevated lipase) override a more specific clinical pattern. The decisive sequence is: periumbilical pain → RLQ pain → generalized abdominal pain, combined with rigidity + rebound + shock. That pattern = PERFORATION → GENERALIZED PERITONITIS → SYSTEMIC HYPOPERFUSION. When a client is in shock, monitor what tells you whether organs are being perfused: MAP and urine output. Resuscitation and source control proceed concurrently — do not delay treatment to chase the mildly elevated pancreatic enzymes.`
      }
    ]
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 3 — SATA — Diabetic Ketoacidosis (ongoing treatment)
  // ══════════════════════════════════════════════════════════════
  {
    type: 'sata',
    programType: 'NCLEX-RN',
    category: ADULT,
    clientNeed: GS,
    difficulty: 'hard',
    isNextGen: true,

    questionText: `Diabetic Ketoacidosis — Ongoing Treatment Plan

A 22-year-old client with type 1 diabetes is admitted with diabetic ketoacidosis.

Assessment findings include:
Blood glucose 468 mg/dL
Potassium 5.6 mEq/L
Bicarbonate 11 mEq/L
Venous pH 7.18
Heart rate 124/min
Blood pressure 94/58 mmHg
Dry mucous membranes

The client has already received the initial prescribed isotonic intravenous fluid bolus.

Which interventions should the nurse anticipate as part of the ongoing treatment plan? Select all that apply.`,

    options: [
      'A. Begin a continuous intravenous regular insulin infusion as prescribed.',
      'B. Monitor serum potassium closely during insulin therapy.',
      'C. Prepare to add dextrose to the intravenous fluids as the blood glucose decreases while ketoacidosis persists.',
      'D. Administer sodium bicarbonate routinely because the pH is below 7.20.',
      'E. Discontinue insulin as soon as the blood glucose falls below 250 mg/dL.',
      'F. Continue frequent assessment of electrolytes, glucose, and acid base status.'
    ],

    correctAnswer: ['A', 'B', 'C', 'F'],

    rationale: `MAJOR CONCEPT
Generate Solutions requires selecting interventions that address the identified pathophysiology. In DKA, treatment must correct three major problems: fluid depletion, insulin deficiency with ongoing ketone production, and electrolyte abnormalities (especially potassium shifts). Normalization of blood glucose alone does not indicate that DKA has resolved.

CORRECT OPTIONS
A — Begin a continuous IV regular insulin infusion as prescribed. The client remains acidotic (HCO₃⁻ 11, pH 7.18), indicating active ketoacidosis; insulin is necessary to stop lipolysis and ketogenesis, and IV regular insulin permits predictable titration and rapid adjustment.
B — Monitor serum potassium closely during insulin therapy. The initial 5.6 mEq/L may appear elevated, but clients with DKA usually have significant total-body potassium depletion; acidosis and insulin deficiency shift K⁺ extracellularly. When insulin begins, K⁺ moves back into cells and serum K⁺ may fall rapidly.
C — Prepare to add dextrose to IV fluids as glucose decreases while ketoacidosis persists. Insulin must continue until ketoacidosis resolves, not merely until glucose normalizes; dextrose allows ongoing insulin administration without hypoglycemia, permitting continued suppression of ketone production.
F — Continue frequent assessment of electrolytes, glucose, and acid-base status. Treatment response must be evaluated using several parameters (glucose, potassium, bicarbonate, anion gap, renal function); a falling glucose without correction of acidosis does not represent complete resolution.

INCORRECT OPTIONS
D — Sodium bicarbonate is NOT routinely administered for moderate DKA; it is generally reserved for severe acidemia under specific treatment protocols. A pH of 7.18 does not automatically indicate routine bicarbonate.
E — Discontinuing insulin as soon as glucose falls below 250 mg/dL treats the glucose number rather than the metabolic emergency; stopping insulin before acidosis resolves allows continued ketone production and recurrence of metabolic deterioration.

CLOSEST DISTRACTOR
D — Administer sodium bicarbonate routinely. The client does have significant acidosis, making bicarbonate appear appropriate; however, the treatment priority is insulin, fluids, and electrolyte management rather than routine bicarbonate administration.

NURSING EXAM KEYS REASONING
Generate Solutions asks: what interventions actually correct the problem? For DKA — fluids restore circulating volume, insulin stops ketogenesis, potassium requires close surveillance, and dextrose allows insulin to continue safely when glucose falls. Do not stop treatment simply because the glucose number improves.`
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 4 — SATA — Acute Pulmonary Edema
  // ══════════════════════════════════════════════════════════════
  {
    type: 'sata',
    programType: 'NCLEX-RN',
    category: ADULT,
    clientNeed: GS,
    difficulty: 'hard',
    isNextGen: true,

    questionText: `Acute Pulmonary Edema — Generating Solutions

A client with acute decompensated heart failure suddenly develops severe dyspnea.

Assessment findings include:
Respiratory rate 34/min
Oxygen saturation 82% on room air
Blood pressure 176/102 mmHg
Heart rate 118/min
Diffuse bilateral crackles
Pink frothy sputum

The client is anxious and unable to lie flat.

Which interventions should the nurse anticipate? Select all that apply.`,

    options: [
      'A. Position the client upright with the legs dependent when tolerated.',
      'B. Administer supplemental oxygen and prepare for positive pressure ventilatory support if needed.',
      'C. Administer the prescribed intravenous loop diuretic.',
      'D. Rapidly infuse one liter of normal saline to improve renal perfusion.',
      'E. Anticipate prescribed vasodilator therapy when blood pressure permits.',
      'F. Place the client flat to increase venous return.'
    ],

    correctAnswer: ['A', 'B', 'C', 'E'],

    rationale: `MAJOR CONCEPT
Acute pulmonary edema occurs when fluid rapidly accumulates in the pulmonary interstitium and alveoli. The nurse generates solutions aimed at improving oxygenation, reducing pulmonary congestion, decreasing cardiac preload and afterload when appropriate, and supporting ventilation.

CORRECT OPTIONS
A — Position upright with legs dependent when tolerated. Upright positioning improves lung expansion and may reduce venous return to the heart, reducing pulmonary congestion and improving breathing.
B — Administer supplemental oxygen and prepare for positive-pressure ventilatory support if needed. SpO₂ 82% indicates severe hypoxemia; if oxygenation or ventilation remains inadequate, noninvasive positive-pressure ventilation or advanced airway support may be required.
C — Administer the prescribed IV loop diuretic. Loop diuretics reduce intravascular volume and pulmonary congestion; IV administration provides a faster effect in acute decompensated heart failure.
E — Anticipate prescribed vasodilator therapy when blood pressure permits. The client is markedly hypertensive; vasodilators may decrease preload and afterload, reducing cardiac workload and pulmonary capillary pressure.

INCORRECT OPTIONS
D — Rapidly infuse one liter of normal saline. The client already has severe pulmonary fluid overload; a rapid fluid bolus could worsen pulmonary edema and respiratory distress.
F — Place the client flat. Supine positioning increases venous return and may worsen orthopnea and pulmonary congestion.

CLOSEST DISTRACTOR
D — Rapid normal saline infusion. In hypotensive shock, a fluid bolus may be appropriate; this client is hypertensive with clear evidence of cardiogenic pulmonary congestion.

NURSING EXAM KEYS REASONING
Generate interventions from the pathophysiology. Fluid is backing up into the lungs, so the nurse should improve oxygenation, improve ventilation, reduce excess volume, and reduce cardiac filling pressures. Do not add more fluid to an already congested circulation.`
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 5 — SATA — Severe Preeclampsia
  // ══════════════════════════════════════════════════════════════
  {
    type: 'sata',
    programType: 'NCLEX-RN',
    category: MAT,
    clientNeed: GS,
    difficulty: 'hard',
    isNextGen: true,

    questionText: `Severe Preeclampsia — Generating Solutions

A client at 34 weeks of gestation is admitted with severe preeclampsia.

Assessment findings include:
Blood pressure 168/112 mmHg
Persistent severe headache
Visual disturbances
Hyperreflexia
Platelet count 118,000/mm³
Urine protein 3+

The fetal heart rate is 150/min with moderate variability.

Which interventions should the nurse anticipate? Select all that apply.`,

    options: [
      'A. Administer magnesium sulfate as prescribed.',
      'B. Implement seizure precautions.',
      'C. Administer prescribed antihypertensive therapy for persistent severe hypertension.',
      'D. Encourage frequent ambulation to reduce the risk of venous stasis.',
      'E. Monitor maternal respiratory rate, deep tendon reflexes, and urine output during magnesium therapy.',
      'F. Encourage unrestricted oral fluid intake to improve placental perfusion.'
    ],

    correctAnswer: ['A', 'B', 'C', 'E'],

    rationale: `MAJOR CONCEPT
Severe preeclampsia places the client at risk for eclampsia, stroke, placental abruption, pulmonary edema, HELLP syndrome, and maternal/fetal deterioration. Generate Solutions requires selecting interventions that prevent these complications while monitoring treatment toxicity.

CORRECT OPTIONS
A — Administer magnesium sulfate as prescribed. Magnesium sulfate is used for seizure prophylaxis in severe preeclampsia; the severe headache, visual disturbances, and hyperreflexia indicate increased neurologic irritability.
B — Implement seizure precautions. Multiple warning signs for eclampsia are present; safety measures include a low-stimulation environment, readily available emergency equipment, and precautions to reduce injury if a seizure occurs.
C — Administer prescribed antihypertensive therapy for persistent severe hypertension. BP 168/112 mmHg increases risk of maternal intracranial hemorrhage and other vascular complications; acute treatment of persistent severe hypertension is indicated.
E — Monitor respiratory rate, deep tendon reflexes, and urine output during magnesium therapy. Magnesium is renally eliminated; toxicity may cause diminished reflexes, respiratory depression, and cardiac complications, and oliguria increases the risk of accumulation.

INCORRECT OPTIONS
D — Encourage frequent ambulation. A client with severe preeclampsia requires close observation and reduction of unnecessary activity; frequent ambulation may increase risk during neurologic instability and is not a priority intervention.
F — Encourage unrestricted oral fluid intake. Severe preeclampsia risks pulmonary edema due to endothelial dysfunction and altered intravascular fluid distribution; fluid intake should be carefully managed, not unrestricted.

CLOSEST DISTRACTOR
F — Encourage fluids to improve placental perfusion. Improving circulation sounds appropriate, but aggressive fluid administration can contribute to pulmonary edema in severe preeclampsia.

NURSING EXAM KEYS REASONING
Ask what complications must be prevented: seizure risk → magnesium and seizure precautions; severe hypertension → antihypertensive therapy; magnesium therapy → monitor reflexes, respirations, and urine output. The safest plan addresses both the disease and the treatment risks.`
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 6 — SATA — Upper GI Bleeding
  // ══════════════════════════════════════════════════════════════
  {
    type: 'sata',
    programType: 'NCLEX-RN',
    category: ADULT,
    clientNeed: GS,
    difficulty: 'hard',
    isNextGen: true,

    questionText: `Upper Gastrointestinal Bleeding — Generating Solutions

A client with a history of peptic ulcer disease presents with hematemesis and dizziness.

Assessment findings include:
Blood pressure 84/50 mmHg
Heart rate 128/min
Respiratory rate 24/min
Cool clammy skin
Hemoglobin 7.1 g/dL

The client is alert but anxious.

Which interventions should the nurse anticipate? Select all that apply.`,

    options: [
      'A. Establish or maintain large-bore intravenous access.',
      'B. Begin prescribed isotonic crystalloid resuscitation while preparing for blood product administration as indicated.',
      'C. Keep the client nothing by mouth and prepare for urgent endoscopic evaluation.',
      'D. Administer a cleansing enema to determine whether blood is present in the lower gastrointestinal tract.',
      'E. Monitor serial hemoglobin, hemodynamic status, and urine output.',
      'F. Encourage the client to ambulate to determine whether orthostatic hypotension is present.'
    ],

    correctAnswer: ['A', 'B', 'C', 'E'],

    rationale: `MAJOR CONCEPT
The client has an acute gastrointestinal hemorrhage with signs of significant volume loss. The plan should address circulatory stabilization, ongoing blood loss, preparation for definitive diagnosis and hemostasis, and monitoring of organ perfusion.

CORRECT OPTIONS
A — Establish or maintain large-bore IV access. Large-bore access is needed for rapid fluid administration, blood products, and emergency medications.
B — Begin prescribed isotonic crystalloid resuscitation while preparing for blood products as indicated. The client is hypotensive and tachycardic with clinical signs of decreased circulating volume; immediate resuscitation is required, and the low hemoglobin with active bleeding may necessitate transfusion.
C — Keep the client NPO and prepare for urgent endoscopic evaluation. Upper endoscopy can identify and treat the bleeding source; NPO status helps prepare for the procedure and reduces aspiration risk.
E — Monitor serial hemoglobin, hemodynamic status, and urine output. These parameters identify continued bleeding and adequacy of resuscitation; urine output reflects renal perfusion.

INCORRECT OPTIONS
D — Administer a cleansing enema. The presentation already strongly suggests an upper GI source; an enema does not address the emergency and may delay stabilization and definitive treatment.
F — Encourage ambulation to assess orthostatic hypotension. The client is already severely hypotensive; ambulation could result in syncope, falls, or further deterioration.

CLOSEST DISTRACTOR
F — Assess orthostatic hypotension. Orthostatic assessment can help evaluate volume depletion in stable clients; this client is already clearly unstable, making ambulation unsafe and unnecessary.

NURSING EXAM KEYS REASONING
The client is bleeding and losing circulating volume. Generate solutions that restore perfusion, prepare to stop the bleeding, and monitor whether organs are receiving enough blood. Do not perform low-priority diagnostic maneuvers while the client is unstable.`
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 7 — SATA — Acute Epiglottitis (Pediatrics)
  // ══════════════════════════════════════════════════════════════
  {
    type: 'sata',
    programType: 'NCLEX-RN',
    category: PEDS,
    clientNeed: GS,
    difficulty: 'hard',
    isNextGen: true,

    questionText: `Acute Epiglottitis — Generating Solutions

A 4-year-old child is brought to the emergency department with sudden onset of high fever, severe sore throat, drooling, inspiratory stridor, and difficulty swallowing.

The child is sitting upright, leaning forward, and appears anxious.

Which interventions should the nurse anticipate? Select all that apply.`,

    options: [
      'A. Keep the child calm and allow the child to remain in the position of comfort.',
      'B. Prepare for controlled airway management with appropriate emergency personnel and equipment available.',
      'C. Inspect the posterior pharynx with a tongue blade to confirm swelling.',
      'D. Administer humidified oxygen in a manner that does not increase agitation.',
      'E. Obtain a throat culture before airway management.',
      'F. Prepare to administer prescribed intravenous antimicrobial therapy after the airway is stabilized.'
    ],

    correctAnswer: ['A', 'B', 'D', 'F'],

    rationale: `MAJOR CONCEPT
Epiglottitis can rapidly progress to complete upper airway obstruction. The plan must focus on preventing agitation, maintaining oxygenation, preparing for definitive airway management, and treating the underlying infection. Procedures that provoke crying or manipulation of the inflamed airway can precipitate sudden obstruction.

CORRECT OPTIONS
A — Keep the child calm and allow the position of comfort. The tripod position may help maximize airway patency; forcing the child to lie down or causing distress can worsen airway obstruction.
B — Prepare for controlled airway management with appropriate emergency personnel and equipment available. Stridor, drooling, dysphagia, and tripod positioning indicate significant upper airway compromise and rapid deterioration can occur.
D — Administer humidified oxygen in a manner that does not increase agitation. Supplemental oxygen may improve oxygenation but should be provided in the least upsetting manner possible; forcing a mask onto a frightened child may worsen obstruction.
F — Prepare to administer prescribed IV antimicrobial therapy after the airway is stabilized. Epiglottitis is commonly bacterial and requires antimicrobial treatment; however, airway stabilization takes priority over non-airway interventions.

INCORRECT OPTIONS
C — Inspect the posterior pharynx with a tongue blade. Direct examination of the throat in suspected epiglottitis can provoke laryngospasm or complete airway obstruction; evaluate the airway only in a controlled setting with appropriate airway support available.
E — Obtain a throat culture before airway management. Diagnostic procedures must not delay or jeopardize airway stabilization; airway protection takes priority.

CLOSEST DISTRACTOR
E — Obtain a throat culture. Identifying the causative organism is clinically useful, but not before the airway is secured in a child at risk of sudden obstruction.

NURSING EXAM KEYS REASONING
Generate the safest plan from the immediate threat: the threat is airway obstruction. Therefore keep the child calm, do not manipulate the throat, provide oxygen carefully, prepare for airway control, and treat infection after airway safety is established.`
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 8 — SATA — Sepsis and Septic Shock
  // ══════════════════════════════════════════════════════════════
  {
    type: 'sata',
    programType: 'NCLEX-RN',
    category: ADULT,
    clientNeed: GS,
    difficulty: 'hard',
    isNextGen: true,

    questionText: `Sepsis and Septic Shock — Generating Solutions

A 71-year-old client with pneumonia becomes increasingly lethargic.

Assessment findings include:
Temperature 39.1°C
Heart rate 126/min
Respiratory rate 30/min
Blood pressure 82/46 mmHg
Oxygen saturation 92% on 2 L/min nasal cannula
Urine output 12 mL/hr
Serum lactate 4.8 mmol/L

The client has already had blood cultures obtained.

Which interventions should the nurse anticipate? Select all that apply.`,

    options: [
      'A. Initiate prescribed isotonic crystalloid resuscitation with frequent reassessment of perfusion.',
      'B. Administer prescribed broad-spectrum intravenous antibiotics promptly.',
      'C. Prepare for vasopressor therapy if hypotension persists despite appropriate fluid resuscitation.',
      'D. Delay antimicrobial therapy until culture results identify the causative organism.',
      'E. Restrict intravenous fluids because pulmonary infection is present.',
      'F. Monitor lactate trends, urine output, mental status, and hemodynamic response.'
    ],

    correctAnswer: ['A', 'B', 'C', 'F'],

    rationale: `MAJOR CONCEPT
Sepsis is a life-threatening dysregulated response to infection leading to organ dysfunction. In septic shock, inflammatory mediators produce widespread vasodilation and increased capillary permeability, decreasing effective circulating volume even when total body fluid is not depleted. Hypotension, lactate 4.8 mmol/L, oliguria, and increasing lethargy all reflect impaired organ perfusion. Treatment must address BOTH the infection AND the circulatory failure.

CORRECT OPTIONS
A — Initiate prescribed isotonic crystalloid resuscitation with frequent reassessment of perfusion. Profound hypotension with oliguria and elevated lactate indicates poor systemic perfusion; crystalloids restore effective circulating volume, but the nurse must reassess response through BP, MAP, urine output, mental status, lung sounds, and peripheral perfusion — excessive fluids can also cause harm.
B — Administer prescribed broad-spectrum IV antibiotics promptly. Probable infectious source with organ dysfunction; continued bacterial proliferation and inflammatory activation worsen shock. Cultures are obtained before antibiotics when feasible without significant delay, but treatment should not be postponed while waiting for results.
C — Prepare for vasopressor therapy if hypotension persists despite adequate fluid resuscitation. Persistent hypotension after adequate fluids indicates loss of vascular tone; vasopressors increase systemic vascular resistance and support organ perfusion with close hemodynamic monitoring.
F — Monitor lactate trends, urine output, mental status, and hemodynamic response. A single BP does not determine resuscitation success; urine output reflects renal perfusion, mental status reflects cerebral perfusion, lactate trends reflect severity and trajectory of tissue hypoperfusion.

INCORRECT OPTIONS
D — Delay antimicrobial therapy until culture results identify the organism. Waiting for final cultures significantly delays life-saving therapy; broad-spectrum antibiotics are started promptly and narrowed later.
E — Restrict IV fluids because pulmonary infection is present. Pneumonia does not automatically mean fluids should be withheld; this client is in circulatory shock and requires restoration of perfusion with careful reassessment.

CLOSEST DISTRACTOR
E — Restrict IV fluids. Sounds reasonable because pulmonary disease raises concern for fluid overload, but the immediate threat is severe systemic hypoperfusion. Correct strategy: appropriate resuscitation while reassessing response and tolerance, not avoiding fluids entirely.

NURSING EXAM KEYS REASONING
Generate Solutions requires matching interventions to pathophysiology. This client has infection + vasodilation/capillary leak + hypotension/organ hypoperfusion, so the plan restores volume, treats infection, supports vascular tone if needed, and monitors whether organs actually receive blood flow.`
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 9 — SATA — Acute Ischemic Stroke
  // ══════════════════════════════════════════════════════════════
  {
    type: 'sata',
    programType: 'NCLEX-RN',
    category: ADULT,
    clientNeed: GS,
    difficulty: 'hard',
    isNextGen: true,

    questionText: `Acute Ischemic Stroke — Generating Solutions

A 64-year-old client arrives in the emergency department 50 minutes after suddenly developing right arm weakness, facial droop, and difficulty speaking.

Assessment findings include:
Blood pressure 178/96 mmHg
Heart rate 88/min
Blood glucose 112 mg/dL
Oxygen saturation 96% on room air

The client is awake and able to follow simple commands.

Which interventions should the nurse anticipate? Select all that apply.`,

    options: [
      'A. Determine and document the exact time the client was last known well.',
      'B. Prepare the client for urgent noncontrast head computed tomography.',
      'C. Maintain nothing by mouth until swallowing ability is evaluated.',
      'D. Rapidly lower the blood pressure to below 120/80 mmHg before diagnostic imaging.',
      'E. Prepare for evaluation for reperfusion therapy if eligibility criteria are met.',
      'F. Administer oral aspirin immediately before intracranial hemorrhage has been excluded.'
    ],

    correctAnswer: ['A', 'B', 'C', 'E'],

    rationale: `MAJOR CONCEPT
Acute ischemic stroke occurs when cerebral blood flow is interrupted by an arterial obstruction. The ischemic penumbra surrounding the core infarct may remain viable for a limited period if blood flow is restored quickly, making stroke care extremely time sensitive. The plan must rapidly answer: when did symptoms begin, is the stroke ischemic or hemorrhagic, is the client eligible for reperfusion, is the airway protected, can the client swallow safely, and are there physiologic abnormalities requiring correction.

CORRECT OPTIONS
A — Determine and document the exact time last known well. Onset time directly affects eligibility for reperfusion; if the client awakened with symptoms or onset is uncertain, the last known normal time becomes clinically important.
B — Prepare for urgent noncontrast head CT. The first imaging goal is to distinguish ischemic stroke from intracranial hemorrhage; symptoms alone cannot reliably make this distinction and treatment differs dramatically.
C — Maintain NPO until swallowing ability is evaluated. Stroke may impair cranial nerve function and swallowing coordination; giving oral food, fluids, or medications before a swallowing assessment can result in aspiration pneumonia.
E — Prepare for evaluation for reperfusion therapy if criteria are met. The client presented very early after symptom onset; rapid evaluation for thrombolytic treatment or mechanical thrombectomy may be appropriate depending on imaging, vessel involvement, contraindications, and other eligibility criteria.

INCORRECT OPTIONS
D — Rapidly lower BP to below 120/80 mmHg. Aggressive BP reduction can worsen cerebral ischemia by decreasing perfusion to the penumbra; BP targets depend on whether reperfusion therapy is being considered and the overall clinical situation.
F — Give aspirin immediately before hemorrhage is excluded. Antiplatelet therapy should not be administered until intracranial hemorrhage has been excluded by imaging; giving aspirin during a hemorrhagic stroke could worsen bleeding.

CLOSEST DISTRACTOR
D — Rapidly lower the blood pressure. The BP is elevated, which often makes aggressive treatment seem appropriate; however, acute ischemic stroke is a situation where excessive BP reduction may cause harm by reducing cerebral perfusion.

NURSING EXAM KEYS REASONING
The key is to protect salvageable brain tissue. Generate solutions that establish symptom timing, distinguish ischemia from hemorrhage, protect against aspiration, preserve eligibility for reperfusion, and avoid interventions that could worsen cerebral perfusion or bleeding.`
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 10 — SATA — SIADH
  // ══════════════════════════════════════════════════════════════
  {
    type: 'sata',
    programType: 'NCLEX-RN',
    category: ADULT,
    clientNeed: GS,
    difficulty: 'hard',
    isNextGen: true,

    questionText: `Syndrome of Inappropriate Antidiuretic Hormone — Generating Solutions

A client with small cell lung cancer becomes increasingly confused.

Laboratory findings include:
Sodium 116 mEq/L
Serum osmolality 258 mOsm/kg
Urine osmolality elevated
Urine specific gravity 1.030

The client reports headache and nausea.

Which interventions should the nurse anticipate? Select all that apply.`,

    options: [
      'A. Implement seizure precautions.',
      'B. Restrict free water intake as prescribed.',
      'C. Monitor neurological status and serum sodium closely.',
      'D. Encourage increased oral water intake to improve renal sodium excretion.',
      'E. Prepare for carefully controlled hypertonic saline therapy if severe neurological symptoms develop.',
      'F. Administer large volumes of hypotonic intravenous fluid.'
    ],

    correctAnswer: ['A', 'B', 'C', 'E'],

    rationale: `MAJOR CONCEPT
SIADH causes excessive water retention due to inappropriate antidiuretic hormone activity. The kidneys continue to reabsorb water even though plasma osmolality is already low, producing dilutional hyponatremia. The major danger is not the sodium number itself but the movement of water into brain cells — as serum sodium and osmolality fall, water moves into neurons, producing cerebral edema (headache, nausea, confusion, lethargy, seizures, coma). Severe or rapidly developing hyponatremia is especially dangerous. Treatment must reduce further water retention AND correct sodium carefully without increasing it too rapidly (overly rapid correction risks osmotic demyelination).

CORRECT OPTIONS
A — Implement seizure precautions. Sodium 116 mEq/L with confusion and headache indicates severe symptomatic hyponatremia; seizure risk is significant.
B — Restrict free water intake as prescribed. The fundamental problem in SIADH is excess free water relative to sodium; fluid restriction reduces further dilution of serum sodium.
C — Monitor neurological status and serum sodium closely. Neurological status identifies progression of cerebral edema; frequent sodium monitoring is required because both worsening hyponatremia and overly rapid correction can cause severe neurologic complications.
E — Prepare for carefully controlled hypertonic saline therapy if severe neurological symptoms develop. Hypertonic saline may be indicated in severe symptomatic hyponatremia; administration must be carefully controlled because rapid sodium correction can be dangerous.

INCORRECT OPTIONS
D — Encourage increased water intake. Additional free water would further dilute serum sodium and could worsen cerebral edema.
F — Administer large volumes of hypotonic IV fluid. Hypotonic fluid would increase free water and worsen hyponatremia.

CLOSEST DISTRACTOR
D — Encourage water intake. In many conditions increasing fluids is beneficial; in SIADH, water retention is the central problem, so additional free water worsens the disorder.

NURSING EXAM KEYS REASONING
Ask what is excessive. In SIADH the client has too much retained water relative to sodium, so the plan limits free water, protects against seizures, monitors the brain, and corrects sodium cautiously. Do not add more hypotonic fluid.`
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 11 — SATA — Post-Thyroidectomy Neck Hematoma
  // ══════════════════════════════════════════════════════════════
  {
    type: 'sata',
    programType: 'NCLEX-RN',
    category: ADULT,
    clientNeed: GS,
    difficulty: 'hard',
    isNextGen: true,

    questionText: `Post-Thyroidectomy Neck Hematoma — Generating Solutions

A client is 3 hours postoperative following a total thyroidectomy.

The nurse notes:
Increasing neck swelling
Frequent swallowing
Restlessness
Inspiratory stridor
Heart rate 122/min
Oxygen saturation 89% on room air

Which interventions should the nurse anticipate? Select all that apply.`,

    options: [
      'A. Activate emergency assistance and prepare for immediate airway management.',
      'B. Administer supplemental oxygen while maintaining close airway observation.',
      'C. Prepare for urgent evaluation and release of a possible expanding neck hematoma.',
      'D. Place the client supine with the neck hyperextended.',
      'E. Delay intervention until a complete postoperative pain assessment is performed.',
      'F. Ensure emergency airway equipment is immediately available.'
    ],

    correctAnswer: ['A', 'B', 'C', 'F'],

    rationale: `MAJOR CONCEPT
A rapidly expanding neck hematoma after thyroid surgery can compress the trachea and cause complete airway obstruction — a time-critical postoperative emergency. The neck is a confined space, so even a relatively small amount of bleeding can produce significant pressure on the airway. Early warning signs include neck swelling, a sensation of pressure/tightness, frequent swallowing, restlessness, voice changes, difficulty breathing, and stridor. Stridor indicates upper airway narrowing; restlessness and tachycardia may represent early hypoxemia; falling SpO₂ confirms compromised gas exchange. Generate Solutions requires recognizing that treatment must focus first on airway preservation and rapid relief of the compressing cause.

CORRECT OPTIONS
A — Activate emergency assistance and prepare for immediate airway management. The client demonstrates upper airway obstruction; a difficult or rapidly deteriorating airway may require advanced airway intervention.
B — Administer supplemental oxygen while maintaining close airway observation. SpO₂ is low; oxygen should be given while more definitive airway interventions are prepared — but oxygen alone will not correct a mechanically compressed airway.
C — Prepare for urgent evaluation and release of a possible expanding neck hematoma. Neck swelling + frequent swallowing + stridor strongly suggest postoperative bleeding with hematoma formation; definitive treatment may require rapid decompression and surgical management.
F — Ensure emergency airway equipment is immediately available. Because complete airway obstruction may develop rapidly, emergency airway equipment must be at the bedside or immediately accessible.

INCORRECT OPTIONS
D — Place the client supine with the neck hyperextended. This position can worsen discomfort and does not relieve airway compression; position the client to optimize breathing while avoiding unnecessary neck strain.
E — Delay intervention until a full pain assessment is completed. Stridor and hypoxemia are immediate threats to life; pain assessment is secondary.

CLOSEST DISTRACTOR
B — Administer oxygen. Oxygen is necessary but not sufficient; a mechanically narrowing airway requires rapid intervention to maintain patency and address the hematoma.

NURSING EXAM KEYS REASONING
The priority problem is not simply bleeding — the bleeding is dangerous because it is compressing the airway. Think: neck swelling + frequent swallowing + stridor = possible expanding hematoma with impending airway obstruction. Generate solutions that protect the airway and remove the cause.`
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 12 — SATA — Hyperkalemia with ECG Changes
  // ══════════════════════════════════════════════════════════════
  {
    type: 'sata',
    programType: 'NCLEX-RN',
    category: ADULT,
    clientNeed: GS,
    difficulty: 'hard',
    isNextGen: true,

    questionText: `Hyperkalemia With ECG Changes — Generating Solutions

A client with acute kidney injury has the following findings:
Potassium 6.9 mEq/L
Heart rate 58/min
New peaked T waves
Progressive widening of the QRS complex

The client reports generalized weakness.

Which interventions should the nurse anticipate? Select all that apply.`,

    options: [
      'A. Administer prescribed intravenous calcium to stabilize the cardiac membrane.',
      'B. Administer prescribed insulin with dextrose to shift potassium into cells.',
      'C. Prepare for interventions that remove potassium from the body if hyperkalemia persists.',
      'D. Administer potassium chloride to improve myocardial conduction.',
      'E. Maintain continuous cardiac monitoring.',
      'F. Delay treatment until a repeat potassium level confirms the result.'
    ],

    correctAnswer: ['A', 'B', 'C', 'E'],

    rationale: `MAJOR CONCEPT
Severe hyperkalemia becomes immediately dangerous when it alters cardiac conduction. As extracellular potassium rises, the resting membrane potential of cardiac cells becomes smaller; progressive hyperkalemia eventually impairs depolarization and conduction. The ECG may progress through peaked T waves → PR prolongation → flattening/disappearance of P waves → QRS widening → sine wave → ventricular fibrillation or asystole. Treatment has three distinct purposes: (1) PROTECT THE HEART with IV calcium (membrane stabilization — does NOT lower serum K⁺); (2) TEMPORARILY SHIFT POTASSIUM INTO CELLS (insulin + dextrose); (3) REMOVE POTASSIUM FROM THE BODY (renal excretion, GI removal, or dialysis). A client with ECG changes cannot safely wait for delayed confirmation.

CORRECT OPTIONS
A — Administer prescribed IV calcium. Calcium reduces the risk of malignant dysrhythmias by stabilizing cardiac membranes; it acts rapidly but does NOT remove potassium from the bloodstream — this distinction is important.
B — Administer prescribed insulin with dextrose. Insulin activates cellular uptake of potassium, temporarily lowering extracellular potassium; dextrose is given to reduce the risk of hypoglycemia.
C — Prepare for interventions that remove potassium from the body. Shifting potassium intracellularly is temporary; definitive management requires elimination of excess potassium, and in AKI with severe hyperkalemia, dialysis may become necessary if other measures are inadequate.
E — Maintain continuous cardiac monitoring. The client already has ECG changes and is at risk for rapid progression to lethal dysrhythmia.

INCORRECT OPTIONS
D — Administer potassium chloride. The client already has severe hyperkalemia; additional potassium could precipitate cardiac arrest.
F — Delay treatment until repeat potassium confirms the result. ECG changes strongly support true clinically significant hyperkalemia; treatment should not be delayed while awaiting confirmation.

CLOSEST DISTRACTOR
F — Repeat the potassium before treatment. Lab confirmation may sometimes be appropriate when pseudohyperkalemia is suspected; however, this client has compatible ECG abnormalities. Severe potassium elevation plus conduction changes requires immediate treatment.

NURSING EXAM KEYS REASONING
Break hyperkalemia treatment into three goals: protect the heart, shift potassium into cells, remove potassium from the body. Then monitor continuously for dysrhythmia. The presence of ECG changes converts the laboratory abnormality into a cardiac emergency.`
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 13 — SATA — Clostridioides difficile Infection
  // ══════════════════════════════════════════════════════════════
  {
    type: 'sata',
    programType: 'NCLEX-RN',
    category: ADULT,
    clientNeed: SIC,
    difficulty: 'hard',
    isNextGen: true,

    questionText: `Clostridioides difficile Infection — Generating Solutions

A 76-year-old client develops frequent watery diarrhea after receiving broad-spectrum antibiotics for pneumonia.

Assessment findings include:
Eight liquid stools during the previous 12 hours
Temperature 38.2°C
Heart rate 108/min
WBC 17,800/mm³
Diffuse abdominal cramping

Stool testing is positive for Clostridioides difficile toxin.

Which interventions should the nurse include in the plan of care? Select all that apply.`,

    options: [
      'A. Place the client on contact precautions using gown and gloves.',
      'B. Perform hand hygiene with soap and water after providing direct care.',
      'C. Use dedicated or disposable patient care equipment when possible.',
      'D. Clean the room with an appropriate sporicidal environmental disinfectant.',
      'E. Discontinue isolation as soon as the client receives the first dose of antimicrobial therapy.',
      'F. Use alcohol-based hand sanitizer as the preferred method after contact with stool.'
    ],

    correctAnswer: ['A', 'B', 'C', 'D'],

    rationale: `MAJOR CONCEPT
Clostridioides difficile is a spore-forming organism that commonly causes healthcare-associated diarrhea after disruption of normal intestinal flora by antimicrobial therapy. Spores persist on environmental surfaces for prolonged periods and are more resistant to routine cleaning than many vegetative bacteria. Transmission occurs primarily through the fecal-oral route; a healthcare worker may contaminate the hands after contact with the client, stool, bedding, toilets, environmental surfaces, or shared equipment. Effective prevention requires several barriers working together — contact precautions, soap-and-water hand hygiene (mechanical spore removal), dedicated equipment, and sporicidal environmental cleaning. Antimicrobial treatment of the client does NOT immediately eliminate transmission risk; clinical improvement and facility-specific isolation criteria must be considered before precautions are discontinued.

CORRECT OPTIONS
A — Place the client on contact precautions using gown and gloves. C. difficile is transmitted through contaminated hands, surfaces, and equipment; gown and gloves reduce contamination of the healthcare worker's clothing and hands.
B — Perform hand hygiene with soap and water after direct care. Soap and water are especially important for C. difficile because mechanical washing helps remove spores from the hands; alcohol-based hand rub does NOT reliably eliminate C. difficile spores.
C — Use dedicated or disposable patient care equipment when possible. Equipment such as BP cuffs, thermometers, and commodes can become contaminated; keeping equipment dedicated to one client reduces opportunities for indirect transmission.
D — Clean the room with an appropriate sporicidal environmental disinfectant. Routine environmental cleaning may be insufficient for spores; a sporicidal product appropriate for C. difficile is required according to facility infection-control policy.

INCORRECT OPTIONS
E — Discontinue isolation after the first antimicrobial dose. Treatment does not immediately eliminate stool contamination or transmission risk; precautions continue according to clinical status and facility policy.
F — Use alcohol-based hand sanitizer as the preferred method after contact with stool. Alcohol-based hand rub is useful for many organisms but is NOT the preferred method when hands may be contaminated with C. difficile spores; soap and water is preferred after direct care involving stool or environmental contamination.

CLOSEST DISTRACTOR
F — Alcohol-based hand sanitizer. Alcohol-based hand rub is usually strongly emphasized in infection prevention, which makes this option tempting; the key exception is the spore-forming nature of C. difficile.

NURSING EXAM KEYS REASONING
Generate Solutions asks how to interrupt transmission. For C. difficile: block contact transmission, remove spores from hands, prevent equipment sharing, and kill spores in the environment. Think beyond medication treatment — infection control requires breaking the chain of transmission.`
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 14 — SATA — Pulmonary Tuberculosis
  // ══════════════════════════════════════════════════════════════
  {
    type: 'sata',
    programType: 'NCLEX-RN',
    category: ADULT,
    clientNeed: SIC,
    difficulty: 'hard',
    isNextGen: true,

    questionText: `Pulmonary Tuberculosis — Generating Solutions

A client arrives at the emergency department with a 3-week history of productive cough, night sweats, fatigue, weight loss, and intermittent hemoptysis.

A chest radiograph shows an upper lobe cavitary lesion, and pulmonary tuberculosis is suspected.

Which interventions should the nurse anticipate? Select all that apply.`,

    options: [
      'A. Place the client in an airborne infection isolation room.',
      'B. Wear a fit-tested N95 respirator or equivalent respiratory protection when entering the room.',
      'C. Place a surgical mask on the client when transport outside the room is necessary.',
      'D. Keep the room door open to improve air circulation.',
      'E. Limit transport outside the room to medically necessary procedures.',
      'F. Place the client on droplet precautions until sputum results are available.'
    ],

    correctAnswer: ['A', 'B', 'C', 'E'],

    rationale: `MAJOR CONCEPT
Pulmonary tuberculosis is transmitted through airborne droplet nuclei that can remain suspended in the air and travel beyond the immediate proximity of the infected person. This differs from routine droplet transmission — large respiratory droplets generally fall to the ground within a relatively short distance, while airborne particles are small enough to remain suspended and be inhaled. Infection prevention therefore requires environmental engineering controls as well as personal respiratory protection: an airborne infection isolation room maintains negative pressure relative to surrounding areas so contaminated air does not flow into hallways; healthcare workers require fit-tested respiratory protection because ordinary surgical masks do not adequately filter inhaled airborne particles; the client wears a surgical mask during transport to reduce release of infectious respiratory secretions; and transport is minimized because each movement increases exposure opportunities.

CORRECT OPTIONS
A — Place the client in an airborne infection isolation room. Suspected infectious pulmonary TB requires airborne precautions; negative-pressure ventilation prevents contaminated air from leaving the room.
B — Wear a fit-tested N95 respirator or equivalent respiratory protection. Airborne particles can be inhaled; respiratory protection must appropriately filter these particles and fit properly.
C — Place a surgical mask on the client during necessary transport. The surgical mask reduces dissemination of respiratory secretions from the source client during transport.
E — Limit transport to medically necessary procedures. Reducing transport limits exposure of other clients, visitors, and healthcare workers.

INCORRECT OPTIONS
D — Keep the room door open. The door should remain closed to maintain the designed airflow and pressure relationship of the airborne isolation room.
F — Use droplet precautions. Tuberculosis requires airborne precautions, not standard droplet precautions.

CLOSEST DISTRACTOR
F — Droplet precautions. The client is coughing, which may make droplet precautions seem reasonable; the distinction is based on the organism's mode of transmission, not simply the presence of respiratory symptoms.

NURSING EXAM KEYS REASONING
Ask how the organism travels. Tuberculosis travels through airborne particles, so use a negative-pressure room, respiratory protection, mask the client during transport, and limit unnecessary movement.`
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 15 — SATA — Neutropenia After Chemotherapy
  // ══════════════════════════════════════════════════════════════
  {
    type: 'sata',
    programType: 'NCLEX-RN',
    category: ADULT,
    clientNeed: SIC,
    difficulty: 'hard',
    isNextGen: true,

    questionText: `Neutropenia After Chemotherapy — Generating Solutions

A client is 9 days after receiving intensive chemotherapy.

Laboratory results include:
WBC 900/mm³
Absolute neutrophil count 280/mm³
Temperature 37.9°C

The client reports mild fatigue but no focal symptoms.

Which interventions should the nurse include in the plan of care? Select all that apply.`,

    options: [
      'A. Perform meticulous hand hygiene before all direct care.',
      'B. Avoid fresh flowers and standing water in the client\'s room.',
      'C. Monitor closely for subtle signs of infection and report fever promptly.',
      'D. Avoid rectal temperatures, suppositories, and unnecessary rectal procedures.',
      'E. Encourage visitors with mild respiratory symptoms to wear a mask and visit briefly.',
      'F. Use only sterile gloves for all routine contact with the client.'
    ],

    correctAnswer: ['A', 'B', 'C', 'D'],

    rationale: `MAJOR CONCEPT
Neutropenia significantly reduces the client's ability to mount a normal inflammatory response. An ANC below 500/mm³ represents severe neutropenia and places the client at high risk for invasive bacterial and fungal infection. Infection may not look typical — a neutropenic client may not produce marked redness, purulent drainage, a strong leukocytosis, or a dramatic localized inflammatory response, so fever may be the earliest or only clue. The infection-control strategy has two major goals: reduce exposure to organisms and identify infection early before rapid systemic deterioration occurs.

CORRECT OPTIONS
A — Perform meticulous hand hygiene before all direct care. Hand hygiene is the most important routine measure for reducing transmission of microorganisms to an immunocompromised client.
B — Avoid fresh flowers and standing water in the client's room. Standing water and plant material may harbor environmental organisms, including fungi and gram-negative bacteria, posing greater risk in severe neutropenia.
C — Monitor closely for subtle infection and report fever promptly. The neutropenic client may deteriorate rapidly; because the inflammatory response is blunted, even a modest fever may be clinically significant.
D — Avoid rectal temperatures, suppositories, and unnecessary rectal procedures. Rectal instrumentation can injure fragile mucosa and introduce organisms into the bloodstream.

INCORRECT OPTIONS
E — Allow symptomatic visitors if masked. Individuals with symptoms of infection should generally avoid contact with severely neutropenic clients; a mask does not eliminate transmission risk.
F — Use sterile gloves for all routine contact. Sterile gloves are not required for every routine interaction; standard hand hygiene and appropriate use of clean or sterile technique based on the procedure remain important.

CLOSEST DISTRACTOR
F — Sterile gloves for all care. The client is highly immunocompromised, so maximal sterility may seem safest; however, routine care does not become sterile simply because the client is neutropenic. Correct hand hygiene and appropriate aseptic technique are more important.

NURSING EXAM KEYS REASONING
Neutropenia changes the question from "what infection signs are present?" to "how can infection be prevented and detected before it becomes obvious?" Protect barriers, reduce exposure, and watch closely for subtle change.`
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 16 — SATA — CLABSI Prevention
  // ══════════════════════════════════════════════════════════════
  {
    type: 'sata',
    programType: 'NCLEX-RN',
    category: ADULT,
    clientNeed: SIC,
    difficulty: 'hard',
    isNextGen: true,

    questionText: `Central Line Associated Bloodstream Infection Prevention — Generating Solutions

A client in the intensive care unit has a central venous catheter that is required for vasopressor therapy.

The dressing is intact, and there are no signs of local infection.

Which interventions should the nurse use to reduce the risk of a central line associated bloodstream infection? Select all that apply.`,

    options: [
      'A. Perform hand hygiene before manipulating the catheter or administration system.',
      'B. Disinfect catheter access ports before each entry according to facility protocol.',
      'C. Maintain a clean, dry, intact dressing and replace it using appropriate aseptic technique when indicated.',
      'D. Review daily whether the central line remains clinically necessary.',
      'E. Routinely replace the central venous catheter every 48 hours regardless of indication.',
      'F. Open the catheter system periodically to allow air circulation around the connection sites.'
    ],

    correctAnswer: ['A', 'B', 'C', 'D'],

    rationale: `MAJOR CONCEPT
A central venous catheter provides direct access to the central circulation — clinically valuable but also a potential pathway for microorganisms to enter the bloodstream. CLABSI can occur through several mechanisms: organisms migrating from the skin along the catheter tract, contaminated catheter hubs/access ports during manipulation, and contamination of connections when the closed system is repeatedly disrupted. Risk generally increases with duration of catheter use. Prevention depends on maintaining strict aseptic access and eliminating unnecessary catheter exposure.

CORRECT OPTIONS
A — Perform hand hygiene before manipulation. Hands can transfer microorganisms directly to catheter connections and equipment.
B — Disinfect catheter access ports before entry. Catheter hubs are frequent points of microbial entry; proper disinfection before access reduces bloodstream contamination.
C — Maintain an intact dressing using aseptic technique. The dressing protects the insertion site from environmental contamination; a loose, wet, soiled, or compromised dressing requires appropriate replacement.
D — Review catheter necessity every day. The safest central line is one removed as soon as it is no longer clinically required; reducing catheter days reduces cumulative infection risk.

INCORRECT OPTIONS
E — Replace the catheter every 48 hours routinely. Routine scheduled replacement solely to prevent infection is not appropriate; unnecessary replacement creates additional procedural risks.
F — Open the system to allow air circulation. The system should remain closed as much as possible; opening connections unnecessarily increases opportunities for contamination.

CLOSEST DISTRACTOR
E — Routine catheter replacement. Replacing equipment may sound like a way to prevent contamination; however, unnecessary line replacement creates new insertion risks and does not replace proper maintenance practices.

NURSING EXAM KEYS REASONING
Think of the central line as a direct pathway to the bloodstream; every access is an opportunity for contamination. Reduce infection by cleaning hands, cleaning hubs, protecting the insertion site, keeping the system closed, and removing the line when it is no longer needed.`
  },

  // ══════════════════════════════════════════════════════════════
  // QUESTION 17 — SATA — Meningococcal Meningitis
  // ══════════════════════════════════════════════════════════════
  {
    type: 'sata',
    programType: 'NCLEX-RN',
    category: ADULT,
    clientNeed: SIC,
    difficulty: 'hard',
    isNextGen: true,

    questionText: `Meningococcal Meningitis — Generating Solutions

A 19-year-old college student is admitted with fever, severe headache, neck stiffness, photophobia, and a petechial rash.

Bacterial meningitis caused by Neisseria meningitidis is suspected.

Which interventions should the nurse anticipate? Select all that apply.`,

    options: [
      'A. Initiate droplet precautions promptly.',
      'B. Wear a surgical mask when providing close care.',
      'C. Administer prescribed intravenous antibiotics promptly after appropriate diagnostic specimens are obtained when this does not delay treatment.',
      'D. Place the client in a negative-pressure airborne isolation room.',
      'E. Identify close contacts who may require postexposure prophylaxis.',
      'F. Delay isolation until cerebrospinal fluid culture confirms meningococcal disease.'
    ],

    correctAnswer: ['A', 'B', 'C', 'E'],

    rationale: `MAJOR CONCEPT
Neisseria meningitidis is transmitted primarily through respiratory droplets and direct contact with respiratory secretions. The disease may progress rapidly from upper respiratory colonization to invasive meningococcal infection, meningitis, bacteremia, shock, and disseminated intravascular coagulation. A petechial or purpuric rash is particularly concerning because it may indicate meningococcemia. Infection prevention must begin as soon as the disease is suspected rather than waiting for laboratory confirmation. Droplet precautions reduce exposure to large respiratory droplets generated through coughing, sneezing, speaking, or close contact; a surgical mask provides appropriate respiratory protection for routine close contact under droplet precautions. Prompt antimicrobial therapy is essential because meningococcal disease can progress rapidly, and close contacts may require chemoprophylaxis because nasopharyngeal carriage can lead to secondary cases.

CORRECT OPTIONS
A — Initiate droplet precautions promptly. Suspected meningococcal meningitis requires droplet precautions because transmission occurs through respiratory droplets; isolation begins based on suspicion, not lab confirmation.
B — Wear a surgical mask during close care. A surgical mask is appropriate respiratory protection for standard droplet precautions.
C — Administer prescribed IV antibiotics promptly. Meningococcal disease can deteriorate rapidly; appropriate cultures and diagnostic specimens should be obtained promptly when feasible, but antimicrobial therapy should not be unnecessarily delayed.
E — Identify close contacts who may require postexposure prophylaxis. Household members and others with significant exposure to oral or respiratory secretions may require prophylactic antimicrobial therapy.

INCORRECT OPTIONS
D — Use a negative-pressure room. Negative-pressure airborne isolation is used for diseases transmitted through airborne particles, such as pulmonary tuberculosis; meningococcal meningitis requires droplet precautions.
F — Wait for culture confirmation before isolation. Delaying isolation could expose other people during the period when the client is potentially contagious; precautions should begin when the disease is suspected.

CLOSEST DISTRACTOR
D — Negative-pressure isolation. Meningitis feels like a highly dangerous infection, which may make the most restrictive isolation seem appropriate; NCLEX expects matching precautions to the actual transmission route rather than the severity of the disease.

NURSING EXAM KEYS REASONING
Do not choose isolation precautions based on how dangerous the infection sounds — choose them based on how it spreads. Meningococcus spreads by respiratory droplets, so use droplet precautions, a surgical mask, prompt antibiotics, and protection of exposed close contacts.`
  }

];

// ═════════════════════════════════════════════════════════════════
// INSERTION LOGIC
// ═════════════════════════════════════════════════════════════════
(async () => {
  console.log('Connecting to MongoDB…');
  await mongoose.connect(MONGO_URI);

  const admin = await User.findOne({ email: SUPERADMIN_EMAIL }).select('_id email');
  if (!admin) { console.error('✖ Superadmin not found:', SUPERADMIN_EMAIL); process.exit(1); }
  console.log('Admin:', admin.email, '(' + admin._id + ')');

  let inserted = 0;
  let skipped = 0;

  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    const num = i + 1;

    // Dedup. For case-study bow-ties the top-level questionText is a generic
    // "Complete the bow-tie…" prompt shared by every bow-tie item, so dedup on
    // scenario text instead (scenario is unique per clinical case).
    let existing;
    if (q.type === 'case-study' && q.scenario) {
      existing = await Question.findOne({ type: 'case-study', caseStudyType: q.caseStudyType, scenario: q.scenario });
    } else {
      existing = await Question.findOne({ questionText: q.questionText, type: q.type });
    }
    if (existing) {
      console.log(`Q${num}: SKIPPED (dupe) ${existing._id}`);
      skipped++;
      continue;
    }

    if (!APPLY) {
      console.log(`Q${num} [DRY]: ${q.type} | ${q.category} | ${q.clientNeed}` + (q.caseStudyType ? ` | ${q.caseStudyType}` : ''));
      continue;
    }

    const payload = {
      ...q,
      isDraft: false,
      reviewed: true,
      reviewedAt: new Date(),
      reviewedBy: admin._id,
      uploadedBy: admin._id,
    };

    const doc = await Question.create(payload);
    console.log(`Q${num}: INSERTED ${doc._id} (${q.type})`);
    inserted++;
  }

  console.log(`\nTotal questions in batch: ${questions.length}`);
  console.log(`Inserted: ${inserted}, Skipped (dupes): ${skipped}`);

  if (APPLY && inserted > 0) {
    const adminUpdated = await User.updateOne(
      { _id: admin._id },
      { $inc: { questionsUploaded: inserted } }
    );
    console.log(`Admin question count incremented by ${inserted}. (matched=${adminUpdated.matchedCount})`);
  }

  await mongoose.disconnect();
  console.log('Done.');
})().catch((err) => {
  console.error('✖ Script failed:', err);
  process.exit(1);
});
