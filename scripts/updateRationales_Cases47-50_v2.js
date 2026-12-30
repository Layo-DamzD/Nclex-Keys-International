/**
 * Fix Rationales for Cases 47-50 — Correct format
 * 
 * Format:
 *   MAJOR CONCEPT
 *   CORRECT OPTION(S)
 *   INCORRECT OPTION(S)
 *   CLOSEST DISTRACTOR
 *   NURSING EXAM KEYS REASONING (everything else goes here)
 * 
 * Usage:
 *   cd server && NODE_PATH=./node_modules node ../scripts/updateRationales_Cases47-50_v2.js            # dry-run
 *   cd server && NODE_PATH=./node_modules node ../scripts/updateRationales_Cases47-50_v2.js --apply       # update
 */

const mongoose = require('mongoose');
const CaseStudy = require('../server/models/CaseStudy');
const Question = require('../server/models/Question');

const MONGO_URI = 'mongodb+srv://nclexadmin:Fara1803@cluster0.k1io2xt.mongodb.net/nclexkeys?retryWrites=true&w=majority';
const APPLY = process.argv.includes('--apply');

// ── Case 47 Rationales ──

const case47Q1 = `MAJOR CONCEPT
This infant has two interconnected problems: respiratory distress from RSV bronchiolitis and dehydration from inability to feed while breathing is increased. RSV inflames the small airways, increasing work of breathing and impairing coordinated feeding.

CORRECT OPTIONS
• RR 64/min with retractions — significantly increased work of breathing in a 4-month-old.
• SpO₂ 89% on room air — hypoxemia requiring intervention.
• Intake decreased from 120 mL to ~30 mL per feeding — 75% reduction creates serious dehydration risk.
• Two wet diapers in 12 hours — below expected minimum, confirms inadequate hydration.
• Nasal flaring — sign of increased respiratory effort in an infant.

INCORRECT OPTION
• Temperature 38.1°C — supports the diagnosis but is not immediately dangerous compared to hypoxemia, tachypnea, and dehydration.

CLOSEST DISTRACTOR
Fever — students may select it because it is abnormal, but NCLEX requires distinguishing findings that need urgent intervention from those that merely support the diagnosis. The five correct findings represent the two priority problems: respiratory compromise and fluid-volume deficit.

NURSING EXAM KEYS REASONING
PATHOPHYSIOLOGY: RSV causes inflammation and obstruction of the small airways, producing tachypnea, retractions, hypoxemia, and increased work of breathing. Increased respiratory effort impairs coordinated sucking and swallowing, leading to inadequate oral intake and fluid-volume deficit from the combination of poor feeding and increased insensible losses from tachypnea and fever.`;

const case47Q2 = `MAJOR CONCEPT
Bronchiolitis treatment is primarily supportive. The nurse should expect interventions that maintain airway patency, correct hypoxemia, ensure hydration, and allow close monitoring.

CORRECT OPTIONS (Appropriate)
• Gentle nasal saline and suctioning — clears secretions narrowing the infant's small airways.
• Supplemental oxygen for persistent hypoxemia — corrects SpO₂ below acceptable range.
• Enteral or IV hydration when oral intake is inadequate — prevents dehydration from poor feeding + increased insensible losses.
• Monitor intake, urine output, respiratory effort, and oxygenation — detects worsening or improvement.

INCORRECT OPTIONS (Not Routinely Appropriate)
• Routine antibiotics for RSV — RSV is viral; antibiotics do not treat the underlying infection.
• Routine corticosteroids for uncomplicated bronchiolitis — not recommended despite wheezing.

CLOSEST DISTRACTOR
Corticosteroids — the infant is wheezing, so students may reflexively associate steroids with wheezing. NCLEX requires distinguishing bronchiolitis wheezing (inflammatory obstruction) from asthma wheezing (reversible bronchospasm).

NURSING EXAM KEYS REASONING
PATHOPHYSIOLOGY: Wheezing in bronchiolitis is from airway inflammation and obstruction from the viral infection itself, not from bronchospasm as in asthma. This is why steroids are not routinely effective. TRAPS: Do not reflexively give steroids for wheezing in infants — the underlying mechanism is different from asthma.`;

