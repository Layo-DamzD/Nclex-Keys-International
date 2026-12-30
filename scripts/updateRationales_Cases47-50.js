/**
 * Update Rationales for Cases 47-50 with NURSING EXAM KEYS REASONING headers
 * 
 * All 4 cases already exist in the DB. This script patches their rationales
 * to include trimmed NURSING EXAM KEYS REASONING format with concise sub-headers.
 * 
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/updateRationales_Cases47-50.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/updateRationales_Cases47-50.js --apply       # update
 */

const mongoose = require('mongoose');
const CaseStudy = require('../server/models/CaseStudy');
const Question = require('../server/models/Question');

const MONGO_URI = 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys?retryWrites=true&w=majority';
const APPLY = process.argv.includes('--apply');

// ── New rationales ──

const case47Rationales = [
  // Q1: SATA
  `NURSING EXAM KEYS REASONING

MAJOR CONCEPT
This infant has two interconnected problems: worsening respiratory distress from RSV bronchiolitis and inadequate hydration from inability to feed while struggling to breathe. RSV inflames the small airways, increasing resistance and work of breathing. The same increased effort makes coordinated sucking/swallowing difficult, so intake drops and dehydration develops.

PATHOPHYSIOLOGY
RSV causes inflammation and obstruction of the small airways, producing tachypnea, retractions, hypoxemia, and increased work of breathing. Increased respiratory effort impairs coordinated feeding, leading to inadequate oral intake and fluid-volume deficit from the combination of poor feeding and increased insensible losses.

CORRECT ANSWERS
\u2022 RR 64/min with retractions \u2014 significantly increased work of breathing in a 4-month-old.
\u2022 SpO\u2082 89% on room air \u2014 hypoxemia requiring intervention.
\u2022 Intake decreased from 120 mL to ~30 mL per feeding \u2014 75% reduction combined with insensible losses creates serious dehydration risk.
\u2022 Two wet diapers in 12 hours \u2014 below expected minimum, confirms inadequate hydration.
\u2022 Nasal flaring \u2014 sign of increased respiratory effort in an infant.

INCORRECT ANSWER
\u2022 Temperature 38.1\u00b0C \u2014 supports the diagnosis but is not immediately dangerous compared to hypoxemia, tachypnea, and dehydration.

CLOSEST DISTRACTOR
Fever \u2014 students may select it because it is abnormal, but NCLEX requires distinguishing findings that need urgent intervention from those that merely support the diagnosis. The five correct findings represent the two priority problems: respiratory compromise and fluid-volume deficit.`,

  // Q2: Matrix
  `NURSING EXAM KEYS REASONING

MAJOR CONCEPT
Bronchiolitis treatment is primarily supportive. Expect interventions that maintain airway patency, correct hypoxemia, ensure hydration, and allow close monitoring.

CORRECT ANSWERS (Appropriate)
\u2022 Gentle nasal saline and suctioning \u2014 clears secretions narrowing the infant's small airways.
\u2022 Supplemental oxygen for persistent hypoxemia \u2014 corrects SpO\u2082 below acceptable range.
\u2022 Enteral or IV hydration when oral intake is inadequate \u2014 prevents dehydration from poor feeding + increased insensible losses.
\u2022 Monitor intake, urine output, respiratory effort, and oxygenation \u2014 detects worsening or improvement.

INCORRECT ANSWERS (Not Routinely Appropriate)
\u2022 Routine antibiotics for RSV \u2014 RSV is viral; antibiotics do not treat the underlying infection.
\u2022 Routine corticosteroids for uncomplicated bronchiolitis \u2014 not recommended despite wheezing.

PATHOPHYSIOLOGY
Wheezing in bronchiolitis is from airway inflammation and obstruction from the viral infection itself, not from bronchospasm as in asthma. This is why steroids (which target inflammation in asthma) are not routinely effective.

CLOSEST DISTRACTOR
Corticosteroids \u2014 the infant is wheezing, so students may reflexively associate steroids with wheezing. NCLEX requires distinguishing bronchiolitis wheezing (inflammatory obstruction) from asthma wheezing (reversible bronchospasm).`,

  // Q3: Cloze
  `NURSING EXAM KEYS REASONING

MAJOR CONCEPT
Worsening retractions, head bobbing, and tachypnea = increasing respiratory effort through more obstructed airways. The more dangerous finding is fainter breath sounds \u2014 wheezing requires airflow to produce sound. As obstruction worsens and airflow diminishes, wheezing becomes quieter ("silent chest"), signaling critical airway obstruction, NOT improvement.

PATHOPHYSIOLOGY
Louder is not always worse and quieter is not always better. Fainter breath sounds + increasing effort = working harder but moving less air. Continued progression leads to respiratory muscle fatigue, decreased effort, ventilation failure, and respiratory arrest. This principle applies to asthma, bronchiolitis, and any obstructive airway disease.

CORRECT ANSWERS
\u2022 Blank 1: Increasing respiratory effort \u2014 retractions, head bobbing, and tachypnea are all signs of increased work of breathing.
\u2022 Blank 2: Decreasing air movement through severely narrowed airways \u2014 fainter sounds mean less airflow, not resolution.
\u2022 Blank 3: Respiratory muscle fatigue and respiratory failure \u2014 the end result if obstruction and effort continue unchecked.

TRAPS
\u2022 A falling RR with shallow irregular respirations in the context of prior tachypnea = exhaustion, not recovery.`,

  // Q4: MC
  `NURSING EXAM KEYS REASONING

MAJOR CONCEPT
This is the respiratory exhaustion trap. The infant's RR fell from 70/min to 42/min, but every other finding indicates deterioration: shallow irregular respirations, SpO\u2082 84% despite oxygen, difficult to arouse, weak cry, decreased tone, markedly diminished breath sounds, intermittent apnea. The infant is exhausted, not improving.

PATHOPHYSIOLOGY
A falling RR in the context of worsening oxygenation, decreasing LOC, and apnea = cardinal sign of respiratory muscle fatigue and impending respiratory failure.

CORRECT ANSWER
\u2022 C \u2014 Activate emergency respiratory support, maintain airway, provide assisted oxygenation/ventilation, prepare for escalation.

INCORRECT ANSWERS
\u2022 A (Document improvement) \u2014 treats the number instead of the patient. Would delay life-saving intervention.
\u2022 B (Attempt feeding) \u2014 unsafe; infant cannot coordinate sucking/swallowing/breathing, aspiration risk.
\u2022 D (Reduce oxygen) \u2014 assumes somnolence is from oxygen, not from hypercapnia and fatigue from failing ventilation.

CLOSEST DISTRACTOR
A \u2014 the number 42 looks better than 70. A nurse who evaluates only the rate without synthesizing the full picture may incorrectly conclude improvement. NCLEX requires pattern recognition: falling RR + shallow irregular respirations + apnea + hypoxemia + decreased responsiveness + diminished breath sounds = exhaustion, not recovery.`,

  // Q5: Fill-Blank
  `NURSING EXAM KEYS REASONING

CALCULATION
20 mL/kg \u00d7 6.4 kg = 128 mL. The nurse should prepare 128 mL of 0.9% sodium chloride for the prescribed IV bolus.

TRAPS
\u2022 The question asks for total volume, not a pump rate or infusion time. Read the prescription carefully before calculating.`,

  // Q6: Drag-Drop
  `NURSING EXAM KEYS REASONING

MAJOR CONCEPT
Discharge teaching priorities follow the same framework as clinical care: address the most dangerous possibility first.

CORRECT ORDER (most to least immediately life-threatening)
1. Seek emergency care for apnea, cyanosis, severe breathing difficulty, or inability to arouse \u2014 immediate life-threatening deterioration requiring urgent intervention.
2. Recognize warning signs (retractions, nasal flaring, head bobbing, worsening effort) \u2014 earlier signs so care is sought before crisis.
3. Monitor feeding and wet diapers for hydration \u2014 RSV impairs feeding and increases insensible losses.
4. Gentle nasal saline and suctioning \u2014 home secretions management.
5. Smaller, more frequent feedings \u2014 maintains intake while recovering.
6. Hand hygiene and reduce exposure to illness and smoke \u2014 infection prevention and airway protection.

PEARLS
\u2022 NCLEX prioritization for discharge teaching = same as clinical prioritization: life-threatening first, then early warning signs, then ongoing management, then prevention.`
];

