import React, { useState } from 'react';
import { CheckCircle2, Play, Lock, Mail, User, GraduationCap, School, ArrowRight, Eye, EyeOff, Globe } from 'lucide-react';
import { api, setStoredAuth } from '../lib/api.ts';
import { t } from '../i18n/translations.ts';
import type { Language, PublicUser } from '../types.ts';

interface WelcomeAuthScreenProps {
  language: Language;
  onToggleLanguage: () => void;
  onAuthenticated: (user: PublicUser) => void;
}

const LOGO_URL = '/src/assets/images/kiksma_logo_emblem_1795887088234.jpg';

export function WelcomeAuthScreen({ language, onToggleLanguage, onAuthenticated }: WelcomeAuthScreenProps) {
  const [authMode, setAuthMode] = useState<'welcome' | 'login' | 'register' | 'forgot'>('welcome');
  const [slideIndex, setSlideIndex] = useState(0);
  const [email, setEmail] = useState('sok_vanna@gmail.com');
  const [password, setPassword] = useState('Student@123');
  const [nameKm, setNameKm] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [grade, setGrade] = useState('ថ្នាក់ទី ១០');
  const [school, setSchool] = useState('វិទ្យាល័យព្រះស៊ីសុវត្ថិ');
  const [role, setRole] = useState<'student' | 'teacher'>('student');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const slides = [
    {
      titleKm: 'សិក្សាដើម្បីអនាគតល្អ!',
      titleEn: 'Learn for a Brighter Future!',
      bullets: [t(language, 'splashBullet1'), t(language, 'splashBullet2'), t(language, 'splashBullet3')],
    },
    {
      titleKm: 'មេរៀនវីដេអូ និង AI ជំនួយការ',
      titleEn: 'HD Video Lessons & AI Tutor',
      bullets: [
        language === 'km' ? 'ពន្យល់មេរៀន និងដោះស្រាយលំហាត់ជាជំហានៗ' : 'Step-by-step Gemini AI math & science solver',
        language === 'km' ? 'មានអក្សររត់ភាសាខ្មែរ និងអង់គ្លេស' : 'Bilingual Khmer & English subtitles',
        language === 'km' ? 'អាចរក្សាទុកមេរៀនរៀន Offline' : 'Offline lesson & quiz caching',
      ],
    },
  ];

  async function handleQuickStart() {
    setLoading(true);
    setError('');
    try {
      const res = await api.login('sok_vanna@gmail.com', 'Student@123');
      setStoredAuth(res.accessToken, res.refreshToken, res.user);
      onAuthenticated(res.user);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to sign in');
    } finally {
      setLoading(false);
    }
  }

  async function handleLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.login(email, password);
      setStoredAuth(res.accessToken, res.refreshToken, res.user);
      onAuthenticated(res.user);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Sign in failed');
    } finally {
      setLoading(false);
    }
  }

  async function handleRegisterSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.register({
        email,
        password,
        nameKm: nameKm || nameEn,
        nameEn: nameEn || nameKm,
        grade,
        school,
        role,
      });
      setStoredAuth(res.accessToken, res.refreshToken, res.user);
      onAuthenticated(res.user);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    setNotice('');
    try {
      const res = await api.forgotPassword(email, password);
      setNotice(res.message);
      setAuthMode('login');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to reset password');
    } finally {
      setLoading(false);
    }
  }

  function fillDemoCredentials(presetEmail: string, presetPass: string) {
    setEmail(presetEmail);
    setPassword(presetPass);
    setAuthMode('login');
    setError('');
  }

  return (
    <div className="min-h-screen kiksma-splash-rays relative overflow-hidden flex flex-col justify-between">
      {/* Top Language Toggle */}
      <div className="w-full max-w-6xl mx-auto px-4 pt-4 flex items-center justify-between relative z-10">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#083B9A] dark:text-blue-200">
          <span>KIKSMA Education Platform</span>
        </div>
        <button
          type="button"
          onClick={onToggleLanguage}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/85 dark:bg-slate-800/85 border border-blue-200/80 dark:border-slate-700 text-xs font-semibold text-[#083B9A] dark:text-blue-200 shadow-sm hover:bg-white transition-colors min-h-[40px]"
        >
          <Globe className="w-4 h-4 text-[#1255E8]" />
          <span>{language === 'km' ? 'ខ្មែរ / EN' : 'EN / ខ្មែរ'}</span>
        </button>
      </div>

      {/* Main Content */}
      <div className="flex-1 w-full max-w-5xl mx-auto px-4 py-6 flex items-center justify-center relative z-10">
        {authMode === 'welcome' ? (
          <div className="w-full grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            {/* Left / Top Brand Showcase (Screen 1 Exact Composition) */}
            <div className="flex flex-col items-center text-center">
              <div className="w-36 h-36 sm:w-44 sm:h-44 rounded-3xl overflow-hidden bg-white shadow-xl shadow-blue-500/15 border border-blue-100 dark:border-slate-700 mb-5">
                <img
                  src={LOGO_URL}
                  alt="KIKSMA Learning emblem"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>

              <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[#083B9A] dark:text-white leading-none">
                KIKSMA
              </h1>
              <p className="text-2xl sm:text-3xl font-bold italic text-[#F59E0B] mt-1">Learning</p>

              <p className="mt-4 text-xl sm:text-2xl font-bold text-[#083B9A] dark:text-blue-200 text-balance">
                {language === 'km' ? slides[slideIndex].titleKm : slides[slideIndex].titleEn}
              </p>

              <ul className="mt-5 space-y-2.5 text-left w-full max-w-xs">
                {slides[slideIndex].bullets.map((item) => (
                  <li key={item} className="flex items-center gap-3 text-slate-800 dark:text-slate-200 font-medium text-base">
                    <CheckCircle2 className="w-5 h-5 text-[#20C66B] shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              {/* Slide switcher */}
              <div className="flex items-center gap-2 mt-5">
                {slides.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`Slide ${idx + 1}`}
                    onClick={() => setSlideIndex(idx)}
                    className={`h-2.5 rounded-full transition-all ${
                      slideIndex === idx ? 'w-7 bg-[#1255E8]' : 'w-2.5 bg-blue-300 dark:bg-slate-600'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Right / Bottom Action Card */}
            <div className="w-full max-w-md mx-auto bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-3xl p-6 sm:p-8 kiksma-card border border-blue-100 dark:border-slate-800">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white text-center mb-2">
                {language === 'km' ? 'ចាប់ផ្តើមការសិក្សាថ្ងៃនេះ' : 'Begin Your Smart Learning'}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 text-center mb-6">
                {language === 'km'
                  ? 'ប្រព័ន្ធសិក្សាឌីជីថលសម្រាប់សិស្សវិទ្យាល័យ គ្រូបង្រៀន និងអ្នកគ្រប់គ្រង'
                  : 'Complete bilingual platform for Students, Teachers, and Administrators.'}
              </p>

              {error && (
                <div className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300">
                  {error}
                </div>
              )}

              <div className="space-y-3">
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleQuickStart}
                  className="w-full min-h-[50px] px-6 py-3 rounded-full bg-gradient-to-r from-[#1255E8] to-[#083B9A] text-white font-bold text-base shadow-lg shadow-blue-600/25 hover:brightness-110 active:scale-[0.99] transition-all flex items-center justify-center gap-2.5 disabled:opacity-60"
                >
                  <span>{loading ? '...' : t(language, 'startUsing')}</span>
                  <Play className="w-4 h-4 fill-current" />
                </button>

                <button
                  type="button"
                  onClick={() => setAuthMode('login')}
                  className="w-full min-h-[50px] px-6 py-3 rounded-full bg-white dark:bg-slate-800 border-2 border-[#1255E8] text-[#1255E8] dark:text-blue-300 font-bold text-base hover:bg-blue-50 dark:hover:bg-slate-700 transition-colors"
                >
                  {t(language, 'signIn')}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setEmail('');
                    setPassword('');
                    setAuthMode('register');
                  }}
                  className="w-full py-2.5 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-[#1255E8] transition-colors"
                >
                  {t(language, 'register')}
                </button>
              </div>

              <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 text-center mb-3">
                  {language === 'km' ? 'សាកល្បងគណនីតាមតួនាទី (Role Demo)' : 'Quick Role Access'}
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => fillDemoCredentials('sok_vanna@gmail.com', 'Student@123')}
                    className="px-2 py-2 rounded-xl bg-blue-50 dark:bg-slate-800 text-xs font-semibold text-[#1255E8] dark:text-blue-300 hover:bg-blue-100 transition-colors"
                  >
                    {language === 'km' ? 'សិស្ស' : 'Student'}
                  </button>
                  <button
                    type="button"
                    onClick={() => fillDemoCredentials('teacher@kiksma.edu.kh', 'Teacher@123')}
                    className="px-2 py-2 rounded-xl bg-emerald-50 dark:bg-slate-800 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 transition-colors"
                  >
                    {language === 'km' ? 'គ្រូបង្រៀន' : 'Teacher'}
                  </button>
                  <button
                    type="button"
                    onClick={() => fillDemoCredentials('admin@kiksma.edu.kh', 'Admin@123')}
                    className="px-2 py-2 rounded-xl bg-amber-50 dark:bg-slate-800 text-xs font-semibold text-amber-700 dark:text-amber-300 hover:bg-amber-100 transition-colors"
                  >
                    {language === 'km' ? 'អ្នកគ្រប់គ្រង' : 'Admin'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 kiksma-card border border-blue-100 dark:border-slate-800">
            <div className="flex items-center justify-between mb-6">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('welcome');
                  setError('');
                }}
                className="text-sm font-semibold text-[#1255E8] hover:underline"
              >
                ← {language === 'km' ? 'ត្រឡប់ក្រោយ' : 'Back'}
              </button>
              <span className="text-sm font-bold text-[#083B9A] dark:text-blue-200">KIKSMA Learning</span>
            </div>

            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-1">
              {authMode === 'login'
                ? t(language, 'signIn')
                : authMode === 'register'
                ? t(language, 'register')
                : t(language, 'forgotPassword')}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
              {authMode === 'login'
                ? language === 'km'
                  ? 'បញ្ចូលអ៊ីមែល និងពាក្យសម្ងាត់របស់អ្នក'
                  : 'Enter your email and password to continue'
                : authMode === 'register'
                ? language === 'km'
                  ? 'បង្កើតគណនីសិក្សាថ្មីសម្រាប់សិស្ស ឬគ្រូបង្រៀន'
                  : 'Create your student or teacher account'
                : language === 'km'
                ? 'កំណត់ពាក្យសម្ងាត់ថ្មីសម្រាប់គណនីរបស់អ្នក'
                : 'Reset your account password securely'}
            </p>

            {error && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300">
                {error}
              </div>
            )}
            {notice && (
              <div className="mb-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-sm text-emerald-700 dark:text-emerald-300">
                {notice}
              </div>
            )}

            <form
              onSubmit={
                authMode === 'login'
                  ? handleLoginSubmit
                  : authMode === 'register'
                  ? handleRegisterSubmit
                  : handleForgotSubmit
              }
              className="space-y-4"
            >
              {authMode === 'register' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        {language === 'km' ? 'ឈ្មោះ (ខ្មែរ)' : 'Khmer Name'}
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                        <input
                          type="text"
                          required
                          value={nameKm}
                          onChange={(e) => setNameKm(e.target.value)}
                          placeholder="សុខ ដារ៉ា"
                          className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        {language === 'km' ? 'ឈ្មោះ (អង់គ្លេស)' : 'English Name'}
                      </label>
                      <input
                        type="text"
                        required
                        value={nameEn}
                        onChange={(e) => setNameEn(e.target.value)}
                        placeholder="Sok Dara"
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        {language === 'km' ? 'កម្រិតថ្នាក់' : 'Grade'}
                      </label>
                      <div className="relative">
                        <GraduationCap className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                        <input
                          type="text"
                          value={grade}
                          onChange={(e) => setGrade(e.target.value)}
                          className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        {language === 'km' ? 'តួនាទី' : 'Role'}
                      </label>
                      <select
                        value={role}
                        onChange={(e) => setRole(e.target.value as 'student' | 'teacher')}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                      >
                        <option value="student">{language === 'km' ? 'សិស្ស' : 'Student'}</option>
                        <option value="teacher">{language === 'km' ? 'គ្រូបង្រៀន' : 'Teacher'}</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      {language === 'km' ? 'សាលារៀន' : 'School'}
                    </label>
                    <div className="relative">
                      <School className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                      <input
                        type="text"
                        value={school}
                        onChange={(e) => setSchool(e.target.value)}
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="sok_vanna@gmail.com"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  {authMode === 'forgot'
                    ? language === 'km'
                      ? 'ពាក្យសម្ងាត់ថ្មី'
                      : 'New Password'
                    : language === 'km'
                    ? 'ពាក្យសម្ងាត់'
                    : 'Password'}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-10 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label="Toggle password visibility"
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-[#1255E8] to-[#083B9A] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md shadow-blue-600/20 hover:brightness-110 transition-all disabled:opacity-60"
              >
                <span>
                  {loading
                    ? '...'
                    : authMode === 'login'
                    ? t(language, 'signIn')
                    : authMode === 'register'
                    ? t(language, 'register')
                    : language === 'km'
                    ? 'ផ្លាស់ប្តូរពាក្យសម្ងាត់'
                    : 'Reset Password'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="mt-5 flex items-center justify-between text-xs font-semibold">
              {authMode !== 'register' ? (
                <button
                  type="button"
                  onClick={() => setAuthMode('register')}
                  className="text-[#1255E8] hover:underline"
                >
                  {t(language, 'register')}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setAuthMode('login')}
                  className="text-[#1255E8] hover:underline"
                >
                  {t(language, 'signIn')}
                </button>
              )}
              {authMode === 'login' && (
                <button
                  type="button"
                  onClick={() => setAuthMode('forgot')}
                  className="text-slate-500 hover:text-[#1255E8]"
                >
                  {t(language, 'forgotPassword')}
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Angkor Wat Horizon Footer Silhouette (Screen 1 Bottom Motif) */}
      <div className="w-full pointer-events-none select-none relative z-0 opacity-35 dark:opacity-20">
        <svg viewBox="0 0 1200 110" className="w-full h-16 sm:h-24 preserve-3d" preserveAspectRatio="none" aria-hidden="true">
          <path
            d="M0,110 L0,85 L220,85 L260,68 L290,85 L430,85 L460,54 L490,85 L540,85 L575,30 L600,12 L625,30 L660,85 L710,85 L740,54 L770,85 L910,85 L940,68 L980,85 L1200,85 L1200,110 Z"
            fill="#1255E8"
            fillOpacity="0.45"
          />
          <path d="M0,110 Q320,76 600,104 T1200,92 L1200,110 Z" fill="#083B9A" fillOpacity="0.65" />
        </svg>
      </div>
    </div>
  );
}
