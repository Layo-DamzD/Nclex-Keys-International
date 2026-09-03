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
  return String(answerValue || '').trim() !== '';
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
  return String(answerValue || '').trim().toLowerCase() === String(question.correctAnswer || '').trim().toLowerCase();
};

const PublicKnowledgeTest = () => {
  const { config, hasSavedConfig, loading } = useLandingPageContent('home');
  const questions = useMemo(() => scatterByType(normalizeQuestions(RAW_QUESTIONS)), []);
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
          questionText: question.questionText,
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
                <span>{current.clientNeed}</span>
                <span>Answered: {answeredCount}/{questions.length}</span>
              </div>

              <h2 className="public-test-question">{current.questionText}</h2>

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
