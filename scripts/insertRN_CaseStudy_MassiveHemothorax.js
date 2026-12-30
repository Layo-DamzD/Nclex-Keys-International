/**
 * Insert RN Case Study: Massive Hemothorax Following Blunt Chest Trauma
 *
 * 6-Layer NGN Case Study with SATA, Matrix, Cloze Dropdown, Fill-Blank, MC, and Drag-Drop.
 * Credited to super admin oluwalayomi2011@gmail.com
 *
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_CaseStudy_MassiveHemothorax.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_CaseStudy_MassiveHemothorax.js --apply       # insert
 */

const mongoose = require('mongoose');
const CaseStudy = require('../server/models/CaseStudy');
const Question = require('../server/models/Question');
const User = require('../server/models/user');

const MONGO_URI = 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys?retryWrites=true&w=majority';
const SUPERADMIN_EMAIL = 'oluwalayomi2011@gmail.com';
const APPLY = process.argv.includes('--apply');

// ── Sections ──
const sections = [
  {
    sectionId: 'layer1-initial',
    title: 'Initial Presentation',
    content: `A 35-year-old client is brought to the emergency department after a high-speed motor vehicle collision. The client reports severe left-sided chest pain and increasing difficulty breathing.

The client is alert but visibly restless.

INITIAL VITAL SIGNS
Heart rate: 124/min
Respiratory rate: 32/min
Blood pressure: 96/60 mm Hg
Oxygen saturation: 88% on room air

PHYSICAL EXAMINATION
Left chest expansion is decreased compared with the right side.
Breath sounds are markedly diminished on the left side.
Left hemithorax is dull to percussion.
Skin is cool and pale.
No obvious external hemorrhage is identified.`,
    versions: [{ label: 'Initial Presentation', content: '' }]
  },
  {
    sectionId: 'layer2-diagnostics',
    title: 'Emergency Imaging and Laboratory Results',
    content: `CHEST RADIOGRAPH
Large left pleural fluid collection
Left lung partially compressed
Multiple left rib fractures identified

LABORATORY RESULTS
Hemoglobin: 9.1 g/dL (previous hemoglobin 3 months ago: 14.2 g/dL)
Lactate: 3.8 mmol/L

CURRENT VITAL SIGNS
Heart rate: 132/min
Blood pressure: 88/54 mm Hg`,
    versions: [{ label: 'Emergency Imaging and Laboratory Results', content: '' }]
  },
  {
    sectionId: 'layer3-treatment',
    title: 'Chest Tube Insertion and Initial Drainage',
    content: `The health care provider diagnoses a large traumatic hemothorax.

PRESCRIPTIONS
High-concentration oxygen therapy
Two large-bore IV lines
Type and crossmatch for blood products
Prepare blood products for transfusion
Insert a large-bore left thoracostomy (chest) tube
Continuous cardiac and pulse oximetry monitoring
Frequent vital sign assessment
Measure and document chest tube drainage
Trauma surgery consult

CHEST TUBE INSERTION
A large-bore thoracostomy tube is inserted into the left pleural space.

1,650 mL of blood drains immediately upon insertion.

CURRENT VITAL SIGNS
Blood pressure: 82/48 mm Hg
Heart rate: 138/min`,
    versions: [{ label: 'Chest Tube Insertion and Initial Drainage', content: '' }]
  },
  {
    sectionId: 'layer4-deterioration',
    title: 'Continued Hemorrhagic Shock',
    content: `CURRENT VITAL SIGNS
Heart rate: 144/min
Respiratory rate: 34/min
Blood pressure: 74/42 mm Hg
Oxygen saturation: 91% on high-concentration oxygen

PHYSICAL EXAMINATION
Skin is cold and clammy
Peripheral pulses are weak
Capillary refill: 5 seconds
Urine output: minimal

CHEST TUBE OUTPUT
An additional 350 mL of bright red blood has drained from the chest tube in the last 15 minutes.

The massive transfusion protocol has been activated.
The trauma surgeon is at the bedside.`,
    versions: [{ label: 'Continued Hemorrhagic Shock', content: '' }]
  },
  {
    sectionId: 'layer5-transfusion',
    title: 'Massive Transfusion Prescription',
    content: `Packed red blood cells are prescribed as part of the massive transfusion protocol.

One unit of packed red blood cells contains 315 mL.

The unit is prescribed to infuse over 90 minutes using an electronic infusion pump.`,
    versions: [{ label: 'Massive Transfusion Prescription', content: '' }]
  },
  {
    sectionId: 'layer6-recovery',
    title: 'Post-Operative Recovery',
    content: `The client has returned from the operating room after definitive surgical hemorrhage control.

CURRENT VITAL SIGNS
Blood pressure: 112/68 mm Hg
Heart rate: 92/min
Respiratory rate: 20/min
Oxygen saturation: 96% on prescribed oxygen

PHYSICAL EXAMINATION
Skin is warm
Capillary refill: less than 2 seconds
Urine output: 45 mL/hr
Lactate decreased from 5.6 to 2.0 mmol/L
Chest tube drainage: 30 mL/hr dark red fluid
Breath sounds on the left side have improved
Alert and follows commands`,
    versions: [{ label: 'Post-Operative Recovery', content: '' }]
  }
];

