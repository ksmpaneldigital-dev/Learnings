import React from 'react';
import {
  BookOpen,
  Play,
  ClipboardCheck,
  BarChart3,
  Trophy,
  Settings,
  Star,
  Flame,
  Sparkles,
  ChevronRight,
  Clock,
  CheckCircle,
} from 'lucide-react';
import { t } from '../i18n/translations.ts';
import type { Language, LearningAnalytics, Lesson, PublicUser } from '../types.ts';

export type NavTab = 'home' | 'lessons' | 'quiz' | 'progress' | 'profile' | 'ai';

interface HomeDashboardProps {
  user: PublicUser;
  language: Language;
  analytics: LearningAnalytics;
  lessons: Lesson[];
  onNavigate: (tab: NavTab) => void;
  onOpenLesson: (lesson: Lesson) => void;
  onStartContestQuiz: () => void;
  onUpdateGrade: (grade: string) => void;
}

const HERO_STUDENTS_URL = '/src/assets/images/hero_students_banner_1795887089996.jpg';
const ANGKOR_THUMB_URL = '/src/assets/images/angkor_history_thumb_1795887090621.jpg';

export function HomeDashboard({
  user,
  language,
  analytics,
  lessons,
  onNavigate,
  onOpenLesson,
  onStartContestQuiz,
  onUpdateGrade,
}: HomeDashboardProps) {
  const popularLesson = lessons.find((l) => l.id === 'les-khmer-history') || lessons[0];
  const resumeLesson = lessons.find((l) => l.id === 'les-physics-motion') || lessons[1] || lessons[0];
  const goalPct = Math.min(100, Math.round((analytics.dailyMinutes / (user.dailyGoalMinutes || 45)) * 100));

  const featureTiles = [
    {
      id: 'lessons',
      label: t(language, 'tileLessons'),
      sub: t(language, 'tileLessonsSub'),
      icon: BookOpen,
      bg: 'bg-sky-100 dark:bg-sky-950/60',
      iconColor: 'text-[#1255E8] dark:text-sky-300',
      onClick: () => onNavigate('lessons'),
    },
    {
      id: 'videos',
      label: t(language, 'tileVideos'),
      sub: t(language, 'tileVideosSub'),
      icon: Play,
      bg: 'bg-rose-100 dark:bg-rose-950/60',
      iconColor: 'text-rose-600 dark:text-rose-300',
      onClick: () => {
        if (resumeLesson) onOpenLesson(resumeLesson);
        else onNavigate('lessons');
      },
    },
    {
      id: 'quiz',
      label: t(language, 'tileQuiz'),
      sub: t(language, 'tileQuizSub'),
      icon: ClipboardCheck,
      bg: 'bg-emerald-100 dark:bg-emerald-950/60',
      iconColor: 'text-[#20C66B] dark:text-emerald-300',
      onClick: () => onNavigate('quiz'),
    },
    {
      id: 'scores',
      label: t(language, 'tileScores'),
      sub: t(language, 'tileScoresSub'),
      icon: BarChart3,
      bg: 'bg-amber-100 dark:bg-amber-950/60',
      iconColor: 'text-amber-600 dark:text-amber-300',
      onClick: () => onNavigate('progress'),
    },
    {
      id: 'contest',
      label: t(language, 'tileContest'),
      sub: t(language, 'tileContestSub'),
      icon: Trophy,
      bg: 'bg-indigo-100 dark:bg-indigo-950/60',
      iconColor: 'text-indigo-600 dark:text-indigo-300',
      onClick: onStartContestQuiz,
    },
    {
      id: 'settings',
      label: t(language, 'tileSettings'),
      sub: t(language, 'tileSettingsSub'),
      icon: Settings,
      bg: 'bg-teal-100 dark:bg-teal-950/60',
      iconColor: 'text-teal-600 dark:text-teal-300',
      onClick: () => onNavigate('profile'),
    },
  ];

  return (
    <div className="space-y-5">
      {/* Top Student Profile Summary Strip (Matches Screen 2) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 kiksma-card border border-blue-100/80 dark:border-slate-800 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src={user.avatarUrl}
            alt={language === 'km' ? user.nameKm : user.nameEn}
            referrerPolicy="no-referrer"
            className="w-12 h-12 rounded-full object-cover border-2 border-[#1255E8]/25 shrink-0"
          />
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate">
              {language === 'km' ? user.nameKm : user.nameEn}
            </h2>
            <div className="flex items-center gap-2">
              <select
                aria-label="Student grade"
                value={user.grade}
                onChange={(e) => onUpdateGrade(e.target.value)}
                className="text-xs font-medium text-slate-500 dark:text-slate-400 bg-transparent border-none p-0 focus:outline-none cursor-pointer"
              >
                <option value="ថ្នាក់ទី ១០">{language === 'km' ? 'ថ្នាក់ទី ១០' : 'Grade 10'}</option>
                <option value="ថ្នាក់ទី ១១">{language === 'km' ? 'ថ្នាក់ទី ១១' : 'Grade 11'}</option>
                <option value="ថ្នាក់ទី ១២">{language === 'km' ? 'ថ្នាក់ទី ១២' : 'Grade 12'}</option>
                <option value="ថ្នាក់ទី ៩">{language === 'km' ? 'ថ្នាក់ទី ៩' : 'Grade 9'}</option>
              </select>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 bg-amber-50 dark:bg-amber-950/40 px-3.5 py-2 rounded-2xl border border-amber-200/70 dark:border-amber-800/60 shrink-0">
          <Star className="w-6 h-6 text-[#FFC928] fill-[#FFC928]" />
          <div className="text-right">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 leading-tight">
              {t(language, 'totalPoints')}
            </div>
            <div className="text-lg font-extrabold text-[#083B9A] dark:text-amber-300 tabular-nums leading-tight">
              {user.totalPoints}
            </div>
          </div>
        </div>
      </div>

      {/* Desktop 2-Col / Mobile Stack Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Hero Promo Banner (Matches Screen 2 Royal Blue Banner) */}
        <div className="lg:col-span-7 relative rounded-3xl overflow-hidden kiksma-header-gradient text-white kiksma-card min-h-[175px] flex items-center">
          <div className="grid grid-cols-12 w-full items-center">
            <div className="col-span-5 h-full min-h-[175px] relative">
              <img
                src={HERO_STUDENTS_URL}
                alt="Cambodian students smiling with books"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-transparent to-[#0E47C8]" />
            </div>
            <div className="col-span-7 p-4 sm:p-6 flex flex-col justify-center items-start gap-3">
              <h1 className="text-lg sm:text-2xl font-extrabold leading-snug text-balance">
                {t(language, 'heroBannerTitle')}
              </h1>
              <button
                type="button"
                onClick={() => onNavigate('lessons')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#FFC928] text-[#083B9A] font-extrabold text-xs sm:text-sm shadow-md hover:brightness-105 active:scale-[0.98] transition-all whitespace-nowrap"
              >
                <span>{t(language, 'startNow')}</span>
                <Play className="w-3.5 h-3.5 fill-current" />
              </button>
            </div>
          </div>
        </div>

        {/* Daily Learning Goal & AI Tutor Quick Launch */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 kiksma-card border border-blue-100/80 dark:border-slate-800">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#1255E8]" />
                {t(language, 'dailyGoal')}
              </span>
              <span className="text-xs font-bold text-[#1255E8] dark:text-blue-300 tabular-nums">
                {analytics.dailyMinutes} / {user.dailyGoalMinutes} {t(language, 'minutes')}
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#20C66B] to-[#1255E8] transition-all"
                style={{ width: `${goalPct}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              {language === 'km'
                ? `អ្នកសម្រេចបាន ${goalPct}% នៃគោលដៅថ្ងៃនេះ — បន្តខិតខំប្រឹងប្រែង!`
                : `You have reached ${goalPct}% of today's study target.`}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('ai')}
            className="w-full bg-gradient-to-r from-[#083B9A] to-[#1255E8] text-white rounded-2xl p-4 kiksma-card flex items-center justify-between gap-3 hover:brightness-110 transition-all text-left"
          >
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <Sparkles className="w-6 h-6 text-[#FFC928]" />
              </div>
              <div>
                <div className="text-sm font-bold">{t(language, 'aiTutorTitle')}</div>
                <div className="text-xs text-blue-100 line-clamp-1">{t(language, 'aiTutorSubtitle')}</div>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 shrink-0" />
          </button>
        </div>
      </div>

      {/* 3x2 Colorful Feature Grid (Exact Screen 2 Match) */}
      <div className="grid grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        {featureTiles.map((tile) => {
          const Icon = tile.icon;
          return (
            <button
              key={tile.id}
              type="button"
              onClick={tile.onClick}
              className="bg-white dark:bg-slate-900 rounded-2xl p-3.5 sm:p-4 kiksma-card border border-blue-50 dark:border-slate-800 flex flex-col items-center text-center gap-2 hover:-translate-y-0.5 transition-transform min-h-[104px]"
            >
              <div className={`w-12 h-12 rounded-2xl ${tile.bg} flex items-center justify-center`}>
                <Icon className={`w-6 h-6 ${tile.iconColor}`} />
              </div>
              <div>
                <div className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 leading-tight">
                  {tile.label}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">{tile.sub}</div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Popular Lessons + Resume Learning */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Popular Lesson Card (Matches Screen 2 bottom section) */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Flame className="w-5 h-5 text-orange-500" />
              {t(language, 'popularLessons')}
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('lessons')}
              className="text-xs font-bold text-[#1255E8] dark:text-blue-300 hover:underline"
            >
              {t(language, 'seeAll')} &gt;
            </button>
          </div>

          {popularLesson && (
            <div
              onClick={() => onOpenLesson(popularLesson)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && onOpenLesson(popularLesson)}
              className="bg-white dark:bg-slate-900 rounded-2xl p-3.5 kiksma-card border border-blue-50 dark:border-slate-800 flex items-center justify-between gap-3 cursor-pointer hover:border-[#1255E8]/40 transition-colors"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <img
                  src={popularLesson.thumbnailUrl || ANGKOR_THUMB_URL}
                  alt={language === 'km' ? popularLesson.titleKm : popularLesson.titleEn}
                  referrerPolicy="no-referrer"
                  className="w-20 h-16 rounded-xl object-cover shrink-0"
                />
                <div className="min-w-0">
                  <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                    {language === 'km' ? popularLesson.titleKm : popularLesson.titleEn}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                    12 {t(language, 'lessonsCountLabel')} · 85%
                  </p>
                </div>
              </div>
              <span className="w-10 h-10 rounded-full bg-[#1255E8] text-white flex items-center justify-center shrink-0 shadow-md shadow-blue-500/25">
                <Play className="w-4 h-4 fill-current ml-0.5" />
              </span>
            </div>
          )}
        </section>

        {/* Resume Learning / Recent Activity */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-[#20C66B]" />
              {t(language, 'resumeLearning')}
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('progress')}
              className="text-xs font-bold text-[#1255E8] dark:text-blue-300 hover:underline"
            >
              {t(language, 'analyticsTitle')} &gt;
            </button>
          </div>

          {resumeLesson && (
            <div
              onClick={() => onOpenLesson(resumeLesson)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && onOpenLesson(resumeLesson)}
              className="bg-white dark:bg-slate-900 rounded-2xl p-3.5 kiksma-card border border-blue-50 dark:border-slate-800 flex items-center justify-between gap-3 cursor-pointer hover:border-[#1255E8]/40 transition-colors"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <img
                  src={resumeLesson.thumbnailUrl}
                  alt={language === 'km' ? resumeLesson.titleKm : resumeLesson.titleEn}
                  referrerPolicy="no-referrer"
                  className="w-20 h-16 rounded-xl object-cover shrink-0"
                />
                <div className="min-w-0">
                  <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                    {language === 'km' ? resumeLesson.titleKm : resumeLesson.titleEn}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">
                    {language === 'km' ? resumeLesson.subtitleKm : resumeLesson.subtitleEn}
                  </p>
                </div>
              </div>
              <span className="px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-slate-800 text-[#1255E8] dark:text-blue-300 text-xs font-bold shrink-0">
                {resumeLesson.durationLabel}
              </span>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
