import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useLocation, useNavigate, useBlocker } from 'react-router-dom';
import axios from 'axios';
import { NCLEX_CLIENT_NEEDS_CATEGORIES, SUBJECT_CATEGORIES } from '../../constants/ClientNeeds';
import { MASTER_SUBJECTS, getTopicsForSubject, deriveCategoryFromMasterSubject } from '../../constants/subjectTopics';
import { resolveMediaCandidates, withCacheBust } from '../../utils/imageUpload';
import MarkdownToolbar from '../../utils/MarkdownToolbar';
import RationaleContent from '../../utils/RationaleContent';

const QUESTION_TYPES = [
  { value: 'multiple-choice', label: 'Multiple Choice', icon: 'fas fa-list-ul' },
  { value: 'sata', label: 'SATA (Select All That Apply)', icon: 'fas fa-check-square' },
  { value: 'fill-blank', label: 'Fill in the Blank', icon: 'fas fa-pen' },
  { value: 'highlight', label: 'Highlight Text', icon: 'fas fa-highlighter' },
  { value: 'drag-drop', label: 'Drag & Drop (Ordered Response)', icon: 'fas fa-arrows-alt' },
  { value: 'matrix', label: 'Matrix', icon: 'fas fa-table' },
  { value: 'hotspot', label: 'Hotspot', icon: 'fas fa-map-marker-alt' },
  { value: 'cloze-dropdown', label: 'Cloze Dropdown', icon: 'fas fa-caret-square-down' },
];

