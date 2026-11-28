import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  ChevronRight,
  ArrowLeft,
  Play,
  Pause,
  Maximize2,
  Minimize2,
  Bookmark,
  Download,
  CheckCircle2,
  FileText,
  Sparkles,
  Volume2,
  SkipBack,
  SkipForward,
  Sliders,
  PencilLine,
  Subtitles,
  WifiOff,
  X,
} from 'lucide-react';
import { SubjectArtwork } from './SubjectIcons.tsx';
import { api, enqueueOfflineSync, getOfflineLessons, removeOfflineLesson, saveLessonOffline } from '../lib/api.ts';
import { debounce } from '../lib/debounce.ts';
import { t } from '../i18n/translations.ts';
import type { Language, Lesson, Subject } from '../types.ts';

interface LessonSearchInputProps {
  value: string;
  placeholder: string;
  clearLabel: string;
  onDebouncedChange: (value: string) => void;
}

const LessonSearchInput = memo(function LessonSearchInput({
  value,
  placeholder,
  clearLabel,
  onDebouncedChange,
}: LessonSearchInputProps) {
  const [localValue, setLocalValue] = useState(value);

  const debouncedUpdate = useMemo(
    () => debounce((next: string) => onDebouncedChange(next), 250),
    [onDebouncedChange]
  );

  useEffect(() => {
    setLocalValue(value);
  }, [value]);

  useEffect(() => {
    return () => debouncedUpdate.cancel();
  }, [debouncedUpdate]);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const next = e.target.value;
    setLocalValue(next);
    if (!next.trim()) {
      debouncedUpdate.cancel();
      onDebouncedChange('');
    } else {
      debouncedUpdate(next);
    }
  }

  function handleClear() {
    debouncedUpdate.cancel();
    setLocalValue('');
    onDebouncedChange('');
  }

  return (
    <div className="relative flex-1">
      <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 pointer-events-none" />
      <input
        type="search"
        aria-label={placeholder}
        value={localValue}
        onChange={handleChange}
        placeholder={placeholder}
        className="w-full pl-10 pr-10 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-blue-100 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-[#1255E8]"
      />
      {localValue && (
        <button
          type="button"
          onClick={handleClear}
          aria-label={clearLabel}
          className="absolute right-2.5 top-2 w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 flex items-center justify-center"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
});

interface LessonsViewProps {
  language: Language;
  subjects: Subject[];
  lessons: Lesson[];
  activeLesson: Lesson | null;
  isOffline: boolean;
  onSelectLesson: (lesson: Lesson | null) => void;
  onLessonsChange: (lessons: Lesson[]) => void;
  onStartQuizForLesson: (lesson: Lesson) => void;
  onPointsUpdated: () => void;
}

export function LessonsView({
  language,
  subjects,
  lessons,
  activeLesson,
  isOffline,
  onSelectLesson,
  onLessonsChange,
  onStartQuizForLesson,
  onPointsUpdated,
}: LessonsViewProps) {
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null);
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [onlyOffline, setOnlyOffline] = useState(false);
  const [offlineIds, setOfflineIds] = useState<Set<string>>(() => new Set(getOfflineLessons().map((l) => l.id)));

  // Video / Multimedia Lesson State (Screen 4)
  const [detailTab, setDetailTab] = useState<'summary' | 'materials' | 'ai' | 'lab'>('summary');
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentSec, setCurrentSec] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [quality, setQuality] = useState<'1080p' | '720p' | '480p'>('1080p');
  const [subtitleLang, setSubtitleLang] = useState<'km' | 'en' | 'off'>('km');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [aiSummary, setAiSummary] = useState<{ summary: string; keyPoints: string[]; memorizeTip: string } | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [completing, setCompleting] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  // Interactive Physics Lab parameters (for Physics/Math simulations per Education domain ref)
  const [labForce, setLabForce] = useState(20);
  const [labMass, setLabMass] = useState(4);
  const [labPlaying, setLabPlaying] = useState(true);
  const [labPos, setLabPos] = useState(0);

  const playerContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (activeLesson) {
      setCurrentSec(activeLesson.watchedSec || 0);
      setIsPlaying(false);
      setDetailTab('summary');
      setAiSummary(null);
      setAiError('');
      setStatusMessage('');
    }
  }, [activeLesson?.id]);

  // Simulated real-time playback ticker for video/audio lessons
  useEffect(() => {
    if (!activeLesson || !isPlaying) return;
    const interval = window.setInterval(() => {
      setCurrentSec((prev) => {
        const next = prev + playbackSpeed;
        if (next >= activeLesson.durationSec) {
          setIsPlaying(false);
          return activeLesson.durationSec;
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [activeLesson, isPlaying, playbackSpeed]);

  // Physics Lab animation loop
  useEffect(() => {
    if (detailTab !== 'lab' || !labPlaying) return;
    const accel = labForce / labMass;
    const timer = window.setInterval(() => {
      setLabPos((p) => (p + accel * 1.4) % 100);
    }, 50);
    return () => window.clearInterval(timer);
  }, [detailTab, labPlaying, labForce, labMass]);

  const subjectById = useMemo(() => {
    const map = new Map<string, Subject>();
    for (const s of subjects) map.set(s.id, s);
    return map;
  }, [subjects]);

  const filteredSubjects = useMemo(() => {
    const q = debouncedSearchQuery.trim().toLowerCase();
    return subjects.filter((s) => {
      const matchesCat = categoryFilter === 'all' || s.categoryGroup === categoryFilter;
      const matchesSearch =
        !q ||
        s.nameKm.toLowerCase().includes(q) ||
        s.nameEn.toLowerCase().includes(q) ||
        s.descriptionKm.toLowerCase().includes(q) ||
        s.descriptionEn.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [subjects, categoryFilter, debouncedSearchQuery]);

  const filteredLessons = useMemo(() => {
    const q = debouncedSearchQuery.trim().toLowerCase();
    return lessons.filter((l) => {
      const subj = subjectById.get(l.subjectId);
      // When typing a keyword search, search across all subjects; otherwise respect subject/category filters
      if (!q) {
        if (selectedSubjectId && l.subjectId !== selectedSubjectId) return false;
        if (!selectedSubjectId && categoryFilter !== 'all' && subj?.categoryGroup !== categoryFilter) {
          return false;
        }
      }
      if (onlyBookmarked && !l.bookmarked) return false;
      if (onlyOffline && !offlineIds.has(l.id)) return false;
      if (q) {
        const haystack = [
          l.titleKm,
          l.titleEn,
          l.subtitleKm,
          l.subtitleEn,
          l.bodyKm,
          l.bodyEn,
          ...l.keyPointsKm,
          ...l.keyPointsEn,
          subj?.nameKm || '',
          subj?.nameEn || '',
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(q);
      }
      return true;
    });
  }, [lessons, subjectById, selectedSubjectId, categoryFilter, onlyBookmarked, onlyOffline, offlineIds, debouncedSearchQuery]);

  function formatTime(sec: number) {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  async function handleToggleBookmark(lesson: Lesson) {
    try {
      const res = await api.toggleBookmark(lesson.id);
      onLessonsChange(lessons.map((l) => (l.id === lesson.id ? { ...l, bookmarked: res.bookmarked } : l)));
      if (activeLesson?.id === lesson.id) {
        onSelectLesson({ ...activeLesson, bookmarked: res.bookmarked });
      }
    } catch {
      // Optimistic local toggle fallback
      const toggled = !lesson.bookmarked;
      onLessonsChange(lessons.map((l) => (l.id === lesson.id ? { ...l, bookmarked: toggled } : l)));
      if (activeLesson?.id === lesson.id) {
        onSelectLesson({ ...activeLesson, bookmarked: toggled });
      }
    }
  }

  function handleToggleOffline(lesson: Lesson) {
    if (offlineIds.has(lesson.id)) {
      const next = removeOfflineLesson(lesson.id);
      setOfflineIds(new Set(next.map((l) => l.id)));
      setStatusMessage(language === 'km' ? 'បានលុបចេញពីមេរៀន Offline' : 'Removed from offline storage.');
    } else {
      const next = saveLessonOffline(lesson);
      setOfflineIds(new Set(next.map((l) => l.id)));
      setStatusMessage(language === 'km' ? 'បានរក្សាទុកមេរៀនសម្រាប់រៀន Offline!' : 'Saved lesson for offline access!');
    }
  }

  async function handleCompleteLesson(lesson: Lesson) {
    setCompleting(true);
    setStatusMessage('');
    try {
      if (isOffline) {
        enqueueOfflineSync({ type: 'lesson_complete', payload: { lessonId: lesson.id, watchedSec: currentSec } });
        onLessonsChange(lessons.map((l) => (l.id === lesson.id ? { ...l, completed: true } : l)));
        onSelectLesson({ ...lesson, completed: true });
        setStatusMessage(t(language, 'offlineBanner'));
      } else {
        const res = await api.completeLesson(lesson.id, Math.round(currentSec));
        onLessonsChange(lessons.map((l) => (l.id === lesson.id ? { ...l, completed: true, watchedSec: Math.round(currentSec) } : l)));
        onSelectLesson({ ...lesson, completed: true, watchedSec: Math.round(currentSec) });
        onPointsUpdated();
        setStatusMessage(
          res.pointsAwarded > 0
            ? language === 'km'
              ? `អបអរសាទរ! ទទួលបាន +${res.pointsAwarded} ពិន្ទុ`
              : `Completed! Earned +${res.pointsAwarded} points`
            : language === 'km'
            ? 'បានធ្វើបច្ចុប្បន្នភាពវឌ្ឍនភាពមេរៀន'
            : 'Lesson progress saved!'
        );
      }
    } catch (err: unknown) {
      setStatusMessage(err instanceof Error ? err.message : 'Unable to save progress');
    } finally {
      setCompleting(false);
    }
  }

  async function handleGenerateAiSummary(lesson: Lesson) {
    setDetailTab('ai');
    if (aiSummary || aiLoading) return;
    setAiLoading(true);
    setAiError('');
    try {
      const res = await api.aiSummarize({
        title: language === 'km' ? lesson.titleKm : lesson.titleEn,
        content: `${lesson.bodyKm}\n\n${lesson.bodyEn}\n\nKey points:\n${lesson.keyPointsEn.join('\n')}`,
        language,
      });
      setAiSummary(res.summary);
    } catch (err: unknown) {
      setAiError(err instanceof Error ? err.message : 'AI summary unavailable');
    } finally {
      setAiLoading(false);
    }
  }

  async function handleToggleFullscreen() {
    if (!playerContainerRef.current) return;
    if (!document.fullscreenElement) {
      await playerContainerRef.current.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  }

  // -------------------------------------------------------------------------
  // SCREEN 4: VIDEO & MULTIMEDIA LESSON DETAIL VIEW
  // -------------------------------------------------------------------------
  if (activeLesson) {
    const activeIndex = lessons.findIndex((l) => l.id === activeLesson.id);
    const prevLesson = activeIndex > 0 ? lessons[activeIndex - 1] : null;
    const nextLesson = activeIndex >= 0 && activeIndex < lessons.length - 1 ? lessons[activeIndex + 1] : null;
    const currentCue = activeLesson.subtitles.find((c) => currentSec >= c.startSec && currentSec <= c.endSec);
    const isSavedOffline = offlineIds.has(activeLesson.id);
    const accelValue = Number((labForce / labMass).toFixed(2));

    return (
      <div className="space-y-4">
        {/* Top Action Breadcrumb */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onSelectLesson(null)}
            className="inline-flex items-center gap-2 text-sm font-bold text-[#1255E8] dark:text-blue-300 hover:underline min-h-[40px]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{language === 'km' ? 'ត្រឡប់ទៅបញ្ជីមេរៀន' : 'Back to Subjects & Lessons'}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleToggleBookmark(activeLesson)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-colors min-h-[40px] ${
                activeLesson.bookmarked
                  ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 text-amber-700 dark:text-amber-300'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${activeLesson.bookmarked ? 'fill-current' : ''}`} />
              <span>{activeLesson.bookmarked ? (language === 'km' ? 'បានរក្សាទុក' : 'Bookmarked') : language === 'km' ? 'ចំណាំ' : 'Bookmark'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleToggleOffline(activeLesson)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-colors min-h-[40px] ${
                isSavedOffline
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 text-emerald-700 dark:text-emerald-300'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              {isSavedOffline ? <CheckCircle2 className="w-4 h-4" /> : <Download className="w-4 h-4" />}
              <span>{isSavedOffline ? t(language, 'savedOffline') : t(language, 'downloadOffline')}</span>
            </button>
          </div>
        </div>

        {/* Media3-Style Video Player + Details Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Player Column */}
          <div className="lg:col-span-7 space-y-3">
            <div
              ref={playerContainerRef}
              className="relative rounded-3xl overflow-hidden bg-slate-950 kiksma-card border border-slate-800"
            >
              {/* Video Visual Stage */}
              <div className="relative aspect-video w-full overflow-hidden">
                <img
                  src={activeLesson.thumbnailUrl}
                  alt={language === 'km' ? activeLesson.titleKm : activeLesson.titleEn}
                  referrerPolicy="no-referrer"
                  className={`w-full h-full object-cover transition-transform duration-700 ${
                    isPlaying ? 'scale-[1.03]' : 'scale-100'
                  }`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/30" />

                {/* Top Quality + Speed Overlay */}
                <div className="absolute top-3 right-3 flex items-center gap-2">
                  <select
                    aria-label="Playback speed"
                    value={playbackSpeed}
                    onChange={(e) => setPlaybackSpeed(Number(e.target.value))}
                    className="px-2.5 py-1 rounded-lg bg-black/60 text-white text-xs font-bold border border-white/20"
                  >
                    <option value={0.75}>0.75x</option>
                    <option value={1}>1.0x</option>
                    <option value={1.25}>1.25x</option>
                    <option value={1.5}>1.5x</option>
                    <option value={2}>2.0x</option>
                  </select>
                  <select
                    aria-label="Video quality"
                    value={quality}
                    onChange={(e) => setQuality(e.target.value as '1080p' | '720p' | '480p')}
                    className="px-2.5 py-1 rounded-lg bg-black/60 text-white text-xs font-bold border border-white/20"
                  >
                    <option value="1080p">1080p HD</option>
                    <option value="720p">720p</option>
                    <option value="480p">480p</option>
                  </select>
                </div>

                {/* Center Play/Pause Button */}
                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  aria-label={isPlaying ? 'Pause lesson' : 'Play lesson'}
                  className="absolute inset-0 m-auto w-16 h-16 rounded-full bg-black/55 hover:bg-[#1255E8] text-white border-2 border-white/70 flex items-center justify-center transition-colors shadow-xl"
                >
                  {isPlaying ? <Pause className="w-7 h-7" /> : <Play className="w-7 h-7 fill-current ml-1" />}
                </button>

                {/* Live Subtitles Overlay */}
                {subtitleLang !== 'off' && (
                  <div className="absolute bottom-14 left-4 right-4 flex justify-center pointer-events-none">
                    <div className="px-3.5 py-1.5 rounded-xl bg-black/75 text-white text-xs sm:text-sm font-medium text-center max-w-xl">
                      {currentCue
                        ? subtitleLang === 'km'
                          ? currentCue.km
                          : currentCue.en
                        : subtitleLang === 'km'
                        ? activeLesson.subtitleKm
                        : activeLesson.subtitleEn}
                    </div>
                  </div>
                )}

                {/* Bottom Scrub Controls */}
                <div className="absolute bottom-0 inset-x-0 p-3 flex items-center gap-3 text-white">
                  <button
                    type="button"
                    onClick={() => setIsPlaying((p) => !p)}
                    className="p-1.5 hover:text-[#FFC928]"
                    aria-label="Play or Pause"
                  >
                    {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
                  </button>
                  <span className="text-xs font-mono tabular-nums whitespace-nowrap">
                    {formatTime(currentSec)} / {activeLesson.durationLabel}
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={activeLesson.durationSec}
                    value={currentSec}
                    onChange={(e) => setCurrentSec(Number(e.target.value))}
                    aria-label="Seek video timeline"
                    className="flex-1 accent-[#1255E8] cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setSubtitleLang((prev) => (prev === 'km' ? 'en' : prev === 'en' ? 'off' : 'km'))
                    }
                    className="px-2 py-1 rounded bg-white/15 hover:bg-white/25 text-[11px] font-bold flex items-center gap-1"
                    title="Toggle Subtitles"
                  >
                    <Subtitles className="w-3.5 h-3.5" />
                    <span>{subtitleLang.toUpperCase()}</span>
                  </button>
                  <Volume2 className="w-4 h-4 hidden sm:block" />
                  <button type="button" onClick={handleToggleFullscreen} aria-label="Toggle fullscreen">
                    {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            {/* Previous / Next Lesson Controls */}
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                disabled={!prevLesson}
                onClick={() => prevLesson && onSelectLesson(prevLesson)}
                className="flex-1 py-2.5 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 disabled:opacity-40 flex items-center justify-center gap-1.5 min-h-[44px]"
              >
                <SkipBack className="w-4 h-4" />
                <span>{language === 'km' ? 'មេរៀនមុន' : 'Previous Lesson'}</span>
              </button>
              <button
                type="button"
                disabled={!nextLesson}
                onClick={() => nextLesson && onSelectLesson(nextLesson)}
                className="flex-1 py-2.5 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 disabled:opacity-40 flex items-center justify-center gap-1.5 min-h-[44px]"
              >
                <span>{language === 'km' ? 'មេរៀនបន្ទាប់' : 'Next Lesson'}</span>
                <SkipForward className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Segmented Tabs + Lesson Content Column (Exact Screen 4 Layout) */}
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-3xl p-5 kiksma-card border border-blue-100/80 dark:border-slate-800 space-y-4">
            {/* Segmented Tab Switch */}
            <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
              <button
                type="button"
                onClick={() => setDetailTab('summary')}
                className={`py-2 px-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                  detailTab === 'summary'
                    ? 'bg-white dark:bg-slate-900 text-[#1255E8] shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {t(language, 'tabSummary')}
              </button>
              <button
                type="button"
                onClick={() => setDetailTab('materials')}
                className={`py-2 px-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                  detailTab === 'materials'
                    ? 'bg-white dark:bg-slate-900 text-[#1255E8] shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {t(language, 'tabMaterials')}
              </button>
              <button
                type="button"
                onClick={() => handleGenerateAiSummary(activeLesson)}
                className={`py-2 px-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                  detailTab === 'ai'
                    ? 'bg-white dark:bg-slate-900 text-[#1255E8] shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {t(language, 'tabAiSummary')}
              </button>
              <button
                type="button"
                onClick={() => setDetailTab('lab')}
                className={`py-2 px-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                  detailTab === 'lab'
                    ? 'bg-white dark:bg-slate-900 text-[#1255E8] shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {t(language, 'tabInteractive')}
              </button>
            </div>

            {detailTab === 'summary' && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                    {language === 'km' ? activeLesson.titleKm : activeLesson.titleEn}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                    {language === 'km' ? activeLesson.subtitleKm : activeLesson.subtitleEn}
                  </p>
                </div>

                <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300 bg-blue-50/60 dark:bg-slate-800/70 p-3.5 rounded-2xl">
                  {language === 'km' ? activeLesson.bodyKm : activeLesson.bodyEn}
                </p>

                <div>
                  <h3 className="text-sm font-bold text-[#1255E8] dark:text-blue-300 mb-2">
                    {t(language, 'keyPoints')}
                  </h3>
                  <ul className="space-y-2">
                    {(language === 'km' ? activeLesson.keyPointsKm : activeLesson.keyPointsEn).map((pt) => (
                      <li key={pt} className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-200">
                        <CheckCircle2 className="w-4 h-4 text-[#1255E8] shrink-0 mt-0.5" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {detailTab === 'materials' && (
              <div className="space-y-3">
                {activeLesson.materials.length === 0 ? (
                  <p className="text-sm text-slate-500 py-4 text-center">
                    {language === 'km' ? 'មិនមានឯកសារបន្ថែមទេ' : 'No supplementary files attached.'}
                  </p>
                ) : (
                  activeLesson.materials.map((mat) => (
                    <div
                      key={mat.id}
                      className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 font-bold text-sm text-slate-900 dark:text-white">
                          <FileText className="w-4 h-4 text-[#1255E8]" />
                          <span>{language === 'km' ? mat.titleKm : mat.titleEn}</span>
                        </div>
                        <span className="text-xs font-mono text-slate-500">{mat.sizeLabel}</span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        {language === 'km' ? mat.contentSummaryKm : mat.contentSummaryEn}
                      </p>
                    </div>
                  ))
                )}
              </div>
            )}

            {detailTab === 'ai' && (
              <div className="space-y-3">
                {aiLoading && (
                  <div className="p-6 text-center text-sm text-[#1255E8] font-semibold">
                    <Sparkles className="w-5 h-5 mx-auto mb-2 animate-spin" />
                    {language === 'km' ? 'AI កំពុងសង្ខេបមេរៀន...' : 'Gemini AI is summarizing this lesson...'}
                  </div>
                )}
                {aiError && (
                  <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 text-xs text-red-700 dark:text-red-300">
                    {aiError}
                  </div>
                )}
                {aiSummary && (
                  <div className="space-y-3">
                    <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">{aiSummary.summary}</p>
                    <ul className="space-y-1.5">
                      {aiSummary.keyPoints.map((kp) => (
                        <li key={kp} className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300">
                          <CheckCircle2 className="w-4 h-4 text-[#20C66B] shrink-0 mt-0.5" />
                          <span>{kp}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-xs text-amber-800 dark:text-amber-200 font-medium">
                      {aiSummary.memorizeTip}
                    </div>
                  </div>
                )}
              </div>
            )}

            {detailTab === 'lab' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Sliders className="w-4 h-4 text-[#1255E8]" />
                    {language === 'km' ? 'ពិសោធន៍ច្បាប់ញូតុន F = m × a' : "Newton's 2nd Law Interactive Lab"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setLabPlaying((p) => !p)}
                    className="px-3 py-1 rounded-lg bg-blue-50 dark:bg-slate-800 text-xs font-bold text-[#1255E8]"
                  >
                    {labPlaying ? (language === 'km' ? 'ផ្អាក' : 'Pause') : language === 'km' ? 'ដំណើរការ' : 'Run'}
                  </button>
                </div>

                {/* Motion Track */}
                <div className="relative h-20 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 overflow-hidden flex items-center px-4">
                  <div className="absolute bottom-3 inset-x-4 h-1 bg-slate-300 dark:bg-slate-600 rounded" />
                  <div
                    className="w-12 h-10 rounded-xl bg-[#1255E8] text-white text-xs font-bold flex items-center justify-center shadow-md transition-transform"
                    style={{ transform: `translateX(${labPos * 2.2}px)` }}
                  >
                    {labMass}kg
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-xs font-semibold mb-1">
                      <span>{language === 'km' ? 'កម្លាំង Force (F)' : 'Applied Force (F)'}</span>
                      <span className="font-mono tabular-nums text-[#1255E8]">{labForce} N</span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={60}
                      value={labForce}
                      onChange={(e) => setLabForce(Number(e.target.value))}
                      className="w-full accent-[#1255E8]"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs font-semibold mb-1">
                      <span>{language === 'km' ? 'ម៉ាស Mass (m)' : 'Object Mass (m)'}</span>
                      <span className="font-mono tabular-nums text-[#1255E8]">{labMass} kg</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={20}
                      value={labMass}
                      onChange={(e) => setLabMass(Number(e.target.value))}
                      className="w-full accent-[#20C66B]"
                    />
                  </div>
                  <div className="p-3 rounded-xl bg-blue-50 dark:bg-slate-800 text-xs font-mono font-bold text-[#083B9A] dark:text-blue-200 flex justify-between">
                    <span>a = F / m</span>
                    <span>
                      {labForce} / {labMass} = {accelValue} m/s²
                    </span>
                  </div>
                </div>
              </div>
            )}

            {statusMessage && (
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                {statusMessage}
              </div>
            )}

            {/* Primary CTAs (Matches Screen 4 bottom blue button) */}
            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                onClick={() => onStartQuizForLesson(activeLesson)}
                className="w-full min-h-[48px] rounded-2xl bg-gradient-to-r from-[#1255E8] to-[#083B9A] text-white font-bold text-sm shadow-lg shadow-blue-600/25 flex items-center justify-center gap-2 hover:brightness-110 transition-all"
              >
                <PencilLine className="w-4 h-4" />
                <span>{t(language, 'startQuizBtn')}</span>
              </button>

              <button
                type="button"
                disabled={completing}
                onClick={() => handleCompleteLesson(activeLesson)}
                className={`w-full min-h-[44px] rounded-2xl font-bold text-xs border transition-colors flex items-center justify-center gap-2 ${
                  activeLesson.completed
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 text-emerald-700 dark:text-emerald-300'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-blue-50'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{activeLesson.completed ? t(language, 'completedBadge') : t(language, 'markComplete')}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // SCREEN 3: SUBJECTS & LESSONS DIRECTORY
  // -------------------------------------------------------------------------
  const filterTabs = [
    { key: 'all', label: t(language, 'filterAll') },
    { key: 'math', label: t(language, 'filterMath') },
    { key: 'khmer', label: t(language, 'filterKhmer') },
    { key: 'science', label: t(language, 'filterScience') },
    { key: 'humanities', label: t(language, 'filterHumanities') },
    { key: 'tech', label: t(language, 'filterTech') },
  ];

  return (
    <div className="space-y-5">
      {/* Search + Quick Filters */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <LessonSearchInput
          value={debouncedSearchQuery}
          placeholder={t(language, 'searchPlaceholder')}
          clearLabel={language === 'km' ? 'សម្អាតការស្វែងរក' : 'Clear search'}
          onDebouncedChange={setDebouncedSearchQuery}
        />
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setOnlyBookmarked((b) => !b)}
            className={`px-3 py-2.5 rounded-2xl text-xs font-bold border flex items-center gap-1.5 min-h-[42px] whitespace-nowrap ${
              onlyBookmarked
                ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 text-amber-700 dark:text-amber-300'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Bookmark className="w-4 h-4" />
            <span>{language === 'km' ? 'បានចំណាំ' : 'Bookmarked'}</span>
          </button>
          <button
            type="button"
            onClick={() => setOnlyOffline((o) => !o)}
            className={`px-3 py-2.5 rounded-2xl text-xs font-bold border flex items-center gap-1.5 min-h-[42px] whitespace-nowrap ${
              onlyOffline
                ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 text-emerald-700 dark:text-emerald-300'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            <WifiOff className="w-4 h-4" />
            <span>Offline ({offlineIds.size})</span>
          </button>
        </div>
      </div>

      {/* Category Filter Tabs (Matches Screen 3) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {filterTabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => {
              setCategoryFilter(tab.key);
              setSelectedSubjectId(null);
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors min-h-[40px] ${
              categoryFilter === tab.key
                ? 'bg-[#1255E8] text-white shadow-sm'
                : 'bg-white dark:bg-slate-900 text-[#083B9A] dark:text-slate-200 border border-blue-100 dark:border-slate-800 hover:bg-blue-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Selected Subject Filter Banner */}
      {selectedSubjectId && (
        <div className="flex items-center justify-between bg-blue-50 dark:bg-slate-800 px-4 py-2.5 rounded-2xl">
          <span className="text-xs font-bold text-[#083B9A] dark:text-blue-200">
            {language === 'km' ? 'កំពុងបង្ហាញមេរៀនតាមមុខវិជ្ជា' : 'Filtering lessons by selected subject'}
          </span>
          <button
            type="button"
            onClick={() => setSelectedSubjectId(null)}
            className="text-xs font-bold text-[#1255E8] hover:underline"
          >
            {language === 'km' ? 'បង្ហាញទាំងអស់' : 'Show all subjects'}
          </button>
        </div>
      )}

      {/* Subjects List + Lessons Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Subjects Directory (10 Subjects matching Screen 3 Cards) */}
        <div className="lg:col-span-6 space-y-3">
          <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">
            {language === 'km' ? `មុខវិជ្ជាសិក្សា (${filteredSubjects.length})` : `Subjects (${filteredSubjects.length})`}
          </h3>
          <div className="space-y-3">
            {filteredSubjects.map((subj) => {
              const isSelected = selectedSubjectId === subj.id;
              return (
                <button
                  key={subj.id}
                  type="button"
                  onClick={() => setSelectedSubjectId(isSelected ? null : subj.id)}
                  className={`w-full text-left bg-white dark:bg-slate-900 rounded-2xl p-3.5 kiksma-card border transition-all flex items-center justify-between gap-3 ${
                    isSelected
                      ? 'border-[#1255E8] ring-2 ring-[#1255E8]/20'
                      : 'border-blue-50 dark:border-slate-800 hover:border-[#1255E8]/40'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <SubjectArtwork iconKey={subj.iconKey} className="w-14 h-14 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-base font-bold text-slate-900 dark:text-white truncate">
                        {language === 'km' ? subj.nameKm : subj.nameEn}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        ({subj.lessonCount} {t(language, 'lessonsCountLabel')}) · {language === 'km' ? subj.teacherNameKm : subj.teacherNameEn}
                      </div>
                      <div className="mt-1.5 w-36 sm:w-44 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${subj.progressPercent}%`, backgroundColor: subj.accentColor }}
                        />
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-[#1255E8] shrink-0" />
                </button>
              );
            })}
          </div>
        </div>

        {/* Lessons List */}
        <div className="lg:col-span-6 space-y-3">
          <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">
            {language === 'km' ? `មេរៀនអន្តរកម្ម (${filteredLessons.length})` : `Available Lessons (${filteredLessons.length})`}
          </h3>
          {filteredLessons.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-8 text-center kiksma-card border border-blue-50 dark:border-slate-800 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-slate-800 text-[#1255E8] dark:text-blue-300 flex items-center justify-center mx-auto">
                <Search className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h4 className="text-base font-bold text-slate-900 dark:text-white">
                  {language === 'km' ? 'រកមិនឃើញមេរៀនទេ' : 'No lessons found'}
                </h4>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                  {debouncedSearchQuery.trim()
                    ? language === 'km'
                      ? `មិនមានមេរៀនត្រូវនឹងពាក្យ «${debouncedSearchQuery.trim()}» ទេ។ សូមសាកល្បងពាក្យគន្លឹះផ្សេង ឬសម្អាតការស្វែងរក។`
                      : `No lessons matched "${debouncedSearchQuery.trim()}". Try a different keyword or clear your search.`
                    : language === 'km'
                    ? 'មិនមានមេរៀនត្រូវនឹងតម្រងបច្ចុប្បន្នទេ។'
                    : 'No lessons match your current filters.'}
                </p>
              </div>
              {(debouncedSearchQuery.trim() || onlyBookmarked || onlyOffline || selectedSubjectId || categoryFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setDebouncedSearchQuery('');
                    setOnlyBookmarked(false);
                    setOnlyOffline(false);
                    setSelectedSubjectId(null);
                    setCategoryFilter('all');
                  }}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#1255E8] text-white text-xs font-bold hover:brightness-110 transition-all min-h-[40px]"
                >
                  <X className="w-4 h-4" />
                  <span>{language === 'km' ? 'សម្អាតការស្វែងរក' : 'Clear Search'}</span>
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredLessons.map((lesson) => {
                const isOfflineSaved = offlineIds.has(lesson.id);
                const parentSubject = subjectById.get(lesson.subjectId);
                return (
                  <div
                    key={lesson.id}
                    className="bg-white dark:bg-slate-900 rounded-2xl p-4 kiksma-card border border-blue-50 dark:border-slate-800 space-y-3"
                  >
                    <div className="flex items-start gap-3.5">
                      <img
                        src={lesson.thumbnailUrl}
                        alt={language === 'km' ? lesson.titleKm : lesson.titleEn}
                        referrerPolicy="no-referrer"
                        className="w-20 h-16 rounded-xl object-cover shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug">
                          {language === 'km' ? lesson.titleKm : lesson.titleEn}
                        </h4>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-1">
                          {parentSubject && (
                            <>
                              <span className="font-semibold text-slate-700 dark:text-slate-200">
                                {language === 'km' ? parentSubject.nameKm : parentSubject.nameEn}
                              </span>
                              <span aria-hidden="true">·</span>
                            </>
                          )}
                          <span className="uppercase font-semibold text-[#1255E8] dark:text-blue-300">{lesson.format}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{lesson.durationLabel}</span>
                          {lesson.completed && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#20C66B] font-semibold">{t(language, 'completedBadge')}</span>
                            </>
                          )}
                          {isOfflineSaved && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Offline</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onSelectLesson(lesson)}
                        className="flex-1 min-h-[42px] px-4 py-2 rounded-xl bg-[#1255E8] text-white text-xs font-bold hover:brightness-110 transition-all flex items-center justify-center gap-2"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>{t(language, 'startLearning')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleBookmark(lesson)}
                        aria-label="Bookmark lesson"
                        className={`min-w-[42px] min-h-[42px] rounded-xl border flex items-center justify-center ${
                          lesson.bookmarked
                            ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 text-amber-600'
                            : 'border-slate-200 dark:border-slate-700 text-slate-400'
                        }`}
                      >
                        <Bookmark className={`w-4 h-4 ${lesson.bookmarked ? 'fill-current' : ''}`} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