// ── Questions ──
const questions = [
  // ── LAYER 1: Recognize Cues — SATA ──
  {
    type: 'sata',
    questionText: 'Which findings require immediate follow-up because they suggest a serious intrathoracic injury? Select all that apply.',
    options: [
      'A. Markedly diminished left-sided breath sounds',
      'B. Dullness to percussion over the left chest',
      'C. HR 124/min',
      'D. BP 96/60 mm Hg',
      'E. SpO\u2082 88% on room air',
      'F. Cool, pale skin'
    ],
    correctAnswer: ['A', 'B', 'C', 'D', 'E', 'F'],
    difficulty: 'hard',
    visibleSectionIds: ['layer1-initial'],
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

This client has both respiratory compromise and early circulatory instability following significant blunt chest trauma. The nurse must identify every finding that suggests a serious intrathoracic injury. The combination of findings in this scenario is characteristic of a hemothorax, but the nurse should recognize that each individual finding has clinical significance.

A. Markedly diminished left-sided breath sounds — Blood accumulating in the pleural space compresses the underlying lung. When the lung cannot expand fully, ventilation to that side is lost and breath sounds become diminished or absent. Unilateral decreased breath sounds following trauma always requires immediate investigation for pneumothorax, hemothorax, or a combination.

B. Dullness to percussion over the left chest — Dullness to percussion indicates solid or liquid density in the pleural space rather than air. In the context of trauma, this strongly suggests hemothorax rather than pneumothorax. Air in the pleural space produces hyperresonance. The distinction between dullness and hyperresonance is a key differentiator between hemothorax and pneumothorax.

C. HR 124/min — Tachycardia is an early compensatory response to hypovolemia and hypoxemia. The sympathetic nervous system increases heart rate to maintain cardiac output when stroke volume falls because of reduced circulating blood volume. Tachycardia in a trauma client should always prompt evaluation for hemorrhage.

D. BP 96/60 mm Hg — Although not yet severely hypotensive, this blood pressure represents a decline from normal and suggests that compensatory mechanisms are beginning to fail. A systolic pressure below 100 mm Hg in a young, previously healthy adult following trauma is concerning for significant blood loss.

E. SpO\u2082 88% on room air — Hypoxemia in this setting has two contributing mechanisms: the compressed left lung reduces the surface area available for gas exchange, and blood loss reduces oxygen-carrying capacity. Either mechanism alone can produce hypoxemia, and together they are synergistic.

F. Cool, pale skin — Peripheral vasoconstriction is a compensatory response that redirects blood flow to vital organs when circulating volume is reduced. Cool, pale skin is a clinical sign of decreased peripheral perfusion and supports the presence of hypovolemic shock.

MAJOR CONCEPT: This client has both respiratory compromise (lung compression from blood in the pleural space) and early circulatory instability (hemorrhage into the chest). Hemothorax is particularly dangerous because blood leaves the circulation AND enters the pleural space, simultaneously causing hypovolemia and respiratory compromise.

CLOSEST DISTRACTOR: Pneumothorax versus hemothorax. The key differentiating finding is percussion. Pneumothorax (air) produces hyperresonance. Hemothorax (blood) produces dullness. Both can cause diminished breath sounds, tachycardia, hypotension, and hypoxemia. The percussion finding is what directs the nurse toward hemothorax as the primary concern.

NURSING EXAM KEYS REASONING: The absence of obvious external hemorrhage does not mean the client is not bleeding. Blood can accumulate rapidly in the thoracic, abdominal, or pelvic cavities. A client with blunt chest trauma, unilateral decreased breath sounds, dullness to percussion, tachycardia, declining blood pressure, hypoxemia, and signs of decreased peripheral perfusion most likely has a significant hemothorax.`
  },

  // ── LAYER 2: Analyze Cues — Matrix ──
  {
    type: 'matrix',
    questionText: 'For each finding, indicate whether it supports Hemothorax With Blood Loss or is Nonspecific / Does Not Independently Establish Hemothorax.',
    matrixColumns: [
      'Supports Hemothorax With Blood Loss',
      'Nonspecific / Does Not Independently Establish'
    ],
    matrixRows: [
      { rowText: 'Large unilateral pleural fluid collection after trauma', rowLabel: 'Large unilateral pleural fluid collection after trauma', correctColumns: [0] },
      { rowText: 'Dullness to percussion on affected side', rowLabel: 'Dullness to percussion on affected side', correctColumns: [0] },
      { rowText: 'Hemoglobin decreased from 14.2 to 9.1 g/dL', rowLabel: 'Hemoglobin decreased from 14.2 to 9.1 g/dL', correctColumns: [0] },
      { rowText: 'Hypotension with tachycardia', rowLabel: 'Hypotension with tachycardia', correctColumns: [0] },
      { rowText: 'Partial compression of left lung', rowLabel: 'Partial compression of left lung', correctColumns: [0] },
      { rowText: 'Lactate 3.8 mmol/L', rowLabel: 'Lactate 3.8 mmol/L', correctColumns: [1] },
      { rowText: 'Multiple rib fractures', rowLabel: 'Multiple rib fractures', correctColumns: [1] },
      { rowText: 'Chest pain', rowLabel: 'Chest pain', correctColumns: [1] }
    ],
    correctAnswer: [],
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ['layer1-initial', 'layer2-diagnostics'],
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

A hemothorax creates two simultaneous threats. First, blood leaves the vascular space, causing hypovolemia. Second, blood enters the pleural space, compressing the lung and impairing gas exchange. The nurse must determine which findings specifically identify blood as the substance in the pleural space versus findings that could result from any traumatic thoracic injury.

Large unilateral pleural fluid collection after trauma — Supports Hemothorax With Blood Loss. A chest radiograph demonstrating a large unilateral fluid collection in a trauma client strongly suggests hemothorax. Fluid density on imaging in this context represents blood. The key word is fluid: if the radiograph showed lucency (darkness), it would suggest pneumothorax.

Dullness to percussion on affected side — Supports Hemothorax With Blood Loss. Dullness specifically indicates fluid or solid density in the pleural space. In trauma, this strongly supports hemothorax. Air (pneumothorax) would produce hyperresonance. The percussion finding therefore helps distinguish hemothorax from pneumothorax.

Hemoglobin decreased from 14.2 to 9.1 g/dL — Supports Hemothorax With Blood Loss. The acute drop in hemoglobin confirms that the client has lost a significant volume of blood. When the drop in hemoglobin correlates temporally with trauma and with radiographic evidence of pleural fluid, it strongly supports that the pleural fluid is blood and that the hemothorax is causing clinically significant blood loss.

Hypotension with tachycardia — Supports Hemothorax With Blood Loss. This combination is the classic presentation of hypovolemic shock. In the setting of known pleural fluid accumulation, the hemodynamic findings support that the blood loss is significant enough to impair circulatory function. A large hemothorax can contain 1,500 mL or more of blood.

Partial compression of left lung — Supports Hemothorax With Blood Loss. Lung compression occurs when fluid occupies the pleural space. Combined with the fluid collection on imaging and dullness to percussion, lung compression supports that the pleural fluid is under sufficient pressure to interfere with ventilation.

Lactate 3.8 mmol/L — Nonspecific / Does Not Independently Establish. An elevated lactate indicates tissue hypoperfusion and anaerobic metabolism. It is an important and concerning finding that supports the presence of shock. However, lactate elevation occurs in any form of shock (hypovolemic, cardiogenic, septic, obstructive) and does not identify hemothorax as the cause. The lactate tells the nurse the client is in shock but not why.

Multiple rib fractures — Nonspecific / Does Not Independently Establish. Rib fractures are a mechanism of injury that increases the likelihood of hemothorax because fractured ribs can lacerate lung parenchyma or intercostal vessels. However, rib fractures alone do not confirm that a hemothorax is present. A client can have rib fractures without hemothorax and can have a hemothorax without rib fractures.

Chest pain — Nonspecific / Does Not Independently Establish. Chest pain is expected with any significant thoracic injury, including rib fractures without hemothorax, pulmonary contusion, myocardial contusion, and musculoskeletal injury. It supports that trauma occurred but does not identify the specific intrathoracic injury.

CLOSEST DISTRACTOR: Lactate. Candidates may incorrectly place lactate in the hemothorax column because the value is elevated and the client clearly has a hemothorax. The distinction is clinical reasoning: the lactate confirms that shock is present but cannot identify the location or cause of hemorrhage. The nurse must use imaging, physical examination, and laboratory trends together to establish the diagnosis.`
  },

  // ── LAYER 3: Prioritize Hypotheses — Cloze Dropdown ──
  {
    type: 'cloze-dropdown',
    questionText: 'Complete the sentence.',
    clozeTemplate: 'The immediate drainage of {{blank1}} indicates {{blank2}}. The client\'s persistent hypotension and tachycardia are most concerning for {{blank3}}.',
    clozeBlanks: [
      {
        key: 'blank1',
        options: [
          '1,650 mL of blood',
          'a small amount of serous fluid',
          'intermittent air bubbles with coughing'
        ],
        optionsText: '',
        correctAnswer: '1,650 mL of blood'
      },
      {
        key: 'blank2',
        options: [
          'massive ongoing intrathoracic hemorrhage',
          'expected minor postoperative drainage',
          'resolution of the injury'
        ],
        optionsText: '',
        correctAnswer: 'massive ongoing intrathoracic hemorrhage'
      },
      {
        key: 'blank3',
        options: [
          'hemorrhagic shock',
          'isolated anxiety',
          'compensated chronic respiratory acidosis'
        ],
        optionsText: '',
        correctAnswer: 'hemorrhagic shock'
      }
    ],
    correctAnswer: {
      blank1: '1,650 mL of blood',
      blank2: 'massive ongoing intrathoracic hemorrhage',
      blank3: 'hemorrhagic shock'
    },
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ['layer2-diagnostics', 'layer3-treatment'],
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

The chest tube insertion reveals the magnitude of the hemorrhage. A drainage volume of 1,650 mL immediately upon insertion is a massive amount. A hemothorax is classified as massive when the initial drainage exceeds 1,500 mL or when ongoing output exceeds 200 mL per hour for 2 to 4 hours. This client meets the first criterion.

The fact that 1,650 mL drains immediately tells the nurse two things. First, there was already a very large volume of blood in the pleural space before the tube was placed. Second, the client has lost a substantial volume from the circulation, because the blood in the pleural space is blood that is no longer circulating. A blood loss of 1,650 mL represents approximately 30% or more of total blood volume in an average adult and meets the criteria for Class III to Class IV hemorrhagic shock.

Despite the chest tube draining a large volume, the client's blood pressure remains 82/48 mm Hg and heart rate remains 138/min. The chest tube is functioning (it drained blood), but the client is not stabilizing. The persistent instability strongly suggests ongoing hemorrhage that the chest tube alone cannot control. The bleeding is likely coming from a lacerated intercostal artery, pulmonary parenchyma, or another thoracic vessel that requires surgical intervention.

Hemorrhagic shock is the correct answer for the third blank because the client has objective evidence of significant blood loss (1,650 mL from the chest tube, hemoglobin drop from 14.2 to 9.1 g/dL) with persistent hypotension, tachycardia, and signs of inadequate perfusion. The shock is hemorrhagic because the primary problem is loss of circulating blood volume.

Isolated anxiety is incorrect because while the client may be anxious, the vital sign abnormalities and volume of blood loss are not explained by anxiety. Compensated chronic respiratory acidosis is incorrect because there is no evidence of chronic respiratory disease or chronic carbon dioxide retention.

The priority is to control the life-threatening hemorrhage while simultaneously restoring circulating volume and oxygen-carrying capacity through blood product transfusion. The nurse must continue resuscitation, administer prescribed blood products, monitor the chest tube output closely, and prepare for definitive surgical hemorrhage control.`
  },

  // ── LAYER 4: Take Action — Multiple Choice ──
  {
    type: 'multiple-choice',
    questionText: 'Which action should the nurse take first?',
    options: [
      'A. Clamp the chest tube to reduce additional blood loss.',
      'B. Continue emergency resuscitation, administer prescribed blood products, and prepare for immediate definitive hemorrhage control.',
      'C. Encourage oral fluids while monitoring the chest tube output.',
      'D. Lower the oxygen concentration because the SpO\u2082 is above 90%.'
    ],
    correctAnswer: 'B',
    difficulty: 'hard',
    visibleSectionIds: ['layer3-treatment', 'layer4-deterioration'],
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

This client is deteriorating despite chest tube placement. The vital signs are worsening, the chest tube continues to drain bright red blood at a high rate, and the client shows clear signs of progressive hemorrhagic shock. The nurse must determine the safest and most effective next action.

B. Continue emergency resuscitation, administer prescribed blood products, and prepare for immediate definitive hemorrhage control — This is the correct answer. The client has a massive ongoing hemothorax that a chest tube alone cannot control. The nurse must simultaneously support circulation (fluid resuscitation and blood products), maintain oxygenation, and facilitate definitive surgical intervention. The massive transfusion protocol has been activated and the trauma surgeon is at the bedside, indicating that operative intervention is imminent. The nurse's role is to continue resuscitative measures, administer prescribed blood products safely and rapidly, and ensure the client is prepared for surgery.

A. Clamp the chest tube to reduce additional blood loss — This is incorrect and dangerous. The chest tube is not causing the bleeding. The tube is providing drainage that allows the nurse to quantify ongoing blood loss and prevents blood from re-accumulating in the pleural space. Clamping the chest tube would allow blood to re-accumulate, further compress the lung, worsen respiratory compromise, and potentially create a tension hemothorax. A chest tube should never be clamped for hemorrhage control. The bleeding source is internal (a lacerated vessel), and clamping the drainage tube does not address the bleeding vessel.

C. Encourage oral fluids — This is incorrect. A client in hemorrhagic shock may require emergency surgery. Oral intake is contraindicated in any client who may need emergent operative intervention because of the aspiration risk under general anesthesia. Additionally, oral fluids are insufficient to replace the massive volume of blood loss this client has experienced.

D. Lower the oxygen concentration — This is incorrect. Although the oxygen saturation is 91%, this value is on high-concentration oxygen in a client with a partially compressed lung and significant anemia. The client's oxygen-carrying capacity is reduced because of blood loss, and the lung is not fully ventilating. Reducing oxygen support in a client who is actively bleeding and unstable risks further hypoxemia. The target oxygen saturation should remain at 94% or higher.

CLOSEST DISTRACTOR: A (Clamp the chest tube). This may seem logical to a candidate who thinks that stopping drainage will stop blood loss. The critical understanding is that the chest tube is a drain, not the source of bleeding. The blood is coming from an injured vessel inside the chest. Clamping the tube only prevents the blood from exiting, which makes the situation worse by allowing re-accumulation.`
  },

  // ── LAYER 5: Dosage Calculation — Fill Blank ──
  {
    type: 'fill-blank',
    questionText: 'Packed red blood cell volume: 315 mL. Infusion time: 90 minutes. Electronic infusion pump. At what rate should the nurse program the infusion pump? Round to the nearest whole number. ________ mL/hr',
    options: [],
    correctAnswer: '210',
    difficulty: 'hard',
    visibleSectionIds: ['layer5-transfusion'],
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

Convert the infusion time to hours, then divide the volume by the time.

Infusion time: 90 minutes
Convert to hours: 90 minutes divided by 60 minutes per hour equals 1.5 hours.

Volume: 315 mL

Rate: 315 mL divided by 1.5 hours equals 210 mL per hour.

Check: 210 mL/hr multiplied by 1.5 hours equals 315 mL. The calculation is correct.

The nurse should program the electronic infusion pump to deliver 210 mL/hr.

In clinical practice, blood products require specific safety checks before and during administration. The nurse must verify the blood product with a second licensed nurse, confirm client identification using two identifiers, check that the blood type and Rh factor are compatible, inspect the product for abnormalities, and ensure that normal saline (not other IV solutions) is used if any line flushing is needed. The nurse should also monitor the client for transfusion reactions, including fever, chills, urticaria, dyspnea, chest pain, and hypotension, particularly during the first 15 to 30 minutes of the transfusion.`
  },

  // ── LAYER 6: Evaluate Outcomes — Drag and Drop (Ordered Response) ──
  {
    type: 'drag-drop',
    questionText: 'Place the assessment findings in order from the most important evidence of restored systemic perfusion to the finding that is most specific to local thoracic improvement.',
    options: [
      'Urine output 45 mL/hr',
      'BP 112/68 mm Hg with HR 92/min',
      'Lactate decreased from 5.6 to 2.0 mmol/L',
      'Warm skin with capillary refill less than 2 seconds',
      'Alert mental status',
      'Improved left-sided breath sounds with substantially decreased chest tube output'
    ],
    correctAnswer: 'BP 112/68 mm Hg with HR 92/min|Lactate decreased from 5.6 to 2.0 mmol/L|Urine output 45 mL/hr|Alert mental status|Warm skin with capillary refill less than 2 seconds|Improved left-sided breath sounds with substantially decreased chest tube output',
    difficulty: 'hard',
    visibleSectionIds: ['layer6-recovery'],
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

This question requires the nurse to prioritize recovery findings by their clinical significance in evaluating restoration of systemic perfusion. The findings span from direct hemodynamic parameters to laboratory markers of tissue perfusion to organ-specific and local improvements.

1. BP 112/68 mm Hg with HR 92/min — Hemodynamic parameters are the most direct and immediately measurable evidence of restored circulating volume. After hemorrhagic shock, normalization of blood pressure and resolution of tachycardia indicate that volume resuscitation and surgical hemorrhage control have been effective. The blood pressure has returned to a normal range and the heart rate has decreased from 144/min to 92/min, indicating that compensatory sympathetic activation is subsiding because cardiac preload and output have improved.

2. Lactate decreased from 5.6 to 2.0 mmol/L — Lactate is a laboratory marker of tissue perfusion. When perfusion is inadequate, cells shift to anaerobic metabolism and produce lactate. As perfusion improves, lactate levels decrease. A lactate of 5.6 mmol/L indicated severe tissue hypoperfusion. The decrease to 2.0 mmol/L, while still slightly above normal, represents significant improvement. Lactate clearance is one of the most reliable indicators that shock is resolving because it reflects actual cellular metabolism rather than just hemodynamic numbers.

3. Urine output 45 mL/hr — Urine output is a direct measure of renal perfusion. The kidneys are highly sensitive to decreases in cardiac output and blood flow. During hemorrhagic shock, renal perfusion is reduced as blood is shunted to vital organs. A urine output of 45 mL/hr is above the minimum acceptable rate of 30 mL/hr (0.5 mL/kg/hr for an average adult), indicating that renal perfusion has been restored.

4. Alert mental status — Central nervous system function depends on adequate cerebral perfusion and adequate oxygen delivery. During hemorrhagic shock, decreased cerebral blood flow can cause altered mental status, restlessness, confusion, and decreased consciousness. Return to an alert mental status that follows commands indicates that cerebral perfusion has improved. Brain function is a sensitive but less immediately quantifiable indicator than hemodynamics or laboratory values.

5. Warm skin with capillary refill less than 2 seconds — Peripheral perfusion improves after central perfusion is restored. During shock, peripheral vasoconstriction redirects blood to vital organs, producing cool skin and prolonged capillary refill. As circulating volume and cardiac output improve, peripheral vessels dilate and capillary refill normalizes. This is a valid sign of recovery but is the last to change because the body restores perfusion to vital organs before peripheral tissues.

6. Improved left-sided breath sounds with substantially decreased chest tube output — This finding is most specific to local thoracic improvement rather than systemic perfusion. Improved breath sounds indicate that the lung is re-expanding as the pleural blood is evacuated and the bleeding has been controlled. Decreased chest tube output confirms that the hemorrhage has stopped. While important, this finding primarily reflects the local thoracic status rather than the systemic perfusion that was the most life-threatening problem.

The ordering principle is: systemic hemodynamic recovery first, then laboratory confirmation of tissue perfusion, then organ-specific perfusion indicators in order of vital organ sensitivity (kidneys, brain, periphery), and finally the local thoracic improvement that is most relevant to the specific injury but least relevant to overall perfusion status.`
  }
];

