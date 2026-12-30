/**
 * Insert RN Case Study: Severe Pneumonia / Parapneumonic Effusion / Empyema
 * 
 * 6-Layer NGN Case Study with SATA, Matrix (3-col), Cloze Dropdown, SATA, Bow Tie, and Matrix (2-col).
 * Credited to super admin oluwalayomi2011@gmail.com
 * 
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_CaseStudy_Empyema.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_CaseStudy_Empyema.js --apply       # insert
 */

const mongoose = require('mongoose');
const CaseStudy = require('../server/models/CaseStudy');
const Question = require('../server/models/Question');
const User = require('../server/models/user');

const MONGO_URI = 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys?retryWrites=true&w=majority';
const SUPERADMIN_EMAIL = 'oluwalayomi2011@gmail.com';
const APPLY = process.argv.includes('--apply');

// All section IDs — every question references all tabs
const ALL_SECTION_IDS = [
  'layer1-scenario',
  'layer1-findings',
  'layer2-diagnostics',
  'layer3-thoracentesis',
  'layer4-chesttube',
  'layer5-obstruction',
  'layer6-reassessment',
];

// ── Sections ──
const sections = [
  {
    sectionId: 'layer1-scenario',
    title: 'Client Scenario',
    content: `A 61-year-old client is admitted to the medical unit with community-acquired pneumonia after 5 days of fever, productive cough, fatigue, and worsening right-sided chest discomfort.

Medical history includes type 2 diabetes mellitus, hypertension, and a 30-pack-year smoking history (stopped 3 years ago).

IV antibiotics were initiated in the emergency department.

The night nurse reports that the client remained febrile and required increasing supplemental oxygen overnight.

The client says: "I thought the antibiotics would have made me feel better by now. It hurts every time I take a deep breath."`,
    versions: [{ label: 'Client Scenario', content: '' }]
  },
  {
    sectionId: 'layer1-findings',
    title: 'Initial Assessment Findings',
    content: `Temperature: 39.1 degrees C (102.4 degrees F)
Heart rate: 118/min
Respiratory rate: 30/min
Blood pressure: 108/66 mmHg
Oxygen saturation: 89% on 4 L/min via nasal cannula

Increasing right pleuritic chest pain
Productive cough with thick yellow sputum
Breath sounds markedly diminished at right base
Crackles over right middle lung field
Increasing fatigue`,
    versions: [{ label: 'Initial Assessment Findings', content: '' }]
  },
  {
    sectionId: 'layer2-diagnostics',
    title: 'Diagnostic Results',
    content: `LABORATORY VALUES
WBC: 21,400/mm3
Neutrophils: 88%
Hemoglobin: 12.4 g/dL
Platelets: 304,000/mm3
Creatinine: 1.0 mg/dL
Lactate: 2.6 mmol/L

CHEST X-RAY
Right lower lobe consolidation with moderate right pleural effusion

PHYSICAL EXAMINATION
Dullness to percussion over right posterior lower chest`,
    versions: [{ label: 'Diagnostic Results', content: '' }]
  },
  {
    sectionId: 'layer3-thoracentesis',
    title: 'Thoracentesis Results',
    content: `Ultrasound-guided thoracentesis is performed.

120 mL of cloudy, thick, foul-smelling pleural fluid is aspirated.

PLEURAL FLUID ANALYSIS
pH: 7.08
Glucose: 32 mg/dL
LDH: markedly elevated
Gram stain: gram-positive cocci

Clinical course: continued fever and pleuritic pain.`,
    versions: [{ label: 'Thoracentesis Results', content: '' }]
  },
  {
    sectionId: 'layer4-chesttube',
    title: 'Chest Tube Insertion',
    content: `A right chest tube is inserted and connected to a drainage system.

Broad-spectrum IV antimicrobials continue.

Several hours later:
450 mL of thick yellow-brown drainage

The client reports less chest pressure.`,
    versions: [{ label: 'Chest Tube Insertion', content: '' }]
  },
  {
    sectionId: 'layer5-obstruction',
    title: 'Chest Tube Obstruction',
    content: `6 hours after chest tube insertion:

Renewed right chest pressure
Drainage suddenly stopped
Tubing contains thick material
Respiratory rate increases from 22 to 30/min
Oxygen saturation decreases from 94% to 89% on the same O2 setting

The tubing is found lying underneath the client's leg.`,
    versions: [{ label: 'Chest Tube Obstruction', content: '' }]
  },
  {
    sectionId: 'layer6-reassessment',
    title: 'Reassessment and Improvement',
    content: `The tubing is repositioned and drainage resumes.
Additional 170 mL drains over 2 hours.

24 hours later:
Temperature: 37.4 degrees C
Heart rate: 88/min
Respiratory rate: 20/min
Blood pressure: 118/72 mmHg
Oxygen saturation: 95% on 2 L/min via nasal cannula
WBC: 13,200/mm3 (down from 21,400/mm3)

Substantially less pleuritic pain
Breath sounds mildly diminished at right base but improved
Chest tube drainage gradually decreasing`,
    versions: [{ label: 'Reassessment and Improvement', content: '' }]
  }
];

