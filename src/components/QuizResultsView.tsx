import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  CheckCircle2,
  XCircle,
  Trophy,
  BarChart3,
  Home,
  Shuffle,
  Award,
  Sparkles,
} from 'lucide-react';
import { RightTriangleDiagram } from './SubjectIcons.tsx';
import { api, enqueueOfflineSync } from '../lib/api.ts';
import { t } from '../i18n/translations.ts';
import type { Language, PublicUser, Quiz, QuizAttempt, QuizQuestion } from '../types.ts';

interface QuizResultsViewProps {
  language: Language;
  user: PublicUser;
  quizzes: Quiz[];
  initialQuizId?: string | null;
  isOffline: boolean;
  onAttemptCompleted: (newTotalPoints?: number) => void;
  onGoToLessons: () => void;
}

const TROPHY_URL = '/src/assets/images/trophy_celebration_1795887090421.jpg';

export function QuizResultsView({
  language,
  user,
  quizzes,
  initialQuizId,
  isOffline,
  onAttemptCompleted,
  onGoToLessons,
}: QuizResultsViewProps) {
  const [selectedQuiz, setSelectedQuiz] = useState<Quiz | null>(() =>
    initialQuizId ? quizzes.find((q) => q.id === initialQuizId) || quizzes[0] || null : quizzes[0] || null
  );
  const [randomizeOrder, setRandomizeOrder] = useState(false);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(600);
  const [startedAt, setStartedAt] = useState(Date.now());
  const [answersMap, setAnswersMap] = useState<
    Record<string, { selectedOptionId?: string; textAnswer?: string; matchingAnswer?: Record<string, string> }>
  >({});
  const [submitting, setSubmitting] = useState(false);
  const [latestAttempt, setLatestAttempt] = useState<QuizAttempt | null>(null);
  const [showDetailedReview, setShowDetailedReview] = useState(false);
  const [history, setHistory] = useState<QuizAttempt[]>([]);
  const [showCertificateModal, setShowCertificateModal] = useState(false);

  useEffect(() => {
    api.getQuizResults().then((res) => setHistory(res.results)).catch(() => {});
  }, [latestAttempt?.id]);

  useEffect(() => {
    if (initialQuizId) {
      const found = quizzes.find((q) => q.id === initialQuizId);
      if (found) startQuiz(found);
    }
  }, [initialQuizId]);

  const orderedQuestions: QuizQuestion[] = useMemo(() => {
    if (!selectedQuiz) return [];
    const base = [...selectedQuiz.questions];
    if (!randomizeOrder) return base;
    return base.sort((a, b) => a.id.localeCompare(b.id) * -1);
  }, [selectedQuiz, randomizeOrder]);

  // Countdown timer
  useEffect(() => {
    if (!selectedQuiz || latestAttempt) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [selectedQuiz, latestAttempt]);

  // Auto-save answers to localStorage
  useEffect(() => {
    if (!selectedQuiz) return;
    localStorage.setItem(`kiksma_quiz_draft_${selectedQuiz.id}`, JSON.stringify(answersMap));
  }, [answersMap, selectedQuiz]);

  function startQuiz(quiz: Quiz) {
    setSelectedQuiz(quiz);
    setCurrentIdx(0);
    setSecondsLeft(quiz.durationMinutes * 60);
    setStartedAt(Date.now());
    setLatestAttempt(null);
    setShowDetailedReview(false);
    try {
      const draft = localStorage.getItem(`kiksma_quiz_draft_${quiz.id}`);
      setAnswersMap(draft ? JSON.parse(draft) : {});
    } catch {
      setAnswersMap({});
    }
  }

  function formatTimer(sec: number) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  async function handleSubmitQuiz() {
    if (!selectedQuiz) return;
    setSubmitting(true);
    const durationTakenSec = Math.max(5, Math.round((Date.now() - startedAt) / 1000));
    const answersArray = selectedQuiz.questions.map((q) => ({
      questionId: q.id,
      ...(answersMap[q.id] || {}),
    }));

    try {
      if (isOffline) {
        enqueueOfflineSync({
          type: 'quiz_submit',
          payload: { quizId: selectedQuiz.id, body: { answers: answersArray, durationTakenSec } },
        });
        // Local scoring for immediate offline feedback
        let score = 0;
        const evaluated = selectedQuiz.questions.map((q) => {
          const sub = answersMap[q.id];
          let isCorrect = false;
          let correctDisplayKm = '';
          let correctDisplayEn = '';
          if (q.options) {
            const c = q.options.find((o) => o.isCorrect);
            correctDisplayKm = c?.labelKm || '';
            correctDisplayEn = c?.labelEn || '';
            isCorrect = Boolean(c && sub?.selectedOptionId === c.id);
          } else if (q.correctTextAnswer) {
            correctDisplayKm = q.correctTextAnswer;
            correctDisplayEn = q.correctTextAnswer;
            isCorrect = (sub?.textAnswer || '').trim().toLowerCase() === q.correctTextAnswer.toLowerCase();
          }
          if (isCorrect) score += 1;
          return {
            questionId: q.id,
            ...sub,
            isCorrect,
            correctDisplayKm,
            correctDisplayEn,
            explanationKm: q.explanationKm,
            explanationEn: q.explanationEn,
            promptKm: q.promptKm,
            promptEn: q.promptEn,
          };
        });
        const total = selectedQuiz.questions.length;
        const pct = Math.round((score / total) * 100);
        setLatestAttempt({
          id: `offline-${Date.now()}`,
          userId: user.id,
          quizId: selectedQuiz.id,
          quizTitleKm: selectedQuiz.titleKm,
          quizTitleEn: selectedQuiz.titleEn,
          score,
          total,
          percentage: pct,
          passed: pct >= 60,
          pointsEarned: score * 15,
          durationTakenSec,
          createdAt: new Date().toISOString(),
          answers: evaluated,
        });
      } else {
        const res = await api.submitQuiz(selectedQuiz.id, {
          answers: answersArray,
          durationTakenSec,
        });
        localStorage.removeItem(`kiksma_quiz_draft_${selectedQuiz.id}`);
        setLatestAttempt(res.attempt);
        onAttemptCompleted(res.totalPoints);
      }
    } finally {
      setSubmitting(false);
    }
  }

  // -------------------------------------------------------------------------
  // SCREEN 6: RESULTS & ACHIEVEMENT CELEBRATION
  // -------------------------------------------------------------------------
  if (latestAttempt) {
    return (
      <div className="max-w-2xl mx-auto space-y-5">
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 kiksma-card border border-blue-100 dark:border-slate-800 text-center space-y-5">
          <div className="w-40 h-40 mx-auto rounded-full overflow-hidden shadow-lg border-4 border-amber-200">
            <img
              src={TROPHY_URL}
              alt="Achievement trophy celebration"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>

          <div>
            <h2 className="text-3xl font-extrabold text-[#F59E0B]">
              {latestAttempt.passed ? t(language, 'resultSuccess') : t(language, 'resultTryAgain')}
            </h2>
            <p className="text-lg font-bold text-slate-700 dark:text-slate-200 mt-1">
              {t(language, 'youScored')}
            </p>
            <div className="text-4xl font-extrabold text-slate-900 dark:text-white mt-2 tabular-nums">
              {latestAttempt.score} / {latestAttempt.total}
            </div>
            <div className="text-2xl font-extrabold text-[#20C66B] mt-1 tabular-nums">
              ({latestAttempt.percentage}%)
            </div>
          </div>

          {/* Warm Cream Total Score Card (Exact Screen 6 Match) */}
          <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-2xl p-4 flex items-center justify-center gap-4">
            <div className="w-12 h-12 rounded-full bg-[#FFC928] text-white flex items-center justify-center shadow">
              <Trophy className="w-6 h-6" />
            </div>
            <div className="text-left">
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {t(language, 'yourTotalPoints')}
              </div>
              <div className="text-xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                {user.totalPoints} {t(language, 'pointsUnit')} (+{latestAttempt.pointsEarned})
              </div>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <button
              type="button"
              onClick={() => setShowDetailedReview((v) => !v)}
              className="w-full min-h-[48px] rounded-2xl bg-gradient-to-r from-[#1255E8] to-[#083B9A] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md shadow-blue-600/20"
            >
              <BarChart3 className="w-4 h-4" />
              <span>{t(language, 'viewDetailedAnswers')}</span>
            </button>

            {latestAttempt.percentage >= 80 && (
              <button
                type="button"
                onClick={() => setShowCertificateModal(true)}
                className="w-full min-h-[46px] rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 text-amber-800 dark:text-amber-200 font-bold text-sm flex items-center justify-center gap-2"
              >
                <Award className="w-4 h-4" />
                <span>{language === 'km' ? 'បើកមើលវិញ្ញាបនបត្រ' : 'View Earned Certificate'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onGoToLessons}
              className="w-full min-h-[48px] rounded-2xl bg-[#20C66B] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20"
            >
              <Home className="w-4 h-4" />
              <span>{t(language, 'backToLessons')}</span>
            </button>
          </div>
        </div>

        {/* Detailed Explanations */}
        {showDetailedReview && (
          <div className="space-y-3">
            {latestAttempt.answers.map((ans) => (
              <div
                key={ans.questionId}
                className="bg-white dark:bg-slate-900 rounded-2xl p-4 kiksma-card border border-slate-200 dark:border-slate-800 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {language === 'km' ? ans.promptKm : ans.promptEn}
                  </p>
                  {ans.isCorrect ? (
                    <CheckCircle2 className="w-5 h-5 text-[#20C66B] shrink-0" />
                  ) : (
                    <XCircle className="w-5 h-5 text-red-500 shrink-0" />
                  )}
                </div>
                <div className="text-xs font-semibold text-[#1255E8] dark:text-blue-300">
                  {language === 'km' ? 'ចម្លើយត្រឹមត្រូវ:' : 'Correct Answer:'}{' '}
                  {language === 'km' ? ans.correctDisplayKm : ans.correctDisplayEn}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {language === 'km' ? ans.explanationKm : ans.explanationEn}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* Certificate Preview Modal */}
        {showCertificateModal && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full p-6 border-4 border-amber-300 text-center space-y-4">
              <Award className="w-14 h-14 text-amber-500 mx-auto" />
              <div className="text-xs font-bold text-[#1255E8]">KIKSMA LEARNING ACADEMY</div>
              <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">
                {language === 'km' ? 'វិញ្ញាបនបត្របញ្ជាក់សមត្ថភាព' : 'Certificate of Achievement'}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {language === 'km' ? 'ប្រគល់ជូនសិស្ស' : 'Awarded to'}{' '}
                <strong className="text-slate-900 dark:text-white">
                  {language === 'km' ? user.nameKm : user.nameEn}
                </strong>
              </p>
              <p className="text-xs text-slate-500">
                {language === 'km' ? latestAttempt.quizTitleKm : latestAttempt.quizTitleEn} · {latestAttempt.percentage}%
              </p>
              <button
                type="button"
                onClick={() => setShowCertificateModal(false)}
                className="w-full py-2.5 rounded-xl bg-[#1255E8] text-white font-bold text-sm"
              >
                {language === 'km' ? 'បិទ' : 'Close'}
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // SCREEN 5: ACTIVE QUIZ RUNNER + QUIZ SELECTOR
  // -------------------------------------------------------------------------
  const currentQ = orderedQuestions[currentIdx];
  const progressPct = orderedQuestions.length > 0 ? Math.round(((currentIdx + 1) / orderedQuestions.length) * 100) : 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Main Quiz Runner (Matches Screen 5) */}
      <div className="lg:col-span-8 space-y-4">
        {selectedQuiz && currentQ ? (
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 kiksma-card border border-blue-100 dark:border-slate-800 space-y-5">
            {/* Quiz Header & Timer */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                  {language === 'km' ? selectedQuiz.titleKm : selectedQuiz.titleEn}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {currentQ.type.replace('_', ' ')}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRandomizeOrder((r) => !r)}
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1 ${
                    randomizeOrder
                      ? 'bg-blue-50 dark:bg-slate-800 border-[#1255E8] text-[#1255E8]'
                      : 'border-slate-200 dark:border-slate-700 text-slate-500'
                  }`}
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  <span>{language === 'km' ? 'ចម្រុះ' : 'Shuffle'}</span>
                </button>
                <div className="px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-slate-800 text-[#1255E8] dark:text-blue-300 text-xs font-mono font-bold tabular-nums flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{formatTimer(secondsLeft)}</span>
                </div>
              </div>
            </div>

            {/* Progress Bar (Matches Screen 5 Green Progress Bar + 3/10) */}
            <div className="space-y-1.5">
              <div className="flex justify-end text-xs font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                {currentIdx + 1} / {orderedQuestions.length}
              </div>
              <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#20C66B] transition-all"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {/* Question Prompt & Optional Diagram */}
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white leading-snug">
                {language === 'km' ? currentQ.promptKm : currentQ.promptEn}
              </h3>

              {currentQ.diagramType === 'right_triangle' && (
                <div className="flex justify-center py-2 bg-slate-50/70 dark:bg-slate-800/50 rounded-2xl">
                  <RightTriangleDiagram />
                </div>
              )}
            </div>

            {/* Question Input by Type */}
            {(currentQ.type === 'multiple_choice' ||
              currentQ.type === 'true_false' ||
              currentQ.type === 'image_based') && (
              <div className="space-y-2.5">
                {(currentQ.options || []).map((opt) => {
                  const isSelected = answersMap[currentQ.id]?.selectedOptionId === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        setAnswersMap((prev) => ({
                          ...prev,
                          [currentQ.id]: { ...prev[currentQ.id], selectedOptionId: opt.id },
                        }))
                      }
                      className={`w-full min-h-[50px] px-4 py-3 rounded-2xl border text-left flex items-center gap-3 transition-all ${
                        isSelected
                          ? 'bg-blue-50 dark:bg-blue-950/50 border-[#1255E8] text-[#083B9A] dark:text-blue-200 font-bold'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-300'
                      }`}
                    >
                      <span
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                          isSelected ? 'border-[#1255E8] bg-[#1255E8] text-white' : 'border-slate-300 dark:border-slate-600'
                        }`}
                      >
                        {isSelected && <CheckCircle2 className="w-3.5 h-3.5" />}
                      </span>
                      <span className="text-sm">{language === 'km' ? opt.labelKm : opt.labelEn}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {(currentQ.type === 'fill_blank' || currentQ.type === 'short_answer') && (
              <div>
                <input
                  type="text"
                  value={answersMap[currentQ.id]?.textAnswer || ''}
                  onChange={(e) =>
                    setAnswersMap((prev) => ({
                      ...prev,
                      [currentQ.id]: { ...prev[currentQ.id], textAnswer: e.target.value },
                    }))
                  }
                  placeholder={language === 'km' ? 'វាយចម្លើយរបស់អ្នកនៅទីនេះ...' : 'Type your answer here...'}
                  className="w-full px-4 py-3 rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#1255E8]"
                />
              </div>
            )}

            {currentQ.type === 'matching' && currentQ.matchingPairs && (
              <div className="space-y-3">
                {currentQ.matchingPairs.map((pair) => {
                  const selectedMatch = answersMap[currentQ.id]?.matchingAnswer?.[pair.leftEn] || '';
                  return (
                    <div
                      key={pair.leftEn}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                    >
                      <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
                        {language === 'km' ? pair.leftKm : pair.leftEn}
                      </span>
                      <select
                        value={selectedMatch}
                        onChange={(e) =>
                          setAnswersMap((prev) => ({
                            ...prev,
                            [currentQ.id]: {
                              ...prev[currentQ.id],
                              matchingAnswer: {
                                ...(prev[currentQ.id]?.matchingAnswer || {}),
                                [pair.leftEn]: e.target.value,
                              },
                            },
                          }))
                        }
                        className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-semibold"
                      >
                        <option value="">{language === 'km' ? 'ជ្រើសរើស...' : 'Select match...'}</option>
                        {currentQ.matchingPairs!.map((opt) => (
                          <option key={opt.rightEn} value={opt.rightEn}>
                            {language === 'km' ? opt.rightKm : opt.rightEn}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Previous / Next / Submit Footer (Matches Screen 5) */}
            <div className="grid grid-cols-2 gap-3 pt-3">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="min-h-[48px] rounded-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold text-sm disabled:opacity-40 flex items-center justify-center gap-1.5"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>{t(language, 'prevBtn')}</span>
              </button>

              {currentIdx < orderedQuestions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentIdx((i) => Math.min(orderedQuestions.length - 1, i + 1))}
                  className="min-h-[48px] rounded-full bg-gradient-to-r from-[#1255E8] to-[#083B9A] text-white font-bold text-sm flex items-center justify-center gap-1.5 shadow-md shadow-blue-600/20"
                >
                  <span>{t(language, 'nextBtn')}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleSubmitQuiz}
                  className="min-h-[48px] rounded-full bg-[#20C66B] text-white font-bold text-sm flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/20 disabled:opacity-60"
                >
                  <span>{submitting ? '...' : t(language, 'submitQuiz')}</span>
                </button>
              )}
            </div>
          </div>
        ) : null}
      </div>

      {/* Quiz Selector & Exam History Sidebar */}
      <div className="lg:col-span-4 space-y-4">
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 kiksma-card border border-blue-100/80 dark:border-slate-800 space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#1255E8]" />
            {language === 'km' ? 'វិញ្ញាសាប្រឡងដែលមាន' : 'Available Examinations'}
          </h3>
          <div className="space-y-2">
            {quizzes.map((q) => (
              <button
                key={q.id}
                type="button"
                onClick={() => startQuiz(q)}
                className={`w-full text-left p-3 rounded-2xl border transition-colors ${
                  selectedQuiz?.id === q.id
                    ? 'bg-blue-50 dark:bg-blue-950/40 border-[#1255E8]'
                    : 'bg-slate-50 dark:bg-slate-800/60 border-transparent hover:border-blue-200'
                }`}
              >
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  {language === 'km' ? q.titleKm : q.titleEn}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                  {q.questions.length} {language === 'km' ? 'សំណួរ' : 'questions'} · {q.durationMinutes}{' '}
                  {t(language, 'minutes')}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Recent Exam History */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 kiksma-card border border-blue-100/80 dark:border-slate-800 space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            {language === 'km' ? 'ប្រវត្តិការប្រឡង' : 'Examination History'}
          </h3>
          {history.length === 0 ? (
            <p className="text-xs text-slate-500">{language === 'km' ? 'មិនទាន់មានប្រវត្តិទេ' : 'No attempts yet.'}</p>
          ) : (
            <div className="space-y-2">
              {history.slice(0, 5).map((h) => (
                <div
                  key={h.id}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                      {language === 'km' ? h.quizTitleKm : h.quizTitleEn}
                    </div>
                    <div className="text-[11px] text-slate-500">{h.createdAt.slice(0, 10)}</div>
                  </div>
                  <span
                    className={`font-bold tabular-nums shrink-0 ${
                      h.passed ? 'text-[#20C66B]' : 'text-amber-600'
                    }`}
                  >
                    {h.percentage}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
