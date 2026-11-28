import React, { useCallback, useEffect, useState } from 'react';
import {
  Home,
  BookOpen,
  Trophy,
  BarChart3,
  User,
  Bell,
  Sparkles,
  Menu,
  X,
  ArrowLeft,
  WifiOff,
  RefreshCw,
} from 'lucide-react';
import { WelcomeAuthScreen } from './components/WelcomeAuthScreen.tsx';
import { HomeDashboard, type NavTab } from './components/HomeDashboard.tsx';
import { LessonsView } from './components/LessonsView.tsx';
import { QuizResultsView } from './components/QuizResultsView.tsx';
import { ProgressAnalyticsView } from './components/ProgressAnalyticsView.tsx';
import { AiTutorView } from './components/AiTutorView.tsx';
import { ProfileSettingsView } from './components/ProfileSettingsView.tsx';
import {
  api,
  clearStoredAuth,
  getOfflineLessons,
  getStoredAuth,
  getSyncQueue,
  syncPendingQueue,
} from './lib/api.ts';
import { t } from './i18n/translations.ts';
import type {
  AchievementBadge,
  Certificate,
  Language,
  LearningAnalytics,
  Lesson,
  NotificationItem,
  PublicUser,
  Quiz,
  QuizAttempt,
  Subject,
} from './types.ts';

const DEFAULT_ANALYTICS: LearningAnalytics = {
  completedLessonsCount: 48,
  completedQuizzesCount: 120,
  totalPoints: 850,
  overallCompletionPercent: 78,
  dailyMinutes: 52,
  weeklyMinutes: 382,
  monthlyMinutes: 1528,
  rankPosition: 1,
  subjectBreakdown: [
    { subjectId: 'subj-khmer', nameKm: 'ភាសាខ្មែរ', nameEn: 'Khmer', percent: 90, color: '#1255E8' },
    { subjectId: 'subj-math', nameKm: 'គណិតវិទ្យា', nameEn: 'Math', percent: 80, color: '#F59E0B' },
    { subjectId: 'subj-physics', nameKm: 'វិទ្យាសាស្ត្រ', nameEn: 'Science', percent: 75, color: '#20C66B' },
    { subjectId: 'subj-general', nameKm: 'ផ្សេងៗ', nameEn: 'Other', percent: 70, color: '#38BDF8' },
  ],
  weeklyTrend: [
    { dayKey: 'mon', labelKm: 'ច័ន្ទ', labelEn: 'Mon', minutes: 38 },
    { dayKey: 'tue', labelKm: 'អង្គារ', labelEn: 'Tue', minutes: 44 },
    { dayKey: 'wed', labelKm: 'ពុធ', labelEn: 'Wed', minutes: 58 },
    { dayKey: 'thu', labelKm: 'ព្រហ', labelEn: 'Thu', minutes: 64 },
    { dayKey: 'fri', labelKm: 'សុក្រ', labelEn: 'Fri', minutes: 60 },
    { dayKey: 'sat', labelKm: 'សៅរ៍', labelEn: 'Sat', minutes: 66 },
    { dayKey: 'sun', labelKm: 'អាទិត្យ', labelEn: 'Sun', minutes: 52 },
  ],
};