// ── Questions ──
const questions = [
  // ── LAYER 1: Recognize Cues — SATA ──
  {
    type: 'sata',
    questionText: 'Which findings require immediate follow-up because they suggest worsening respiratory infection with impaired oxygenation?',
    options: [
      'A. Oxygen saturation 89% on 4 L/min O2',
      'B. Respiratory rate 30/min',
      'C. Temperature 39.1 degrees C (102.4 degrees F)',
      'D. Markedly diminished breath sounds at right base',
      'E. Increasing pleuritic chest pain',
      'F. Increasing fatigue'
    ],
    correctAnswer: ['A', 'B', 'C', 'D', 'E', 'F'],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

This client has more findings than expected for uncomplicated pneumonia. The cluster of abnormalities suggests progression beyond simple pneumonia — a pleural complication, impaired gas exchange, or all three. The nurse must recognize when pneumonia is not following the expected course.

A. Oxygen saturation 89% on 4 L/min O2 — The client is hypoxemic despite receiving supplemental oxygen at 4 L/min by nasal cannula. This indicates significant gas exchange impairment. Expected oxygen saturation on 4 L/min is typically well above 94% in a healthy lung. The gap between the O2 being delivered and the oxygenation achieved demonstrates that the lungs are not effectively exchanging gas.

B. Respiratory rate 30/min — A respiratory rate of 30/min on supplemental oxygen represents significant respiratory stress. The client's respiratory muscles are working hard, and the increased metabolic demand of tachypnea can contribute to respiratory muscle fatigue over time. In combination with hypoxemia, this finding is especially concerning.

C. Temperature 39.1 degrees C (102.4 degrees F) — Persistent high fever despite having received IV antibiotics initiated in the emergency department suggests ongoing active infection. This raises concern for resistant organisms, bacteremia, or an infected pleural collection that antibiotics alone cannot adequately penetrate.

D. Markedly diminished breath sounds at right base — Markedly diminished breath sounds at the base of the affected side suggest pleural fluid accumulation. A pleural effusion separates lung tissue from the chest wall, compresses underlying lung parenchyma, and decreases breath sound transmission. This finding, combined with the unilateral location, strongly suggests a parapneumonic process rather than diffuse airway disease.

E. Increasing pleuritic chest pain — Pleuritic pain (pain that worsens with inspiration) indicates inflammation extending toward the pleural surface. While early pneumonia can cause some pleuritic discomfort, worsening or increasing pleuritic pain raises concern for a parapneumonic effusion or empyema, where infection has reached the pleural space.

F. Increasing fatigue — Although fatigue is a nonspecific finding, in the context of worsening respiratory infection it is concerning. Fatigue may precede respiratory deterioration, especially if the client's increasing work of breathing is contributing to exhaustion.

The clinical pattern is: community-acquired pneumonia, followed by persistent fever despite antibiotics, followed by increasing O2 requirement, followed by worsening pleuritic pain, followed by markedly diminished unilateral basal breath sounds. This sequence raises concern for a pleural complication such as parapneumonic effusion or empyema.`
  },

  // ── LAYER 2: Analyze Cues — Matrix (3 columns) ──
  {
    type: 'matrix',
    questionText: 'For each finding, indicate whether it primarily supports Active Infection, Pleural Fluid Accumulation, or Impaired Perfusion/Systemic Stress.',
    matrixColumns: [
      'Active Infection',
      'Pleural Fluid Accumulation',
      'Impaired Perfusion/Systemic Stress'
    ],
    matrixRows: [
      { rowText: 'WBC 21,400/mm3', rowLabel: 'WBC 21,400/mm3', correctColumns: [0] },
      { rowText: 'Neutrophils 88%', rowLabel: 'Neutrophils 88%', correctColumns: [0] },
      { rowText: 'Moderate right pleural effusion on CXR', rowLabel: 'Moderate right pleural effusion on CXR', correctColumns: [1] },
      { rowText: 'Dullness to percussion over right lower chest', rowLabel: 'Dullness to percussion over right lower chest', correctColumns: [1] },
      { rowText: 'Lactate 2.6 mmol/L', rowLabel: 'Lactate 2.6 mmol/L', correctColumns: [2] },
      { rowText: 'Heart rate 118/min', rowLabel: 'Heart rate 118/min', correctColumns: [2] },
      { rowText: 'Right lower lobe consolidation', rowLabel: 'Right lower lobe consolidation', correctColumns: [0] },
      { rowText: 'Markedly diminished right basal breath sounds', rowLabel: 'Markedly diminished right basal breath sounds', correctColumns: [1] }
    ],
    correctAnswer: [],
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

This client has three overlapping processes occurring simultaneously: continued active infection, pleural fluid accumulation, and systemic stress with potential impaired tissue perfusion. The nurse must categorize each finding correctly to understand which processes are dominant and which treatments are needed.

Active Infection:
- WBC 21,400/mm3 — Marked leukocytosis indicates a robust inflammatory and infectious response. This degree of elevation is above what would be expected from uncomplicated pneumonia responding to treatment.
- Neutrophils 88% — Neutrophilic predominance supports bacterial infection. Neutrophils are the primary cellular responders to acute bacterial invasion.
- Right lower lobe consolidation — Parenchymal consolidation on chest x-ray indicates alveolar filling with inflammatory exudate, consistent with bacterial pneumonia.

Pleural Fluid Accumulation:
- Moderate right pleural effusion on CXR — Fluid in the pleural space visible on imaging directly indicates pleural fluid accumulation. In the setting of pneumonia, this is classified as a parapneumonic effusion.
- Dullness to percussion over right lower chest — Dullness to percussion is a classic physical examination finding of pleural fluid or consolidation. When present at the base of the affected side with diminished breath sounds, it strongly supports pleural fluid.
- Markedly diminished right basal breath sounds — Fluid in the pleural space dampens sound transmission. Markedly diminished breath sounds at the base with a pleural effusion on imaging confirms that fluid is compressing lung tissue.

Impaired Perfusion/Systemic Stress:
- Lactate 2.6 mmol/L — Elevated lactate suggests tissue hypoperfusion or increased anaerobic metabolism from systemic stress. In a client with severe infection and increased work of breathing, elevated lactate may reflect both sepsis-related perfusion impairment and respiratory muscle fatigue.
- Heart rate 118/min — Tachycardia in this context has multiple contributing factors: fever, hypoxemia, infection-mediated systemic inflammatory response, and possibly decreased circulating volume from dehydration.

The key clinical point is that treating pneumonia alone may not adequately treat an infected pleural collection. The pleural fluid accumulation may require drainage in addition to antimicrobial therapy.`
  },

  // ── LAYER 3: Prioritize Hypotheses — Cloze Dropdown ──
  {
    type: 'cloze-dropdown',
    questionText: 'Complete the sentence.',
    clozeTemplate: 'The pleural fluid findings most strongly indicate {{blank1}} and the client will most likely require {{blank2}}',
    clozeBlanks: [
      {
        key: 'blank1',
        options: [
          'empyema',
          'uncomplicated transudative pleural effusion',
          'spontaneous pneumothorax'
        ],
        optionsText: '',
        correctAnswer: 'empyema'
      },
      {
        key: 'blank2',
        options: [
          'pleural drainage in addition to antimicrobial therapy',
          'bronchodilator therapy as the definitive treatment',
          'fluid restriction alone'
        ],
        optionsText: '',
        correctAnswer: 'pleural drainage in addition to antimicrobial therapy'
      }
    ],
    correctAnswer: {
      blank1: 'empyema',
      blank2: 'pleural drainage in addition to antimicrobial therapy'
    },
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

Empyema is infected fluid or pus in the pleural space. The pleural fluid findings in this case strongly indicate an infected pleural collection rather than a simple, uncomplicated effusion.

Cloudy, thick, foul-smelling fluid — Purulent appearance and odor are hallmarks of empyema. Uncomplicated transudative effusions are typically clear and straw-colored.

Pleural fluid pH 7.08 — A pleural fluid pH below 7.2 in the setting of a parapneumonic effusion indicates a complicated or infected effusion. A pH of 7.08 is well below this threshold and strongly suggests empyema requiring drainage.

Pleural fluid glucose 32 mg/dL — Very low pleural fluid glucose (well below serum glucose and below 60 mg/dL) supports empyema. Bacteria and inflammatory cells consume glucose in the pleural space.

Markedly elevated LDH — Elevated pleural fluid LDH supports an exudative process with active inflammation and infection.

Gram stain showing gram-positive cocci — Direct visualization of bacteria in the pleural fluid confirms infection of the pleural space.

Uncomplicated transudative pleural effusion is incorrect because transudative effusions are caused by systemic factors altering hydrostatic or oncotic pressure (such as heart failure or cirrhosis). They do not produce pus, low pH, low glucose, or positive Gram stains. A transudative effusion in the setting of pneumonia would be unusual.

Spontaneous pneumothorax is incorrect because pneumothorax involves air in the pleural space, not fluid. The clinical findings and diagnostic results clearly describe a fluid-filled pleural space.

Regarding treatment: infected pleural material is often thick, loculated, and poorly penetrated by systemic antibiotics alone. Antibiotics cannot adequately reach the infected pleural space when the collection is organized and thick. Drainage — via thoracentesis, chest tube, or possibly surgical intervention — is required in addition to antimicrobial therapy. Bronchodilator therapy and fluid restriction do not address the fundamental problem of infected fluid in the pleural space.`
  },

  // ── LAYER 4: Take Action — SATA ──
  {
    type: 'sata',
    questionText: 'Which nursing actions are appropriate during ongoing chest tube and empyema management?',
    options: [
      'A. Keep the drainage system below the level of the client\'s chest',
      'B. Assess the amount, color, consistency, and trend of drainage',
      'C. Encourage pulmonary hygiene and frequent repositioning',
      'D. Routinely clamp the chest tube during transport',
      'E. Assess breath sounds and respiratory status frequently',
      'F. Maintain prescribed antimicrobial therapy'
    ],
    correctAnswer: ['A', 'B', 'C', 'E', 'F'],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

Chest tube management for empyema involves two parallel goals: drain the infected material from the pleural space and continue treating the underlying infection with antimicrobials. The nurse must understand both the mechanical aspects of the drainage system and the ongoing medical management.

A. Keep the drainage system below chest level — The drainage system must remain below the client's chest to allow gravity to facilitate drainage and to prevent backflow of fluid from the collection chamber back into the pleural space. Backflow could reintroduce bacteria or debris.

B. Assess drainage amount, color, consistency, and trend — The nurse must monitor drainage characteristics closely. Sudden cessation of drainage may indicate tube obstruction (as seen in Layer 5). Sudden excessive bloody drainage may indicate vascular injury. Gradual decrease in drainage with clinical improvement suggests the empyema is resolving. The nurse should document and report changes.

C. Encourage pulmonary hygiene and repositioning — Pulmonary hygiene including deep breathing, coughing, incentive spirometry, and repositioning helps improve ventilation, promote lung re-expansion, and mobilize respiratory secretions. Repositioning the client also helps ensure the chest tube remains patent and draining.

E. Assess breath sounds and respiratory status frequently — Frequent respiratory assessment allows the nurse to evaluate whether the chest tube is effectively improving lung expansion and gas exchange. Worsening breath sounds, increasing respiratory rate, or decreasing oxygen saturation may indicate a problem with the drainage system.

F. Maintain prescribed antimicrobial therapy — Drainage alone does not treat the underlying infection. The client continues to need systemic antimicrobial therapy to address the pneumonia and the pleural space infection. The nurse should ensure antibiotics are administered on schedule and monitor for adverse effects.

D. Routinely clamp the chest tube during transport is incorrect. Routine clamping of a chest tube is inappropriate and potentially dangerous. Clamping prevents drainage and can allow fluid and pressure to accumulate in the pleural space. If the tube must be temporarily clamped for a specific clinical reason (such as assessing for an air leak or changing collection devices), it should be done only with a provider order and for the shortest time necessary. During transport, the drainage system should remain unclamped, below chest level, and upright.

The key principle is that the nurse must manage both the mechanical drainage system and the medical treatment of infection simultaneously. Problems with either can cause clinical deterioration.`
  },

  // ── LAYER 5: Take Action — Bow Tie ──
  {
    type: 'bowtie',
    questionText: 'Complete the bow tie by selecting one condition, two nursing actions, and two parameters to monitor.',
    bowtieCondition: [
      'Mechanical obstruction of the chest drainage pathway',
      'Complete resolution of the empyema',
      'Acute left ventricular failure',
      'Hyperventilation from anxiety alone'
    ],
    bowtieActions: [
      'Reposition the tubing to remove compression and assess for kinks',
      'Clamp the chest tube and leave it clamped until provider arrives',
      'Reassess the client and the entire drainage system immediately',
      'Increase wall suction to maximum setting',
      'Disconnect the chest tube from drainage system to clear tubing',
      'Place the drainage unit on the bed beside the client'
    ],
    bowtieParameters: [
      'Oxygen saturation and work of breathing',
      'Chest tube drainage and return of flow',
      'Serum sodium',
      'Pupillary response',
      'Bowel sounds',
      'Urine glucose'
    ],
    correctAnswer: {
      condition: 'Mechanical obstruction of the chest drainage pathway',
      actionLeft: 'Reposition the tubing to remove compression and assess for kinks or dependent obstruction',
      actionRight: 'Reassess the client and the entire drainage system immediately',
      parameterLeft: 'Oxygen saturation and work of breathing',
      parameterRight: 'Chest tube drainage and return of flow'
    },
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

The sudden cessation of chest tube drainage combined with worsening respiratory symptoms (increasing respiratory rate, decreasing oxygen saturation, renewed chest pressure) and the physical finding that the tubing is compressed underneath the client's leg all point to a single problem: mechanical obstruction of the chest drainage pathway.

The critical distinction is between mechanical obstruction and complete resolution. Complete resolution of an empyema would be gradual. The client would show progressive clinical improvement — decreasing temperature, improving oxygen saturation on less supplemental oxygen, decreasing drainage, and improving breath sounds — over hours to days. In contrast, this client had sudden drainage cessation with simultaneous worsening of respiratory status. This pattern is not consistent with resolution.

The correct condition is mechanical obstruction of the chest drainage pathway. The tubing compressed under the client's leg created a dependent loop or kink that blocked drainage. Thick purulent material in the empyema makes the drainage system particularly vulnerable to obstruction.

Reposition the tubing to remove compression and assess for kinks or dependent obstruction — This is the first mechanical intervention. The nurse should trace the tubing from the insertion site to the drainage unit, identify any kinks, compression points, or dependent loops, and reposition the tubing to allow unobstructed flow. If thick material is present, the nurse may gently milk the tubing (per institutional policy) to dislodge clots.

Reassess the client and the entire drainage system immediately — After addressing the tubing, the nurse must reassess the client's respiratory status (respiratory rate, oxygen saturation, breath sounds, work of breathing, chest pressure, mental status) and verify that drainage has resumed. If drainage does not resume or the client continues to deteriorate, the provider should be notified promptly.

Oxygen saturation and work of breathing — These are the most important parameters to monitor because obstruction prevents pleural drainage, allowing fluid and pressure to reaccumulate, which can worsen gas exchange and increase respiratory distress.

Chest tube drainage and return of flow — Monitoring whether drainage resumes confirms that the obstruction has been resolved. Continued absence of drainage after repositioning suggests a persistent problem that may require additional intervention.

Incorrect options:
- Clamping the chest tube is wrong because it prevents drainage entirely and allows fluid and pressure to accumulate in the pleural space, worsening the client's respiratory compromise.
- Increasing wall suction to maximum does not fix a tube that is mechanically compressed. The problem is physical obstruction, not insufficient suction.
- Disconnecting the chest tube breaks the closed drainage system, introduces infection risk, and allows air to enter the pleural space.
- Placing the drainage unit on the bed beside the client rather than below chest level impairs gravity drainage.
- Serum sodium, pupillary response, bowel sounds, and urine glucose are not relevant monitoring parameters for this acute chest tube problem.`
  },

  // ── LAYER 6: Evaluate Outcomes — Matrix (2 columns) ──
  {
    type: 'matrix',
    questionText: 'For each finding, indicate whether it represents Improvement or Requires Continued Concern.',
    matrixColumns: [
      'Improvement',
      'Requires Continued Concern'
    ],
    matrixRows: [
      { rowText: 'Temperature decreased to 37.4 degrees C', rowLabel: 'Temperature decreased to 37.4 degrees C', correctColumns: [0] },
      { rowText: 'WBC decreased to 13,200/mm3', rowLabel: 'WBC decreased to 13,200/mm3', correctColumns: [0] },
      { rowText: 'Oxygen saturation 95% on 2 L/min O2', rowLabel: 'Oxygen saturation 95% on 2 L/min O2', correctColumns: [0] },
      { rowText: 'Respiratory rate 20/min', rowLabel: 'Respiratory rate 20/min', correctColumns: [0] },
      { rowText: 'Pleuritic pain substantially decreased', rowLabel: 'Pleuritic pain substantially decreased', correctColumns: [0] },
      { rowText: 'Chest tube output gradually decreasing', rowLabel: 'Chest tube output gradually decreasing', correctColumns: [0] },
      { rowText: 'Breath sounds remain mildly diminished at right base', rowLabel: 'Breath sounds remain mildly diminished at right base', correctColumns: [1] },
      { rowText: 'Continued need for supplemental O2', rowLabel: 'Continued need for supplemental O2', correctColumns: [1] }
    ],
    correctAnswer: [],
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ALL_SECTION_IDS,
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

Evaluation of the client's response to treatment requires the nurse to assess across three domains: infection control, respiratory function, and pleural evacuation. The client is clearly improving overall, but improvement does not equal full recovery.

Improvement:
- Temperature decreased to 37.4 degrees C — The fever has resolved. This indicates that the antimicrobial therapy and drainage are effectively reducing the infectious burden.
- WBC decreased to 13,200/mm3 — A significant decrease from 21,400/mm3. Although still above normal, the downward trend indicates the infection is responding to treatment.
- Oxygen saturation 95% on 2 L/min O2 — Previously the client was 89% on 4 L/min. Now achieving 95% on half the oxygen flow demonstrates substantial improvement in gas exchange and lung expansion.
- Respiratory rate 20/min — Within normal range, decreased from 30/min. Indicates reduced work of breathing and improved respiratory status.
- Pleuritic pain substantially decreased — Less inflammation of the pleural surface as the infection and pleural fluid resolve.
- Chest tube output gradually decreasing — Gradual decrease in drainage volume combined with clinical improvement indicates the empyema is resolving. The key word is gradual. Gradual decrease accompanied by improvement is therapeutic progress.

Requires Continued Concern:
- Breath sounds remain mildly diminished at right base — Although improved from markedly diminished, the lung has not fully re-expanded. Some residual fluid, residual atelectasis, or parenchymal changes may persist. The nurse should continue monitoring and encourage pulmonary hygiene.
- Continued need for supplemental O2 — Although the oxygen requirement has decreased from 4 L/min to 2 L/min, the client still requires supplemental oxygen. Gas exchange has improved but has not returned to baseline. The nurse should continue monitoring and anticipate that the client may need further time or pulmonary rehabilitation.

The critical clinical distinction is between sudden drainage cessation with worsening symptoms (Layer 5 — obstruction) and gradual drainage decrease with clinical improvement (Layer 6 — resolution). Sudden stop plus deterioration equals a problem. Gradual decrease plus improvement equals therapeutic progress. The nurse must evaluate drainage trends in the context of the client's overall clinical status, not as an isolated number.`
  }
];

// ── Build the case study document ──
const caseStudyDoc = {
  title: 'The Client Whose Pneumonia Is Not Improving',
  category: 'Adult Health',
  clientNeed: 'Physiological Adaptation',
  type: '6-question',
  scenario: `A 61-year-old client is admitted to the medical unit with community-acquired pneumonia after 5 days of fever, productive cough, fatigue, and worsening right-sided chest discomfort.

Medical history includes type 2 diabetes mellitus, hypertension, and a 30-pack-year smoking history (stopped 3 years ago).

IV antibiotics were initiated in the emergency department.

The night nurse reports that the client remained febrile and required increasing supplemental oxygen overnight.

The client says: "I thought the antibiotics would have made me feel better by now. It hurts every time I take a deep breath."`,
  sections,
  questions,
  isActive: true
};

// ── Main ──
async function main() {
  console.log('=== RN Case Study Insertion: Severe Pneumonia / Parapneumonic Effusion / Empyema ===');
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
    const bowtie = q.bowtieCondition?.length ? ` | bowtie` : '';
    console.log(`  Q${i + 1}: ${q.type} | ${q.options.length || 0} options | correct: ${JSON.stringify(q.correctAnswer).slice(0, 80)}${extra}${cloze}${bowtie}`);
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
