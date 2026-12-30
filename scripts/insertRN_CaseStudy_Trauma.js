/**
 * Insert RN Case Study: Trauma – Penetrating Injury, Hemorrhagic Shock & Extremity Complications
 * 
 * 6-Layer NGN Case Study with SATA, Matrix, Multiple-Choice, and Bowtie questions.
 * Credited to super admin oluwalayomi2011@gmail.com
 * 
 * Usage:
 *   cd server && node ../scripts/insertRN_CaseStudy_Trauma.js            # dry-run
 *   cd server && node ../scripts/insertRN_CaseStudy_Trauma.js --apply       # insert
 */

const mongoose = require('mongoose');
const CaseStudy = require('../server/models/CaseStudy');
const Question = require('../server/models/Question');
const User = require('../server/models/user');

const MONGO_URI = 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys?retryWrites=true&w=majority';
const SUPERADMIN_EMAIL = 'oluwalayomi2011@gmail.com';
const APPLY = process.argv.includes('--apply');

// ── Compose rationale (plain text, no markdown) ──
function composeRationale(questionData) {
  const { majorConcept, correctOptions, incorrectOptions, closestDistractor, nclexKeysReasoning } = questionData;
  let parts = [];
  parts.push(`MAJOR CONCEPT\n${majorConcept}`);
  parts.push(`CORRECT OPTION(S)\n${correctOptions}`);
  if (incorrectOptions) parts.push(`INCORRECT OPTION(S)\n${incorrectOptions}`);
  if (closestDistractor) parts.push(`CLOSEST DISTRACTOR\n${closestDistractor}`);
  parts.push(`NURSING EXAM KEYS REASONING\n${nclexKeysReasoning}`);
  return parts.join('\n\n');
}