const case48Rationale = `NURSING EXAM KEYS REASONING

MAJOR CONCEPT
This child has moderate-to-severe croup with significant upper-airway narrowing. Stridor at rest, retractions, decreased air movement, and hypoxemia indicate the subglottic airway is dangerously narrowed. The priority is keeping the child calm while treating the airway \u2014 agitation, crying, and struggling increase oxygen demand and worsen airflow through an already narrowed airway.

PATHOPHYSIOLOGY
Croup causes subglottic mucosal edema that narrows the upper airway. Nebulized epinephrine reduces this edema and improves airflow. Keeping the child calm minimizes oxygen consumption and prevents further airway narrowing from agitation.

CORRECT ANSWER
\u2022 B \u2014 Keep the child calm with the parent, provide prescribed oxygen, and prepare nebulized epinephrine. Addresses both the child's distress and the airway obstruction simultaneously.

INCORRECT ANSWERS
\u2022 A (Tongue depressor) \u2014 unnecessary and can provoke intense crying that worsens obstruction.
\u2022 C (Vigorous coughing/chest percussion) \u2014 does not relieve subglottic swelling; agitating the child worsens distress.
\u2022 D (Supine positioning + throat culture) \u2014 supine positioning compromises breathing in upper-airway obstruction; diagnostic testing must not delay stabilization.

TRAPS
\u2022 If drooling, tripod positioning, and toxic appearance were present, think epiglottitis \u2014 but those findings are absent here.
\u2022 Supine positioning is never the answer for a child with upper-airway obstruction.

CLOSEST DISTRACTOR
A \u2014 students may want to visualize the airway, but NCLEX asks whether that information is worth the physiologic cost in a child who already has significant obstruction. Do not provoke unnecessary distress when the clinical diagnosis is clear and the airway is at risk.`;

