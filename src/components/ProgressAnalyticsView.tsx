import React, { useState } from 'react';
import { BookOpen, ClipboardCheck, Trophy, Award, Flame, Sparkles, BarChart2 } from 'lucide-react';
import { t } from '../i18n/translations.ts';
import type { AchievementBadge, Certificate, Language, LearningAnalytics, PublicUser, QuizAttempt } from '../types.ts';

interface ProgressAnalyticsViewProps {
  language: Language;
  user: PublicUser;
  analytics: LearningAnalytics;
  achievements: AchievementBadge[];
  certificates: Certificate[];
  attempts: QuizAttempt[];
}

export function ProgressAnalyticsView({
  language,
  user,
  analytics,
  achievements,
  certificates,
  attempts,
}: ProgressAnalyticsViewProps) {
  const [timeframe, setTimeframe] = useState<'daily' | 'weekly' | 'monthly'>('weekly');

  const maxMinutes = Math.max(70, ...analytics.weeklyTrend.map((d) => d.minutes));
  const donutRadius = 46;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const donutOffset = donutCircumference * (1 - analytics.overallCompletionPercent / 100);

  return (
    <div className="space-y-5">
      {/* Student Profile Header (Matches Screen 7 top row) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 kiksma-card border border-blue-100/80 dark:border-slate-800 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <img
            src={user.avatarUrl}
            alt={language === 'km' ? user.nameKm : user.nameEn}
            referrerPolicy="no-referrer"
            className="w-14 h-14 rounded-full object-cover border-2 border-[#1255E8]/30"
          />
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              {language === 'km' ? user.nameKm : user.nameEn}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {user.grade} · {language === 'km' ? 'ចំណាត់ថ្នាក់ #' : 'Rank #'}
              {analytics.rankPosition}
            </p>
          </div>
        </div>
        <div className="text-right">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {timeframe === 'daily'
              ? language === 'km'
                ? 'ម៉ោងសិក្សាថ្ងៃនេះ'
                : 'Daily Study Time'
              : timeframe === 'weekly'
              ? language === 'km'
                ? 'ម៉ោងសិក្សាសប្តាហ៍នេះ'
                : 'Weekly Study Time'
              : language === 'km'
              ? 'ម៉ោងសិក្សាខែនេះ'
              : 'Monthly Study Time'}
          </div>
          <div className="text-xl font-extrabold text-[#1255E8] dark:text-blue-300 tabular-nums">
            {timeframe === 'daily'
              ? analytics.dailyMinutes
              : timeframe === 'weekly'
              ? analytics.weeklyMinutes
              : analytics.monthlyMinutes}{' '}
            {t(language, 'minutes')}
          </div>
        </div>
      </div>

      {/* 3 Colored Stat Tiles (Matches Screen 7) */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <div className="rounded-2xl p-4 bg-blue-50 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900 text-center space-y-1">
          <BookOpen className="w-7 h-7 text-[#1255E8] mx-auto" />
          <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            {t(language, 'totalLessonsCard')}
          </div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
            {analytics.completedLessonsCount}
          </div>
        </div>

        <div className="rounded-2xl p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-900 text-center space-y-1">
          <ClipboardCheck className="w-7 h-7 text-[#20C66B] mx-auto" />
          <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            {t(language, 'totalQuizzesCard')}
          </div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
            {analytics.completedQuizzesCount}
          </div>
        </div>

        <div className="rounded-2xl p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-100 dark:border-amber-900 text-center space-y-1">
          <Trophy className="w-7 h-7 text-[#F59E0B] mx-auto" />
          <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            {t(language, 'totalPoints')}
          </div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
            {analytics.totalPoints}
          </div>
        </div>
      </div>

      {/* Main Analytics Card (Donut Progress + Subject Breakdown + Weekly Bar Chart — Screen 7) */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 kiksma-card border border-blue-100/80 dark:border-slate-800 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <BarChart2 className="w-5 h-5 text-[#1255E8]" />
            {t(language, 'learningProgress')}
          </h3>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            {(['daily', 'weekly', 'monthly'] as const).map((tf) => (
              <button
                key={tf}
                type="button"
                onClick={() => setTimeframe(tf)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  timeframe === tf
                    ? 'bg-white dark:bg-slate-900 text-[#1255E8] shadow-sm'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {tf === 'daily'
                  ? language === 'km'
                    ? 'ថ្ងៃ'
                    : 'Daily'
                  : tf === 'weekly'
                  ? language === 'km'
                    ? 'សប្តាហ៍'
                    : 'Weekly'
                  : language === 'km'
                  ? 'ខែ'
                  : 'Monthly'}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          {/* Donut Ring */}
          <div className="md:col-span-5 flex items-center justify-center">
            <div className="relative w-36 h-36 flex items-center justify-center">
              <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                <circle
                  cx="60"
                  cy="60"
                  r={donutRadius}
                  fill="none"
                  stroke="currentColor"
                  className="text-slate-100 dark:text-slate-800"
                  strokeWidth="12"
                />
                <circle
                  cx="60"
                  cy="60"
                  r={donutRadius}
                  fill="none"
                  stroke="#20C66B"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={donutCircumference}
                  strokeDashoffset={donutOffset}
                />
              </svg>
              <div className="absolute text-center">
                <div className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                  {analytics.overallCompletionPercent}%
                </div>
                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  {t(language, 'achieved')}
                </div>
              </div>
            </div>
          </div>

          {/* Subject Mastery Breakdown */}
          <div className="md:col-span-7 space-y-2.5">
            {analytics.subjectBreakdown.map((item) => (
              <div key={item.subjectId} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-slate-800 dark:text-slate-200 flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                    {language === 'km' ? item.nameKm : item.nameEn}
                  </span>
                  <span className="tabular-nums text-slate-600 dark:text-slate-300">{item.percent}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${item.percent}%`, backgroundColor: item.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 7-Day Vertical Study Bar Chart (Matches Screen 7 bottom chart) */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
          <div className="grid grid-cols-7 gap-2 sm:gap-4 items-end h-40 pt-4">
            {analytics.weeklyTrend.map((day) => {
              const multiplier = timeframe === 'daily' ? 0.55 : timeframe === 'monthly' ? 1.15 : 1;
              const val = Math.round(day.minutes * multiplier);
              const heightPct = Math.max(18, Math.min(100, Math.round((val / maxMinutes) * 100)));
              return (
                <div key={day.dayKey} className="flex flex-col items-center justify-end h-full gap-1.5">
                  <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                    {val}m
                  </span>
                  <div className="w-full max-w-[26px] flex-1 flex items-end">
                    <div
                      className="w-full rounded-t-xl bg-gradient-to-t from-[#1255E8] to-[#38BDF8] transition-all"
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    {language === 'km' ? day.labelKm : day.labelEn}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Achievements & Certificates */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 kiksma-card border border-blue-100/80 dark:border-slate-800 space-y-3">
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Flame className="w-4 h-4 text-orange-500" />
            {language === 'km' ? 'ស្លាកសញ្ញាសមិទ្ធផល' : 'Achievement Badges'}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {achievements.map((ach) => (
              <div
                key={ach.id}
                className={`p-3 rounded-2xl border ${
                  ach.unlocked
                    ? 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/60'
                    : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 opacity-60'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-xs text-slate-900 dark:text-white">
                  <Sparkles className={`w-4 h-4 ${ach.unlocked ? 'text-amber-500' : 'text-slate-400'}`} />
                  <span>{language === 'km' ? ach.titleKm : ach.titleEn}</span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">
                  {language === 'km' ? ach.descriptionKm : ach.descriptionEn}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 kiksma-card border border-blue-100/80 dark:border-slate-800 space-y-3">
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Award className="w-4 h-4 text-[#1255E8]" />
            {language === 'km' ? 'វិញ្ញាបនបត្រ និងប្រវត្តិពិន្ទុ' : 'Certificates & Recent Exams'}
          </h3>
          <div className="space-y-2.5">
            {certificates.map((cert) => (
              <div
                key={cert.id}
                className="p-3 rounded-2xl bg-blue-50/70 dark:bg-slate-800 border border-blue-100 dark:border-slate-700 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {language === 'km' ? cert.titleKm : cert.titleEn}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {language === 'km' ? cert.subjectNameKm : cert.subjectNameEn} · {cert.issuedAt}
                  </div>
                </div>
                <span className="text-xs font-extrabold text-[#20C66B] tabular-nums">{cert.scorePercent}%</span>
              </div>
            ))}
            {attempts.slice(0, 2).map((att) => (
              <div
                key={att.id}
                className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between text-xs"
              >
                <span className="truncate font-medium text-slate-700 dark:text-slate-200">
                  {language === 'km' ? att.quizTitleKm : att.quizTitleEn}
                </span>
                <span className="font-bold text-[#1255E8] tabular-nums">{att.score}/{att.total}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
