/**
 * Insert RN Case Study: Mucus Plugging With Acute Lobar Atelectasis
 * 
 * 6-Layer NGN Case Study with SATA, Matrix, Cloze Dropdown, MC, Fill-Blank, and Drag-Drop.
 * Credited to super admin oluwalayomi2011@gmail.com
 * 
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_CaseStudy_MucusPlugAtelectasis.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/insertRN_CaseStudy_MucusPlugAtelectasis.js --apply       # insert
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
    title: 'Initial Postoperative Presentation',
    content: `A 73-year-old client recovering from upper abdominal surgery. Postop day 2, increasing shortness of breath, incisional pain makes coughing difficult.

Incisional pain 8/10 with coughing, remained in bed most of morning, weak ineffective cough, thick respiratory secretions, RR 26/min, HR 104/min, SpO\u2082 decreased from 95% to 89% on room air, shallow respirations, diminished breath sounds at left base, temperature 37.5\u00B0C (99.5\u00B0F), used incentive spirometer inconsistently.`,
    versions: [{ label: 'Initial Postoperative Presentation', content: '' }]
  },
  {
    sectionId: 'layer2-deterioration',
    title: 'Acute Respiratory Deterioration',
    content: `Nurse implements postop pulmonary measures. Two hours later: sudden more severe dyspnea after unsuccessful cough attempt.

RR 32/min, HR 118/min, SpO\u2082 84% on room air, markedly diminished breath sounds over entire left lower lung field, right-sided breath sounds present, chest expansion decreased on left, no tracheal deviation, BP 132/76, temperature 37.6\u00B0C.`,
    versions: [{ label: 'Acute Respiratory Deterioration', content: '' }]
  },
  {
    sectionId: 'layer3-imaging',
    title: 'Chest X-Ray Results',
    content: `Urgent portable chest x-ray: new left lower-lobe volume loss, elevation of left hemidiaphragm, crowding of pulmonary markings on left, mediastinal structures mildly shifted toward left, no pleural line, no pneumothorax, no pleural effusion.

Provider suspects complete obstruction of left lower-lobe bronchus by mucus plug.`,
    versions: [{ label: 'Chest X-Ray Results', content: '' }]
  },
  {
    sectionId: 'layer4-failure',
    title: 'Failure of Conservative Treatment',
    content: `Despite O\u2082, positioning, coughing, airway-clearance measures: SpO\u2082 remains 86% on supplemental O\u2082, RR 36/min, increasingly exhausted, cough remains weak, left lower-lung breath sounds markedly diminished, thick secretions cannot be expectorated.

ABG: pH 7.32, PaCO\u2082 48 mm Hg, PaO\u2082 58 mm Hg.

Urgent therapeutic bronchoscopy planned.`,
    versions: [{ label: 'Failure of Conservative Treatment', content: '' }]
  },
  {
    sectionId: 'layer5-medication',
    title: 'Pre-Procedure Medication',
    content: `Provider prescribes midazolam 0.03 mg/kg IV.

Client weighs 176 lb.

Available concentration: 1 mg/mL.`,
    versions: [{ label: 'Pre-Procedure Medication', content: '' }]
  },
  {
    sectionId: 'layer6-recovery',
    title: 'Post-Bronchoscopy Recovery',
    content: `Therapeutic bronchoscopy removes large mucus plug from left lower-lobe bronchus.

Two hours later: SpO\u2082 95% on low-flow O\u2082, RR 20/min, HR 88/min, alert, breath sounds improved over left lower lung, chest expansion more symmetric, cough stronger, secretions easier to expectorate, repeat chest x-ray shows improving left lower-lobe expansion, incisional pain controlled enough to cough and deep breathe.`,
    versions: [{ label: 'Post-Bronchoscopy Recovery', content: '' }]
  }
];

// ── Questions ──
const questions = [
  // ── LAYER 1: Recognize Cues — SATA ──
  {
    type: 'sata',
    questionText: 'Which findings increase concern for postoperative secretion retention and developing atelectatic lung changes? Select all that apply.',
    options: [
      'A. Weak, ineffective cough',
      'B. Thick respiratory secretions',
      'C. SpO\u2082 decreased from 95% to 89%',
      'D. Shallow respirations',
      'E. Diminished left basilar breath sounds',
      'F. Inconsistent incentive-spirometer use'
    ],
    correctAnswer: ['A', 'B', 'C', 'D', 'E', 'F'],
    difficulty: 'hard',
    visibleSectionIds: ['layer1-initial'],
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

Upper abdominal surgery places the client at high risk for postoperative pulmonary complications because the surgical site is near the diaphragm. Incisional pain causes voluntary splinting of the abdominal muscles, which reduces diaphragmatic excursion. The result is shallow respirations that are insufficient to fully inflate alveoli, particularly in the lower lung fields. When alveoli are not adequately inflated, distal airways may close, and retained secretions cannot be mobilized effectively. This creates the conditions for mucus plugging and subsequent atelectasis.

A. Weak, ineffective cough — The cough reflex is the primary mechanism for clearing secretions from the airways. When the cough is weak because of pain, sedation, or fatigue, secretions pool in dependent airways. In the postoperative setting, a weak cough directly increases the risk of mucus retention and airway obstruction.

B. Thick respiratory secretions — Thick secretions are more difficult to mobilize and more likely to obstruct small or medium-sized bronchi. Postoperatively, dehydration, reduced oral intake, and decreased mobilization can thicken secretions. Thick mucus is more likely to form a plug that completely occludes a bronchus.

C. SpO\u2082 decreased from 95% to 89% — A declining oxygen saturation in the early postoperative period is a significant finding. The 6-percentage-point drop suggests worsening ventilation-perfusion mismatch, which is consistent with developing atelectasis. As alveoli collapse, perfusion continues to nonventilated areas, producing shunt physiology that supplemental oxygen alone may not fully correct.

D. Shallow respirations — Shallow breathing reduces alveolar ventilation and limits the ability of airflow to carry secretions toward the central airways. In the postoperative upper abdominal surgery patient, shallow respirations most commonly result from pain-related splinting. Persistent shallow breathing leads to progressive alveolar collapse in dependent lung regions.

E. Diminished left basilar breath sounds — Diminished breath sounds at a specific lung region suggest reduced airflow to that area. In the postoperative setting, this finding may indicate early atelectasis, mucus plugging, or both. The left base is a dependent region where gravity promotes secretion accumulation.

F. Inconsistent incentive-spirometer use — Incentive spirometry is a primary postoperative intervention to maintain alveolar inflation and prevent atelectasis. When the client uses the device inconsistently, the protective benefit is lost. Inconsistent use is both a contributing factor to and a consequence of inadequate pain management.

The chain of causation is: upper abdominal surgery causes pain, pain causes splinting and shallow breathing, shallow breathing leads to reduced alveolar ventilation and retained secretions, retained thick secretions cause airway obstruction, and airway obstruction leads to atelectasis. All six findings represent points along this chain. The nurse should recognize this pattern and intervene early by addressing pain, encouraging deep breathing, promoting effective coughing, and ensuring consistent use of incentive spirometry.`
  },

  // ── LAYER 2: Analyze Cues — Matrix ──
  {
    type: 'matrix',
    questionText: 'For each finding, indicate whether it supports Mucus Plug/Lobar Atelectasis or is more consistent with Another Diagnosis/Nonspecific.',
    matrixColumns: [
      'Supports Mucus Plug/Lobar Atelectasis',
      'Another Diagnosis/Nonspecific'
    ],
    matrixRows: [
      { rowText: 'Thick retained secretions', rowLabel: 'Thick retained secretions', correctColumns: [0] },
      { rowText: 'Weak ineffective cough', rowLabel: 'Weak ineffective cough', correctColumns: [0] },
      { rowText: 'Sudden worsening after unsuccessful coughing', rowLabel: 'Sudden worsening after unsuccessful coughing', correctColumns: [0] },
      { rowText: 'Markedly diminished breath sounds over one lung region', rowLabel: 'Markedly diminished breath sounds over one lung region', correctColumns: [0] },
      { rowText: 'Decreased expansion on the affected side', rowLabel: 'Decreased expansion on the affected side', correctColumns: [0] },
      { rowText: 'No tracheal deviation', rowLabel: 'No tracheal deviation', correctColumns: [1] },
      { rowText: 'Temperature 37.6\u00B0C', rowLabel: 'Temperature 37.6\u00B0C', correctColumns: [1] },
      { rowText: 'BP 132/76 mm Hg', rowLabel: 'BP 132/76 mm Hg', correctColumns: [1] }
    ],
    correctAnswer: [],
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ['layer1-initial', 'layer2-deterioration'],
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

The nurse must differentiate between findings that specifically support mucus plug with lobar atelectasis and findings that are either nonspecific or more consistent with another diagnosis. A mucus plug obstructs a bronchus, preventing air from entering the distal lung. The trapped air is gradually absorbed by the bloodstream, the affected lobe collapses, and volume loss develops. This produces a characteristic set of clinical and radiographic findings.

Thick retained secretions — Supports mucus plug/lobar atelectasis. Thick secretions in a postoperative client with a weak cough and shallow breathing create the conditions for mucus plugging. Secretions that cannot be cleared from a bronchus can form an obstructing cast.

Weak ineffective cough — Supports mucus plug/lobar atelectasis. An ineffective cough prevents clearance of secretions, allowing mucus to accumulate and obstruct a bronchus.

Sudden worsening after unsuccessful coughing — Supports mucus plug/lobar atelectasis. The timing is critical. If a mucus plug has been forming in a bronchus, a forceful but unsuccessful cough attempt can dislodge it partially and reposition it into a more proximal location, completing the obstruction. The client then experiences a sudden worsening because the previously partially obstructed bronchus becomes completely occluded. This is a classic clinical pattern for mucus plug with acute lobar atelectasis.

Markedly diminished breath sounds over one lung region — Supports mucus plug/lobar atelectasis. When a bronchus is completely obstructed, no air enters or leaves the distal lung. Breath sounds over the affected region are therefore markedly diminished or absent. Unilateral reduction in breath sounds is a key finding that localizes the problem.

Decreased expansion on the affected side — Supports mucus plug/lobar atelectasis. The collapsed lung does not expand with inspiration. Chest wall movement is visibly or palpably reduced on the side of the atelectasis.

No tracheal deviation — Another diagnosis/nonspecific. The absence of tracheal deviation is an important negative finding. A tension pneumothorax typically causes tracheal deviation away from the affected side because positive pressure in the pleural space pushes the mediastinum. Lobar atelectasis, by contrast, causes volume loss that may mildly shift the mediastinum toward the affected side, but the shift is usually mild and tracheal deviation is typically not clinically apparent. The absence of tracheal deviation therefore argues against tension pneumothorax and is a nonspecific finding that does not specifically confirm atelectasis.

Temperature 37.6\u00B0C — Another diagnosis/nonspecific. A mildly elevated temperature in the early postoperative period can have multiple causes, including atelectasis, inflammatory response to surgery, or early infection. It is not specific to mucus plug or atelectasis.

BP 132/76 mm Hg — Another diagnosis/nonspecific. The blood pressure is within an acceptable range and does not specifically indicate any particular respiratory diagnosis. A tension pneumothorax might eventually cause hypotension from mediastinal shift and decreased venous return, but this client's blood pressure does not support that diagnosis.

The closest distractor is attributing no tracheal deviation to mucus plug/lobar atelectasis. Although the absence of tracheal deviation is consistent with lobar atelectasis (in contrast to the deviation seen in tension pneumothorax), it is a negative finding that does not positively support any specific diagnosis. The nurse should instead focus on positive findings that actively support the suspected condition.`
  },

  // ── LAYER 3: Prioritize Hypotheses — Cloze Dropdown ──
  {
    type: 'cloze-dropdown',
    questionText: 'Complete the sentence.',
    clozeTemplate: "The chest x-ray findings are most consistent with {{blank1}} caused by {{blank2}}. The mediastinal shift toward the affected side occurs because {{blank3}}.",
    clozeBlanks: [
      {
        key: 'blank1',
        options: [
          'left lower-lobe atelectasis',
          'tension pneumothorax',
          'large pleural effusion'
        ],
        optionsText: '',
        correctAnswer: 'left lower-lobe atelectasis'
      },
      {
        key: 'blank2',
        options: [
          'bronchial obstruction from a mucus plug',
          'accumulation of air under pressure in the pleural space',
          'excess fluid compressing the lung from outside'
        ],
        optionsText: '',
        correctAnswer: 'bronchial obstruction from a mucus plug'
      },
      {
        key: 'blank3',
        options: [
          'the affected lung has lost volume',
          'pleural pressure is pushing the mediastinum away',
          'the heart has acutely enlarged'
        ],
        optionsText: '',
        correctAnswer: 'the affected lung has lost volume'
      }
    ],
    correctAnswer: {
      blank1: 'left lower-lobe atelectasis',
      blank2: 'bronchial obstruction from a mucus plug',
      blank3: 'the affected lung has lost volume'
    },
    options: [],
    difficulty: 'hard',
    visibleSectionIds: ['layer2-deterioration', 'layer3-imaging'],
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

The chest x-ray shows left lower-lobe volume loss, elevated left hemidiaphragm, crowding of pulmonary markings on the left, and mild mediastinal shift toward the left. These findings form a characteristic pattern for lobar atelectasis caused by bronchial obstruction.

Left lower-lobe atelectasis — The x-ray shows focal volume loss in the left lower lobe. Key findings include elevation of the left hemidiaphragm (the collapsed lobe no longer holds the diaphragm down), crowding of pulmonary markings (the remaining lung markings are compressed into a smaller space), and mediastinal shift toward the affected side. Tension pneumothorax would show a pleural line with absence of lung markings beyond it and mediastinal shift away from the affected side. A large pleural effusion would show blunting of the costophrenic angle and a meniscus sign, with mediastinal shift away from the effusion. Neither of these patterns matches this x-ray.

Bronchial obstruction from a mucus plug — The mechanism of atelectasis determines the radiographic pattern. When a mucus plug completely obstructs a bronchus, air distal to the obstruction is gradually absorbed by the bloodstream. The affected lung tissue collapses because no new air enters. This is called resorption atelectasis, and it is the mechanism most consistent with a postoperative client who has thick secretions, a weak cough, and sudden worsening after an unsuccessful cough. Tension pneumothorax involves air entering the pleural space through a pleural defect, which is unrelated to the postoperative mucus retention scenario. Pleural effusion involves fluid accumulation in the pleural space compressing the lung externally, which is a different mechanism than endobronchial obstruction.

The affected lung has lost volume — This is the critical concept. In atelectasis, the lung has collapsed, meaning it occupies less space than normal. When a structure within the chest loses volume, the surrounding structures shift toward the area of volume loss to fill the space. This is why the mediastinum shifts toward the affected side in atelectasis. In contrast, tension pneumothorax creates increased pressure in the pleural space, pushing structures away from the affected side. This directional difference in mediastinal shift is a key distinguishing feature between atelectasis (shift toward) and tension pneumothorax (shift away).

The closest distractor is tension pneumothorax. Both conditions cause unilateral diminished breath sounds and respiratory distress. However, the x-ray findings clearly differentiate them. The absence of a pleural line, the volume loss pattern, and the mediastinal shift toward the affected side all confirm atelectasis rather than pneumothorax.`
  },

  // ── LAYER 4: Take Action — Priority / MC ──
  {
    type: 'multiple-choice',
    questionText: 'Which action should the nurse take first?',
    options: [
      'A. Continue routine incentive spirometry for another 4 hours before escalating care.',
      'B. Support oxygenation and ventilation while preparing the client immediately for prescribed therapeutic bronchoscopy.',
      'C. Encourage the client to drink a large volume of water before bronchoscopy.',
      'D. Administer a sedating medication and allow the client to sleep before reassessment.'
    ],
    correctAnswer: 'B',
    difficulty: 'hard',
    visibleSectionIds: ['layer3-imaging', 'layer4-failure'],
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

This client has failed conservative airway clearance measures. The SpO\u2082 remains 86% on supplemental oxygen, the respiratory rate is 36/min, the client is increasingly exhausted, the cough remains weak, left lower-lung breath sounds are markedly diminished, thick secretions cannot be expectorated, and the ABG shows respiratory acidosis with hypoxemia. The diagnosis is complete bronchial obstruction by a mucus plug causing lobar atelectasis, and conservative measures have not resolved the obstruction. The provider has planned urgent therapeutic bronchoscopy.

B. Support oxygenation and ventilation while preparing the client immediately for prescribed therapeutic bronchoscopy — This is the correct action. The nurse must address the most urgent problems simultaneously: support oxygenation and ventilation to prevent further deterioration while preparing for the definitive intervention. Therapeutic bronchoscopy allows direct visualization and removal of the mucus plug under controlled conditions. Supporting oxygenation may include administering prescribed supplemental oxygen, positioning the client to optimize ventilation, and continuously monitoring respiratory status. The nurse should prepare the client for the procedure and ensure that necessary equipment and consents are in place.

A. Continue routine incentive spirometry for another 4 hours is incorrect. Incentive spirometry is an excellent preventive measure and is useful for mild atelectasis. However, this client has complete bronchial obstruction with severe hypoxemia, respiratory acidosis, and clinical exhaustion. Continuing conservative measures when they have already failed and the client is deteriorating would delay necessary definitive treatment. The nurse must recognize when prevention has failed and escalation is needed.

C. Encourage the client to drink a large volume of water is incorrect. While adequate hydration helps thin secretions, this is not the priority action. Additionally, NPO status is typically required before bronchoscopy. Encouraging large fluid intake could violate NPO requirements and increase aspiration risk.

D. Administer a sedating medication and allow the client to sleep is incorrect. This client already has respiratory compromise with a PaO\u2082 of 58 mm Hg and rising PaCO\u2082. Sedation could further depress respiratory drive and worsen ventilation. Allowing the client to sleep without ongoing respiratory support and monitoring is dangerous in a client with worsening respiratory failure.

The closest distractor is A. The nurse should understand that incentive spirometry, positioning, coughing, and hydration are first-line postoperative pulmonary interventions. However, the critical distinction is that these measures are preventive and are appropriate for early or mild atelectasis. When a mucus plug has completely obstructed a bronchus and the client has severe hypoxemia, respiratory acidosis, and clinical exhaustion, these conservative measures are insufficient. The nurse must recognize the point at which conservative treatment has failed and advocate for timely escalation to definitive intervention.`
  },

  // ── LAYER 5: Dosage Calculation — Fill Blank ──
  {
    type: 'fill-blank',
    questionText: 'Prescription: midazolam 0.03 mg/kg IV. Client weight: 176 lb. Available concentration: 1 mg/mL. How many milliliters should the nurse prepare based on the prescribed dose? Round to the nearest tenth if necessary. ________ mL',
    options: [],
    correctAnswer: '2.4',
    difficulty: 'hard',
    visibleSectionIds: ['layer5-medication'],
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

Step 1: Convert pounds to kilograms.
176 lb divided by 2.2 equals 80 kg.

Step 2: Calculate the prescribed dose in milligrams.
0.03 mg/kg multiplied by 80 kg equals 2.4 mg.

Step 3: Calculate the volume to administer.
2.4 mg divided by 1 mg/mL equals 2.4 mL.

The nurse should prepare 2.4 mL.

Safety note: Midazolam is a benzodiazepine that causes central nervous system depression, including respiratory depression. This client has a history of respiratory compromise due to mucus plug with atelectasis. The nurse should administer the medication as prescribed for procedural sedation before bronchoscopy, monitor the client closely for respiratory depression, and ensure that resuscitation equipment and supplemental oxygen are readily available. The medication should be administered by the provider or according to facility protocol for procedural sedation.`
  },

  // ── LAYER 6: Evaluate Outcomes — Drag-and-Drop / Ordered Response ──
  {
    type: 'drag-drop',
    questionText: 'Place the postoperative interventions in the most logical order for preventing recurrent secretion retention and atelectasis, beginning with the intervention that enables effective participation in the remaining measures.',
    options: [
      'Reassess breath sounds, respiratory effort, oxygenation, and secretion clearance.',
      'Provide adequate prescribed pain management without excessive sedation.',
      'Position upright and encourage regular deep breathing/incentive-spirometer use as prescribed.',
      'Encourage effective coughing and secretion clearance.',
      'Reposition frequently and mobilize out of bed as tolerated.',
      'Maintain prescribed hydration and humidification measures when appropriate.'
    ],
    correctAnswer: 'Provide adequate prescribed pain management without excessive sedation.|Position upright and encourage regular deep breathing/incentive-spirometer use as prescribed.|Encourage effective coughing and secretion clearance.|Reposition frequently and mobilize out of bed as tolerated.|Maintain prescribed hydration and humidification measures when appropriate.|Reassess breath sounds, respiratory effort, oxygenation, and secretion clearance.',
    difficulty: 'hard',
    visibleSectionIds: ['layer6-recovery'],
    visibleSectionVersions: [],
    rationale: `NURSING EXAM KEYS REASONING

After the mucus plug has been removed and the client is recovering, the nurse must implement a systematic approach to prevent recurrent secretion retention and atelectasis. The ordering principle is to address the barrier that prevented effective participation in pulmonary measures first, then progressively build on each intervention.

1. Provide adequate prescribed pain management without excessive sedation — This must come first. The original problem began because incisional pain prevented the client from coughing and deep breathing effectively. Unless pain is controlled, the client will continue to splint, breathe shallowly, and avoid coughing, recreating the conditions that led to mucus plugging. However, the nurse must balance pain control with the risk of excessive sedation, which could also impair respiratory effort and secretion clearance.

2. Position upright and encourage regular deep breathing/incentive-spirometer use as prescribed — Once pain is controlled, the client can participate in lung expansion maneuvers. Upright positioning optimizes diaphragmatic excursion and lung expansion. Deep breathing and incentive spirometry inflate alveoli, mobilize secretions toward central airways, and prevent recurrent atelectasis. This is the primary preventive intervention.

3. Encourage effective coughing and secretion clearance — After lung expansion has mobilized secretions, the client must be able to cough them out. With pain controlled, the client can now generate an effective cough. The nurse should teach splinting techniques (pillow or hands over the incision) to reduce pain during coughing while maintaining effectiveness.

4. Reposition frequently and mobilize out of bed as tolerated — Early mobilization and frequent repositioning promote ventilation in all lung regions, prevent dependent pooling of secretions, and improve overall cardiopulmonary function. Mobilization also reduces the risk of other postoperative complications such as deep vein thrombosis.

5. Maintain prescribed hydration and humidification measures when appropriate — Adequate systemic hydration helps keep secretions thin and mobile. Humidification of inspired air or oxygen prevents drying of respiratory mucosa. These measures support the effectiveness of the previous interventions by optimizing the quality of secretions.

6. Reassess breath sounds, respiratory effort, oxygenation, and secretion clearance — The final step is to evaluate the effectiveness of all preceding interventions. The nurse should confirm that breath sounds have improved in the previously affected area, that the respiratory rate and pattern are normalizing, that oxygen saturation is stable or improving, and that the client can effectively clear secretions. This reassessment also establishes a new baseline for ongoing monitoring.

The key ordering principle is: remove the barrier to participation (pain), then implement the primary preventive intervention (lung expansion), then clear what has been mobilized (coughing), then support ongoing prevention (mobilization and hydration), then verify effectiveness (reassessment).`
  }
];

// ── Build the case study document ──
const caseStudyDoc = {
  title: 'Mucus Plugging With Acute Lobar Atelectasis',
  category: 'Adult Health',
  clientNeed: 'Physiological Adaptation',
  type: '6-question',
  scenario: `A 73-year-old client is recovering from upper abdominal surgery. On postoperative day 2, the client reports increasing shortness of breath and says incisional pain makes coughing difficult.`,
  sections,
  questions,
  isActive: true
};

// ── Main ──
async function main() {
  console.log('=== RN Case Study Insertion: Mucus Plugging With Acute Lobar Atelectasis ===');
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
      console.log('WARNING: No linked Question found \u2014 creating one now...');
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