const case47Q3 = `MAJOR CONCEPT
Fainter breath sounds + increasing respiratory effort = working harder but moving less air. Wheezing requires airflow to produce sound; as obstruction worsens and airflow diminishes, wheezing becomes quieter ("silent chest"), signaling critical airway obstruction, NOT improvement.

CORRECT OPTIONS
• Blank 1: Increasing respiratory effort — retractions, head bobbing, and tachypnea are all signs of increased work of breathing.
• Blank 2: Decreasing air movement through severely narrowed airways — fainter sounds mean less airflow, not resolution.
• Blank 3: Respiratory muscle fatigue and respiratory failure — the end result if obstruction and effort continue unchecked.

INCORRECT OPTIONS
• Improving airway clearance — breath sounds are fading, not improving.
• Complete resolution of wheezing — disappearance of wheezing in this context means airway obstruction is worsening, not resolving.
• Isolated hypertension / Metabolic alkalosis from overfeeding — unrelated to the clinical picture.

CLOSEST DISTRACTOR
"Complete resolution of wheezing" — students may think quieter sounds = improvement, but in obstructive airway disease, fading wheezing means airflow is decreasing.

NURSING EXAM KEYS REASONING
PATHOPHYSIOLOGY: Louder is not always worse and quieter is not always better. This principle applies to asthma, bronchiolitis, and any obstructive airway disease. TRAPS: A falling RR with shallow irregular respirations in the context of prior tachypnea = exhaustion, not recovery. Continued progression leads to respiratory muscle fatigue, decreased effort, ventilation failure, and respiratory arrest.`;

const case47Q4 = `MAJOR CONCEPT
This is the respiratory exhaustion trap. The infant's RR fell from 70/min to 42/min, but every other finding indicates deterioration: shallow irregular respirations, SpO₂ 84% despite oxygen, difficult to arouse, weak cry, decreased tone, markedly diminished breath sounds, intermittent apnea. The infant is exhausted, not improving.

CORRECT OPTION
• C — Activate emergency respiratory support, maintain airway, provide assisted oxygenation/ventilation, prepare for escalation.

INCORRECT OPTIONS
• A (Document improvement) — treats the number instead of the patient. Would delay life-saving intervention.
• B (Attempt feeding) — unsafe; infant cannot coordinate sucking/swallowing/breathing, aspiration risk.
• D (Reduce oxygen) — assumes somnolence is from oxygen, not from hypercapnia and fatigue from failing ventilation.

CLOSEST DISTRACTOR
A — the number 42 looks better than 70. A nurse who evaluates only the rate without synthesizing the full picture may incorrectly conclude improvement.

NURSING EXAM KEYS REASONING
PATHOPHYSIOLOGY: A falling RR in the context of worsening oxygenation, decreasing LOC, and apnea = cardinal sign of respiratory muscle fatigue and impending respiratory failure. TRAPS: NCLEX requires pattern recognition — falling RR + shallow irregular respirations + apnea + hypoxemia + decreased responsiveness + diminished breath sounds = exhaustion, not recovery. Do not treat the number; treat the patient.`;

const case47Q5 = `MAJOR CONCEPT
Simple dosage calculation: 20 mL/kg multiplied by the infant's weight.

CORRECT OPTION
• 128 mL — 20 mL/kg × 6.4 kg = 128 mL of 0.9% sodium chloride for the prescribed IV bolus.

INCORRECT OPTIONS
• Any answer other than 128 — miscalculation of the dose.

CLOSEST DISTRACTOR
None specific — this is a calculation question. Common errors include wrong multiplication or confusing dose with rate.

NURSING EXAM KEYS REASONING
TRAPS: The question asks for total volume, not a pump rate or infusion time. Read the prescription carefully before calculating. PEARLS: Always confirm the units match (mL/kg × kg = mL) and verify the result makes clinical sense for a 6.4 kg infant.`;

