import React, { useEffect, useState } from 'react';
import { Sparkles, Send, Calculator, FileQuestion, ImagePlus, CheckCircle2, Trash2 } from 'lucide-react';
import { api } from '../lib/api.ts';
import { t } from '../i18n/translations.ts';
import type { AiChatMessage, Language } from '../types.ts';

interface AiTutorViewProps {
  language: Language;
}

export function AiTutorView({ language }: AiTutorViewProps) {
  const [mode, setMode] = useState<'chat' | 'solve' | 'generate'>('chat');
  const [messages, setMessages] = useState<AiChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [subject, setSubject] = useState('Mathematics & Physics');
  const [imageBase64, setImageBase64] = useState<string | undefined>();
  const [imageMimeType, setImageMimeType] = useState<string | undefined>();
  const [imagePreview, setImagePreview] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Solver output
  const [solution, setSolution] = useState<{
    title: string;
    givenData?: string[];
    formulaUsed?: string;
    steps: string[];
    finalAnswer: string;
    studyTip?: string;
  } | null>(null);

  // Generated questions output
  const [generatedQuestions, setGeneratedQuestions] = useState<
    { prompt: string; options: string[]; correctIndex: number; explanation: string }[]
  >([]);
  const [revealedAnswers, setRevealedAnswers] = useState<Record<number, boolean>>({});

  useEffect(() => {
    api.aiHistory().then((res) => setMessages(res.messages)).catch(() => {});
  }, []);

  function handleImageSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      setImagePreview(result);
      const commaIdx = result.indexOf(',');
      if (commaIdx !== -1) {
        setImageBase64(result.slice(commaIdx + 1));
        setImageMimeType(file.type || 'image/png');
      }
    };
    reader.readAsDataURL(file);
  }

  function clearImage() {
    setImageBase64(undefined);
    setImageMimeType(undefined);
    setImagePreview(undefined);
  }

  async function handleChatSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() && !imageBase64) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.aiChat({
        message: input.trim() || (language === 'km' ? 'សូមពន្យល់រូបភាពលំហាត់នេះជាជំហានៗ' : 'Solve this problem image step by step.'),
        language,
        subjectContext: subject,
        imageBase64,
        imageMimeType,
      });
      setMessages(res.messages);
      setInput('');
      clearImage();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI Tutor.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSolveSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() && !imageBase64) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.aiSolve({
        problem: input.trim(),
        subject,
        language,
        imageBase64,
        imageMimeType,
      });
      setSolution(res.solution);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to solve exercise.');
    } finally {
      setLoading(false);
    }
  }

  async function handleGenerateSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim()) return;
    setLoading(true);
    setError('');
    setRevealedAnswers({});
    try {
      const res = await api.aiGenerateQuestions({
        topic: input.trim(),
        subject,
        count: 3,
        language,
      });
      setGeneratedQuestions(res.questions);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to generate questions.');
    } finally {
      setLoading(false);
    }
  }

  const quickPrompts =
    language === 'km'
      ? [
          'ពន្យល់ច្បាប់ទី២របស់ញូតុន F = ma ជាមួយឧទាហរណ៍',
          'ដោះស្រាយសមីការ x² - 5x + 6 = 0',
          'សង្ខេបប្រវត្តិសាស្ត្រសម័យអង្គរ',
        ]
      : [
          "Explain Newton's 2nd Law F = ma with an example",
          'Solve quadratic equation x² - 5x + 6 = 0 step by step',
          'Summarize the golden age of Angkor Wat',
        ];

  return (
    <div className="space-y-4">
      {/* Mode Switcher */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 kiksma-card border border-blue-100/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#1255E8]" />
            {t(language, 'aiTutorTitle')}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">{t(language, 'aiTutorSubtitle')}</p>
        </div>

        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 shrink-0">
          <button
            type="button"
            onClick={() => setMode('chat')}
            className={`px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 ${
              mode === 'chat' ? 'bg-white dark:bg-slate-900 text-[#1255E8] shadow-sm' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{language === 'km' ? 'សួរ AI' : 'AI Chat'}</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('solve')}
            className={`px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 ${
              mode === 'solve' ? 'bg-white dark:bg-slate-900 text-[#1255E8] shadow-sm' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Calculator className="w-3.5 h-3.5" />
            <span>{language === 'km' ? 'ដោះស្រាយ' : 'Solver'}</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('generate')}
            className={`px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 ${
              mode === 'generate' ? 'bg-white dark:bg-slate-900 text-[#1255E8] shadow-sm' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <FileQuestion className="w-3.5 h-3.5" />
            <span>{language === 'km' ? 'បង្កើត Quiz' : 'Quiz Gen'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs font-semibold text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Main AI Workspace */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-6 kiksma-card border border-blue-100/80 dark:border-slate-800 space-y-4">
        {/* Quick Prompts */}
        <div className="flex flex-wrap gap-2">
          {quickPrompts.map((qp) => (
            <button
              key={qp}
              type="button"
              onClick={() => setInput(qp)}
              className="px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-slate-800 text-xs font-semibold text-[#083B9A] dark:text-blue-200 hover:bg-blue-100 transition-colors text-left"
            >
              {qp}
            </button>
          ))}
        </div>

        {/* CHAT MODE */}
        {mode === 'chat' && (
          <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
            {messages.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                {language === 'km'
                  ? 'សួរសំណួរអំពី គណិតវិទ្យា រូបវិទ្យា គីមី ភាសាខ្មែរ ឬបញ្ចូលរូបភាពលំហាត់របស់អ្នក!'
                  : 'Ask any curriculum question or upload an exercise photo for step-by-step tutoring.'}
              </div>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      m.role === 'user'
                        ? 'bg-[#1255E8] text-white rounded-br-sm'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-bl-sm'
                    }`}
                  >
                    {m.content}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* SOLVER MODE */}
        {mode === 'solve' && solution && (
          <div className="p-4 rounded-2xl bg-blue-50/70 dark:bg-slate-800/80 border border-blue-100 dark:border-slate-700 space-y-3">
            <h3 className="text-base font-extrabold text-[#083B9A] dark:text-blue-200">{solution.title}</h3>
            {solution.formulaUsed && (
              <div className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 font-mono text-xs font-bold text-[#1255E8]">
                {solution.formulaUsed}
              </div>
            )}
            <ol className="space-y-2 list-decimal list-inside text-sm text-slate-700 dark:text-slate-200">
              {solution.steps.map((st, idx) => (
                <li key={idx} className="leading-relaxed">
                  {st}
                </li>
              ))}
            </ol>
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-sm font-bold text-emerald-800 dark:text-emerald-200">
              {language === 'km' ? 'ចម្លើយចុងក្រោយ:' : 'Final Answer:'} {solution.finalAnswer}
            </div>
            {solution.studyTip && (
              <p className="text-xs text-slate-600 dark:text-slate-400">{solution.studyTip}</p>
            )}
          </div>
        )}

        {/* GENERATOR MODE */}
        {mode === 'generate' && generatedQuestions.length > 0 && (
          <div className="space-y-3">
            {generatedQuestions.map((q, idx) => (
              <div
                key={idx}
                className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2.5"
              >
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  {idx + 1}. {q.prompt}
                </div>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options.map((opt, oIdx) => (
                    <li
                      key={oIdx}
                      className={`px-3 py-2 rounded-xl text-xs border ${
                        revealedAnswers[idx] && oIdx === q.correctIndex
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-400 text-emerald-800 dark:text-emerald-200 font-bold'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {opt}
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => setRevealedAnswers((r) => ({ ...r, [idx]: !r[idx] }))}
                  className="text-xs font-bold text-[#1255E8] flex items-center gap-1"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>
                    {revealedAnswers[idx]
                      ? q.explanation
                      : language === 'km'
                      ? 'បង្ហាញចម្លើយ និងការពន្យល់'
                      : 'Show Answer & Explanation'}
                  </span>
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Input Bar */}
        <form
          onSubmit={
            mode === 'chat' ? handleChatSubmit : mode === 'solve' ? handleSolveSubmit : handleGenerateSubmit
          }
          className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800"
        >
          {imagePreview && (
            <div className="relative inline-block">
              <img src={imagePreview} alt="Uploaded problem" className="h-24 rounded-xl border border-slate-200" />
              <button
                type="button"
                onClick={clearImage}
                aria-label="Remove image"
                className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-red-600 text-white flex items-center justify-center"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Select subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200"
            >
              <option value="Mathematics">Mathematics / គណិតវិទ្យា</option>
              <option value="Physics">Physics / រូបវិទ្យា</option>
              <option value="Chemistry">Chemistry / គីមីវិទ្យា</option>
              <option value="Khmer Literature">Khmer Literature / ភាសាខ្មែរ</option>
              <option value="Biology">Biology / ជីវវិទ្យា</option>
              <option value="History">History / ប្រវត្តិសាស្ត្រ</option>
              <option value="Computer Science">Computer Science / បច្ចេកវិទ្យា</option>
            </select>

            {mode !== 'generate' && (
              <label className="cursor-pointer px-3 py-2.5 rounded-xl bg-blue-50 dark:bg-slate-800 text-xs font-bold text-[#1255E8] flex items-center gap-1.5">
                <ImagePlus className="w-4 h-4" />
                <span>{language === 'km' ? 'បញ្ចូលរូបភាព' : 'Photo'}</span>
                <input type="file" accept="image/*" onChange={handleImageSelect} className="hidden" />
              </label>
            )}
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                mode === 'generate'
                  ? language === 'km'
                    ? 'បញ្ចូលប្រធានបទដើម្បីបង្កើតសំណួរ (ឧ. ត្រីកោណកែង)...'
                    : 'Enter topic to generate quiz questions (e.g., Pythagorean Theorem)...'
                  : language === 'km'
                  ? 'វាយសំណួរ ឬលំហាត់របស់អ្នកនៅទីនេះ...'
                  : 'Ask a question or paste a math/science problem...'
              }
              className="flex-1 px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-[#1255E8]"
            />
            <button
              type="submit"
              disabled={loading}
              className="min-h-[46px] px-5 rounded-2xl bg-[#1255E8] text-white font-bold text-sm flex items-center gap-2 hover:brightness-110 disabled:opacity-50"
            >
              <span>{loading ? '...' : language === 'km' ? 'ផ្ញើ' : 'Send'}</span>
              <Send className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
