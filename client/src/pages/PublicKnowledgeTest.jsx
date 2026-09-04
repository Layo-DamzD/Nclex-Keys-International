import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import useLandingPageContent from '../hooks/useLandingPageContent';
import SEO from '../components/SEO';
import { PUBLIC_TEST_QUESTIONS as RAW_QUESTIONS } from '../data/publicTestQuestions';


const normalizeQuestions = (rows) =>
  rows.map((row, idx) => ({
    ...row,
    id: idx + 1,
    options: Array.isArray(row.options) ? row.options : [],
    correctAnswer:
      row.type === 'sata'
        ? String(row.correctAnswer || '')
            .split(';')
            .map((v) => v.trim())
            .filter(Boolean)
        : row.type === 'bow-tie' || row.type === 'cloze-dropdown'
          ? row.correctAnswer || {}
          : String(row.correctAnswer || '').trim(),
  }));

const shuffleArray = (items) => {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

const scatterByType = (items) => {
  const buckets = new Map();
  items.forEach((item) => {
    const type = String(item.type || 'unknown');
    if (!buckets.has(type)) buckets.set(type, []);
    buckets.get(type).push(item);
  });

  // Randomize inside each type first so sequence is not predictable.
  for (const [type, list] of buckets.entries()) {
    buckets.set(type, shuffleArray(list));
  }

  const result = [];
  let prevType = null;

  while (result.length < items.length) {
    const candidates = Array.from(buckets.entries())
      .filter(([, list]) => list.length > 0)
      .sort((a, b) => b[1].length - a[1].length);

    if (!candidates.length) break;

    // Prefer the largest bucket that is not the same as previous type.
    let picked = candidates.find(([type]) => type !== prevType) || candidates[0];
    const [pickedType, pickedList] = picked;
    const nextItem = pickedList.shift();
    result.push(nextItem);
    prevType = pickedType;
  }

  return result;
};

const isAnswered = (question, answerValue) => {
  if (question.type === 'sata') return Array.isArray(answerValue) && answerValue.length > 0;
  if (question.type === 'bow-tie') {
    if (!answerValue || typeof answerValue !== 'object') return false;
    return question.bowtieGroups.every((group) =>
      group.select === 'multi'
        ? Array.isArray(answerValue[group.label]) && answerValue[group.label].length > 0
        : String(answerValue[group.label] || '').trim() !== ''
    );
  }
  if (question.type === 'cloze-dropdown') {
    if (!answerValue || typeof answerValue !== 'object') return false;
    return (question.clozeBlanks || []).every((blank) =>
      String(answerValue[blank.key] || '').trim() !== ''
    );
  }
  return String(answerValue || '').trim() !== '';
};

const bowtieGroupIsCorrect = (group, userValue, correctValue) => {
  if (group.select === 'multi') {
    const expected = (Array.isArray(correctValue) ? correctValue : [])
      .map((v) => String(v).trim().toLowerCase())
      .sort();
    const actual = (Array.isArray(userValue) ? userValue : [])
      .map((v) => String(v).trim().toLowerCase())
      .sort();
    if (expected.length !== actual.length) return false;
    return expected.every((value, idx) => value === actual[idx]);
  }
  const correctFirst = Array.isArray(correctValue) ? correctValue[0] : correctValue;
  return String(userValue || '').trim().toLowerCase() === String(correctFirst || '').trim().toLowerCase();
};

const isCorrectAnswer = (question, answerValue) => {
  if (!question) return false;
  if (question.type === 'sata') {
    const expected = Array.isArray(question.correctAnswer)
      ? question.correctAnswer.map((v) => String(v).trim().toLowerCase()).sort()
      : [];
    const submitted = Array.isArray(answerValue)
      ? answerValue.map((v) => String(v).trim().toLowerCase()).sort()
      : [];
    if (expected.length !== submitted.length) return false;
    return expected.every((value, idx) => value === submitted[idx]);
  }
  if (question.type === 'bow-tie') {
    if (!answerValue || typeof answerValue !== 'object') return false;
    return question.bowtieGroups.every((group) =>
      bowtieGroupIsCorrect(group, answerValue[group.label], question.correctAnswer[group.label])
    );
  }
  if (question.type === 'cloze-dropdown') {
    if (!answerValue || typeof answerValue !== 'object') return false;
    return question.clozeBlanks.every(
      (blank) =>
        String(answerValue[blank.key] || '').trim().toLowerCase() ===
        String(question.correctAnswer[blank.key] || '').trim().toLowerCase()
    );
  }
  return String(answerValue || '').trim().toLowerCase() === String(question.correctAnswer || '').trim().toLowerCase();
};

// Keep LAYERED NGN case studies contiguous and in order; scatter standalone
// questions by type as before, then place whole case groups into evenly
// spaced, collision-free slots.
const buildSession = (rows) => {
  const questions = normalizeQuestions(rows);
  const standalone = questions.filter((q) => !(q.caseStudy && q.caseStudy.id));
  const caseMap = new Map();
  questions.forEach((q) => {
    if (q.caseStudy && q.caseStudy.id) {
      if (!caseMap.has(q.caseStudy.id)) caseMap.set(q.caseStudy.id, []);
      caseMap.get(q.caseStudy.id).push(q);
    }
  });
  const groups = Array.from(caseMap.values()).map((list) =>
    list.sort((a, b) => (a.caseStudy.part || 0) - (b.caseStudy.part || 0))
  );
  const scattered = scatterByType(standalone);
  if (!groups.length) return scattered;

  const totalLen = scattered.length + groups.reduce((n, g) => n + g.length, 0);
  const shuffledGroups = shuffleArray(groups);
  const count = shuffledGroups.length;

  // Evenly spaced start slots (with jitter), then repaired so no two cases
  // ever overlap and at least two standalones sit between consecutive cases.
  const slots = shuffledGroups
    .map(
      (_, i) =>
        Math.round(((i + 1) * totalLen) / (count + 1)) +
        Math.floor(Math.random() * 5) -
        2
    )
    .sort((a, b) => a - b);
  for (let i = 1; i < count; i += 1) {
    if (slots[i] < slots[i - 1] + shuffledGroups[i - 1].length + 2) {
      slots[i] = slots[i - 1] + shuffledGroups[i - 1].length + 2;
    }
  }
  if (slots[count - 1] + shuffledGroups[count - 1].length > totalLen) {
    slots[count - 1] = Math.max(0, totalLen - shuffledGroups[count - 1].length);
    for (let i = count - 2; i >= 0; i -= 1) {
      if (slots[i] + shuffledGroups[i].length + 2 > slots[i + 1]) {
        slots[i] = Math.max(0, slots[i + 1] - shuffledGroups[i].length - 2);
      }
    }
  }

  // Place cases first, then fill every remaining slot with standalones.
  const session = new Array(totalLen).fill(null);
  shuffledGroups.forEach((group, i) => {
    for (let j = 0; j < group.length; j += 1) session[slots[i] + j] = group[j];
  });
  let next = 0;
  for (let i = 0; i < totalLen; i += 1) {
    if (session[i] === null) {
      session[i] = scattered[next];
      next += 1;
    }
  }
  return session;
};

// Review-friendly stem so case-study items keep their context in Previous Tests
const reviewStem = (question) => {
  if (!(question.caseStudy && question.caseStudy.id)) return question.questionText;
  const bits = [`[Case Study: ${question.caseStudy.title} — Item ${question.caseStudy.part} of ${question.caseStudy.totalParts}]`];
  if (question.newInformation) bits.push(`New Information: ${String(question.newInformation).replace(/\n/g, ' ')}`);
  bits.push(question.questionText);
  return bits.join(' ');
};

// Bow-tie / cloze answers as readable letter summaries for the result review
const bowtieAnswerSummary = (question, answerValue) =>
  question.bowtieGroups
    .map((group) => {
      const value = answerValue ? answerValue[group.label] : undefined;
      if (group.select === 'multi') {
        const letters = (Array.isArray(value) ? value : [])
          .map((text) => String.fromCharCode(65 + group.options.indexOf(text)))
          .filter((letter, idx, arr) => letter && arr.indexOf(letter) === idx);
        return `${group.label}: ${letters.length ? letters.join(', ') : '—'}`;
      }
      const first = Array.isArray(value) ? value[0] : value;
      const idx = first ? group.options.indexOf(first) : -1;
      return `${group.label}: ${idx >= 0 ? String.fromCharCode(65 + idx) : '—'}`;
    })
    .join(' | ');

const clozeAnswerSummary = (question, answerValue) =>
  question.clozeBlanks
    .map((blank) => {
      const value = answerValue ? answerValue[blank.key] : undefined;
      const first = Array.isArray(value) ? value[0] : value;
      const idx = first ? blank.options.indexOf(first) : -1;
      return `${blank.label}: ${idx >= 0 ? String.fromCharCode(65 + idx) : '—'}`;
    })
    .join(' | ');

const PublicKnowledgeTest = () => {
  const { config, hasSavedConfig, loading } = useLandingPageContent('home');
  const questions = useMemo(() => buildSession(RAW_QUESTIONS), []);
  const [answers, setAnswers] = useState({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [showEmailGate, setShowEmailGate] = useState(false);
  const [submitName, setSubmitName] = useState('');
  const [submitEmail, setSubmitEmail] = useState('');
  const [submitConsent, setSubmitConsent] = useState(false);
  const [submitEmailLoading, setSubmitEmailLoading] = useState(false);
  const current = questions[currentIndex];
  const resultContactNumber = useMemo(
    () => String(config?.sections?.footer?.contact?.phone || '+2347037367480').trim(),
    [config]
  );
  const resultContactWaLink = useMemo(
    () => `https://wa.me/${resultContactNumber.replace(/\D/g, '')}`,
    [resultContactNumber]
  );

  const answeredCount = useMemo(
    () =>
      questions.reduce((count, q) => (isAnswered(q, answers[q.id]) ? count + 1 : count), 0),
    [answers, questions]
  );
  const score = useMemo(
    () => questions.reduce((count, question) => (isCorrectAnswer(question, answers[question.id]) ? count + 1 : count), 0),
    [answers, questions]
  );
  const percentage = useMemo(
    () => (questions.length ? Math.round((score / questions.length) * 100) : 0),
    [score, questions.length]
  );

  const serializedAnswers = useMemo(
    () =>
      questions.map((question) => {
        const userAnswer = answers[question.id];
        const normalizedCorrectAnswer =
          question.type === 'multiple-choice'
            ? question.options.findIndex((opt) => opt === question.correctAnswer)
            : -1;
        const normalizedUserAnswer =
          question.type === 'multiple-choice' && typeof userAnswer === 'string'
            ? question.options.findIndex((opt) => opt === userAnswer)
            : -1;
        const asLetter = (idx) => (idx >= 0 ? String.fromCharCode(65 + idx) : '');

        return {
          questionText: reviewStem(question),
          options: Array.isArray(question.options) ? question.options : [],
          type: question.type,
          clientNeed: question.clientNeed,
          rationale: question.rationale,
          correctAnswer:
            question.type === 'multiple-choice'
              ? asLetter(normalizedCorrectAnswer)
              : question.type === 'sata'
                ? (Array.isArray(question.correctAnswer)
                    ? question.correctAnswer
                        .map((answerText) => asLetter(question.options.findIndex((opt) => opt === answerText)))
                        .filter(Boolean)
                    : [])
                : question.type === 'bow-tie'
                  ? bowtieAnswerSummary(question, question.correctAnswer)
                  : question.type === 'cloze-dropdown'
                    ? clozeAnswerSummary(question, question.correctAnswer)
                    : question.correctAnswer,
          userAnswer:
            question.type === 'multiple-choice'
              ? asLetter(normalizedUserAnswer)
              : question.type === 'sata'
                ? (Array.isArray(userAnswer)
                    ? userAnswer
                        .map((answerText) => asLetter(question.options.findIndex((opt) => opt === answerText)))
                        .filter(Boolean)
                    : [])
                : question.type === 'bow-tie'
                  ? bowtieAnswerSummary(question, userAnswer)
                  : question.type === 'cloze-dropdown'
                    ? clozeAnswerSummary(question, userAnswer)
                    : userAnswer ?? '',
          isCorrect: isCorrectAnswer(question, userAnswer),
        };
      }),
    [answers, questions]
  );

  const onPickOption = (question, option) => {
    if (submitted) return;
    if (question.type === 'sata') {
      const existing = Array.isArray(answers[question.id]) ? answers[question.id] : [];
      const next = existing.includes(option)
        ? existing.filter((item) => item !== option)
        : [...existing, option];
      setAnswers((prev) => ({ ...prev, [question.id]: next }));
      return;
    }
    setAnswers((prev) => ({ ...prev, [question.id]: option }));
  };

  const onFillBlank = (question, value) => {
    if (submitted) return;
    setAnswers((prev) => ({ ...prev, [question.id]: value }));
  };

  const onPickBowtie = (question, group, option) => {
    if (submitted) return;
    setAnswers((prev) => {
      const currentAnswer = prev[question.id] || {};
      if (group.select === 'multi') {
        const existing = Array.isArray(currentAnswer[group.label]) ? currentAnswer[group.label] : [];
        const next = existing.includes(option)
          ? existing.filter((item) => item !== option)
          : [...existing, option];
        return { ...prev, [question.id]: { ...currentAnswer, [group.label]: next } };
      }
      return { ...prev, [question.id]: { ...currentAnswer, [group.label]: option } };
    });
  };

  const onPickCloze = (question, key, value) => {
    if (submitted) return;
    setAnswers((prev) => ({
      ...prev,
      [question.id]: { ...(prev[question.id] || {}), [key]: value },
    }));
  };

  const renderClozeTemplate = (question) => {
    const parts = String(question.clozeTemplate || '').split(/(\{blank\d+\})/g);
    return parts.map((part, idx) => {
      const match = part.match(/^\{blank(\d+)\}$/);
      if (match) {
        const blank = question.clozeBlanks[Number(match[1]) - 1];
        const key = blank ? blank.key : `blank${match[1]}`;
        const blankOptions = blank ? blank.options : [];
        return (
          <select
            key={`blank-${idx}`}
            className="form-control public-test-cloze-select"
            value={(answers[current.id] || {})[key] || ''}
            onChange={(e) => onPickCloze(question, key, e.target.value)}
            disabled={submitted}
          >
            <option value="">Select...</option>
            {blankOptions.map((opt) => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>
        );
      }
      return <span key={`text-${idx}`}>{part}</span>;
    });
  };

  const completeSubmit = () => {
    setShowEmailGate(false);
    setSubmitted(true);
    setSubmitEmail('');
    setSubmitName('');
    setSubmitConsent(false);
    setSubmitEmailLoading(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const onSubmit = () => {
    setShowEmailGate(true);
  };

  const getBrowserLocation = () =>
    new Promise((resolve) => {
      if (!navigator.geolocation) {
        resolve(null);
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            latitude: Number(position.coords?.latitude || 0),
            longitude: Number(position.coords?.longitude || 0)
          });
        },
        () => resolve(null),
        { enableHighAccuracy: false, timeout: 5000, maximumAge: 60000 }
      );
    });


  const getBrowserCountryName = () => {
    try {
      const locale = Intl.DateTimeFormat().resolvedOptions().locale || navigator.language || '';
      const localeText = String(locale || '');
      const regionMatch = String(locale).match(/[-_]([A-Za-z]{2})(?:[-_]|$)/);
      const regionCode = regionMatch ? String(regionMatch[1]).toUpperCase() : '';
      if (!regionCode) return null;
      const displayNames = new Intl.DisplayNames([localeText], { type: 'region' });
      if (!regionCode) return null;
      return displayNames.of(regionCode) || null;
    } catch {
      return null;
    }
  };

  const onConfirmEmailAndSubmit = async () => {
    const name = String(submitName || '').trim();
    const email = String(submitEmail || '').trim();
    if (!name || !email || !submitConsent) return;

    try {
      setSubmitEmailLoading(true);
      const browserLocation = await getBrowserLocation();
      await axios.post('/api/content/public-test/lead', {
        name,
        email,
        attempted: answeredCount,
        total: questions.length,
        score,
        percentage,
        answers: serializedAnswers,
        browserLocation,
        countryName: getBrowserCountryName()

      });
      completeSubmit();
    } catch {
      try {
        const browserLocation = await getBrowserLocation();
        await axios.post('/api/content/public-test/lead', {
          name,
          email,
          attempted: answeredCount,
          total: questions.length,
          score,
          percentage,
          answers: serializedAnswers,
          browserLocation,
          countryName: getBrowserCountryName()
        });
      } catch (leadErr) {
        console.error('Failed to send public test lead:', leadErr);
      }
      completeSubmit();
    }
  };

  useEffect(() => {
    const blockEvent = (event) => {
      event.preventDefault();
    };

    const blockShortcuts = (event) => {
      const key = String(event.key || '').toLowerCase();
      const isMod = event.ctrlKey || event.metaKey;
      if (!isMod) return;
      if (['c', 'x', 'a', 'u', 's', 'p'].includes(key)) {
        event.preventDefault();
      }
    };

    document.addEventListener('copy', blockEvent);
    document.addEventListener('cut', blockEvent);
    document.addEventListener('contextmenu', blockEvent);
    document.addEventListener('keydown', blockShortcuts);

    return () => {
      document.removeEventListener('copy', blockEvent);
      document.removeEventListener('cut', blockEvent);
      document.removeEventListener('contextmenu', blockEvent);
      document.removeEventListener('keydown', blockShortcuts);
    };
  }, []);

  return (
    <>
      <SEO title="Test Your NCLEX Knowledge" description="Try free NCLEX practice questions. Test your nursing knowledge with sample NCLEX-RN and NCLEX-PN questions with instant feedback." canonicalPath="/test-your-knowledge" />
      <Navbar />
      <main className="public-test-page public-test-no-copy" onDragStart={(e) => e.preventDefault()}>
        <div className="container public-test-wrap">
          <div className="public-test-header">
            <h1>Test Your Knowledge</h1>
            <p>Practice with {questions.length} hard NCLEX questions.</p>
          </div>

          {submitted ? (
            <section className="public-test-lock-card">
              <h2>Test Submitted</h2>
              <p>
                Your responses have been recorded. Attempted {answeredCount} of {questions.length} questions.
              </p>
              <p style={{ fontSize: '1.05rem', marginTop: '8px' }}>
                <strong>Sign up to unlock your full result, detailed explanations, and personalized weak-area analysis.</strong>
              </p>
              <Link to="/signup" className="btn btn-success" style={{ marginTop: '12px', padding: '12px 32px', fontSize: '1rem', borderRadius: '10px', textDecoration: 'none' }}>
                Sign Up to See Your Result
              </Link>
            </section>
          ) : (
            <section className="public-test-card">
              <div className="public-test-meta">
                <span>
                  Question {currentIndex + 1} of {questions.length}
                </span>
                <span>{current.clientNeed}{current.category ? ` · ${current.category}` : ''}</span>
                <span>Answered: {answeredCount}/{questions.length}</span>
              </div>

              {current.caseStudy && (
                <div className="public-test-case-banner">
                  <div className="public-test-case-top">
                    <span className="public-test-case-chip">Layered NGN Case Study</span>
                    <span className="public-test-case-item">
                      Case Study Item {current.caseStudy.part} of {current.caseStudy.totalParts}
                    </span>
                  </div>
                  <h3 className="public-test-case-title">{current.caseStudy.title}</h3>
                </div>
              )}

              {current.caseStudy && current.caseStudy.part > 1 && current.caseStudy.intro && (
                <details className="public-test-case-overview" open>
                  <summary>Case Overview</summary>
                  <div className="public-test-case-overview-body">{current.caseStudy.intro}</div>
                </details>
              )}

              {current.newInformation && (
                <div className="public-test-new-info">
                  <span className="public-test-new-info-tag">New Information</span>
                  <p>{current.newInformation}</p>
                </div>
              )}

              <h2 className="public-test-question">{current.questionText}</h2>

              {current.type === 'bow-tie' && (
                <div className="public-test-options">
                  {current.bowtieGroups.map((group) => (
                    <div className="public-test-bowtie-group" key={group.label}>
                      <div className="public-test-bowtie-head">
                        <span className="public-test-bowtie-label">{group.label}</span>
                        <span className="public-test-bowtie-task">{group.task}</span>
                      </div>
                      {group.options.map((opt, idx) => {
                        const letter = String.fromCharCode(65 + idx);
                        const groupAnswer = (answers[current.id] || {})[group.label];
                        const selected = group.select === 'multi'
                          ? Array.isArray(groupAnswer) && groupAnswer.includes(opt)
                          : groupAnswer === opt;
                        return (
                          <button
                            type="button"
                            key={`${current.id}-${group.label}-${letter}`}
                            className={`public-test-option ${selected ? 'selected' : ''}`}
                            onClick={() => onPickBowtie(current, group, opt)}
                          >
                            <span className="public-test-option-letter">{letter}</span>
                            <span>{opt}</span>
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              )}

              {current.type === 'cloze-dropdown' && (
                <div className="public-test-cloze">
                  <p className="public-test-cloze-instruction">{current.clozeInstruction}</p>
                  <p className="public-test-cloze-line">{renderClozeTemplate(current)}</p>
                </div>
              )}

              {(current.type === 'multiple-choice' || current.type === 'sata') && (
                <div className="public-test-options">
                  {current.options.map((opt, idx) => {
                    const letter = String.fromCharCode(65 + idx);
                    const selected = current.type === 'sata'
                      ? Array.isArray(answers[current.id]) && answers[current.id].includes(opt)
                      : answers[current.id] === opt;
                    return (
                      <button
                        type="button"
                        key={`${current.id}-${letter}`}
                        className={`public-test-option ${selected ? 'selected' : ''}`}
                        onClick={() => onPickOption(current, opt)}
                      >
                        <span className="public-test-option-letter">{letter}</span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {current.type === 'fill-blank' && (
                <div className="public-test-fill">
                  <label htmlFor={`fill-${current.id}`}>Enter your answer:</label>
                  <input
                    id={`fill-${current.id}`}
                    type="text"
                    className="form-control"
                    value={answers[current.id] || ''}
                    onChange={(e) => onFillBlank(current, e.target.value)}
                    placeholder="Type answer here"
                  />
                </div>
              )}

              <div className="public-test-actions">
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  disabled={currentIndex === 0}
                  onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
                >
                  Previous
                </button>
                {currentIndex < questions.length - 1 ? (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setCurrentIndex((prev) => Math.min(questions.length - 1, prev + 1))}
                  >
                    Next
                  </button>
                ) : (
                  <button type="button" className="btn btn-success" onClick={onSubmit}>
                    Submit Test
                  </button>
                )}
              </div>
            </section>
          )}
        </div>

        {showEmailGate && !submitted && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(2, 6, 23, 0.65)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '16px',
              zIndex: 1200
            }}
          >
            <section className="public-test-card" style={{ maxWidth: '520px', width: '100%' }}>
              <h2 className="public-test-question" style={{ marginBottom: '12px' }}>Confirm Your Signup Email</h2>
              <p className="text-muted" style={{ marginBottom: '12px' }}>
                Enter your name and email to submit and send your details.
              </p>
              <input
                type="text"
                className="form-control"
                placeholder="Your full name"
                value={submitName}
                onChange={(e) => setSubmitName(e.target.value)}
                style={{ marginBottom: '10px' }}
              />
              <input
                type="email"
                className="form-control"
                placeholder="you@example.com"
                value={submitEmail}
                onChange={(e) => setSubmitEmail(e.target.value)}
                autoFocus
              />
              <div style={{ marginTop: '12px' }}>
                <label style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', color: '#334155', fontSize: '13px' }}>
                  <input
                    type="checkbox"
                    checked={submitConsent}
                    onChange={(e) => setSubmitConsent(e.target.checked)}
                    style={{ marginTop: '2px' }}
                  />
                  <span>
                    By submitting, you consent to share your details.
                  </span>
                </label>
              </div>
              <div className="public-test-actions" style={{ marginTop: '16px' }}>
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  disabled={submitEmailLoading}
                  onClick={() => {
                    setShowEmailGate(false);
                    setSubmitName('');
                    setSubmitEmail('');
                    setSubmitConsent(false);
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-success"
                  disabled={submitEmailLoading || !submitName.trim() || !submitEmail.trim() || !submitConsent}
                  onClick={onConfirmEmailAndSubmit}
                >
                  {submitEmailLoading ? 'Submitting...' : 'Submit'}
                </button>
              </div>
            </section>
          </div>
        )}
      </main>
      {!loading && <Footer content={hasSavedConfig && config?.mode === 'structured' ? config?.sections?.footer : undefined} />}
    </>
  );
};

export default PublicKnowledgeTest;