const case47Q6 = `MAJOR CONCEPT
Discharge teaching priorities follow the same framework as clinical care: address the most dangerous possibility first, then early warning signs, then ongoing management, then prevention.

CORRECT ORDER (most to least immediately life-threatening)
1. Seek emergency care for apnea, cyanosis, severe breathing difficulty, or inability to arouse — immediate life-threatening deterioration.
2. Recognize warning signs (retractions, nasal flaring, head bobbing, worsening effort) — earlier signs so care is sought before crisis.
3. Monitor feeding and wet diapers for hydration — RSV impairs feeding and increases insensible losses.
4. Gentle nasal saline and suctioning — home secretions management.
5. Smaller, more frequent feedings — maintains intake while recovering.
6. Hand hygiene and reduce exposure to illness and smoke — infection prevention and airway protection.

INCORRECT OPTIONS
• Any other ordering that does not prioritize life-threatening emergencies first.

CLOSEST DISTRACTOR
Placing infection prevention (hand hygiene) higher — students may think prevention is the highest priority, but NCLEX prioritizes immediate life threats first in discharge teaching.

NURSING EXAM KEYS REASONING
PEARLS: NCLEX prioritization for discharge teaching = same as clinical prioritization: life-threatening first, then early warning signs, then ongoing management, then prevention. This framework applies to all discharge teaching questions.`;

// ── Case 48 ──

const case48Rationale = `MAJOR CONCEPT
This child has moderate-to-severe croup with significant upper-airway narrowing. Stridor at rest, retractions, decreased air movement, and hypoxemia indicate the subglottic airway is dangerously narrowed. The priority is keeping the child calm while treating the airway.

CORRECT OPTION
• B — Keep the child calm with the parent, provide prescribed oxygen, and prepare nebulized epinephrine. Addresses both the child's distress and the airway obstruction simultaneously.

INCORRECT OPTIONS
• A (Tongue depressor) — unnecessary and can provoke intense crying that worsens obstruction.
• C (Vigorous coughing/chest percussion) — does not relieve subglottic swelling; agitating the child worsens distress.
• D (Supine positioning + throat culture) — supine positioning compromises breathing in upper-airway obstruction; diagnostic testing must not delay stabilization.

CLOSEST DISTRACTOR
A — students may want to visualize the airway, but NCLEX asks whether that information is worth the physiologic cost in a child who already has significant obstruction.

NURSING EXAM KEYS REASONING
PATHOPHYSIOLOGY: Croup causes subglottic mucosal edema that narrows the upper airway. Nebulized epinephrine reduces this edema and improves airflow. Keeping the child calm minimizes oxygen consumption and prevents further airway narrowing from agitation. TRAPS: If drooling, tripod positioning, and toxic appearance were present, think epiglottitis — but those findings are absent here. Supine positioning is never the answer for a child with upper-airway obstruction. Do not provoke unnecessary distress when the clinical diagnosis is clear and the airway is at risk.`;

// ── Case 49 ──

const case49Rationale = `MAJOR CONCEPT
Pertussis is especially dangerous in young infants because the classic "whoop" may be absent. The dominant manifestation can be apnea, cyanosis, and respiratory compromise. This infant's witnessed 12-second apnea episode is the most important danger signal.

CORRECT OPTIONS (Appropriate)
• Droplet precautions — pertussis is highly transmissible through respiratory droplets.
• Close apnea monitoring with continuous pulse oximetry — young infants can develop apnea even without dramatic coughing.
• Gentle suctioning — maintains airway patency when secretions contribute to difficulty.
• Prescribed macrolide antibiotic therapy — treats the infection and reduces transmission.

INCORRECT OPTIONS (Not Appropriate)
• Large-volume rapid feedings — increases fatigue, provokes coughing, and creates aspiration risk. Smaller, carefully monitored feedings are better tolerated.
• Assuming no fever means mild disease — pertussis does not require high fever to be life-threatening.

CLOSEST DISTRACTOR
Assuming no fever means mild infection — students may find the normal temperature reassuring, but a 7-week-old with confirmed pertussis and witnessed apnea is not "mild" by any clinical standard.

NURSING EXAM KEYS REASONING
PATHOPHYSIOLOGY: Bordetella pertussis produces toxins that paralyze cilia and cause airway inflammation. In young infants, this manifests as apnea rather than the classic whoop. The infant's immature respiratory control center makes apnea the primary threat. TRAPS: Priority is determined by threat to airway and breathing, not by which vital sign looks most abnormal. A normal temperature does not rule out life-threatening pertussis in a young infant.`;

// ── Case 50 ──