const UploadQuestion = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const editingQuestion = location.state?.question;

  const [type, setType] = useState('multiple-choice');
  // programType — bold toggle under the type selector. Defaults to NCLEX-RN
  // because all legacy questions are RN. The toggle is BIG and color-coded
  // so even a quick glance shows which program is selected.
  const [programType, setProgramType] = useState('NCLEX-RN');
  const [clientNeed, setClientNeed] = useState('');
  const [category, setCategory] = useState('');
  // Master taxonomy (owner's 25-subject Subject & Topic Master List).
  // Topic list depends on the chosen master subject; the legacy `category`
  // (13-subject system, student-facing) auto-derives from the master subject.
  const [masterSubject, setMasterSubject] = useState('');
  const [topic, setTopic] = useState('');
  const [isNextGen, setIsNextGen] = useState(false);
  const [questionText, setQuestionText] = useState('');
  const [questionImageUrl, setQuestionImageUrl] = useState('');
  const [options, setOptions] = useState(['', '', '', '']);
  const [optionImages, setOptionImages] = useState(['', '', '', '']);
  const [optionUrlInputs, setOptionUrlInputs] = useState({});
  const [correctAnswer, setCorrectAnswer] = useState('');
  const [rationale, setRationale] = useState('');
  const [rationaleImageUrl, setRationaleImageUrl] = useState('');
  const [rationaleEditing, setRationaleEditing] = useState(false);
  const [exhibitUrl, setExhibitUrl] = useState('');
  const [difficulty, setDifficulty] = useState('medium');
  const [, setHighlightStart] = useState(0);
  const [, setHighlightEnd] = useState(0);
  // New highlight click-to-select states
  const [highlightSelectableWords, setHighlightSelectableWords] = useState([]); // array of word indices that are clickable
  const [highlightCorrectWords, setHighlightCorrectWords] = useState([]); // array of word indices that are correct
  const [dragDropItems, setDragDropItems] = useState(['', '', '', '']);
  const [matrixColumns, setMatrixColumns] = useState(['Column 1', 'Column 2', 'Column 3']);
  const [matrixRows, setMatrixRows] = useState([
    { rowLabel: '', rowText: '', correctColumns: [0] },
    { rowLabel: '', rowText: '', correctColumns: [0] },
    { rowLabel: '', rowText: '', correctColumns: [0] },
  ]);
  const [hotspotImageUrl, setHotspotImageUrl] = useState('');
  const [hotspotTargets, setHotspotTargets] = useState([
    { id: 'A', label: 'Target A', x: 50, y: 50, radius: 6 }
  ]);
  const [clozeTemplate, setClozeTemplate] = useState('');
  const [clozeBlanks, setClozeBlanks] = useState([
    { key: 'blank1', optionsText: '', correctAnswer: '' }
  ]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [bulkFile, setBulkFile] = useState(null);
  const [bulkLoading, setBulkLoading] = useState(false);
  const [bulkStatus, setBulkStatus] = useState('');
  const [assetUploading, setAssetUploading] = useState('');

  // URL Import states
  const [importUrl, setImportUrl] = useState('');
  const [importLoading, setImportLoading] = useState(false);
  const [importStatus, setImportStatus] = useState('');
  const [importResults, setImportResults] = useState(null);

  // Duplicate detection states
  const [duplicateWarning, setDuplicateWarning] = useState('');
  const [duplicateMatches, setDuplicateMatches] = useState([]);
  const [duplicateChecking, setDuplicateChecking] = useState(false);

  useEffect(() => {
    if (!editingQuestion) return;

    setType(editingQuestion.type || 'multiple-choice');
    setProgramType(editingQuestion.programType || 'NCLEX-RN');
    setClientNeed(editingQuestion.clientNeed || '');
    setCategory(editingQuestion.category || '');
    setMasterSubject(editingQuestion.masterSubject || '');
    setTopic(editingQuestion.topic || '');
    setIsNextGen(editingQuestion.isNextGen || false);
    setQuestionText(editingQuestion.questionText || '');
    setQuestionImageUrl(editingQuestion.questionImageUrl || '');
    setOptions(editingQuestion.options || ['', '', '', '']);
    setOptionImages(editingQuestion.optionImages || ['', '', '', '']);
    setCorrectAnswer(editingQuestion.correctAnswer || '');
    setRationale(editingQuestion.rationale || '');
    setRationaleImageUrl(editingQuestion.rationaleImageUrl || '');
    setExhibitUrl(editingQuestion.exhibitUrl || '');
    setDifficulty(editingQuestion.difficulty || 'medium');
    setHighlightStart(editingQuestion.highlightStart || 0);
    setHighlightEnd(editingQuestion.highlightEnd || 0);
    setDragDropItems(editingQuestion.type === 'drag-drop' ? (editingQuestion.options || ['', '', '', '']) : ['', '', '', '']);
    setMatrixColumns(editingQuestion.matrixColumns || ['Column 1', 'Column 2', 'Column 3']);
    setMatrixRows(
      editingQuestion.matrixRows || [
        { rowLabel: '', rowText: '', correctColumns: [0] },
        { rowLabel: '', rowText: '', correctColumns: [0] },
        { rowLabel: '', rowText: '', correctColumns: [0] },
      ],
    );
    setHotspotImageUrl(editingQuestion.hotspotImageUrl || '');
    setHotspotTargets(
      Array.isArray(editingQuestion.hotspotTargets) && editingQuestion.hotspotTargets.length
        ? editingQuestion.hotspotTargets.map((t, idx) => ({
            id: String(t.id || `target${idx + 1}`),
            label: String(t.label || `Target ${idx + 1}`),
            x: Number(t.x ?? 50),
            y: Number(t.y ?? 50),
            radius: Number(t.radius ?? 6),
          }))
        : [{ id: 'A', label: 'Target A', x: 50, y: 50, radius: 6 }]
    );
    setClozeTemplate(editingQuestion.clozeTemplate || editingQuestion.questionText || '');
    setClozeBlanks(
      Array.isArray(editingQuestion.clozeBlanks) && editingQuestion.clozeBlanks.length
        ? editingQuestion.clozeBlanks.map((b, idx) => ({
            key: String(b.key || `blank${idx + 1}`),
            optionsText: Array.isArray(b.options) ? b.options.join('; ') : '',
            correctAnswer: String(b.correctAnswer || ''),
          }))
        : [{ key: 'blank1', optionsText: '', correctAnswer: '' }]
    );
    // Load highlight clickable words data
    setHighlightSelectableWords(Array.isArray(editingQuestion.highlightSelectableWords) ? editingQuestion.highlightSelectableWords : []);
    setHighlightCorrectWords(Array.isArray(editingQuestion.highlightCorrectWords) ? editingQuestion.highlightCorrectWords : []);

    // Consume the router state now that the form is populated. Without this,
    // location.state keeps carrying the question — so if the admin edits a
    // draft, leaves, and later opens "Upload Question" from the sidebar, the
    // stale question would silently reopen in edit mode.
    // (Same-pathname replace, so the unsaved-changes blocker stays quiet.)
    navigate(location.pathname + location.search, { replace: true, state: null });
  }, [editingQuestion]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (type === 'cloze-dropdown') return;
    if (typeof correctAnswer === 'string' || Array.isArray(correctAnswer)) return;
    setCorrectAnswer('');
  }, [type, correctAnswer]);

  const availableQuestionTypes = QUESTION_TYPES;

  // Master subject → reset dependent topic + auto-derive legacy category
  // (owner can still override category manually afterwards)
  const handleMasterSubjectChange = (value) => {
    setMasterSubject(value);
    setTopic('');
    if (value) {
      const derived = deriveCategoryFromMasterSubject(value);
      if (derived) setCategory(derived);
    }
  };

  // ── Unsaved changes detection & localStorage backup ──
  const DRAFT_KEY = 'nclex_upload_draft_backup';
  const hasSavedRef = useRef(false);
  const rationaleRef = useRef(null);

  const getCurrentFormData = useCallback(() => ({
    type, programType, clientNeed, category, isNextGen,
    masterSubject, topic,
    questionText, questionImageUrl, options, optionImages, correctAnswer,
    rationale, rationaleImageUrl, difficulty, highlightSelectableWords,
    highlightCorrectWords, dragDropItems, matrixColumns, matrixRows,
    hotspotImageUrl, hotspotTargets, clozeTemplate, clozeBlanks,
  }), [type, programType, clientNeed, category, isNextGen,
    masterSubject, topic,
    questionText, questionImageUrl, options, optionImages, correctAnswer,
    rationale, rationaleImageUrl, difficulty, highlightSelectableWords,
    highlightCorrectWords, dragDropItems, matrixColumns, matrixRows,
    hotspotImageUrl, hotspotTargets, clozeTemplate, clozeBlanks]);

  const isEmptyForm = useCallback(() => {
    const d = getCurrentFormData();
    return !d.questionText?.trim() && !d.questionImageUrl?.trim() &&
      d.options.every(o => !o?.trim()) && d.optionImages.every(o => !o?.trim()) &&
      !d.rationale?.trim() && !d.rationaleImageUrl?.trim();
  }, [getCurrentFormData]);

  // Check if form has been modified from initial state
  const hasUnsavedChanges = useCallback(() => {
    if (hasSavedRef.current) return false;
    if (editingQuestion) return !isEmptyForm();
    return !isEmptyForm();
  }, [editingQuestion, isEmptyForm]);

  // Auto-save to localStorage every 5 seconds if there's unsaved data
  useEffect(() => {
    if (editingQuestion || isEmptyForm()) return;
    const interval = setInterval(() => {
      if (!isEmptyForm()) {
        try {
          const data = getCurrentFormData();
          localStorage.setItem(DRAFT_KEY, JSON.stringify({
            ...data,
            _savedAt: Date.now(),
          }));
        } catch (e) { /* quota exceeded, ignore */ }
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [editingQuestion, isEmptyForm, getCurrentFormData]);

  // On mount, check for recovered draft
  const [showRecoveryBanner, setShowRecoveryBanner] = useState(false);
  const [recoveredDraft, setRecoveredDraft] = useState(null);

  useEffect(() => {
    if (editingQuestion) return;
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const draft = JSON.parse(raw);
      // Only recover if saved within the last 24 hours
      if (draft._savedAt && Date.now() - draft._savedAt < 24 * 60 * 60 * 1000) {
        const hasContent = draft.questionText?.trim() || draft.options?.some(o => o?.trim()) ||
          draft.optionImages?.some(o => o?.trim()) || draft.rationale?.trim();
        if (hasContent) {
          setRecoveredDraft(draft);
          setShowRecoveryBanner(true);
        }
      } else {
        localStorage.removeItem(DRAFT_KEY);
      }
    } catch (e) { /* ignore */ }
  }, [editingQuestion]);

  const recoverDraft = () => {
    if (!recoveredDraft) return;
    const d = recoveredDraft;
    setType(d.type || 'multiple-choice');
    setProgramType(d.programType || 'NCLEX-RN');
    setClientNeed(d.clientNeed || '');
    setCategory(d.category || '');
    setMasterSubject(d.masterSubject || '');
    setTopic(d.topic || '');
    setIsNextGen(d.isNextGen || false);
    setQuestionText(d.questionText || '');
    setQuestionImageUrl(d.questionImageUrl || '');
    setOptions(d.options || ['', '', '', '']);
    setOptionImages(d.optionImages || ['', '', '', '']);
    setCorrectAnswer(d.correctAnswer || '');
    setRationale(d.rationale || '');
    setRationaleImageUrl(d.rationaleImageUrl || '');
    setDifficulty(d.difficulty || 'medium');
    setHighlightSelectableWords(d.highlightSelectableWords || []);
    setHighlightCorrectWords(d.highlightCorrectWords || []);
    setDragDropItems(d.dragDropItems || ['', '', '', '']);
    setMatrixColumns(d.matrixColumns || ['Column 1', 'Column 2', 'Column 3']);
    setMatrixRows(d.matrixRows || [{ rowLabel: '', rowText: '', correctColumns: [0] }, { rowLabel: '', rowText: '', correctColumns: [0] }, { rowLabel: '', rowText: '', correctColumns: [0] }]);
    setHotspotImageUrl(d.hotspotImageUrl || '');
    setHotspotTargets(d.hotspotTargets || [{ id: 'A', label: 'Target A', x: 50, y: 50, radius: 6 }]);
    setClozeTemplate(d.clozeTemplate || '');
    setClozeBlanks(d.clozeBlanks || [{ key: 'blank1', optionsText: '', correctAnswer: '' }]);
    setShowRecoveryBanner(false);
    setRecoveredDraft(null);
    localStorage.removeItem(DRAFT_KEY);
  };

  const discardDraft = () => {
    localStorage.removeItem(DRAFT_KEY);
    setShowRecoveryBanner(false);
    setRecoveredDraft(null);
  };

  // Warn on browser back/forward/refresh with unsaved changes
  useEffect(() => {
    const handler = (e) => {
      if (hasUnsavedChanges()) {
        e.preventDefault();
        e.returnValue = 'You have unsaved changes. Are you sure you want to leave? Your progress has been auto-saved.';
        return e.returnValue;
      }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [hasUnsavedChanges]);

  // Block react-router navigation (back button etc) with unsaved changes
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      hasUnsavedChanges() && currentLocation.pathname !== nextLocation.pathname
  );

  // Clear draft after successful save
  const markSaved = () => {
    hasSavedRef.current = true;
    localStorage.removeItem(DRAFT_KEY);
  };

  const handleOptionChange = (index, value) => {
    setOptions((prev) => prev.map((opt, i) => (i === index ? value : opt)));
  };

  const handleDragDropChange = (index, value) => {
    setDragDropItems((prev) => prev.map((item, i) => (i === index ? value : item)));
  };

  const addOption = () => {
    setOptions((prev) => [...prev, '']);
    setOptionImages((prev) => [...prev, '']);
  };

  // Use shared utility functions from imageUpload.js
  const firstMediaUrl = (rawUrl) => resolveMediaCandidates(rawUrl)[0] || '';

  const handlePreviewImageFallback = (event) => {
    const target = event.currentTarget;
    const raw = target.getAttribute('data-raw-src') || '';
    const index = Number(target.getAttribute('data-fallback-index') || '0');
    const candidates = resolveMediaCandidates(raw);
    if (index + 1 >= candidates.length) return;
    target.setAttribute('data-fallback-index', String(index + 1));
    target.src = candidates[index + 1];
  };

  const uploadAsset = async (file, targetField) => {
    if (!file) return;
    try {
      setAssetUploading(targetField);
      const token = sessionStorage.getItem('adminToken');
      const formData = new FormData();
      formData.append('file', file);
      const res = await axios.post('/api/admin/content/upload', formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
      });
      const uploadedUrl = String(res?.data?.fileUrl || '').trim();
      if (!uploadedUrl) {
        setError('Upload succeeded but no file URL was returned');
        return;
      }
      const freshUrl = withCacheBust(uploadedUrl);
      if (targetField === 'hotspot') {
        setHotspotImageUrl(freshUrl);
      } else if (targetField === 'rationale') {
        setRationaleImageUrl(freshUrl);
      } else if (targetField === 'question') {
        setQuestionImageUrl(freshUrl);
      } else if (targetField === 'exhibit') {
        setExhibitUrl(freshUrl);
      } else if (targetField.startsWith('option-')) {
        const idx = parseInt(targetField.replace('option-', ''), 10);
        setOptionImages(prev => {
          const updated = [...prev];
          while (updated.length <= idx) updated.push('');
          updated[idx] = freshUrl;
          return updated;
        });
      }
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to upload image');
    } finally {
      setAssetUploading('');
    }
  };

  const removeOption = (index) => {
    if (options.length > 2) {
      setOptions((prev) => prev.filter((_, i) => i !== index));
      setOptionImages((prev) => prev.filter((_, i) => i !== index));
    }
  };

  const resetForm = () => {
    setType('multiple-choice');
    setClientNeed('');
    setIsNextGen(false);
    setQuestionText('');
    setQuestionImageUrl('');
    setOptions(['', '', '', '']);
    setOptionImages(['', '', '', '']);
    setCorrectAnswer('');
    setRationale('');
    setRationaleImageUrl('');
    setExhibitUrl('');
    setDifficulty('medium');
    setHighlightStart(0);
    setHighlightEnd(0);
    setHighlightSelectableWords([]);
    setHighlightCorrectWords([]);
    setDragDropItems(['', '', '', '']);
    setMatrixColumns(['Column 1', 'Column 2', 'Column 3']);
    setMatrixRows([
      { rowLabel: '', rowText: '', correctColumns: [0] },
      { rowLabel: '', rowText: '', correctColumns: [0] },
      { rowLabel: '', rowText: '', correctColumns: [0] },
    ]);
    setHotspotImageUrl('');
    setHotspotTargets([{ id: 'A', label: 'Target A', x: 50, y: 50, radius: 6 }]);
    setClozeTemplate('');
    setClozeBlanks([{ key: 'blank1', optionsText: '', correctAnswer: '' }]);
    setError('');
  };

  const updateHotspotTarget = (index, field, value) => {
    setHotspotTargets((prev) =>
      prev.map((target, i) =>
        i === index
          ? {
              ...target,
              [field]: ['x', 'y', 'radius'].includes(field) ? Number(value) : value
            }
          : target
      )
    );
  };

  const addHotspotTarget = () => {
    setHotspotTargets((prev) => [
      ...prev,
      {
        id: `target${prev.length + 1}`,
        label: `Target ${prev.length + 1}`,
        x: 50,
        y: 50,
        radius: 6
      }
    ]);
  };

  const removeHotspotTarget = (index) => {
    if (hotspotTargets.length <= 1) return;
    setHotspotTargets((prev) => prev.filter((_, i) => i !== index));
  };

  const updateClozeBlank = (index, field, value) => {
    setClozeBlanks((prev) =>
      prev.map((blank, i) => (i === index ? { ...blank, [field]: value } : blank))
    );
  };

  const addClozeBlank = () => {
    setClozeBlanks((prev) => [
      ...prev,
      { key: `blank${prev.length + 1}`, optionsText: '', correctAnswer: '' }
    ]);
  };

  const removeClozeBlank = (index) => {
    if (clozeBlanks.length <= 1) return;
    setClozeBlanks((prev) => prev.filter((_, i) => i !== index));
  };

  const handleBulkImport = async () => {
    if (!bulkFile) {
      setBulkStatus('Please select a file');
      return;
    }

    const formData = new FormData();
    formData.append('file', bulkFile);
    setBulkLoading(true);
    setBulkStatus('Uploading...');

    try {
      const token = sessionStorage.getItem('adminToken');
      const response = await axios.post('/api/admin/questions/bulk-import', formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
      });
      const inserted = Number(response.data?.inserted || 0);
      const updated = Number(response.data?.updated || 0);
      setBulkStatus(`Imported ${response.data.imported} questions (${inserted} new, ${updated} updated). ${response.data.errors} errors.`);
      setBulkFile(null);
    } catch (err) {
      setBulkStatus(`Import failed: ${err.response?.data?.message || err.message}`);
    } finally {
      setBulkLoading(false);
    }
  };

  // ── URL Import Handler ──
  const handleUrlImport = async () => {
    if (!importUrl || !importUrl.trim()) {
      setImportStatus('Please enter a URL');
      return;
    }

    // Basic URL validation
    try {
      new URL(importUrl.trim());
    } catch {
      setImportStatus('Please enter a valid URL (e.g., https://...)');
      return;
    }

    setImportLoading(true);
    setImportStatus('Fetching content from URL...');
    setImportResults(null);

    try {
      const token = sessionStorage.getItem('adminToken');
      const response = await axios.post('/api/admin/questions/import-url', { url: importUrl.trim() }, {
        headers: { Authorization: `Bearer ${token}` },
      });
      
      setImportResults(response.data);
      const saved = response.data.savedCount || 0;
      const found = response.data.questions?.length || 0;
      setImportStatus(`Found ${found} questions, saved ${saved} as drafts. ${response.data.message || ''}`);
      setImportUrl('');
    } catch (err) {
      setImportStatus(`Import failed: ${err.response?.data?.message || err.message}`);
    } finally {
      setImportLoading(false);
    }
  };

  // ── Duplicate Check Handler ──
  const handleDuplicateCheck = async () => {
    if (!questionText || questionText.trim().length < 10) {
      setDuplicateWarning('');
      setDuplicateMatches([]);
      return;
    }

    setDuplicateChecking(true);
    try {
      const token = sessionStorage.getItem('adminToken');
      const excludeId = editingQuestion?._id || null;
      const response = await axios.post('/api/admin/questions/check-duplicate', 
        { questionText: questionText.trim(), excludeId },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.isDuplicate) {
        setDuplicateWarning(response.data.message);
        setDuplicateMatches(response.data.matches || []);
      } else {
        setDuplicateWarning('');
        setDuplicateMatches([]);
      }
    } catch (err) {
      console.error('Duplicate check failed:', err);
    } finally {
      setDuplicateChecking(false);
    }
  };

  // Debounced duplicate check on question text change
  useEffect(() => {
    if (editingQuestion) return; // Don't check while editing
    if (!questionText || questionText.trim().length < 20) {
      setDuplicateWarning('');
      setDuplicateMatches([]);
      return;
    }

    const timer = setTimeout(() => {
      handleDuplicateCheck();
    }, 1500); // Check after 1.5s of typing

    return () => clearTimeout(timer);
  }, [questionText]); // eslint-disable-line react-hooks/exhaustive-deps

  const buildMatrixQuestionData = (questionData) => {
    if (matrixColumns.length < 2) {
      setError('Please add at least 2 matrix columns');
      return null;
    }

    const cleanedColumns = matrixColumns.map((c) => c.trim()).filter(Boolean);
    if (cleanedColumns.length < 2) {
      setError('Please provide at least 2 matrix column names');
      return null;
    }

    // Clean rows: use rowLabel as fallback for rowText, strip completely empty rows
    const cleanedRows = matrixRows
      .map((row) => ({
        rowLabel: (row.rowLabel || '').trim(),
        rowText: (row.rowText || '').trim() || (row.rowLabel || '').trim(),
        correctColumns: Array.isArray(row.correctColumns) ? row.correctColumns : (row.correctColumn !== undefined ? [Number(row.correctColumn)] : []),
      }))
      .filter((r) => r.rowText); // only keep rows that have text

    if (cleanedRows.length < 1) {
      setError('Please add at least one matrix row with text');
      return null;
    }

    for (let i = 0; i < cleanedRows.length; i += 1) {
      const cols = cleanedRows[i].correctColumns;
      if (!Array.isArray(cols) || cols.length === 0) {
        setError(`Matrix row ${i + 1} must have at least one correct column selected`);
        return null;
      }
      for (const c of cols) {
        if (Number.isNaN(c) || c < 0 || c >= cleanedColumns.length) {
          setError(`Matrix row ${i + 1} has an invalid correct column index`);
          return null;
        }
      }
    }

    questionData.matrixColumns = cleanedColumns;
    questionData.matrixRows = cleanedRows;
    questionData.correctAnswer = cleanedRows.map((r) => r.correctColumns);
    questionData.options = [];
    return questionData;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const questionData = {
      type,
      programType,
      clientNeed,
      category,
      masterSubject,
      topic,
      isNextGen,
      questionText,
      questionImageUrl,
      rationale,
      rationaleImageUrl,
      exhibitUrl,
      difficulty,
      optionImages,
    };

    if (type === 'multiple-choice' || type === 'sata') {
      // Keep options that have text OR an image (or both)
      const keptIndices = options
        .map((opt, idx) => ((opt || '').trim() !== '' || (optionImages[idx] || '').trim() !== '') ? idx : -1)
        .filter(i => i >= 0);

      if (keptIndices.length < 2) {
        setError('Please provide at least 2 options (text, image, or both)');
        setLoading(false);
        return;
      }

      questionData.options = keptIndices.map(i => (options[i] || '').trim());
      questionData.optionImages = keptIndices.map(i => (optionImages[i] || '').trim());

      if (type === 'multiple-choice') {
        if (!correctAnswer) {
          setError('Please select the correct answer');
          setLoading(false);
          return;
        }
        questionData.correctAnswer = correctAnswer;
      } else {
        const selected = Array.from(document.querySelectorAll('input[name="sata-option"]:checked')).map((cb) => cb.value);
        if (selected.length === 0) {
          setError('Please select at least one correct answer');
          setLoading(false);
          return;
        }
        questionData.correctAnswer = selected;
      }
    } else if (type === 'fill-blank') {
      questionData.correctAnswer = correctAnswer;
    } else if (type === 'highlight') {
      // New click-to-select highlight
      if (highlightSelectableWords.length === 0) {
        setError('Please select at least one clickable word');
        setLoading(false);
        return;
      }
      if (highlightCorrectWords.length === 0) {
        setError('Please select at least one correct word');
        setLoading(false);
        return;
      }
      questionData.highlightSelectableWords = highlightSelectableWords;
      questionData.highlightCorrectWords = highlightCorrectWords;
      // Store the correct word text as correctAnswer for backward compatibility
      const words = questionText.split(/\s+/).filter(w => w.trim());
      questionData.correctAnswer = highlightCorrectWords.map(idx => words[idx]).join('|');
    } else if (type === 'drag-drop') {
      const items = dragDropItems.filter((item) => item.trim() !== '');
      if (items.length < 2) {
        setError('Please enter at least 2 items');
        setLoading(false);
        return;
      }
      questionData.options = items;
      questionData.correctAnswer = items.join('|');
    } else if (type === 'matrix') {
      const matrixData = buildMatrixQuestionData(questionData);
      if (!matrixData) {
        setLoading(false);
        return;
      }
    } else if (type === 'hotspot') {
      if (!questionData.questionText || !questionData.questionText.trim()) {
        questionData.questionText = 'Tap the correct spot on the image.';
      }
      if (!hotspotImageUrl.trim()) {
        setError('Please provide a hotspot image URL');
        setLoading(false);
        return;
      }

      const cleanedTargets = hotspotTargets
        .map((target, idx) => ({
          id: String(target.id || `target${idx + 1}`).trim(),
          label: String(target.label || '').trim(),
          x: Number(target.x),
          y: Number(target.y),
          radius: Number(target.radius || 6),
        }))
        .filter((target) => target.id && !Number.isNaN(target.x) && !Number.isNaN(target.y));

      if (!cleanedTargets.length) {
        setError('Please add at least one valid hotspot target');
        setLoading(false);
        return;
      }

      const normalizedCorrect = String(correctAnswer || '').trim();
      if (!normalizedCorrect) {
        setError('Please choose the correct hotspot target');
        setLoading(false);
        return;
      }

      if (!cleanedTargets.some((target) => target.id === normalizedCorrect)) {
        setError('Correct hotspot target must match one target id');
        setLoading(false);
        return;
      }

      questionData.hotspotImageUrl = hotspotImageUrl.trim();
      questionData.hotspotTargets = cleanedTargets.map((target) => ({
        ...target,
        x: Math.max(0, Math.min(100, target.x)),
        y: Math.max(0, Math.min(100, target.y)),
        radius: Math.max(1, Math.min(20, Number.isFinite(target.radius) ? target.radius : 6)),
      }));
      questionData.correctAnswer = normalizedCorrect;
      questionData.options = [];
    } else if (type === 'cloze-dropdown') {
      const template = String(clozeTemplate || questionText || '').trim();
      if (!template) {
        setError('Please provide a cloze template');
        setLoading(false);
        return;
      }

      const parsedBlanks = clozeBlanks
        .map((blank, idx) => ({
          key: String(blank.key || `blank${idx + 1}`).trim(),
          options: String(blank.optionsText || '')
            .split(';')
            .map((opt) => opt.trim())
            .filter(Boolean),
          correctAnswer: String(blank.correctAnswer || '').trim(),
        }))
        .filter((blank) => blank.key && blank.correctAnswer);

      if (!parsedBlanks.length) {
        setError('Please define at least one blank with a correct answer');
        setLoading(false);
        return;
      }

      for (const blank of parsedBlanks) {
        if (blank.options.length && !blank.options.includes(blank.correctAnswer)) {
          setError(`Correct answer for ${blank.key} must be one of its options`);
          setLoading(false);
          return;
        }
      }

      const missingTokens = parsedBlanks.filter((blank) => !template.includes(`{{${blank.key}}}`));
      if (missingTokens.length > 0) {
        setError(`Template is missing placeholder(s): ${missingTokens.map((b) => `{{${b.key}}}`).join(', ')}`);
        setLoading(false);
        return;
      }

      const correctMap = {};
      parsedBlanks.forEach((blank) => {
        correctMap[blank.key] = blank.correctAnswer;
      });

      questionData.questionText = template;
      questionData.clozeTemplate = template;
      questionData.clozeBlanks = parsedBlanks;
      questionData.correctAnswer = correctMap;
      questionData.options = [];
    }

    try {
      const token = sessionStorage.getItem('adminToken');
      if (editingQuestion) {
        await axios.put(`/api/admin/questions/${editingQuestion._id}`, questionData, {
          headers: { Authorization: `Bearer ${token}` },
        });
        alert('Question updated successfully!');
      } else {
        await axios.post('/api/admin/questions', questionData, {
          headers: { Authorization: `Bearer ${token}` },
        });
        alert('Question created successfully!');
      }
      markSaved();
      navigate('/portals/dashboard?section=questions');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save question');
    } finally {
      setLoading(false);
    }
  };

  // Save as Draft - minimal validation, saves current state
  const handleSaveDraft = async () => {
    setLoading(true);
    setError('');

    const questionData = {
      type,
      programType,
      clientNeed,
      category,
      masterSubject,
      topic,
      isNextGen,
      questionText,
      questionImageUrl,
      rationale,
      rationaleImageUrl,
      exhibitUrl,
      difficulty,
      options: options.filter((opt) => opt.trim() !== ''),
      optionImages,
      correctAnswer: correctAnswer || '',
      highlightSelectableWords,
      highlightCorrectWords,
      dragDropItems: dragDropItems.filter((item) => item.trim() !== ''),
      matrixColumns,
      matrixRows,
      hotspotImageUrl,
      hotspotTargets,
      clozeTemplate,
      clozeBlanks,
      isDraft: true, // Mark as draft
    };

    try {
      const token = sessionStorage.getItem('adminToken');
      if (editingQuestion) {
        await axios.put(`/api/admin/questions/${editingQuestion._id}`, questionData, {
          headers: { Authorization: `Bearer ${token}` },
        });
        alert('Draft updated successfully!');
      } else {
        await axios.post('/api/admin/questions', questionData, {
          headers: { Authorization: `Bearer ${token}` },
        });
        alert('Draft saved successfully!');
      }
      markSaved();
      navigate('/portals/dashboard?section=questions');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save draft');
    } finally {
      setLoading(false);
    }
  };

  const dragPreviewItems = dragDropItems.filter((item) => item.trim() !== '');

  return (
    <div className="upload-question">
      {/* Recovery banner - shows when a draft was auto-saved */}
      {showRecoveryBanner && (
        <div style={{
          padding: '16px 20px',
          background: '#fef3c7',
          border: '1px solid #f59e0b',
          borderRadius: '10px',
          marginBottom: '16px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          flexWrap: 'wrap',
        }}>
          <i className="fas fa-undo" style={{ color: '#d97706', fontSize: '1.2rem' }}></i>
          <div style={{ flex: 1, minWidth: '200px' }}>
            <strong style={{ color: '#92400e' }}>We found an unsaved question!</strong>
            <p style={{ margin: '4px 0 0', color: '#92400e', fontSize: '0.9rem' }}>
              It looks like you were working on a question recently. Would you like to recover it?
            </p>
          </div>
          <button type="button" onClick={recoverDraft} style={{
            background: '#d97706', color: '#fff', border: 'none', borderRadius: '8px',
            padding: '8px 16px', cursor: 'pointer', fontWeight: 600, fontSize: '0.9rem',
          }}>
            <i className="fas fa-magic me-1"></i> Recover
          </button>
          <button type="button" onClick={discardDraft} style={{
            background: '#fff', color: '#92400e', border: '1px solid #fbbf24', borderRadius: '8px',
            padding: '8px 16px', cursor: 'pointer', fontSize: '0.9rem',
          }}>
            Discard
          </button>
        </div>
      )}

      {/* Navigation blocker modal - shows when back button pressed with unsaved changes */}
      {blocker.state === 'blocked' && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center',
          justifyContent: 'center', zIndex: 9999,
        }}
          onClick={(e) => { if (e.target === e.currentTarget) blocker.reset?.(); }}
        >
          <div style={{
            background: '#fff', borderRadius: '16px', padding: '32px',
            maxWidth: '440px', width: '90%', boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <div style={{
                width: '48px', height: '48px', borderRadius: '50%', background: '#fef3c7',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <i className="fas fa-exclamation-triangle" style={{ color: '#d97706', fontSize: '1.3rem' }}></i>
              </div>
              <h3 style={{ margin: 0, fontSize: '1.15rem', color: '#1e293b' }}>Unsaved Changes</h3>
            </div>
            <p style={{ color: '#475569', lineHeight: 1.6, marginBottom: '8px' }}>
              You have unsaved changes on this form. Your progress has been <strong>auto-saved</strong>, so you can recover it later.
            </p>
            <p style={{ color: '#64748b', fontSize: '0.9rem', marginBottom: '24px' }}>
              Are you sure you want to leave this page?
            </p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button
                onClick={() => blocker.reset?.()}
                style={{
                  background: '#f1f5f9', color: '#334155', border: '1px solid #cbd5e1',
                  borderRadius: '8px', padding: '10px 20px', cursor: 'pointer', fontWeight: 600,
                }}
              >
                Stay & Continue
              </button>
              <button
                onClick={() => blocker.proceed?.()}
                style={{
                  background: '#ef4444', color: '#fff', border: 'none',
                  borderRadius: '8px', padding: '10px 20px', cursor: 'pointer', fontWeight: 600,
                }}
              >
                Leave Anyway
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="upload-question-header">
        <h2>{editingQuestion ? 'Edit NCLEX Question' : 'Upload NCLEX Questions'}</h2>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      {/* Duplicate Warning */}
      {duplicateWarning && (
        <div style={{
          padding: '14px 18px',
          background: '#fef2f2',
          border: '1px solid #fca5a5',
          borderRadius: '10px',
          marginBottom: '16px',
          display: 'flex',
          alignItems: 'start',
          gap: '10px',
        }}>
          <i className="fas fa-exclamation-triangle" style={{ color: '#dc2626', marginTop: '3px' }}></i>
          <div style={{ flex: 1 }}>
            <strong style={{ color: '#991b1b' }}>Possible Duplicate Detected!</strong>
            <p style={{ margin: '4px 0 0', color: '#991b1b', fontSize: '0.9rem' }}>{duplicateWarning}</p>
            {duplicateMatches.length > 0 && (
              <div style={{ marginTop: '10px' }}>
                {duplicateMatches.slice(0, 3).map((m, idx) => (
                  <div key={m._id} style={{
                    padding: '8px 10px',
                    background: '#fff',
                    border: '1px solid #fecaca',
                    borderRadius: '6px',
                    marginBottom: idx < 2 ? '6px' : 0,
                    fontSize: '0.85rem',
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ color: '#64748b' }}>{m.questionText?.substring(0, 100)}...</span>
                      <span style={{
                        fontSize: '0.75rem',
                        padding: '2px 6px',
                        borderRadius: '4px',
                        background: m.similarity >= 80 ? '#fecaca' : '#fef3c7',
                        color: m.similarity >= 80 ? '#991b1b' : '#92400e',
                        fontWeight: 600,
                        marginLeft: '8px',
                        whiteSpace: 'nowrap',
                      }}>
                        {m.similarity}% match
                      </span>
                    </div>
                    <div style={{ marginTop: '4px', color: '#94a3b8', fontSize: '0.8rem' }}>
                      {m.clientNeed || m.category} | {m.type} | {m.difficulty}
                    </div>
                  </div>
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={() => { setDuplicateWarning(''); setDuplicateMatches([]); }}
              style={{
                marginTop: '8px',
                background: '#fff',
                color: '#991b1b',
                border: '1px solid #fca5a5',
                borderRadius: '6px',
                padding: '4px 12px',
                cursor: 'pointer',
                fontSize: '0.85rem',
              }}
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="form-card upload-form-card" noValidate>
        <div className="form-group">
          <label className="form-label">Question Type</label>
          <div className="type-selector">
            {availableQuestionTypes.map((item) => (
              <button
                type="button"
                key={item.value}
                className={`type-btn ${type === item.value ? 'active' : ''}`}
                onClick={() => setType(item.value)}
              >
                <i className={item.icon} aria-hidden="true"></i>
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* ─── PROGRAM TYPE (RN/PN) — BOLD TOGGLE ─── */}
        {/* Per user spec: "make them bold enough even a blind man can see it" */}
        {/* Placed DIRECTLY under the question type selector so it can't be missed */}
        <div className="form-group" style={{
          marginTop: '12px',
          padding: '16px',
          background: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)',
          borderRadius: '10px',
          border: '3px solid #1d4ed8',
          boxShadow: '0 4px 12px rgba(29,78,216,0.15)'
        }}>
          <label className="form-label" style={{
            color: '#1e3a8a',
            fontWeight: 800,
            fontSize: '1.05rem',
            letterSpacing: '0.5px',
            display: 'block',
            marginBottom: '10px'
          }}>
            <i className="fas fa-user-graduate me-2"></i>
            PROGRAM TYPE — Select RN or PN (REQUIRED)
          </label>
          <p style={{ color: '#92400e', fontSize: '0.85rem', marginBottom: '12px', fontWeight: 600 }}>
            ⚠️ This determines which students see the question. RN questions only show for RN students, PN questions only for PN students. Choose carefully.
          </p>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setProgramType('NCLEX-RN')}
              style={{
                flex: '1 1 200px',
                padding: '18px 24px',
                fontWeight: 900,
                fontSize: '1.5rem',
                letterSpacing: '1px',
                border: programType === 'NCLEX-RN' ? '4px solid #15803d' : '4px solid #d1d5db',
                borderRadius: '12px',
                cursor: 'pointer',
                background: programType === 'NCLEX-RN' ? '#16a34a' : '#fff',
                color: programType === 'NCLEX-RN' ? '#fff' : '#15803d',
                transition: 'all 0.15s',
                boxShadow: programType === 'NCLEX-RN' ? '0 6px 20px rgba(22,163,74,0.4)' : 'none',
                transform: programType === 'NCLEX-RN' ? 'scale(1.02)' : 'scale(1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '10px'
              }}
            >
              <i className="fas fa-user-nurse"></i>
              NCLEX-RN
            </button>
            <button
              type="button"
              onClick={() => setProgramType('NCLEX-PN')}
              style={{
                flex: '1 1 200px',
                padding: '18px 24px',
                fontWeight: 900,
                fontSize: '1.5rem',
                letterSpacing: '1px',
                border: programType === 'NCLEX-PN' ? '4px solid #6b21a8' : '4px solid #d1d5db',
                borderRadius: '12px',
                cursor: 'pointer',
                background: programType === 'NCLEX-PN' ? '#9333ea' : '#fff',
                color: programType === 'NCLEX-PN' ? '#fff' : '#6b21a8',
                transition: 'all 0.15s',
                boxShadow: programType === 'NCLEX-PN' ? '0 6px 20px rgba(147,51,234,0.4)' : 'none',
                transform: programType === 'NCLEX-PN' ? 'scale(1.02)' : 'scale(1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '10px'
              }}
            >
              <i className="fas fa-user-nurse"></i>
              NCLEX-PN
            </button>
          </div>
          <p style={{
            marginTop: '10px',
            fontSize: '0.85rem',
            color: programType === 'NCLEX-PN' ? '#6b21a8' : '#15803d',
            fontWeight: 700
          }}>
            Currently selected: <strong>{programType}</strong> — this question will only be visible to {programType === 'NCLEX-PN' ? 'PN' : 'RN'} students.
          </p>
        </div>

        {/* NCLEX Client Needs Classification */}
        <div className="form-group" style={{ marginTop: '16px', padding: '16px', background: '#f0f9ff', borderRadius: '8px', border: '1px solid #bae6fd' }}>
          <label className="form-label" style={{ color: '#0369a1', fontWeight: 600 }}>
            <i className="fas fa-clipboard-list me-2"></i>
            NCLEX Client Needs Classification
          </label>
          <p className="text-muted small mb-3">
            Categorize this question by NCLEX Client Needs framework for better test filtering.
          </p>
          <div className="form-group">
            <label className="form-label">Subject Category</label>
            <select
              className="form-control"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">Select Subject</option>
              {SUBJECT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
            <small className="text-muted">Auto-set from Master Subject below — you can override it manually.</small>
          </div>
          <div className="form-group">
            <label className="form-label">Master Subject <span className="text-muted small">(25-subject master list)</span></label>
            <select
              className="form-control"
              value={masterSubject}
              onChange={(e) => handleMasterSubjectChange(e.target.value)}
            >
              <option value="">Select Master Subject (optional)</option>
              {MASTER_SUBJECTS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          {masterSubject && (
            <div className="form-group">
              <label className="form-label">Topic</label>
              <select
                className="form-control"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
              >
                <option value="">Select Topic (optional)</option>
                {getTopicsForSubject(masterSubject).map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
          )}
          <div className="form-group">
            <label className="form-label">Client Need Category</label>
            <select
              className="form-control"
              value={clientNeed}
              onChange={(e) => setClientNeed(e.target.value)}
            >
              <option value="">Select Client Need</option>
              {NCLEX_CLIENT_NEEDS_CATEGORIES.map((cn) => (
                <option key={cn} value={cn}>{cn}</option>
              ))}
            </select>
          </div>
          <div className="form-check mt-3">
            <input
              type="checkbox"
              className="form-check-input"
              id="isNextGen"
              checked={isNextGen}
              onChange={(e) => setIsNextGen(e.target.checked)}
            />
            <label className="form-check-label" htmlFor="isNextGen">
              <strong>Next Generation (NGN) Question</strong>
              <span className="text-muted d-block small">Check if this is a Next Generation NCLEX question type</span>
            </label>
          </div>
        </div>

        {type !== 'cloze-dropdown' && (
        <div className="form-group">
          <label className="form-label">Question Text</label>
          <textarea
            className="form-control"
            rows="4"
            value={questionText}
            onChange={(e) => setQuestionText(e.target.value)}
            placeholder={type === 'hotspot' ? 'Optional text prompt (image can be the question)' : 'Enter the question or clinical scenario...'}
            required={type !== 'hotspot'}
          />
        </div>
        )}

        <div className="form-group">
          <label className="form-label">
            <i className="fas fa-image me-2" style={{ color: '#6366f1' }}></i>
            Question Image (optional)
          </label>
          <small className="text-muted d-block mb-2">
            Attach an image to this question (e.g., ECG strip, chart, diagram, clinical photo). You can paste a URL or upload a file.
          </small>
          <input
            type="text"
            className="form-control mb-2"
            value={questionImageUrl}
            onChange={(e) => setQuestionImageUrl(e.target.value)}
            placeholder="Paste image URL here (or upload file below)"
          />
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <span style={{ color: '#94a3b8', fontSize: '0.85rem' }}>or</span>
          </div>
          <div style={{ position: 'relative' }}>
            <input
              type="file"
              className="form-control"
              accept="image/*"
              onChange={(e) => uploadAsset(e.target.files?.[0], 'question')}
              style={{ display: 'block' }}
            />
          </div>
          {assetUploading === 'question' && (
            <small className="text-muted" style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '6px' }}>
              <i className="fas fa-spinner fa-spin"></i> Uploading image...
            </small>
          )}
          {questionImageUrl && (
            <div style={{ marginTop: '10px', position: 'relative', display: 'inline-block' }}>
              <img
                src={firstMediaUrl(questionImageUrl)}
                data-raw-src={questionImageUrl}
                data-fallback-index="0"
                onError={handlePreviewImageFallback}
                alt="Question visual preview"
                style={{ maxWidth: '400px', width: '100%', borderRadius: '8px', border: '1px solid #cbd5e1' }}
              />
              <button
                type="button"
                onClick={() => setQuestionImageUrl('')}
                style={{
                  position: 'absolute',
                  top: '6px',
                  right: '6px',
                  background: 'rgba(239, 68, 68, 0.9)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '50%',
                  width: '24px',
                  height: '24px',
                  cursor: 'pointer',
                  fontSize: '0.75rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                title="Remove image"
              >
                <i className="fas fa-times"></i>
              </button>
            </div>
          )}
        </div>

        {(type === 'multiple-choice' || type === 'sata') && (
          <div className="form-group">
            <div className="upload-row-header">
              <label className="form-label">Answer Options</label>
              <button type="button" className="btn btn-sm btn-primary" onClick={addOption}>Add Option</button>
            </div>
            <small className="text-muted d-block mb-3">
              Each option can have text, an image, or both. Use the <i className="fas fa-image"></i> button to upload from device, or the <i className="fas fa-link"></i> button to paste an image URL.
            </small>
            <div className="option-list">
              {options.map((opt, idx) => (
                <div key={idx} className="option-row">
                  <div>
                    <div className="option-index" style={{ minWidth: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{String.fromCharCode(65 + idx)}</div>
                    <input
                      type="text"
                      className="form-control option-input"
                      value={opt}
                      onChange={(e) => handleOptionChange(idx, e.target.value)}
                      placeholder={`Option ${String.fromCharCode(65 + idx)} text (optional if image added)`}
                      style={{ flex: 1 }}
                    />
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => {
                        const input = document.getElementById(`option-image-input-${idx}`);
                        if (input) input.click();
                      }}
                      style={{ background: '#f1f5f9', border: '1px solid #cbd5e1', color: '#6366f1', borderRadius: '6px', padding: '6px 10px', cursor: 'pointer' }}
                      title="Upload image from device"
                    >
                      <i className="fas fa-image"></i>
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => setOptionUrlInputs(prev => ({ ...prev, [idx]: !prev[idx] }))}
                      style={{ background: optionUrlInputs[idx] ? '#eef2ff' : '#f1f5f9', border: '1px solid #cbd5e1', color: '#6366f1', borderRadius: '6px', padding: '6px 10px', cursor: 'pointer' }}
                      title="Paste image URL"
                    >
                      <i className="fas fa-link"></i>
                    </button>
                    <input
                      id={`option-image-input-${idx}`}
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={(e) => uploadAsset(e.target.files?.[0], `option-${idx}`)}
                    />
                    {type === 'multiple-choice' && (
                      <label className="option-correct-toggle" style={{ whiteSpace: 'nowrap' }}>
                        <input
                          type="radio"
                          name="correct-option"
                          value={String.fromCharCode(65 + idx)}
                          checked={correctAnswer === String.fromCharCode(65 + idx)}
                          onChange={(e) => setCorrectAnswer(e.target.value)}
                        />
                        <span>Correct</span>
                      </label>
                    )}
                    {type === 'sata' && (
                      <label className="option-correct-toggle" style={{ whiteSpace: 'nowrap' }}>
                        <input type="checkbox" name="sata-option" value={String.fromCharCode(65 + idx)} />
                        <span>Correct</span>
                      </label>
                    )}
                    {options.length > 2 && (
                      <button type="button" className="btn btn-sm btn-danger" onClick={() => removeOption(idx)}>Remove</button>
                    )}
                  </div>
                  {assetUploading === `option-${idx}` && (
                    <small className="text-muted" style={{ display: 'flex', alignItems: 'center', gap: '6px', paddingLeft: '40px' }}>
                      <i className="fas fa-spinner fa-spin"></i> Uploading image...
                    </small>
                  )}
                  {optionUrlInputs[idx] && (
                    <div style={{ paddingLeft: '40px', display: 'flex', gap: '6px', alignItems: 'center', marginTop: '4px' }}>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        placeholder="Paste image URL here..."
                        value={optionImages[idx] || ''}
                        onChange={(e) => {
                          const url = e.target.value.trim();
                          setOptionImages(prev => {
                            const updated = [...prev];
                            while (updated.length <= idx) updated.push('');
                            updated[idx] = url;
                            return updated;
                          });
                        }}
                        style={{ flex: 1, fontSize: '0.82rem' }}
                      />
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary"
                        onClick={() => {
                          setOptionImages(prev => {
                            const updated = [...prev];
                            updated[idx] = '';
                            return updated;
                          });
                        }}
                        title="Clear URL"
                        style={{ padding: '4px 8px' }}
                      >
                        <i className="fas fa-times"></i>
                      </button>
                    </div>
                  )}
                  {optionImages[idx] && (
                    <div style={{ paddingLeft: '40px', position: 'relative', display: 'inline-block' }}>
                      <img
                        src={firstMediaUrl(optionImages[idx])}
                        data-raw-src={optionImages[idx]}
                        data-fallback-index="0"
                        onError={handlePreviewImageFallback}
                        alt={`Option ${String.fromCharCode(65 + idx)} image`}
                        style={{ maxHeight: '120px', maxWidth: '300px', borderRadius: '6px', border: '1px solid #e2e8f0', objectFit: 'contain' }}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setOptionImages(prev => {
                            const updated = [...prev];
                            updated[idx] = '';
                            return updated;
                          });
                        }}
                        style={{
                          position: 'absolute',
                          top: '-6px',
                          right: '-6px',
                          background: '#ef4444',
                          color: '#fff',
                          border: 'none',
                          borderRadius: '50%',
                          width: '20px',
                          height: '20px',
                          cursor: 'pointer',
                          fontSize: '0.65rem',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                        }}
                        title="Remove image"
                      >
                        <i className="fas fa-times"></i>
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {type === 'fill-blank' && (
          <div className="form-group">
            <label className="form-label">Correct Answer</label>
            <input
              type="text"
              className="form-control"
              value={correctAnswer}
              onChange={(e) => setCorrectAnswer(e.target.value)}
              placeholder="Enter the correct answer"
              required
            />
            <small className="text-muted">For multiple acceptable answers, separate with semicolons (;)</small>
          </div>
        )}

        {type === 'highlight' && (
          <>
            <div className="form-group">
              <label className="form-label">Sentence / Question Text</label>
              <textarea
                className="form-control highlight-textarea"
                rows="3"
                value={questionText}
                onChange={(e) => {
                  setQuestionText(e.target.value);
                  // Reset selections when text changes
                  setHighlightSelectableWords([]);
                  setHighlightCorrectWords([]);
                }}
                placeholder="e.g., I am a boy, what am I?"
                required
              />
              <small className="text-muted">Enter the sentence. Words will be split by spaces.</small>
            </div>
            
            {questionText.trim() && (
              <>
                <div className="form-group">
                  <label className="form-label">Step 1: Click words to make them <strong style={{ color: '#3b82f6' }}>SELECTABLE</strong> (blue = selectable)</label>
                  <div 
                    className="highlight-word-picker"
                    style={{ 
                      padding: '16px', 
                      background: '#f8fafc', 
                      borderRadius: '8px', 
                      border: '1px solid #e2e8f0',
                      lineHeight: '2'
                    }}
                  >
                    {questionText.split(/\s+/).filter(w => w.trim()).map((word, idx) => {
                      const isSelectable = highlightSelectableWords.includes(idx);
                      const isCorrect = highlightCorrectWords.includes(idx);
                      return (
                        <span
                          key={idx}
                          onClick={() => {
                            if (isSelectable) {
                              // Remove from selectable
                              setHighlightSelectableWords(prev => prev.filter(i => i !== idx));
                              // Also remove from correct if it was correct
                              setHighlightCorrectWords(prev => prev.filter(i => i !== idx));
                            } else {
                              // Add to selectable
                              setHighlightSelectableWords(prev => [...prev, idx]);
                            }
                          }}
                          style={{
                            display: 'inline-block',
                            padding: '4px 10px',
                            margin: '4px',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            border: isCorrect ? '2px solid #22c55e' : isSelectable ? '2px solid #3b82f6' : '2px solid #e2e8f0',
                            background: isCorrect ? '#dcfce7' : isSelectable ? '#dbeafe' : '#fff',
                            color: isCorrect ? '#166534' : isSelectable ? '#1e40af' : '#64748b',
                            fontWeight: isCorrect ? 600 : 400,
                            transition: 'all 0.15s'
                          }}
                          title={isCorrect ? 'Correct answer (click to deselect)' : isSelectable ? 'Selectable (click to deselect)' : 'Click to make selectable'}
                        >
                          {word}
                        </span>
                      );
                    })}
                  </div>
                  <small className="text-muted">Click on words to toggle them as selectable. Selected words turn blue.</small>
                </div>

                <div className="form-group">
                  <label className="form-label">Step 2: Click selectable words to mark them as <strong style={{ color: '#22c55e' }}>CORRECT</strong> (green = correct answer)</label>
                  <div 
                    className="highlight-correct-picker"
                    style={{ 
                      padding: '16px', 
                      background: '#f0fdf4', 
                      borderRadius: '8px', 
                      border: '1px solid #bbf7d0',
                      lineHeight: '2'
                    }}
                  >
                    {highlightSelectableWords.length === 0 ? (
                      <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>No selectable words yet. Select words above first.</span>
                    ) : (
                      questionText.split(/\s+/).filter(w => w.trim()).map((word, idx) => {
                        const isSelectable = highlightSelectableWords.includes(idx);
                        if (!isSelectable) return null;
                        const isCorrect = highlightCorrectWords.includes(idx);
                        return (
                          <span
                            key={idx}
                            onClick={() => {
                              if (isCorrect) {
                                setHighlightCorrectWords(prev => prev.filter(i => i !== idx));
                              } else {
                                setHighlightCorrectWords(prev => [...prev, idx]);
                              }
                            }}
                            style={{
                              display: 'inline-block',
                              padding: '4px 10px',
                              margin: '4px',
                              borderRadius: '6px',
                              cursor: 'pointer',
                              border: isCorrect ? '2px solid #22c55e' : '2px solid #3b82f6',
                              background: isCorrect ? '#dcfce7' : '#dbeafe',
                              color: isCorrect ? '#166534' : '#1e40af',
                              fontWeight: isCorrect ? 600 : 400,
                              transition: 'all 0.15s'
                            }}
                            title={isCorrect ? 'Click to remove from correct answers' : 'Click to mark as correct answer'}
                          >
                            {word}
                            {isCorrect && <span style={{ marginLeft: '4px' }}>✓</span>}
                          </span>
                        );
                      })
                    )}
                  </div>
                  <small className="text-muted">Click on blue words to mark them as correct answers (turns green).</small>
                </div>

                <div className="form-group" style={{ padding: '12px', background: '#fef3c7', borderRadius: '8px', border: '1px solid #fcd34d' }}>
                  <strong>Summary:</strong>
                  <ul style={{ margin: '8px 0 0 20px' }}>
                    <li>Selectable words: {highlightSelectableWords.length} - {highlightSelectableWords.map(idx => `"${questionText.split(/\s+/).filter(w => w.trim())[idx]}"`).join(', ') || 'None'}</li>
                    <li>Correct answer(s): {highlightCorrectWords.length} - {highlightCorrectWords.map(idx => `"${questionText.split(/\s+/).filter(w => w.trim())[idx]}"`).join(', ') || 'None'}</li>
                  </ul>
                </div>
              </>
            )}
          </>
        )}

        {type === 'drag-drop' && (
          <div className="form-group">
            <div className="upload-row-header">
              <label className="form-label">Drag & Drop Items (Ordered Response)</label>
              <button type="button" className="btn btn-sm btn-primary" onClick={() => setDragDropItems(prev => [...prev, ''])}>Add Item</button>
            </div>
            <small className="text-muted d-block mb-3">
              Enter items in the <strong>correct order</strong> (top to bottom). Students will see them shuffled and must drag to match this order.
            </small>
            <table style={{ width: '100%', borderCollapse: 'collapse', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
              <thead>
                <tr style={{ background: '#f1f5f9' }}>
                  <th style={{ padding: '10px 12px', textAlign: 'left', border: '1px solid #e2e8f0', fontWeight: 600, fontSize: '0.85rem' }}>Position</th>
                  <th style={{ padding: '10px 12px', textAlign: 'left', border: '1px solid #e2e8f0', fontWeight: 600, fontSize: '0.85rem' }}>Item Text (Correct Order)</th>
                  <th style={{ padding: '10px 12px', textAlign: 'center', border: '1px solid #e2e8f0', fontWeight: 600, fontSize: '0.85rem' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {dragDropItems.map((item, idx) => (
                  <tr key={idx}>
                    <td style={{ padding: '8px 12px', border: '1px solid #e2e8f0', textAlign: 'center', fontWeight: 600, color: '#64748b', width: '60px' }}>
                      {idx + 1}
                    </td>
                    <td style={{ padding: '4px 8px', border: '1px solid #e2e8f0' }}>
                      <input
                        type="text"
                        className="form-control"
                        value={item}
                        onChange={(e) => handleDragDropChange(idx, e.target.value)}
                        placeholder={`Step ${idx + 1}`}
                        style={{ border: '1px solid #e2e8f0', borderRadius: '6px' }}
                      />
                    </td>
                    <td style={{ padding: '4px 8px', border: '1px solid #e2e8f0', textAlign: 'center', width: '80px' }}>
                      {dragDropItems.length > 2 && (
                        <button type="button" className="btn btn-sm btn-danger" onClick={() => setDragDropItems(prev => prev.filter((_, i) => i !== idx))}>
                          <i className="fas fa-trash"></i>
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <small className="text-muted mt-2 d-block">
              {dragDropItems.filter(i => i.trim()).length} item(s) entered. Minimum 2 required.
            </small>
          </div>
        )}

        {type === 'matrix' && (
          <div className="form-group">
            <div className="upload-row-header">
              <label className="form-label" style={{ fontWeight: 700, color: '#0369a1', marginBottom: '12px', display: 'block' }}>
                Matrix Configuration
              </label>
            </div>

            {/* Column Headers - inline editable */}
            <div style={{ marginBottom: '16px' }}>
              <label className="form-label" style={{ fontSize: '0.85rem' }}>Column Headers</label>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {matrixColumns.map((col, idx) => (
                  <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      style={{ width: '140px' }}
                      value={col}
                      onChange={(e) => {
                        const next = [...matrixColumns];
                        next[idx] = e.target.value;
                        setMatrixColumns(next);
                      }}
                      placeholder={`Col ${idx + 1}`}
                    />
                    {matrixColumns.length > 2 && (
                      <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => {
                        const next = matrixColumns.filter((_, i) => i !== idx);
                        // Update correctColumns values that point to removed or later columns
                        const updatedRows = matrixRows.map(row => ({
                          ...row,
                          correctColumns: (Array.isArray(row.correctColumns) ? row.correctColumns : (row.correctColumn !== undefined ? [row.correctColumn] : []))
                            .map(c => c > idx ? c - 1 : (c === idx ? 0 : c))
                        }));
                        setMatrixColumns(next);
                        setMatrixRows(updatedRows);
                      }} style={{ padding: '2px 6px' }}>x</button>
                    )}
                  </div>
                ))}
                <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => {
                  setMatrixColumns((prev) => [...prev, `Column ${prev.length + 1}`]);
                }} style={{ padding: '2px 8px' }}>+ Col</button>
              </div>
            </div>

            {/* Rows - inline with radio-style correct column selection */}
            <div>
              <label className="form-label" style={{ fontSize: '0.85rem' }}>Rows (select correct column for each row)</label>
              {matrixRows.map((row, rowIdx) => (
                <div key={rowIdx} style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '8px' }}>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    style={{ width: '100px', fontWeight: 600, color: '#475569', textAlign: 'center' }}
                    value={row.rowLabel || `Row ${rowIdx + 1}`}
                    onChange={(e) => {
                      const next = [...matrixRows];
                      next[rowIdx] = { ...next[rowIdx], rowLabel: e.target.value };
                      setMatrixRows(next);
                    }}
                    placeholder={`Row ${rowIdx + 1}`}
                  />
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    style={{ flex: 1 }}
                    value={row.rowText || ''}
                    onChange={(e) => {
                      const next = [...matrixRows];
                      next[rowIdx] = { ...next[rowIdx], rowText: e.target.value };
                      setMatrixRows(next);
                    }}
                    placeholder="Row description..."
                  />
                  {matrixColumns.map((col, colIdx) => {
                    const isSelected = Array.isArray(row.correctColumns) && row.correctColumns.includes(colIdx);
                    return (
                    <label key={colIdx} style={{
                      display: 'flex', alignItems: 'center', gap: '3px',
                      padding: '3px 8px', borderRadius: '6px', cursor: 'pointer',
                      background: isSelected ? '#dcfce7' : '#f1f5f9',
                      border: `1px solid ${isSelected ? '#22c55e' : '#e2e8f0'}`,
                      fontSize: '0.8rem', whiteSpace: 'nowrap'
                    }}>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => {
                          const next = [...matrixRows];
                          const current = Array.isArray(next[rowIdx].correctColumns) ? [...next[rowIdx].correctColumns] : (next[rowIdx].correctColumn !== undefined ? [next[rowIdx].correctColumn] : []);
                          if (isSelected) {
                            next[rowIdx] = { ...next[rowIdx], correctColumns: current.filter(c => c !== colIdx) };
                          } else {
                            next[rowIdx] = { ...next[rowIdx], correctColumns: [...current, colIdx] };
                          }
                          setMatrixRows(next);
                        }}
                        style={{ margin: 0 }}
                      />
                      {col || `Col ${colIdx + 1}`}
                    </label>
                    );
                  })}
                  {matrixRows.length > 1 && (
                    <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => {
                      setMatrixRows((prev) => prev.filter((_, i) => i !== rowIdx));
                    }} style={{ padding: '2px 6px' }}>x</button>
                  )}
                </div>
              ))}
              <button type="button" className="btn btn-sm btn-outline-primary mt-2" onClick={() => {
                setMatrixRows((prev) => [...prev, { rowLabel: '', rowText: '', correctColumns: [0] }]);
              }}>+ Add Row</button>
            </div>

            {/* Preview Table */}
            {matrixRows.length > 0 && matrixColumns.length > 0 && (
              <div style={{ marginTop: '16px' }}>
                <label className="form-label" style={{ fontSize: '0.85rem' }}>Preview</label>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                    <thead>
                      <tr>
                        <th style={{ padding: '6px 10px', background: '#0369a1', color: '#fff', textAlign: 'left', borderRadius: '4px 0 0 0' }}>Row</th>
                        {matrixColumns.map((col, cIdx) => (
                          <th key={cIdx} style={{ padding: '6px 10px', background: '#0369a1', color: '#fff', textAlign: 'center' }}>{col}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {matrixRows.map((row, rIdx) => (
                        <tr key={rIdx}>
                          <td style={{ padding: '6px 10px', border: '1px solid #e2e8f0', fontWeight: 500 }}>{row.rowLabel ? <span style={{ color: '#0369a1', fontWeight: 600 }}>{row.rowLabel}</span> : ''} {row.rowText || ''}</td>
                          {matrixColumns.map((_, cIdx) => (
                            <td key={cIdx} style={{
                              padding: '6px 10px',
                              border: '1px solid #e2e8f0',
                              textAlign: 'center',
                              background: Array.isArray(row.correctColumns) && row.correctColumns.includes(cIdx) ? '#dcfce7' : '#fff'
                            }}>
                              {Array.isArray(row.correctColumns) && row.correctColumns.includes(cIdx) ? '\u2713' : ''}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {type === 'hotspot' && (
          <div className="form-group">
            <label className="form-label">Hotspot Question Image URL</label>
            <input
              type="text"
              className="form-control"
              value={hotspotImageUrl}
              onChange={(e) => setHotspotImageUrl(e.target.value)}
              placeholder="https://.../image.png or /api/uploads/..."
            />
            <div className="mt-2">
              <label className="form-label">Upload Hotspot Image</label>
              <input
                type="file"
                className="form-control"
                accept="image/*"
                onChange={(e) => uploadAsset(e.target.files?.[0], 'hotspot')}
              />
              {assetUploading === 'hotspot' && <small className="text-muted">Uploading image...</small>}
            </div>
            {hotspotImageUrl && (
              <div className="mt-3">
                <small className="text-muted d-block mb-2">Click image to place a spot. If no target is selected, a new circle is created automatically.</small>
                <div style={{ position: 'relative', display: 'inline-block', maxWidth: '100%' }}
                  onClick={(e) => {
                    const selectedId = String(correctAnswer || '').trim();
                    const rect = e.currentTarget.getBoundingClientRect();
                    const x = ((e.clientX - rect.left) / rect.width) * 100;
                    const y = ((e.clientY - rect.top) / rect.height) * 100;
                    const hasSelected = selectedId && hotspotTargets.some((t) => String(t.id) === selectedId);
                    if (!hasSelected) {
                      const nextId = `T${hotspotTargets.length + 1}`;
                      setHotspotTargets((prev) => [
                        ...prev,
                        {
                          id: nextId,
                          label: `Spot ${prev.length + 1}`,
                          x: Number(x.toFixed(2)),
                          y: Number(y.toFixed(2)),
                          radius: 6,
                        },
                      ]);
                      setCorrectAnswer(nextId);
                      return;
                    }
                    setHotspotTargets((prev) => prev.map((t) => (
                      String(t.id) === selectedId ? { ...t, x: Number(x.toFixed(2)), y: Number(y.toFixed(2)) } : t
                    )));
                  }}
                >
                  <img
                    src={firstMediaUrl(hotspotImageUrl)}
                    data-raw-src={hotspotImageUrl}
                    data-fallback-index="0"
                    onError={handlePreviewImageFallback}
                    alt="Hotspot source"
                    style={{ maxWidth: '420px', width: '100%', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                  />
                  {hotspotTargets.map((t, idx) => (
                    <span key={`dot-${idx}`} style={{ position: 'absolute', left: `${t.x}%`, top: `${t.y}%`, transform: 'translate(-50%, -50%)', width: `${Math.max(10, Number(t.radius || 6) * 2)}px`, height: `${Math.max(10, Number(t.radius || 6) * 2)}px`, borderRadius: '999px', border: '2px solid #ef4444', background: 'rgba(239,68,68,0.2)' }} />
                  ))}
                </div>
              </div>
            )}
            <small className="text-muted d-block mt-2">Target coordinates use percentages (x/y from 0 to 100).</small>

            <div className="upload-row-header mt-3">
              <label className="form-label mb-0">Hotspot Targets</label>
              <button type="button" className="btn btn-sm btn-primary" onClick={addHotspotTarget}>Add Target</button>
            </div>

            <div className="option-list">
              {hotspotTargets.map((target, idx) => (
                <div key={`target-${idx}`} className="matrix-row-builder">
                  <div className="upload-grid-three">
                    <div>
                      <label className="form-label">Target ID</label>
                      <input
                        type="text"
                        className="form-control"
                        value={target.id}
                        onChange={(e) => updateHotspotTarget(idx, 'id', e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="form-label">Label</label>
                      <input
                        type="text"
                        className="form-control"
                        value={target.label}
                        onChange={(e) => updateHotspotTarget(idx, 'label', e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="form-label">Correct</label>
                      <div>
                        <input
                          type="radio"
                          name="hotspot-correct"
                          value={target.id}
                          checked={correctAnswer === target.id}
                          onChange={(e) => setCorrectAnswer(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="upload-grid-three mt-2">
                    <div>
                      <label className="form-label">X (%)</label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        className="form-control"
                        value={target.x}
                        onChange={(e) => updateHotspotTarget(idx, 'x', e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="form-label">Y (%)</label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        className="form-control"
                        value={target.y}
                        onChange={(e) => updateHotspotTarget(idx, 'y', e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="form-label">Radius (%)</label>
                      <input
                        type="number"
                        min="1"
                        max="20"
                        className="form-control"
                        value={target.radius}
                        onChange={(e) => updateHotspotTarget(idx, 'radius', e.target.value)}
                      />
                    </div>
                  </div>

                  {hotspotTargets.length > 1 && (
                    <button type="button" className="btn btn-sm btn-danger mt-2" onClick={() => removeHotspotTarget(idx)}>
                      Remove Target
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {type === 'cloze-dropdown' && (
          <div className="form-group">
            <div className="upload-row-header">
              <label className="form-label">Cloze Dropdown (Fill-in with Dropdowns)</label>
            </div>
            <small className="text-muted d-block mb-3">
              Type a sentence. Click "Add Blank" to insert a dropdown placeholder. Then fill in 4 options for each blank and select the correct one.
            </small>
            
            {/* Sentence builder */}
            <div style={{ padding: '16px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0', marginBottom: '16px' }}>
              <label className="form-label" style={{ fontWeight: 600, marginBottom: '8px', display: 'block' }}>Sentence with Blanks</label>
              <textarea
                className="form-control mb-2"
                rows="3"
                value={clozeTemplate}
                onChange={(e) => {
                  const val = e.target.value;
                  setClozeTemplate(val);
                  setQuestionText(val);
                  // Auto-detect {{blankN}} placeholders and sync clozeBlanks
                  const placeholderRegex = /\{\{(\w+)\}\}/g;
                  const found = [];
                  let match;
                  while ((match = placeholderRegex.exec(val)) !== null) {
                    found.push(match[1]);
                  }
                  if (found.length > 0) {
                    setClozeBlanks((prev) => {
                      const existingMap = {};
                      prev.forEach((b) => { existingMap[b.key] = b; });
                      return found.map((key) => existingMap[key] || { key, optionsText: '', correctAnswer: '' });
                    });
                  }
                }}
                placeholder="e.g., The nurse should {{blank1}} the patient and {{blank2}} the medication."
              />
              <button type="button" className="btn btn-sm btn-outline-primary" onClick={addClozeBlank}>
                <i className="fas fa-plus me-1"></i>Add Blank
              </button>
            </div>
            
            {/* Sentence preview */}
            {clozeTemplate.trim() && (
              <div style={{ padding: '16px', background: '#fff', borderRadius: '8px', border: '2px solid #3b82f6', marginBottom: '16px' }}>
                <label className="form-label" style={{ fontWeight: 600, marginBottom: '8px', display: 'block', color: '#1e40af' }}>
                  <i className="fas fa-eye me-1"></i>Preview (how students see it)
                </label>
                <div style={{ fontSize: '1.05rem', lineHeight: '2' }}>
                  {(() => {
                    const parts = clozeTemplate.split(/({{blank\d+}})/g);
                    return parts.map((part, idx) => {
                      const blankMatch = part.match(/{{blank(\d+)}}/);
                      if (blankMatch) {
                        const blankIdx = parseInt(blankMatch[1]) - 1;
                        const blank = clozeBlanks[blankIdx];
                        return (
                          <span key={idx} style={{
                            display: 'inline-block',
                            padding: '4px 12px',
                            margin: '0 4px',
                            background: '#dbeafe',
                            border: '2px solid #3b82f6',
                            borderRadius: '6px',
                            color: '#1e40af',
                            fontWeight: 600,
                            minWidth: '80px',
                            textAlign: 'center',
                          }}>
                            {blank?.correctAnswer || `Dropdown ${blankIdx + 1}`}
                            <i className="fas fa-caret-down ms-1"></i>
                          </span>
                        );
                      }
                      return <span key={idx}>{part}</span>;
                    });
                  })()}
                </div>
              </div>
            )}
            
            {/* Blank configuration - table format */}
            {clozeBlanks.map((blank, blankIdx) => {
              const blankToken = `{{blank${blankIdx + 1}}}`;
              const isInTemplate = clozeTemplate.includes(blankToken);
              return (
                <div key={blankIdx} style={{
                  padding: '16px',
                  marginBottom: '12px',
                  background: isInTemplate ? '#f0fdf4' : '#fef2f2',
                  borderRadius: '8px',
                  border: `1px solid ${isInTemplate ? '#bbf7d0' : '#fecaca'}`
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <strong style={{ color: isInTemplate ? '#166534' : '#dc2626' }}>
                      {blankToken} {!isInTemplate && <span style={{ fontWeight: 400, fontSize: '0.85rem' }}>(not in sentence!)</span>}
                    </strong>
                    {clozeBlanks.length > 1 && (
                      <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => removeClozeBlank(blankIdx)}>
                        <i className="fas fa-trash me-1"></i>Remove
                      </button>
                    )}
                  </div>
                  
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ background: '#f1f5f9' }}>
                        <th style={{ padding: '6px 10px', border: '1px solid #e2e8f0', textAlign: 'left', fontSize: '0.8rem', fontWeight: 600 }}>Option</th>
                        <th style={{ padding: '6px 10px', border: '1px solid #e2e8f0', textAlign: 'left', fontSize: '0.8rem', fontWeight: 600 }}>Text</th>
                        <th style={{ padding: '6px 10px', border: '1px solid #e2e8f0', textAlign: 'center', fontSize: '0.8rem', fontWeight: 600 }}>Correct?</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(() => {
                        const options = String(blank.optionsText || '').split(';').filter(Boolean);
                        while (options.length < 4) options.push('');
                        return options.slice(0, 4).map((opt, optIdx) => {
                          const optionLetter = String.fromCharCode(65 + optIdx);
                          const isCorrect = blank.correctAnswer === opt.trim();
                          return (
                            <tr key={optIdx}>
                              <td style={{ padding: '4px 10px', border: '1px solid #e2e8f0', fontWeight: 600, color: '#64748b', textAlign: 'center' }}>{optionLetter}</td>
                              <td style={{ padding: '4px 8px', border: '1px solid #e2e8f0' }}>
                                <input
                                  type="text"
                                  className="form-control form-control-sm"
                                  value={opt}
                                  onChange={(e) => {
                                    const newOptions = [...options.slice(0, optIdx), e.target.value, ...options.slice(optIdx + 1)].filter(Boolean);
                                    updateClozeBlank(blankIdx, 'optionsText', newOptions.join('; '));
                                  }}
                                  placeholder={`Option ${optionLetter}`}
                                  style={{ border: isCorrect ? '2px solid #22c55e' : '1px solid #e2e8f0', borderRadius: '6px' }}
                                />
                              </td>
                              <td style={{ padding: '4px 8px', border: '1px solid #e2e8f0', textAlign: 'center' }}>
                                <input
                                  type="radio"
                                  name={`cloze-correct-${blankIdx}`}
                                  checked={isCorrect}
                                  onChange={() => updateClozeBlank(blankIdx, 'correctAnswer', opt.trim())}
                                  style={{ cursor: 'pointer', width: '18px', height: '18px' }}
                                />
                              </td>
                            </tr>
                          );
                        });
                      })()}
                    </tbody>
                  </table>
                </div>
              );
            })}
          </div>
        )}

        <div className="form-group">
          <label className="form-label">Rationale/Explanation</label>
          {rationale.trim() ? (
            <>
              {/* DEFAULT VIEW: rendered formatted text — what non-technical admins see */}
              <div
                style={{
                  padding: '20px 22px',
                  background: '#f0fdf4',
                  border: '1px solid #bbf7d0',
                  borderRadius: '8px',
                  minHeight: '60px',
                  position: 'relative',
                }}
              >
                <button
                  type="button"
                  onClick={() => setRationaleEditing(true)}
                  style={{
                    position: 'absolute',
                    top: '8px',
                    right: '8px',
                    background: '#16a34a',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '6px',
                    padding: '4px 12px',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <i className="fas fa-pen" style={{ fontSize: '0.7rem' }}></i> Edit
                </button>
                <RationaleContent text={rationale} />
              </div>
              {/* EDIT MODE: textarea with toolbar — only visible when admin clicks Edit */}
              {rationaleEditing && (
                <div style={{ marginTop: '8px' }}>
                  <MarkdownToolbar textareaRef={rationaleRef} onChange={(val) => setRationale(val)} questionContext={{ options, correctAnswer }} />
                  <textarea
                    ref={rationaleRef}
                    className="form-control"
                    rows="8"
                    value={rationale}
                    onChange={(e) => setRationale(e.target.value)}
                    required
                    style={{ borderRadius: '0 0 8px 8px', borderTop: '1px solid #e2e8f0' }}
                  />
                  <button
                    type="button"
                    onClick={() => setRationaleEditing(false)}
                    style={{
                      marginTop: '6px',
                      background: '#e0f2fe',
                      color: '#0369a1',
                      border: '1px solid #7dd3fc',
                      borderRadius: '6px',
                      padding: '6px 16px',
                      fontSize: '0.82rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <i className="fas fa-eye" style={{ fontSize: '0.75rem' }}></i> Done Editing — Back to Preview
                  </button>
                </div>
              )}
            </>
          ) : (
            <>
              {/* EMPTY: show textarea directly when there's no content yet */}
              <MarkdownToolbar textareaRef={rationaleRef} onChange={(val) => setRationale(val)} questionContext={{ options, correctAnswer }} />
              <textarea
                ref={rationaleRef}
                className="form-control"
                rows="5"
                value={rationale}
                onChange={(e) => setRationale(e.target.value)}
                required
                style={{ borderRadius: '0 0 8px 8px', borderTop: '1px solid #e2e8f0' }}
                placeholder="Type the rationale here. Use the toolbar above to add formatting (bold, tables, etc.)"
              />
            </>
          )}
          <div className="mt-2" style={{ padding: '12px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
            <label className="form-label">
              <i className="fas fa-image me-2" style={{ color: '#6366f1' }}></i>
              Rationale Image (optional)
            </label>
            <small className="text-muted d-block mb-2">
              Add an image to the explanation (e.g., diagram, chart, annotated image).
            </small>
            <input type="text" className="form-control mb-2" value={rationaleImageUrl} onChange={(e) => setRationaleImageUrl(e.target.value)} placeholder="Paste image URL here (or upload file below)" />
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <span style={{ color: '#94a3b8', fontSize: '0.85rem' }}>or</span>
            </div>
            <input type="file" className="form-control" accept="image/*" onChange={(e) => uploadAsset(e.target.files?.[0], 'rationale')} />
            {assetUploading === 'rationale' && (
              <small className="text-muted" style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '6px' }}>
                <i className="fas fa-spinner fa-spin"></i> Uploading image...
              </small>
            )}
            {rationaleImageUrl && (
              <div style={{ marginTop: '10px', position: 'relative', display: 'inline-block' }}>
                <img
                  src={firstMediaUrl(rationaleImageUrl)}
                  data-raw-src={rationaleImageUrl}
                  data-fallback-index="0"
                  onError={handlePreviewImageFallback}
                  alt="Rationale preview"
                  style={{ maxWidth: '400px', width: '100%', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
                <button
                  type="button"
                  onClick={() => setRationaleImageUrl('')}
                  style={{
                    position: 'absolute',
                    top: '6px',
                    right: '6px',
                    background: 'rgba(239, 68, 68, 0.9)',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '50%',
                    width: '24px',
                    height: '24px',
                    cursor: 'pointer',
                    fontSize: '0.75rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                  title="Remove image"
                >
                  <i className="fas fa-times"></i>
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Difficulty Level</label>
          <select className="form-control" value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </div>

        {/* ── Exhibit (optional reference material for students) ── */}
        <div className="form-group">
          <label className="form-label">
            <i className="fas fa-layer-group me-2" style={{ color: '#7c3aed' }}></i>
            Exhibit (optional)
          </label>
          <small className="text-muted d-block mb-2">
            Add an image or text that students can view as a popup during the test (e.g., chart, diagram, lab values, clinical image).
          </small>
          <input type="text" className="form-control mb-2" value={exhibitUrl} onChange={(e) => setExhibitUrl(e.target.value)} placeholder="Paste image URL here (or upload file below)" />
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <span style={{ color: '#94a3b8', fontSize: '0.85rem' }}>or</span>
          </div>
          <input type="file" className="form-control" accept="image/*" onChange={(e) => uploadAsset(e.target.files?.[0], 'exhibit')} />
          {assetUploading === 'exhibit' && (
            <small className="text-muted" style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '6px' }}>
              <i className="fas fa-spinner fa-spin"></i> Uploading exhibit...
            </small>
          )}
          {exhibitUrl && (
            <div style={{ marginTop: '10px', position: 'relative', display: 'inline-block' }}>
              <img
                src={firstMediaUrl(exhibitUrl)}
                data-raw-src={exhibitUrl}
                data-fallback-index="0"
                onError={handlePreviewImageFallback}
                alt="Exhibit preview"
                style={{ maxWidth: '400px', width: '100%', borderRadius: '8px', border: '1px solid #cbd5e1' }}
              />
              <button
                type="button"
                onClick={() => setExhibitUrl('')}
                style={{
                  position: 'absolute',
                  top: '6px',
                  right: '6px',
                  background: 'rgba(239, 68, 68, 0.9)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '50%',
                  width: '24px',
                  height: '24px',
                  cursor: 'pointer',
                  fontSize: '0.75rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                title="Remove exhibit"
              >
                <i className="fas fa-times"></i>
              </button>
              <div style={{ marginTop: '6px', display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 10px', background: '#f5f3ff', border: '1px solid #c4b5fd', borderRadius: '6px', fontSize: '0.78rem', color: '#6d28d9' }}>
                <i className="fas fa-eye"></i> Students will see a "View Exhibit" button during the test
              </div>
            </div>
          )}
        </div>

        <div className="upload-actions" style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Saving...' : editingQuestion ? 'Update Question' : 'Save Question'}
          </button>
          <button type="button" className="btn btn-outline-warning" onClick={handleSaveDraft} disabled={loading}>
            <i className="fas fa-save me-1"></i>
            {loading ? 'Saving...' : 'Save as Draft'}
          </button>
          <button type="button" className="btn btn-outline-secondary" onClick={resetForm}>Clear Form</button>
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/portals/dashboard?section=questions')}>View All Questions</button>
        </div>
      </form>

      {/* ── URL Import Section ── */}
      <div className="form-card" style={{ marginTop: '24px' }}>
        <h2 className="bulk-import-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <i className="fas fa-link" style={{ color: '#6366f1' }}></i>
          Import Questions from URL
        </h2>
        <p className="bulk-import-help">
          Paste a URL from any website (ChatGPT, nursing forums, study sites, etc.) to automatically extract questions and save them as drafts for editing.
        </p>
        <div style={{ display: 'flex', gap: '10px', marginBottom: '12px', flexWrap: 'wrap' }}>
          <input
            type="text"
            className="form-control"
            value={importUrl}
            onChange={(e) => setImportUrl(e.target.value)}
            placeholder="Paste URL here (e.g., https://chat.openai.com/share/...)"
            style={{ flex: 1, minWidth: '250px' }}
            disabled={importLoading}
          />
          <button
            className="btn btn-primary"
            onClick={handleUrlImport}
            disabled={importLoading || !importUrl.trim()}
            type="button"
            style={{ display: 'flex', alignItems: 'center', gap: '6px', whiteSpace: 'nowrap' }}
          >
            {importLoading ? (
              <><i className="fas fa-spinner fa-spin"></i> Fetching...</>
            ) : (
              <><i className="fas fa-download"></i> Fetch & Import</>
            )}
          </button>
        </div>
        {importStatus && (
          <div className={`bulk-import-status ${importStatus.includes('saved') || importStatus.includes('Found') ? 'success' : 'error'}`}>
            {importStatus}
          </div>
        )}
        {importResults && importResults.questions?.length > 0 && (
          <div style={{ marginTop: '16px', maxHeight: '300px', overflowY: 'auto', border: '1px solid #e2e8f0', borderRadius: '8px', background: '#f8fafc' }}>
            <div style={{ padding: '12px', fontWeight: 600, borderBottom: '1px solid #e2e8f0', background: '#f1f5f9', position: 'sticky', top: 0 }}>
              <i className="fas fa-list-check" style={{ color: '#6366f1', marginRight: '6px' }}></i>
              Extracted Questions ({importResults.questions.length})
            </div>
            {importResults.questions.map((q, idx) => (
              <div key={idx} style={{ padding: '10px 12px', borderBottom: '1px solid #e2e8f0', fontSize: '0.9rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', gap: '8px' }}>
                  <span>
                    <strong>Q{idx + 1}:</strong> {q.questionText?.substring(0, 150)}
                    {q.questionText?.length > 150 ? '...' : ''}
                  </span>
                  <span style={{
                    fontSize: '0.75rem',
                    padding: '2px 8px',
                    borderRadius: '4px',
                    background: q.needsEditing ? '#fef3c7' : '#dcfce7',
                    color: q.needsEditing ? '#92400e' : '#166534',
                    whiteSpace: 'nowrap',
                  }}>
                    {q.needsEditing ? 'Needs Editing' : 'Draft Saved'}
                  </span>
                </div>
                {q.options?.length > 0 && (
                  <div style={{ marginTop: '4px', color: '#64748b', fontSize: '0.85rem' }}>
                    Options: {q.options.length} found
                    {q.correctAnswer ? ` | Answer: ${q.correctAnswer}` : ''}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="form-card bulk-import-card">
        <h2 className="bulk-import-title">Bulk Import Questions</h2>
        <p className="bulk-import-help">
          Upload a CSV file to import multiple questions at once.
          <br />
          <strong>CSV format recommended:</strong> First row headers: type, <strong style={{ color: '#1d4ed8' }}>programtype</strong>, clientneed, questiontext, options, correctanswer, rationale, difficulty, isnextgen
          <br />- no row limit per import
          <br />- type: multiple-choice | sata | fill-blank | highlight | drag-drop | matrix | hotspot | cloze-dropdown
          <br /><strong style={{ color: '#1d4ed8' }}>programtype</strong>: NCLEX-RN or NCLEX-PN (case-insensitive, also accepts RN or PN). If missing, defaults to NCLEX-RN.
          <br />- clientneed: NCLEX Client Need category (e.g., "Management of Care", "Safety and Infection Control", etc.)
          <br />- options: semicolon-separated (e.g., A) Option1;B) Option2)
          <br />- correctAnswer: letters (e.g., A) or comma-separated for SATA
          <br />- hotspot: use hotspotImageUrl and hotspotTargets (JSON or id|label|x|y|radius;...)
          <br />- cloze-dropdown: use clozeTemplate and clozeBlanks (JSON or key|opt1/opt2|correct;;...)
          <br /><strong>Tip:</strong> Export existing questions first to get a properly formatted CSV template with all column headers (now includes the programtype column).
        </p>

        <div className="form-group">
          <label className="form-label">Import File (CSV)</label>
          <input type="file" className="form-control" accept=".csv" onChange={(e) => setBulkFile(e.target.files?.[0] || null)} />
        </div>

        <div className="bulk-import-actions">
          <button className="btn btn-primary" onClick={handleBulkImport} disabled={bulkLoading} type="button">
            <i className="fas fa-file-import me-2"></i>
            {bulkLoading ? 'Importing...' : 'Import Questions'}
          </button>
          {bulkStatus && (
            <span className={`bulk-import-status ${bulkStatus.startsWith('Imported') ? 'success' : 'error'}`}>
              {bulkStatus}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export default UploadQuestion;