const case49Rationale = `NURSING EXAM KEYS REASONING

MAJOR CONCEPT
Pertussis is especially dangerous in young infants because the classic "whoop" may be absent. The dominant manifestation can be apnea, cyanosis, and respiratory compromise. This infant's witnessed 12-second apnea episode is the most important danger signal and the primary reason for hospitalization and close monitoring.

PATHOPHYSIOLOGY
Bordetella pertussis produces toxins that paralyze cilia and cause airway inflammation. In young infants, this manifests as apnea rather than the classic whoop. The infant's immature respiratory control center makes apnea the primary threat.

CORRECT ANSWERS (Appropriate)
\u2022 Droplet precautions \u2014 pertussis is highly transmissible through respiratory droplets.
\u2022 Close apnea monitoring with continuous pulse oximetry \u2014 young infants can develop apnea even without dramatic coughing.
\u2022 Gentle suctioning \u2014 maintains airway patency when secretions contribute to difficulty.
\u2022 Prescribed macrolide antibiotic therapy \u2014 treats the infection and reduces transmission.

INCORRECT ANSWERS (Not Appropriate)
\u2022 Large-volume rapid feedings \u2014 increases fatigue, provokes coughing, and creates aspiration risk in an infant with intermittent respiratory compromise. Smaller, carefully monitored feedings are better tolerated.
\u2022 Assuming no fever means mild disease \u2014 pertussis does not require high fever to be life-threatening. In a young infant, apnea is the red flag, not temperature.

TRAPS
\u2022 Priority is determined by threat to airway and breathing, not by which vital sign looks most abnormal.

CLOSEST DISTRACTOR
Assuming no fever means mild infection \u2014 students may find the normal temperature reassuring, but a 7-week-old with confirmed pertussis and witnessed apnea is not "mild" by any clinical standard.`;

const case50Rationale = `NURSING EXAM KEYS REASONING

MAJOR CONCEPT
Rapid ascent to 3,600 m + severe hypoxemia (SpO\u2082 74%) + dyspnea at rest + diffuse crackles + cyanosis + pink frothy sputum + no cardiac history + no JVD/edema = HAPE, a life-threatening noncardiogenic pulmonary edema caused by hypoxic pulmonary vasoconstriction and capillary leakage.

PATHOPHYSIOLOGY
Hypobaric hypoxia at altitude causes pulmonary vasoconstriction, which increases capillary hydrostatic pressure and forces fluid into the alveoli. The result is noncardiogenic pulmonary edema \u2014 the heart is normal, but the lungs fill with fluid from pressure generated in the pulmonary vasculature.

CORRECT ANSWER \u2014 CONDITION
\u2022 High-altitude pulmonary edema (index 1)

CORRECT ANSWERS \u2014 ACTIONS
\u2022 Begin immediate descent (index 0) \u2014 increases ambient oxygen pressure, removes the physiologic trigger.
\u2022 Administer supplemental oxygen (index 1) \u2014 improves arterial oxygenation and reduces hypoxic pulmonary vasoconstriction.

INCORRECT ACTIONS
\u2022 Strenuous walking \u2014 increases oxygen demand in a client already profoundly hypoxemic.
\u2022 Remaining at altitude \u2014 allows the process to continue worsening.
\u2022 Restricting oxygen \u2014 dangerous in a client with SpO\u2082 74%; inappropriate application of the hypoxic drive concept.

CORRECT ANSWERS \u2014 PARAMETERS
\u2022 Increasing oxygen saturation (index 0) \u2014 directly assesses whether intervention is working.
\u2022 Decreasing respiratory distress (index 1) \u2014 directly assesses clinical improvement.

INCORRECT PARAMETERS
\u2022 Orange urine, abdominal girth, serum glucose \u2014 do not assess the acute pulmonary emergency.

CLOSEST DISTRACTOR
Cardiogenic pulmonary edema \u2014 both produce crackles, hypoxemia, and frothy sputum. However, no cardiac disease, no JVD, no edema, and deterioration directly after rapid ascent to altitude point to HAPE. The environmental clue is diagnostic, not decorative.

TRAPS
\u2022 The hypoxic drive concept applies to COPD patients at baseline, NOT to an acutely hypoxemic client at altitude with SpO\u2082 74%. Restricting oxygen here would be fatal.`;

