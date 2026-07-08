const mongoose = require('mongoose');

const caseStudySchema = new mongoose.Schema({
  title: { type: String, required: true },
  // Subject category — 13 NCLEX subject areas (no subcategory)
  category: {
    type: String,
    required: true,
    enum: [
      'Adult Health', 'Critical Care', 'Dosage Calculations', 'EKG/Cardiac Monitoring',
      'Emergency Nursing', 'Fundamentals', 'Health Promotion & Maintenance',
      'Lab Values & Diagnostics', 'Leadership & Management', 'Maternal & Newborn Health',
      'Mental Health', 'Pediatrics', 'Pharmacology'
    ]
  },
  // NCLEX Client Need — 15 flat categories
  clientNeed: {
    type: String,
    required: true,
    enum: [
      'Management of Care',
      'Safety and Infection Control',
      'Health Promotion and Maintenance',
      'Psychosocial Integrity',
      'Basic Care and Comfort',
      'Pharmacological and Parenteral Therapies',
      'Reduction of Risk Potential',
      'Physiological Adaptation',
      'Clinical Judgment',
      'Recognize Cues',
      'Analyze Cues',
      'Prioritize Hypotheses',
      'Generate Solutions',
      'Take Actions',
      'Evaluate Outcomes'
    ]
  },
  scenario: { type: String, required: false }, // The patient scenario (optional for trend/bowtie)
  type: { 
    type: String, 
    enum: ['6-question', 'bowtie', 'trend', 'matrix'],
    required: true 
  },
  sections: [{
    sectionId: String,
    title: String,
    content: String,
    // versions[0] = original, versions[1] = 1st update, versions[2] = 2nd update, etc.
    // Each version: { label: "Nurses Note" | "Updated Nurses Note" | "Updated 2 Nurses Note", content }
    versions: [{
      label: String,
      content: String,
      updatedAt: { type: Date, default: Date.now }
    }]
  }], // For additional patient data (vitals, labs, etc.)
  questions: [{
    type: { 
      type: String, 
      enum: ['multiple-choice', 'sata', 'fill-blank', 'highlight', 'drag-drop', 'matrix', 'hotspot', 'cloze-dropdown', 'bowtie'],
      required: true 
    },
    // Per-question clientNeed (inherits from parent case study by default)
    clientNeed: { type: String, default: '' },
    questionText: String,
    options: [String],
    correctAnswer: mongoose.Schema.Types.Mixed,
    rationale: String,
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
    highlightStart: Number,
    highlightEnd: Number,
    highlightSelectableWords: [String],
    highlightCorrectWords: [Number],
    matrixColumns: [String],
    matrixRows: [{
      rowLabel: String,
      rowText: String,
      correctColumn: Number,
      correctColumns: [Number],
    }],
    // For bowtie questions
    visibleSectionIds: [String],
    // Per-question section version selector: [{ sectionId, versionIndex }]
    // versionIndex 0 = original, 1 = 1st update, 2 = 2nd update, etc.
    visibleSectionVersions: [{
      sectionId: String,
      versionIndex: { type: Number, default: 0 }
    }],
    bowtieCondition: [String],
    bowtieActions: [String],
    bowtieParameters: [String],
    hotspotImageUrl: String,
    hotspotTargets: [{
      id: String,
      label: String,
      x: Number,
      y: Number,
      radius: Number
    }],
    clozeTemplate: String,
    clozeBlanks: [{
      key: String,
      options: [String],
      optionsText: String,
      correctAnswer: String
    }],
    // For trend questions
    trendData: [{
      time: String,
      value: String
    }]
  }],
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  linkedQuestionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Question' },
  createdAt: { type: Date, default: Date.now },
  isActive: { type: Boolean, default: true }
});

module.exports = mongoose.model('CaseStudy', caseStudySchema);