// ── Section data for each layer ──
const sections = [
  {
    sectionId: 'layer1-nurses-notes',
    title: "Nurses' Notes 1215",
    content: `The client opens his eyes when spoken to and is oriented to person, place, and time but requires repeated verbal stimulation to remain awake.\n\nHe reports nausea and severe abdominal pain rated 10 out of 10.\n\nRespirations are rapid and labored. Breath sounds are clear and equal bilaterally.\n\nSkin is pale, cool, and moist. Peripheral pulses are weak and thready.\n\nThe abdomen is firm, markedly tender, and distended with guarding. Bowel sounds are absent.\n\nA gunshot entrance wound is present in the left lower abdomen several centimeters lateral to the umbilicus. The dressing is becoming saturated with blood. No abdominal exit wound is identified.\n\nA second gunshot wound is present over the dorsal aspect of the right foot. Moderate swelling surrounds the wound. The right foot is cooler and paler than the left. The client reports intense pain at the injury site. The right dorsalis pedis pulse is faint and detectable only with Doppler.`,
    versions: [{ label: "Nurses' Notes 1215", content: '' }]
  },
  {
    sectionId: 'layer1-vitals',
    title: 'Vital Signs 1215',
    content: `Temperature: 37.5°C (99.5°F)\nHeart rate: 124/min\nRespiratory rate: 29/min\nBlood pressure: 89/61 mmHg\nOxygen saturation: 92% on room air`,
    versions: [{ label: 'Vital Signs 1215', content: '' }]
  },
  {
    sectionId: 'layer2-interventions',
    title: 'Interventions 1215-1225',
    content: `The trauma team administers supplemental oxygen. Continuous cardiac and oxygen saturation monitoring are initiated.\n\nA second large-bore peripheral IV catheter is inserted while blood samples are obtained.\n\nThe client remains increasingly drowsy but responds to repeated verbal stimulation.`,
    versions: [{ label: 'Interventions 1215-1225', content: '' }]
  },
  {
    sectionId: 'layer2-labs',
    title: 'Diagnostic Results 1225',
    content: `Hemoglobin: 8.1 g/dL\nHematocrit: 25%\nPlatelets: 182,000/mm³\nSodium: 138 mEq/L\nPotassium: 4.1 mEq/L\nLactate: 5.8 mmol/L\nINR: 1.1\nGlucose: 118 mg/dL\n\nFocused assessment with sonography for trauma (FAST) demonstrates free intraperitoneal fluid.`,
    versions: [{ label: 'Diagnostic Results 1225', content: '' }]
  },
  {
    sectionId: 'layer3-deterioration',
    title: 'Deterioration 1230',
    content: `The client's condition deteriorates.\n\nBlood pressure decreases to 82/54 mmHg.\nHeart rate increases to 132/min.\nThe client opens his eyes only after repeated verbal stimulation and answers questions slowly.\nThe abdominal dressing is increasingly saturated with blood, and abdominal distention has increased.`,
    versions: [{ label: 'Deterioration 1230', content: '' }]
  },
  {
    sectionId: 'layer4-surgery-prep',
    title: 'Surgical Preparation',
    content: `The trauma surgeon is notified immediately.\n\nEmergency blood products are requested, and the operating room is informed that the client will likely require emergent exploratory surgery.\n\nThe client remains hypotensive and tachycardic.`,
    versions: [{ label: 'Surgical Preparation', content: '' }]
  },
  {
    sectionId: 'layer5-foot-reassess',
    title: "Nurses' Notes 1240",
    content: `While the operating room is being prepared, the nurse reassesses the right foot.\n\nThe client is now receiving blood products and supplemental oxygen.\n\nDespite IV opioid administration, he suddenly reports that the right foot pain has become significantly worse.\n\nThe right foot and distal lower leg are increasingly swollen and tense.\nThe client reports deep, severe pain rated 10 out of 10 despite IV opioid administration.\nPain increases dramatically when the nurse gently passively extends the toes.\nThe client reports new tingling and decreased sensation in the toes.\nThe right foot remains pale and cool compared with the left.\nCapillary refill is delayed.\nThe dorsalis pedis pulse is faint by Doppler but remains detectable.`,
    versions: [{ label: "Nurses' Notes 1240", content: '' }]
  },
  {
    sectionId: 'layer6-postop',
    title: 'Post-Operative 1800',
    content: `The client undergoes emergency exploratory laparotomy.\n\nA significant intra-abdominal vascular injury is identified and repaired. Hemorrhage is controlled, and prescribed blood products are administered.\n\nThe right foot is evaluated by the surgical team and treated for the developing extremity complication.\n\nFour hours later, the client is transferred to the intensive care unit.\n\nThe client is awake, answers questions appropriately, and follows commands.\nSkin is warm and dry.\nPeripheral pulses in the unaffected extremities are stronger than on admission.\nUrinary output has improved.\nNo new external bleeding is observed.`,
    versions: [{ label: 'Post-Operative 1800', content: '' }]
  },
  {
    sectionId: 'layer6-postop-vitals',
    title: 'Vital Signs and Laboratory Results 1800',
    content: `Temperature: 36.9°C (98.4°F)\nHeart rate: 92/min\nRespiratory rate: 18/min\nBlood pressure: 112/70 mmHg\nOxygen saturation: 97% with prescribed oxygen\nUrine output: 45 mL/hr\nLactate: 2.1 mmol/L`,
    versions: [{ label: 'Vital Signs and Laboratory Results 1800', content: '' }]
  }
];