// ── Build the case study document ──
const caseStudyDoc = {
  title: 'Massive Hemothorax Following Blunt Chest Trauma',
  category: 'Adult Health',
  clientNeed: 'Physiological Adaptation',
  type: '6-question',
  scenario: `A 35-year-old client is brought to the emergency department after a high-speed motor vehicle collision. The client reports severe left-sided chest pain and increasing difficulty breathing.`,
  sections,
  questions,
  isActive: true
};

// ── Main ──
async function main() {
  console.log('=== RN Case Study Insertion: Massive Hemothorax Following Blunt Chest Trauma ===');
  console.log(APPLY ? 'MODE: APPLY (will insert)' : 'MODE: DRY-RUN (no changes)');
  console.log('');

  await mongoose.connect(MONGO_URI);
  console.log('Connected to MongoDB');

  // Find super admin
  const admin = await User.findOne({ email: SUPERADMIN_EMAIL, role: { $in: ['admin', 'superadmin'] } });
  if (!admin) {
    console.error(`Super admin not found: ${SUPERADMIN_EMAIL}`);
    await mongoose.disconnect();
    process.exit(1);
  }
  console.log(`Super admin found: ${admin.name} (${admin.email})`);

  // Check for duplicate
  const existing = await CaseStudy.findOne({ title: caseStudyDoc.title });
  if (existing) {
    console.log(`Case study already exists: "${caseStudyDoc.title}" (ID: ${existing._id})`);
    if (existing.linkedQuestionId) {
      console.log(`Linked Question ID: ${existing.linkedQuestionId}`);
    } else {
      console.log('WARNING: No linked Question found — creating one now...');
      if (APPLY) {
        const linkedQ = await createLinkedQuestion(existing, admin);
        await CaseStudy.findByIdAndUpdate(existing._id, { linkedQuestionId: linkedQ._id });
        console.log(`LINKED QUESTION CREATED: ${linkedQ._id}`);
        console.log('CaseStudy updated with linkedQuestionId.');
      }
    }
    console.log('Skipping CaseStudy insertion.');
    await mongoose.disconnect();
    return;
  }

  // Summary
  console.log('');
  console.log(`Title: ${caseStudyDoc.title}`);
  console.log(`Category: ${caseStudyDoc.category}`);
  console.log(`Client Need: ${caseStudyDoc.clientNeed}`);
  console.log(`Program: NCLEX-RN`);
  console.log(`Type: ${caseStudyDoc.type}`);
  console.log(`Sections: ${sections.length}`);
  console.log(`Questions: ${questions.length}`);
  questions.forEach((q, i) => {
    const extra = q.matrixRows?.length ? ` | ${q.matrixRows.length} matrix rows` : '';
    const cloze = q.clozeBlanks?.length ? ` | ${q.clozeBlanks.length} cloze blanks` : '';
    console.log(`  Q${i + 1}: ${q.type} | ${q.options.length || 0} options | correct: ${JSON.stringify(q.correctAnswer).slice(0, 80)}${extra}${cloze}`);
  });

  if (!APPLY) {
    console.log('');
    console.log('Dry-run complete. Use --apply to insert.');
    await mongoose.disconnect();
    return;
  }

  // Insert CaseStudy
  caseStudyDoc.createdBy = admin._id;
  const saved = await CaseStudy.create(caseStudyDoc);
  console.log('');
  console.log(`INSERTED! Case Study ID: ${saved._id}`);

  // Create linked Question so students can see it in tests
  const linkedQ = await createLinkedQuestion(saved, admin);
  console.log(`LINKED QUESTION CREATED: ${linkedQ._id}`);

  // Update CaseStudy with linked question ID
  await CaseStudy.findByIdAndUpdate(saved._id, { linkedQuestionId: linkedQ._id });
  console.log('CaseStudy updated with linkedQuestionId.');

  // Update admin question count
  await User.updateOne(
    { _id: admin._id },
    { $inc: { questionsUploaded: questions.length } }
  );
  console.log(`Admin question count incremented by ${questions.length}`);

  await mongoose.disconnect();
  console.log('Done.');
}