const case50Rationale = `MAJOR CONCEPT
Rapid ascent to 3,600 m + severe hypoxemia (SpO₂ 74%) + dyspnea at rest + diffuse crackles + cyanosis + pink frothy sputum + no cardiac history + no JVD/edema = HAPE, a life-threatening noncardiogenic pulmonary edema.

CORRECT OPTIONS
• Condition: High-altitude pulmonary edema (index 1)
• Actions: Begin immediate descent (index 0) + Administer supplemental oxygen (index 1)
• Parameters: Increasing oxygen saturation (index 0) + Decreasing respiratory distress (index 1)

INCORRECT OPTIONS
• Cardiogenic pulmonary edema — no cardiac disease, no JVD, no edema; deterioration directly after rapid ascent points to HAPE.
• Strenuous walking — increases oxygen demand in a client already profoundly hypoxemic.
• Remaining at altitude — allows the process to continue worsening.
• Restricting oxygen — dangerous in a client with SpO₂ 74%; inappropriate application of the hypoxic drive concept.
• Orange urine, abdominal girth, serum glucose — do not assess the acute pulmonary emergency.

CLOSEST DISTRACTOR
Cardiogenic pulmonary edema — both produce crackles, hypoxemia, and frothy sputum. However, no cardiac disease, no JVD, no edema, and deterioration directly after rapid ascent to altitude point to HAPE. The environmental clue is diagnostic, not decorative.

NURSING EXAM KEYS REASONING
PATHOPHYSIOLOGY: Hypobaric hypoxia at altitude causes pulmonary vasoconstriction, which increases capillary hydrostatic pressure and forces fluid into the alveoli. The heart is normal, but the lungs fill with fluid from pressure generated in the pulmonary vasculature. TRAPS: The hypoxic drive concept applies to COPD patients at baseline, NOT to an acutely hypoxemic client at altitude with SpO₂ 74%. Restricting oxygen here would be fatal. PEARLS: Descent is the definitive treatment for HAPE — it increases ambient oxygen pressure and removes the physiologic trigger. Oxygen is a critical bridge while descent is arranged.`;

// ── Main ──
async function main() {
  console.log('=== Fix Rationales v2: Cases 47-50 ===');
  console.log(APPLY ? 'MODE: APPLY' : 'MODE: DRY-RUN');
  console.log('');

  await mongoose.connect(MONGO_URI);
  console.log('Connected to MongoDB');

  const case47Rationales = [case47Q1, case47Q2, case47Q3, case47Q4, case47Q5, case47Q6];
  let total = 0;

  // ── Case 47 ──
  const cs47 = await CaseStudy.findOne({ title: /RSV Bronchiolitis/ });
  if (cs47) {
    console.log(`Case 47 CS: ${cs47._id}`);
    if (APPLY) {
      for (let i = 0; i < case47Rationales.length; i++) {
        cs47.questions[i].rationale = case47Rationales[i];
      }
      await cs47.save();
    }
    total += case47Rationales.length;

    const lq47 = await Question.findById(cs47.linkedQuestionId);
    if (lq47 && APPLY) {
      for (let i = 0; i < case47Rationales.length; i++) {
        lq47.questions[i].rationale = case47Rationales[i];
      }
      await lq47.save();
    }
    console.log('  6 rationales updated (CS + LQ)');
  }

  // ── Case 48 ──
  const q48 = await Question.findById('6a934e3d8c8a646b01c10538');
  if (q48) {
    console.log(`Case 48: ${q48._id}`);
    if (APPLY) { q48.rationale = case48Rationale; await q48.save(); }
    total++;
    console.log('  1 rationale updated');
  }

  // ── Case 49 ──
  const q49 = await Question.findById('6a934e433862e345ed929190');
  if (q49) {
    console.log(`Case 49: ${q49._id}`);
    if (APPLY) { q49.rationale = case49Rationale; await q49.save(); }
    total++;
    console.log('  1 rationale updated');
  }

  // ── Case 50 ──
  const q50 = await Question.findById('6a934e4909aa289fc330fb77');
  if (q50) {
    console.log(`Case 50: ${q50._id}`);
    if (APPLY) {
      q50.rationale = case50Rationale;
      if (q50.questions && q50.questions[0]) q50.questions[0].rationale = case50Rationale;
      await q50.save();
    }
    total++;
    console.log('  1 rationale updated (top-level + sub-question)');
  }

  console.log(`\nTotal: ${total} rationales`);
  if (!APPLY) console.log('Dry-run. Use --apply to update.');
  await mongoose.disconnect();
}

main().catch(err => { console.error('FATAL:', err); mongoose.disconnect(); process.exit(1); });