export default function App() {
  const [language, setLanguage] = useState<Language>(() => {
    return (localStorage.getItem('kiksma_lang') as Language) || 'km';
  });
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    return localStorage.getItem('kiksma_dark') === 'true';
  });
  const [notificationsEnabled, setNotificationsEnabled] = useState<boolean>(true);
  const [user, setUser] = useState<PublicUser | null>(() => getStoredAuth().user);
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [initialQuizId, setInitialQuizId] = useState<string | null>(null);

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [analytics, setAnalytics] = useState<LearningAnalytics>(DEFAULT_ANALYTICS);
  const [achievements, setAchievements] = useState<AchievementBadge[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const [showNotificationsDrawer, setShowNotificationsDrawer] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [isOffline, setIsOffline] = useState<boolean>(() => !navigator.onLine);
  const [pendingSyncCount, setPendingSyncCount] = useState<number>(() => getSyncQueue().length);
  const [loadingData, setLoadingData] = useState(false);

  // Sync dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    localStorage.setItem('kiksma_dark', String(darkMode));
  }, [darkMode]);

  useEffect(() => {
    localStorage.setItem('kiksma_lang', language);
    document.documentElement.lang = language;
  }, [language]);

  const loadAppData = useCallback(async () => {
    if (!getStoredAuth().accessToken) return;
    setLoadingData(true);
    try {
      const [subjRes, lesRes, quizRes, progRes, notifRes] = await Promise.all([
        api.getSubjects(),
        api.getLessons(),
        api.getQuizzes(),
        api.getProgress(),
        api.getNotifications(),
      ]);
      setSubjects(subjRes.subjects);
      setLessons(lesRes.lessons);
      setQuizzes(quizRes.quizzes);
      setAnalytics(progRes.analytics);
      setAchievements(progRes.achievements);
      setCertificates(progRes.certificates);
      setAttempts(progRes.recentAttempts);
      setNotifications(notifRes.notifications);
    } catch {
      const offlineCached = getOfflineLessons();
      if (offlineCached.length > 0) {
        setLessons(offlineCached);
      }
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (user) {
      loadAppData();
    }
  }, [user?.id, loadAppData]);

  // Network listeners + offline sync
  useEffect(() => {
    const handleOnline = async () => {
      setIsOffline(false);
      const synced = await syncPendingQueue();
      setPendingSyncCount(getSyncQueue().length);
      if (synced > 0) loadAppData();
    };
    const handleOffline = () => setIsOffline(true);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [loadAppData]);

  async function handleManualSync() {
    const synced = await syncPendingQueue();
    setPendingSyncCount(getSyncQueue().length);
    if (synced > 0) await loadAppData();
  }

  async function handleLogout() {
    const { refreshToken } = getStoredAuth();
    await api.logout(refreshToken).catch(() => {});
    clearStoredAuth();
    setUser(null);
    setActiveLesson(null);
    setActiveTab('home');
  }

  async function handleMarkNotificationRead(id: string) {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    await api.markNotificationRead(id).catch(() => {});
  }

  if (!user) {
    return (
      <WelcomeAuthScreen
        language={language}
        onToggleLanguage={() => setLanguage((l) => (l === 'km' ? 'en' : 'km'))}
        onAuthenticated={(loggedInUser) => {
          setUser(loggedInUser);
          setActiveTab('home');
        }}
      />
    );
  }

  const unreadCount = notificationsEnabled ? notifications.filter((n) => !n.read).length : 0;

  const headerTitle = activeLesson
    ? t(language, 'videoLessonTitle')
    : activeTab === 'home'
    ? t(language, 'appTitle')
    : activeTab === 'lessons'
    ? t(language, 'lessonsTitle')
    : activeTab === 'quiz'
    ? t(language, 'quizHeader')
    : activeTab === 'progress'
    ? t(language, 'analyticsTitle')
    : activeTab === 'ai'
    ? t(language, 'aiTutorTitle')
    : t(language, 'settingsTitle');

  const navItems: { key: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { key: 'home', label: t(language, 'navHome'), icon: Home },
    { key: 'lessons', label: t(language, 'navLessons'), icon: BookOpen },
    { key: 'quiz', label: t(language, 'navQuiz'), icon: Trophy },
    { key: 'progress', label: t(language, 'navProgress'), icon: BarChart3 },
    { key: 'profile', label: t(language, 'navProfile'), icon: User },
  ];

  return (
    <div className="min-h-screen bg-[#F4F7FF] dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-20 lg:pb-8">
      {/* Top Bar (Clean Blue Gradient Header on Mobile; 3-Zone Navigation Contract on Desktop) */}
      <header className="sticky top-0 z-30 kiksma-header-gradient text-white shadow-md shadow-blue-900/15">
        <div className="max-w-7xl mx-auto px-4 h-14 lg:h-16 flex items-center justify-between gap-4 lg:gap-8">
          {/* Zone 1: Brand / Back Control */}
          <div className="flex items-center gap-2.5 shrink-0">
            {activeLesson || activeTab !== 'home' ? (
              <button
                type="button"
                onClick={() => {
                  if (activeLesson) setActiveLesson(null);
                  else setActiveTab('home');
                }}
                aria-label="Back"
                className="lg:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl hover:bg-white/10"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowMobileMenu(true)}
                aria-label="Open menu"
                className="lg:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl hover:bg-white/10"
              >
                <Menu className="w-5 h-5" />
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setActiveLesson(null);
                setActiveTab('home');
              }}
              className="text-lg font-extrabold tracking-tight whitespace-nowrap shrink-0"
            >
              <span className="lg:hidden">{headerTitle}</span>
              <span className="hidden lg:inline">KIKSMA Learning</span>
            </button>
          </div>

          {/* Zone 2: Desktop Single-Line Navigation Links */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-semibold">
            {navItems.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setActiveLesson(null);
                  setActiveTab(item.key);
                }}
                className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                  activeTab === item.key
                    ? 'border-[#FFC928] text-white'
                    : 'border-transparent text-blue-100 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setActiveLesson(null);
                setActiveTab('ai');
              }}
              className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors flex items-center gap-1.5 ${
                activeTab === 'ai'
                  ? 'border-[#FFC928] text-white'
                  : 'border-transparent text-blue-100 hover:text-white'
              }`}
            >
              <Sparkles className="w-4 h-4 text-[#FFC928]" />
              <span>{t(language, 'navAi')}</span>
            </button>
          </nav>

          {/* Zone 3: Single Primary Action / Notification Trigger */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setActiveLesson(null);
                setActiveTab('ai');
              }}
              className="lg:hidden min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center hover:bg-white/10"
              aria-label="Open AI Learning Assistant"
            >
              <Sparkles className="w-5 h-5 text-[#FFC928]" />
            </button>

            <button
              type="button"
              onClick={() => setShowNotificationsDrawer(true)}
              aria-label="Notifications"
              className="relative min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center hover:bg-white/10"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-extrabold flex items-center justify-center tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Offline / Pending Sync Banner */}
      {(isOffline || pendingSyncCount > 0) && (
        <div className="max-w-7xl mx-auto px-4 pt-3">
          <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-amber-800 dark:text-amber-200">
            <span className="flex items-center gap-2">
              <WifiOff className="w-4 h-4 shrink-0" />
              <span>{t(language, 'offlineBanner')}</span>
            </span>
            {!isOffline && pendingSyncCount > 0 && (
              <button
                type="button"
                onClick={handleManualSync}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#1255E8] text-white font-bold"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>
                  {t(language, 'syncNow')} ({pendingSyncCount})
                </span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main Content Container */}
      <main className="max-w-7xl mx-auto px-4 py-5">
        {loadingData && subjects.length === 0 ? (
          <div className="py-16 text-center text-sm font-semibold text-slate-500">
            {language === 'km' ? 'កំពុងទាញយកទិន្នន័យសិក្សា...' : 'Loading KIKSMA curriculum...'}
          </div>
        ) : (
          <>
            {activeTab === 'home' && !activeLesson && (
              <HomeDashboard
                user={user}
                language={language}
                analytics={analytics}
                lessons={lessons}
                onNavigate={(tab) => {
                  setActiveLesson(null);
                  setActiveTab(tab);
                }}
                onOpenLesson={(lesson) => {
                  setActiveLesson(lesson);
                  setActiveTab('lessons');
                }}
                onStartContestQuiz={() => {
                  setInitialQuizId('quiz-physics-contest');
                  setActiveTab('quiz');
                }}
                onUpdateGrade={async (newGrade) => {
                  const res = await api.updateProfile({ grade: newGrade }).catch(() => null);
                  if (res) setUser(res.user);
                  else setUser((u) => (u ? { ...u, grade: newGrade } : u));
                }}
              />
            )}

            {(activeTab === 'lessons' || activeLesson) && (
              <LessonsView
                language={language}
                subjects={subjects}
                lessons={lessons}
                activeLesson={activeLesson}
                isOffline={isOffline}
                onSelectLesson={(lesson) => {
                  setActiveLesson(lesson);
                  if (lesson) setActiveTab('lessons');
                }}
                onLessonsChange={setLessons}
                onStartQuizForLesson={(lesson) => {
                  const matchingQuiz = quizzes.find((q) => q.lessonId === lesson.id) || quizzes[0];
                  setActiveLesson(null);
                  setInitialQuizId(matchingQuiz?.id || null);
                  setActiveTab('quiz');
                }}
                onPointsUpdated={loadAppData}
              />
            )}

            {activeTab === 'quiz' && !activeLesson && (
              <QuizResultsView
                language={language}
                user={user}
                quizzes={quizzes}
                initialQuizId={initialQuizId}
                isOffline={isOffline}
                onAttemptCompleted={(newPoints) => {
                  if (typeof newPoints === 'number') {
                    setUser((u) => (u ? { ...u, totalPoints: newPoints } : u));
                  }
                  loadAppData();
                }}
                onGoToLessons={() => {
                  setInitialQuizId(null);
                  setActiveTab('lessons');
                }}
              />
            )}

            {activeTab === 'progress' && !activeLesson && (
              <ProgressAnalyticsView
                language={language}
                user={user}
                analytics={analytics}
                achievements={achievements}
                certificates={certificates}
                attempts={attempts}
              />
            )}

            {activeTab === 'ai' && !activeLesson && <AiTutorView language={language} />}

            {activeTab === 'profile' && !activeLesson && (
              <ProfileSettingsView
                language={language}
                darkMode={darkMode}
                user={user}
                subjects={subjects}
                notificationsEnabled={notificationsEnabled}
                onToggleLanguage={() => setLanguage((l) => (l === 'km' ? 'en' : 'km'))}
                onToggleDarkMode={() => setDarkMode((d) => !d)}
                onToggleNotifications={() => setNotificationsEnabled((n) => !n)}
                onUserUpdated={setUser}
                onRefreshData={loadAppData}
                onLogout={handleLogout}
              />
            )}
          </>
        )}
      </main>

      {/* Fixed Mobile Bottom Navigation Bar (Matches Screen 2 & 8; <= 15% Sticky Cap) */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-5 items-center">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.key && !activeLesson;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                setActiveLesson(null);
                setActiveTab(item.key);
              }}
              className={`flex flex-col items-center justify-center h-full gap-1 transition-colors ${
                isActive ? 'text-[#1255E8] dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-bold tracking-tight whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Mobile Drawer Menu */}
      {showMobileMenu && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex">
          <div className="w-72 bg-white dark:bg-slate-900 h-full p-5 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-lg font-extrabold text-[#1255E8]">KIKSMA Learning</span>
                <button type="button" onClick={() => setShowMobileMenu(false)} aria-label="Close menu">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="space-y-1">
                {[...navItems, { key: 'ai' as NavTab, label: t(language, 'aiTutorTitle'), icon: Sparkles }].map(
                  (item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => {
                          setActiveLesson(null);
                          setActiveTab(item.key);
                          setShowMobileMenu(false);
                        }}
                        className="w-full px-3 py-3 rounded-xl flex items-center gap-3 text-sm font-bold hover:bg-blue-50 dark:hover:bg-slate-800"
                      >
                        <Icon className="w-4 h-4 text-[#1255E8]" />
                        <span>{item.label}</span>
                      </button>
                    );
                  }
                )}
              </div>
            </div>
            <div className="text-xs text-slate-500">
              {language === 'km' ? user.nameKm : user.nameEn} · {user.role.toUpperCase()}
            </div>
          </div>
          <div className="flex-1" onClick={() => setShowMobileMenu(false)} />
        </div>
      )}

      {/* Notifications Drawer */}
      {showNotificationsDrawer && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex justify-end">
          <div className="flex-1" onClick={() => setShowNotificationsDrawer(false)} />
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 h-full p-5 overflow-y-auto space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">{t(language, 'notificationsLabel')}</h3>
              <button
                type="button"
                onClick={() => setShowNotificationsDrawer(false)}
                aria-label="Close notifications"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {notifications.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                {language === 'km' ? 'មិនមានការជូនដំណឹងថ្មីទេ' : 'No notifications right now.'}
              </p>
            ) : (
              <div className="space-y-3">
                {notifications.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => handleMarkNotificationRead(n.id)}
                    className={`w-full text-left p-3.5 rounded-2xl border transition-colors ${
                      n.read
                        ? 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-800'
                        : 'bg-blue-50 dark:bg-blue-950/40 border-[#1255E8]/40'
                    }`}
                  >
                    <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                      {language === 'km' ? n.titleKm : n.titleEn}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                      {language === 'km' ? n.bodyKm : n.bodyEn}
                    </p>
                    <div className="text-[10px] text-slate-400 mt-1.5">{n.createdAt.slice(0, 10)}</div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