// ── Questions ──
const questions = [
  // ── LAYER 1: Recognize Cues — SATA ──
  {
    type: 'sata',
    questionText: 'Which findings require the nurse\'s immediate follow-up?',
    options: [
      'A. Blood pressure 89/61 mmHg',
      'B. Heart rate 124/min',
      'C. Firm, distended abdomen with guarding',
      'D. Increasing lethargy',
      'E. Weak, thready peripheral pulses',
      'F. Oxygen saturation 92% on room air'
    ],
    correctAnswer: ['A', 'B', 'C', 'D', 'E', 'F'],
    difficulty: 'hard',
    visibleSectionIds: ['layer1-nurses-notes', 'layer1-vitals'],
    visibleSectionVersions: [],
    rationale: composeRationale({
      majorConcept: 'This client has sustained penetrating abdominal trauma and is demonstrating multiple findings consistent with major internal blood loss and deteriorating tissue perfusion. The nurse should not wait for dramatic external bleeding before recognizing hemorrhagic shock. A penetrating abdominal wound can damage solid organs, hollow organs, major abdominal blood vessels, or the mesentery. Significant amounts of blood can accumulate within the abdominal cavity while relatively little blood is visible externally. The client\'s hypotension, tachycardia, weak peripheral pulses, cool skin, abdominal distention, altered level of consciousness, and worsening lethargy form a concerning pattern of reduced circulating volume and inadequate organ perfusion. The oxygen saturation of 92% also requires follow-up because optimizing oxygen delivery is essential when circulating oxygen-carrying capacity is already being reduced by blood loss.',
      correctOptions: 'A. Blood pressure 89/61 mmHg — The client\'s blood pressure is abnormally low for a previously healthy young adult. In hemorrhage, loss of circulating volume reduces venous return to the heart. Early compensation may initially preserve blood pressure through tachycardia and vasoconstriction. Once hypotension becomes apparent, blood loss may already be substantial.\n\nB. Heart rate 124/min — Tachycardia is an important compensatory response to reduced circulating volume. As stroke volume falls, the sympathetic nervous system attempts to maintain cardiac output by increasing heart rate and systemic vascular resistance.\n\nC. Firm, distended abdomen with guarding — A firm and distended abdomen following penetrating trauma is highly concerning for internal hemorrhage, organ injury, or peritoneal irritation. Guarding suggests significant abdominal pathology rather than superficial injury.\n\nD. Increasing lethargy — Increasing lethargy may indicate worsening cerebral hypoperfusion. A client with hemorrhagic shock can progress from anxiety and restlessness to confusion, lethargy, decreased responsiveness, and eventually loss of consciousness.\n\nE. Weak, thready peripheral pulses — Weak and thready pulses indicate reduced stroke volume and peripheral vasoconstriction. The body is attempting to preserve blood flow to essential organs by constricting peripheral vessels.\n\nF. Oxygen saturation 92% on room air — Although the primary problem is hemorrhage rather than a pulmonary injury, oxygen saturation of 92% is below the desired range for this unstable trauma client. Blood loss reduces oxygen delivery because fewer circulating red blood cells are available to transport oxygen.',
      nclexKeysReasoning: 'Do not focus only on the visible abdominal wound. The more important pattern is: penetrating abdominal injury, followed by possible internal hemorrhage, followed by decreased circulating volume, followed by tachycardia, hypotension, weak pulses, altered mental status, and cool skin. This client must be treated as actively hemorrhaging until proven otherwise.'
    })
  },

  // ── LAYER 2: Analyze Cues — Matrix ──
  {
    type: 'matrix',
    questionText: 'For each finding, indicate whether it supports significant blood loss and impaired tissue perfusion or does not specifically support significant blood loss and impaired tissue perfusion.',
    matrixColumns: [
      'Supports Significant Blood Loss and Impaired Perfusion',
      'Does Not Specifically Support'
    ],
    matrixRows: [
      { rowText: 'Heart rate 124/min', rowLabel: 'Heart rate 124/min', correctColumns: [0] },
      { rowText: 'Blood pressure 89/61 mmHg', rowLabel: 'Blood pressure 89/61 mmHg', correctColumns: [0] },
      { rowText: 'Lactate 5.8 mmol/L', rowLabel: 'Lactate 5.8 mmol/L', correctColumns: [0] },
      { rowText: 'Hemoglobin 8.1 g/dL', rowLabel: 'Hemoglobin 8.1 g/dL', correctColumns: [0] },
      { rowText: 'Temperature 37.5°C', rowLabel: 'Temperature 37.5°C', correctColumns: [1] },
      { rowText: 'Weak, thready peripheral pulses', rowLabel: 'Weak, thready peripheral pulses', correctColumns: [0] },
      { rowText: 'Increasing lethargy', rowLabel: 'Increasing lethargy', correctColumns: [0] },
      { rowText: 'Sodium 138 mEq/L', rowLabel: 'Sodium 138 mEq/L', correctColumns: [1] },
      { rowText: 'Positive FAST examination', rowLabel: 'Positive FAST examination', correctColumns: [0] }
    ],
    correctAnswer: [],
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ['layer1-nurses-notes', 'layer1-vitals', 'layer2-interventions', 'layer2-labs'],
    visibleSectionVersions: [],
    rationale: composeRationale({
      majorConcept: 'The candidate must recognize both direct evidence of blood loss and indirect evidence of inadequate tissue perfusion. No single laboratory value should be interpreted in isolation. The strongest evidence is the combination of hemodynamic instability, elevated lactate, altered mental status, a reduced hemoglobin and hematocrit, and free intraperitoneal fluid after penetrating trauma.',
      correctOptions: 'Heart rate 124/min — The elevated heart rate represents sympathetic compensation for declining circulating volume and stroke volume.\n\nBlood pressure 89/61 mmHg — Hypotension indicates that compensatory mechanisms are no longer adequately maintaining systemic perfusion.\n\nLactate 5.8 mmol/L — A markedly elevated lactate level is an important indicator of tissue hypoperfusion. When tissues receive inadequate oxygen delivery, cells increasingly rely on anaerobic metabolism, which contributes to lactate accumulation.\n\nHemoglobin 8.1 g/dL — The reduced hemoglobin supports significant blood loss in the context of active trauma and other evidence of hemorrhage.\n\nWeak, thready pulses — Weak pulses reflect reduced stroke volume and peripheral vasoconstriction associated with shock.\n\nIncreasing lethargy — This finding suggests reduced cerebral perfusion and is particularly concerning because the client\'s neurologic status is worsening over time.\n\nPositive FAST examination — Free intraperitoneal fluid in a hypotensive client following penetrating abdominal trauma is highly concerning for internal hemorrhage.',
      incorrectOptions: 'Temperature 37.5°C — This temperature is not significantly abnormal and does not specifically support major blood loss.\n\nSodium 138 mEq/L — The sodium concentration is within the expected range and does not provide meaningful evidence of acute hemorrhage or impaired perfusion.',
      nclexKeysReasoning: 'Think in clusters. Hemodynamic evidence: tachycardia plus hypotension plus weak pulses. Perfusion evidence: lethargy plus elevated lactate. Bleeding evidence: low hemoglobin plus positive FAST plus penetrating abdominal injury. Together these findings strongly support significant internal hemorrhage.'
    })
  },

  // ── LAYER 3: Prioritize Hypotheses — Multiple Choice ──
  {
    type: 'multiple-choice',
    questionText: 'Which condition should the nurse identify as the priority hypothesis?',
    options: [
      'A. Compartment syndrome',
      'B. Septic shock',
      'C. Hemorrhagic hypovolemic shock',
      'D. Epidural hematoma'
    ],
    correctAnswer: 'C',
    difficulty: 'hard',
    visibleSectionIds: ['layer1-nurses-notes', 'layer1-vitals', 'layer2-interventions', 'layer2-labs', 'layer3-deterioration'],
    visibleSectionVersions: [],
    rationale: composeRationale({
      majorConcept: 'The client\'s rapidly worsening hypotension, increasing tachycardia, altered level of consciousness, positive FAST examination, abdominal distention, active bleeding, reduced hemoglobin, and elevated lactate are most consistent with hemorrhagic hypovolemic shock. The priority hypothesis is the condition currently threatening the client\'s airway, breathing, circulation, and organ perfusion.',
      correctOptions: 'C. Hemorrhagic hypovolemic shock — Hemorrhagic shock occurs when acute blood loss significantly reduces circulating intravascular volume. Reduced circulating volume decreases venous return, which decreases ventricular preload, which reduces stroke volume, and cardiac output then falls. The body initially compensates through tachycardia, peripheral vasoconstriction, and increased sympathetic activity. As blood loss continues, compensation fails and hypotension, altered mental status, oliguria, metabolic acidosis, elevated lactate, and organ dysfunction develop. This client has both a plausible source of major hemorrhage and strong evidence of impaired perfusion.',
      incorrectOptions: 'A. Compartment syndrome — The right foot injury places the client at risk for compartment syndrome, and the extremity must be monitored carefully. However, compartment syndrome does not explain the client\'s profound systemic hypotension, positive abdominal FAST examination, falling hemoglobin, progressive abdominal distention, and altered mental status. It is an important concurrent risk but is not the immediate priority hypothesis.\n\nB. Septic shock — Septic shock results from severe infection and distributive circulatory failure. The injury occurred only recently, and there is no evidence of infection, fever, or a septic source.\n\nD. Epidural hematoma — An epidural hematoma can cause neurologic deterioration after head trauma, but no significant head injury is described. It also does not explain the positive FAST examination, active abdominal bleeding, hypotension, and abdominal distention.',
      closestDistractor: 'A. Compartment syndrome — The client does have a serious extremity injury, and the foot already shows abnormal perfusion findings. However, NCLEX prioritization requires identifying what is most likely to cause death first. Uncontrolled intra-abdominal hemorrhage and shock take priority over the extremity complication.',
      nclexKeysReasoning: 'The client\'s presentation must be explained by a single unifying condition that accounts for ALL the major findings. Only hemorrhagic hypovolemic shock explains the hypotension, tachycardia, positive FAST, falling hemoglobin, abdominal distention, altered mental status, AND elevated lactate together.'
    })
  },

  // ── LAYER 4: Generate Solutions — SATA ──
  {
    type: 'sata',
    questionText: 'Which interventions should the nurse anticipate during the initial management of this client?',
    options: [
      'A. Administer supplemental oxygen and continue cardiopulmonary monitoring',
      'B. Maintain two large-bore IV access sites',
      'C. Prepare to administer prescribed blood products',
      'D. Encourage oral fluids to rapidly restore circulating volume',
      'E. Maintain body temperature and minimize heat loss',
      'F. Prepare the client for definitive surgical hemorrhage control'
    ],
    correctAnswer: ['A', 'B', 'C', 'E', 'F'],
    difficulty: 'hard',
    visibleSectionIds: ['layer3-deterioration', 'layer4-surgery-prep'],
    visibleSectionVersions: [],
    rationale: composeRationale({
      majorConcept: 'Management of hemorrhagic shock focuses simultaneously on maintaining oxygen delivery, restoring circulating volume, preventing worsening coagulopathy and hypothermia, and achieving definitive control of bleeding. Resuscitation alone cannot correct ongoing hemorrhage if the bleeding source remains uncontrolled.',
      correctOptions: 'A. Administer supplemental oxygen and continue cardiopulmonary monitoring — Supplemental oxygen helps maximize oxygen saturation of the remaining circulating hemoglobin. Continuous monitoring allows rapid recognition of worsening hypoxemia, dysrhythmias, or further hemodynamic deterioration.\n\nB. Maintain two large-bore IV access sites — Large-bore IV access allows rapid administration of blood products and emergency medications.\n\nC. Prepare to administer prescribed blood products — Blood products restore both circulating volume and oxygen-carrying capacity. A client with ongoing major hemorrhage may require rapid transfusion and potentially activation of a massive transfusion protocol.\n\nE. Maintain body temperature and minimize heat loss — Trauma clients can rapidly become hypothermic because of blood loss, environmental exposure, infusion of fluids and blood products, and impaired perfusion. Hypothermia can worsen coagulation dysfunction.\n\nF. Prepare for definitive surgical hemorrhage control — This client has evidence of ongoing intra-abdominal bleeding. Blood products and resuscitative measures can temporarily support circulation, but definitive treatment requires controlling the source of hemorrhage.',
      incorrectOptions: 'D. Encourage oral fluids — The client is unstable, increasingly lethargic, and likely requires emergency surgery. Oral fluids increase aspiration risk and would delay definitive management. The client should remain nothing by mouth while rapid IV and blood product resuscitation proceeds.',
      closestDistractor: 'E. Maintain body temperature — Candidates may view warming as secondary when compared with blood transfusion and surgery. However, preventing hypothermia is important because hypothermia contributes to impaired coagulation and can worsen traumatic hemorrhage.',
      nclexKeysReasoning: 'The priorities are not sequential in a simple way. Several interventions occur simultaneously. Support oxygen delivery. Restore circulating volume. Prevent hypothermia. Monitor continuously. Most importantly, stop the bleeding.'
    })
  },

  // ── LAYER 5: Take Action — Bow Tie ──
  {
    type: 'bowtie',
    questionText: 'Complete the bow tie by selecting one condition, two nursing actions, and two parameters to monitor.',
    bowtieCondition: [
      'Acute compartment syndrome',
      'Deep vein thrombosis',
      'Cellulitis',
      'Septic arthritis'
    ],
    bowtieActions: [
      'Notify the trauma or surgical provider immediately',
      'Perform frequent focused neurovascular assessments',
      'Apply a tight circumferential compression dressing',
      'Apply a heating pad directly to the extremity',
      'Massage the affected foot to improve circulation',
      'Encourage active weight-bearing exercises'
    ],
    bowtieParameters: [
      'Distal sensation and motor function',
      'Peripheral perfusion and neurovascular status of the extremity',
      'Bowel sounds',
      'Serum sodium concentration',
      'Pupillary accommodation',
      'Urine ketones'
    ],
    correctAnswer: {
      condition: 'Acute compartment syndrome',
      actionLeft: 'Notify the trauma or surgical provider immediately',
      actionRight: 'Perform frequent focused neurovascular assessments',
      parameterLeft: 'Distal sensation and motor function',
      parameterRight: 'Peripheral perfusion and neurovascular status of the extremity'
    },
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ['layer5-foot-reassess'],
    visibleSectionVersions: [],
    rationale: composeRationale({
      majorConcept: 'Acute compartment syndrome is a limb-threatening emergency caused by increasing pressure within a closed fascial compartment. Trauma, fractures, vascular injury, bleeding, and significant soft tissue swelling can increase compartment pressure. As pressure rises, tissue perfusion decreases. Continued ischemia can result in irreversible nerve and muscle injury. The diagnosis must be suspected before pulses disappear. A palpable or Doppler-detectable pulse does not exclude compartment syndrome. The most important early clues are severe pain out of proportion to the injury, pain with passive stretch, increasing tense swelling, and developing sensory abnormalities.',
      correctOptions: 'Condition: Acute compartment syndrome — The client has severe pain disproportionate despite opioid administration, pain with passive movement of the toes, increasingly tense and swollen area, new paresthesia and decreased sensation, cool pale foot, and delayed capillary refill.\n\nAction: Notify the trauma or surgical provider immediately — Suspected compartment syndrome requires immediate provider notification and surgical evaluation. Definitive treatment may require emergent fasciotomy. Delay can result in permanent nerve injury, muscle necrosis, contractures, limb loss, or systemic complications.\n\nAction: Perform frequent focused neurovascular assessments — The nurse should repeatedly assess and compare both extremities for changes in pain, sensation, motor function, skin temperature, color, capillary refill, pulse quality, and increasing swelling.\n\nParameter: Distal sensation and motor function — Progressive sensory loss or motor weakness may indicate worsening nerve ischemia.\n\nParameter: Peripheral perfusion and neurovascular status — The nurse should monitor color, temperature, capillary refill, swelling, pulses, pain, sensation, and motor function. A pulse may remain present until late in the process.',
      incorrectOptions: 'Deep vein thrombosis — DVT may cause swelling, discomfort, and warmth, but it does not typically produce severe pain with passive stretch, tense compartments, progressive sensory loss, or a cool pale distal extremity immediately following penetrating trauma.\n\nCellulitis — Cellulitis usually develops with warmth, erythema, tenderness, and possible fever. It would not produce this rapid progression of severe pain, paresthesia, and tense swelling shortly after injury.\n\nSeptic arthritis — Usually involves a joint with severe pain, limited range of motion, warmth, swelling, and systemic infection.\n\nIncorrect actions: Tight compression dressing further increases compartment pressure. Heating pad increases tissue metabolic demands. Massage may further traumatize injured tissue. Weight bearing is inappropriate in an acutely injured and potentially ischemic extremity.\n\nIncorrect parameters: Bowel sounds, serum sodium, pupillary accommodation, and urine ketones are not relevant to assessing extremity compartment syndrome.',
      closestDistractor: 'B. Deep vein thrombosis — Both conditions can involve extremity pain and swelling. However, the rapid onset following penetrating trauma, severe pain with passive stretch, tense swelling, and progressive paresthesia strongly favor acute compartment syndrome.',
      nclexKeysReasoning: 'Do not use the presence of a pulse to rule out compartment syndrome. Instead, build the pattern: penetrating extremity trauma, followed by bleeding and tissue edema inside a limited fascial space, followed by rising compartment pressure, followed by pain out of proportion, then pain with passive stretch, then paresthesia and worsening perfusion. This is a limb-threatening emergency.'
    })
  },

  // ── LAYER 6: Evaluate Outcomes — SATA ──
  {
    type: 'sata',
    questionText: 'Which findings indicate that treatment of the client\'s hemorrhagic hypovolemic shock has been effective?',
    options: [
      'A. Heart rate decreased to 92/min',
      'B. Blood pressure increased to 112/70 mmHg',
      'C. Urine output increased to 45 mL/hr',
      'D. Lactate decreased from 5.8 to 2.1 mmol/L',
      'E. Client is awake and follows commands',
      'F. Peripheral pulses are stronger'
    ],
    correctAnswer: ['A', 'B', 'C', 'D', 'E', 'F'],
    difficulty: 'hard',
    visibleSectionIds: ['layer6-postop', 'layer6-postop-vitals'],
    visibleSectionVersions: [],
    rationale: composeRationale({
      majorConcept: 'Evaluation of shock resuscitation should focus on evidence that circulating volume, cardiac output, tissue perfusion, and oxygen delivery have improved. No single vital sign proves that resuscitation is successful. A comprehensive improvement in heart rate, blood pressure, mental status, urine output, peripheral perfusion, and lactate provides much stronger evidence that treatment has restored adequate circulation.',
      correctOptions: 'A. Heart rate decreased to 92/min — The decrease from 132 to 92/min indicates reduced sympathetic compensation. As circulating volume and stroke volume improve, the body no longer needs to maintain extreme tachycardia.\n\nB. Blood pressure increased to 112/70 mmHg — The improvement in blood pressure suggests restoration of circulating volume and cardiac output following hemorrhage control and transfusion.\n\nC. Urine output increased to 45 mL/hr — Urine output is an important indicator of renal perfusion. During shock, blood flow is redirected away from the kidneys. Improvement to 45 mL/hr suggests that renal blood flow and overall systemic perfusion have improved.\n\nD. Lactate decreased from 5.8 to 2.1 mmol/L — The falling lactate is an important indicator of improving tissue perfusion. The elevated lactate previously reflected inadequate oxygen delivery and increased anaerobic metabolism.\n\nE. Client is awake and follows commands — Improved level of consciousness supports restoration of cerebral perfusion. The client previously required repeated stimulation and became increasingly difficult to arouse.\n\nF. Peripheral pulses are stronger — Stronger peripheral pulses indicate improved stroke volume and peripheral circulation.',
      nclexKeysReasoning: 'Evaluate shock by asking whether organs are being perfused again. Look for improvement across multiple systems. Cardiovascular: heart rate decreases, blood pressure rises, and pulses strengthen. Renal: urine output improves. Neurologic: mental status improves. Metabolic: lactate falls. When all of these move in the right direction after hemorrhage control and blood replacement, resuscitation is working.'
    })
  }
];