// ── Main ──
async function main() {
  console.log('=== Update Rationales: Cases 47-50 ===');
  console.log(APPLY ? 'MODE: APPLY (will update)' : 'MODE: DRY-RUN (no changes)');
  console.log('');

  await mongoose.connect(MONGO_URI);
  console.log('Connected to MongoDB');

  let totalUpdated = 0;

  // ── Case 47: RSV Bronchiolitis (CaseStudy + Linked Question) ──
  const cs47 = await CaseStudy.findOne({ title: /RSV Bronchiolitis/ });
  if (cs47) {
    console.log(`Case 47 (CaseStudy): ${cs47._id}`);
    for (let i = 0; i < case47Rationales.length; i++) {
      console.log(`  Q${i + 1}: ${cs47.questions[i]?.type} \u2192 will update rationale`);
    }
    if (APPLY) {
      for (let i = 0; i < case47Rationales.length; i++) {
        cs47.questions[i].rationale = case47Rationales[i];
      }
      await cs47.save();
      console.log('  CaseStudy rationales UPDATED.');
    }
    totalUpdated += case47Rationales.length;

    // Update linked question
    const lq47 = await Question.findById(cs47.linkedQuestionId);
    if (lq47) {
      console.log(`Case 47 (Linked Question): ${lq47._id}`);
      if (APPLY) {
        for (let i = 0; i < case47Rationales.length; i++) {
          lq47.questions[i].rationale = case47Rationales[i];
        }
        await lq47.save();
        console.log('  Linked Question rationales UPDATED.');
      }
    }
  } else {
    console.log('Case 47: NOT FOUND');
  }

  // ── Case 48: Viral Croup ──
  const q48 = await Question.findById('6a934e3d8c8a646b01c10538');
  if (q48) {
    console.log(`Case 48 (Viral Croup): ${q48._id}`);
    console.log(`  Type: ${q48.type} \u2192 will update rationale`);
    if (APPLY) {
      q48.rationale = case48Rationale;
      await q48.save();
      console.log('  Rationale UPDATED.');
    }
    totalUpdated++;
  } else {
    console.log('Case 48: NOT FOUND');
  }

  // ── Case 49: Pertussis ──
  const q49 = await Question.findById('6a934e433862e345ed929190');
  if (q49) {
    console.log(`Case 49 (Pertussis): ${q49._id}`);
    console.log(`  Type: ${q49.type} \u2192 will update rationale`);
    if (APPLY) {
      q49.rationale = case49Rationale;
      await q49.save();
      console.log('  Rationale UPDATED.');
    }
    totalUpdated++;
  } else {
    console.log('Case 49: NOT FOUND');
  }

  // ── Case 50: HAPE ──
  const q50 = await Question.findById('6a934e4909aa289fc330fb77');
  if (q50) {
    console.log(`Case 50 (HAPE): ${q50._id}`);
    console.log(`  Type: ${q50.type} / ${q50.caseStudyType} \u2192 will update rationale (top-level + sub-question)`);
    if (APPLY) {
      q50.rationale = case50Rationale;
      if (q50.questions && q50.questions[0]) {
        q50.questions[0].rationale = case50Rationale;
      }
      await q50.save();
      console.log('  Rationale UPDATED (top-level + sub-question).');
    }
    totalUpdated++;
  } else {
    console.log('Case 50: NOT FOUND');
  }

  console.log('');
  console.log(`Total rationales to update: ${totalUpdated}`);

  if (!APPLY) {
    console.log('Dry-run complete. Use --apply to update.');
  }

  await mongoose.disconnect();
  console.log('Done.');
}

main().catch(err => {
  console.error('FATAL:', err);
  mongoose.disconnect();
  process.exit(1);
});