/**
 * Create a linked Question document so the case study appears in student tests.
 */
async function createLinkedQuestion(caseStudyDoc, admin) {
  const sanitizedQuestions = caseStudyDoc.questions.map((q) => {
    const s = { ...q, clientNeed: caseStudyDoc.clientNeed };
    if (Array.isArray(s.matrixRows)) {
      s.matrixRows = s.matrixRows
        .filter((r) => (r.rowText && r.rowText.trim()) || (r.rowLabel && r.rowLabel.trim()))
        .map((r) => ({
          ...r,
          rowText: (r.rowText && r.rowText.trim()) ? r.rowText.trim() : (r.rowLabel || '').trim(),
          rowLabel: (r.rowLabel || '').trim(),
        }));
    }
    return s;
  });

  const flatSections = (caseStudyDoc.sections || []).map((s) => ({
    sectionId: s.sectionId,
    title: s.title,
    content: s.content,
  }));

  const linkedQuestion = await Question.create({
    type: 'case-study',
    programType: 'NCLEX-RN',
    category: caseStudyDoc.category,
    clientNeed: caseStudyDoc.clientNeed,
    questionText: caseStudyDoc.title,
    rationale: caseStudyDoc.scenario,
    difficulty: 'medium',
    scenario: caseStudyDoc.scenario,
    sections: flatSections,
    questions: sanitizedQuestions,
    caseStudyId: caseStudyDoc._id,
    caseStudyType: 'layered',
    isDraft: false,
    reviewed: true,
    reviewedAt: new Date(),
    reviewedBy: admin._id,
    uploadedBy: admin._id,
  });

  return linkedQuestion;
}

main().catch(err => {
  console.error('FATAL:', err);
  mongoose.disconnect();
  process.exit(1);
});