// ── Build the case study document ──
const caseStudyDoc = {
  title: 'Trauma: Penetrating Injury, Hemorrhagic Shock and Extremity Complications',
  category: 'Emergency Nursing',
  clientNeed: 'Physiological Adaptation',
  type: '6-question',
  scenario: `The nurse is caring for a 24-year-old male client who is rushed to the emergency department by emergency medical services after sustaining two gunshot wounds during an altercation approximately 25 minutes earlier.\n\nOne wound involves the lower abdomen and the second involves the right foot.\n\nThe client has no significant medical history, takes no prescribed medications, and has no known allergies.\n\nDuring transport, emergency personnel applied a pressure dressing to the abdominal wound and established one peripheral IV catheter. The client remained awake but became progressively less responsive during the final several minutes of transport.\n\nOn arrival, the trauma team begins a rapid primary survey.`,
  sections,
  questions,
  isActive: true
};

// ── Main ──
async function main() {
  console.log('=== RN Case Study Insertion: Trauma ===');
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
    const bowtie = q.bowtieCondition?.length ? ` | ${q.bowtieCondition.length} conditions, ${q.bowtieActions.length} actions, ${q.bowtieParameters.length} params` : '';
    console.log(`  Q${i + 1}: ${q.type} | ${q.options.length || 0} options | correct: ${JSON.stringify(q.correctAnswer).slice(0, 80)}${extra}${bowtie}`);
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
 * The student controller queries the Question collection (not CaseStudy),
 * filtering by programType and type: 'case-study'.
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
