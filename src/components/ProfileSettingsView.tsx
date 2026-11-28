import React, { useEffect, useState } from 'react';
import {
  Globe,
  Bell,
  Moon,
  Info,
  HelpCircle,
  LogOut,
  ChevronRight,
  Shield,
  BookPlus,
  Users,
  CheckCircle2,
  X,
} from 'lucide-react';
import { api, getOfflineLessons, getSyncQueue } from '../lib/api.ts';
import { t } from '../i18n/translations.ts';
import type { Language, PublicUser, Subject } from '../types.ts';

interface ProfileSettingsViewProps {
  language: Language;
  darkMode: boolean;
  user: PublicUser;
  subjects: Subject[];
  notificationsEnabled: boolean;
  onToggleLanguage: () => void;
  onToggleDarkMode: () => void;
  onToggleNotifications: () => void;
  onUserUpdated: (user: PublicUser) => void;
  onRefreshData: () => void;
  onLogout: () => void;
}

export function ProfileSettingsView({
  language,
  darkMode,
  user,
  subjects,
  notificationsEnabled,
  onToggleLanguage,
  onToggleDarkMode,
  onToggleNotifications,
  onUserUpdated,
  onRefreshData,
  onLogout,
}: ProfileSettingsViewProps) {
  const [showEditModal, setShowEditModal] = useState(false);
  const [infoModal, setInfoModal] = useState<'about' | 'help' | 'privacy' | null>(null);
  const [nameKm, setNameKm] = useState(user.nameKm);
  const [nameEn, setNameEn] = useState(user.nameEn);
  const [grade, setGrade] = useState(user.grade);
  const [school, setSchool] = useState(user.school);
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState(user.dailyGoalMinutes);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  // Teacher / Admin state
  const [lessonTitleKm, setLessonTitleKm] = useState('');
  const [lessonTitleEn, setLessonTitleEn] = useState('');
  const [lessonSubjectId, setLessonSubjectId] = useState(subjects[0]?.id || 'subj-physics');
  const [lessonBody, setLessonBody] = useState('');
  const [adminUsers, setAdminUsers] = useState<PublicUser[]>([]);
  const [adminStats, setAdminStats] = useState<{
    totalUsers: number;
    totalSubjects: number;
    totalLessons: number;
    totalQuizzes: number;
    totalAttempts: number;
  } | null>(null);
  const [announceTitle, setAnnounceTitle] = useState('');
  const [announceBody, setAnnounceBody] = useState('');

  useEffect(() => {
    if (user.role === 'admin') {
      api
        .adminOverview()
        .then((res) => {
          setAdminUsers(res.users);
          setAdminStats(res.stats);
        })
        .catch(() => {});
    }
  }, [user.role]);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setStatusMsg('');
    try {
      const res = await api.updateProfile({
        nameKm,
        nameEn,
        grade,
        school,
        dailyGoalMinutes,
        currentPassword: currentPassword || undefined,
        newPassword: newPassword || undefined,
      });
      onUserUpdated(res.user);
      setCurrentPassword('');
      setNewPassword('');
      setShowEditModal(false);
      setStatusMsg(language === 'km' ? 'បានរក្សាទុកព័ត៌មានគណនី!' : 'Profile updated successfully!');
    } catch (err: unknown) {
      setStatusMsg(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setSaving(false);
    }
  }

  async function handleTeacherCreateLesson(e: React.FormEvent) {
    e.preventDefault();
    setStatusMsg('');
    try {
      await api.teacherCreateLesson({
        subjectId: lessonSubjectId,
        titleKm: lessonTitleKm,
        titleEn: lessonTitleEn || lessonTitleKm,
        subtitleKm: lessonBody.slice(0, 80),
        subtitleEn: lessonBody.slice(0, 80),
        bodyKm: lessonBody,
        bodyEn: lessonBody,
        format: 'video',
      });
      setLessonTitleKm('');
      setLessonTitleEn('');
      setLessonBody('');
      onRefreshData();
      setStatusMsg(language === 'km' ? 'បានបង្ហោះមេរៀនថ្មីដោយជោគជ័យ!' : 'New lesson published successfully!');
    } catch (err: unknown) {
      setStatusMsg(err instanceof Error ? err.message : 'Failed to publish lesson');
    }
  }

  async function handleSendAnnouncement(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.adminSendAnnouncement({
        titleKm: announceTitle,
        titleEn: announceTitle,
        bodyKm: announceBody,
        bodyEn: announceBody,
      });
      setAnnounceTitle('');
      setAnnounceBody('');
      onRefreshData();
      setStatusMsg(language === 'km' ? 'បានផ្ញើសេចក្តីជូនដំណឹងទៅសិស្សទាំងអស់!' : 'Announcement broadcast sent!');
    } catch (err: unknown) {
      setStatusMsg(err instanceof Error ? err.message : 'Broadcast failed');
    }
  }

  const offlineCount = getOfflineLessons().length;
  const syncCount = getSyncQueue().length;

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {statusMsg && (
        <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {/* Profile Banner Card (Exact Screen 8 Match) */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 kiksma-card border border-blue-100/80 dark:border-slate-800 flex flex-col sm:flex-row items-center gap-4">
        <img
          src={user.avatarUrl}
          alt={language === 'km' ? user.nameKm : user.nameEn}
          referrerPolicy="no-referrer"
          className="w-20 h-20 rounded-full object-cover border-4 border-blue-100 dark:border-slate-700 shrink-0"
        />
        <div className="flex-1 text-center sm:text-left min-w-0">
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white truncate">
            {language === 'km' ? user.nameKm : user.nameEn}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            ID: {user.studentId} · {user.grade} · {user.school}
          </div>
          <div className="mt-3">
            <button
              type="button"
              onClick={() => setShowEditModal(true)}
              className="px-4 py-2 rounded-full bg-blue-50 dark:bg-slate-800 text-[#1255E8] dark:text-blue-300 text-xs font-bold hover:bg-blue-100 transition-colors"
            >
              {t(language, 'editProfile')}
            </button>
          </div>
        </div>
      </div>

      {/* Settings List Card (Exact Screen 8 Controls) */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl divide-y divide-slate-100 dark:divide-slate-800 kiksma-card border border-blue-100/80 dark:border-slate-800 overflow-hidden">
        {/* Language */}
        <button
          type="button"
          onClick={onToggleLanguage}
          className="w-full px-5 py-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
        >
          <span className="flex items-center gap-3 text-sm font-bold text-slate-800 dark:text-slate-100">
            <Globe className="w-5 h-5 text-slate-600 dark:text-slate-300" />
            <span>{t(language, 'languageLabel')}</span>
          </span>
          <span className="flex items-center gap-1 text-sm font-bold text-[#1255E8]">
            <span>{language === 'km' ? 'ខ្មែរ' : 'English'}</span>
            <ChevronRight className="w-4 h-4" />
          </span>
        </button>

        {/* Notifications Toggle */}
        <div className="px-5 py-4 flex items-center justify-between">
          <span className="flex items-center gap-3 text-sm font-bold text-slate-800 dark:text-slate-100">
            <Bell className="w-5 h-5 text-slate-600 dark:text-slate-300" />
            <span>{t(language, 'notificationsLabel')}</span>
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={notificationsEnabled}
            aria-label="Toggle notifications"
            onClick={onToggleNotifications}
            className={`w-12 h-7 rounded-full p-1 transition-colors ${
              notificationsEnabled ? 'bg-[#1255E8]' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <div
              className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                notificationsEnabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Dark Mode Toggle */}
        <div className="px-5 py-4 flex items-center justify-between">
          <span className="flex items-center gap-3 text-sm font-bold text-slate-800 dark:text-slate-100">
            <Moon className="w-5 h-5 text-slate-600 dark:text-slate-300" />
            <span>{t(language, 'darkModeLabel')}</span>
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={darkMode}
            aria-label="Toggle dark mode"
            onClick={onToggleDarkMode}
            className={`w-12 h-7 rounded-full p-1 transition-colors ${
              darkMode ? 'bg-[#1255E8]' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <div
              className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                darkMode ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Offline Storage Info */}
        <div className="px-5 py-4 flex items-center justify-between">
          <span className="flex items-center gap-3 text-sm font-bold text-slate-800 dark:text-slate-100">
            <Shield className="w-5 h-5 text-slate-600 dark:text-slate-300" />
            <span>{language === 'km' ? 'ការផ្ទុក Offline និងសមកាលកម្ម' : 'Offline Cache & Sync Queue'}</span>
          </span>
          <span className="text-xs font-mono font-bold text-slate-500">
            {offlineCount} {language === 'km' ? 'មេរៀន' : 'saved'} · {syncCount} pending
          </span>
        </div>

        {/* About App */}
        <button
          type="button"
          onClick={() => setInfoModal('about')}
          className="w-full px-5 py-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
        >
          <span className="flex items-center gap-3 text-sm font-bold text-slate-800 dark:text-slate-100">
            <Info className="w-5 h-5 text-slate-600 dark:text-slate-300" />
            <span>{t(language, 'aboutAppLabel')}</span>
          </span>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>

        {/* Help & Privacy */}
        <button
          type="button"
          onClick={() => setInfoModal('help')}
          className="w-full px-5 py-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
        >
          <span className="flex items-center gap-3 text-sm font-bold text-slate-800 dark:text-slate-100">
            <HelpCircle className="w-5 h-5 text-slate-600 dark:text-slate-300" />
            <span>{t(language, 'helpSupportLabel')}</span>
          </span>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>

        {/* Logout (Red text matching Screen 8) */}
        <button
          type="button"
          onClick={onLogout}
          className="w-full px-5 py-4 flex items-center justify-between hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors text-red-600 dark:text-red-400"
        >
          <span className="flex items-center gap-3 text-sm font-bold">
            <LogOut className="w-5 h-5" />
            <span>{t(language, 'logoutLabel')}</span>
          </span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Role-Based Teacher & Admin Portals (Backend Enforced) */}
      {(user.role === 'teacher' || user.role === 'admin') && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 kiksma-card border border-blue-100 dark:border-slate-800 space-y-4">
          <h3 className="text-base font-extrabold text-[#083B9A] dark:text-blue-200 flex items-center gap-2">
            <BookPlus className="w-5 h-5 text-[#1255E8]" />
            <span>
              {user.role === 'admin'
                ? language === 'km'
                  ? 'ផ្ទាំងគ្រប់គ្រងប្រព័ន្ធ (Admin Portal)'
                  : 'Administrator Management Console'
                : language === 'km'
                ? 'ផ្ទាំងគ្រូបង្រៀន (Teacher Studio)'
                : 'Teacher Content Studio'}
            </span>
          </h3>

          <form onSubmit={handleTeacherCreateLesson} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={lessonSubjectId}
                onChange={(e) => setLessonSubjectId(e.target.value)}
                className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {language === 'km' ? s.nameKm : s.nameEn}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={lessonTitleKm}
                onChange={(e) => setLessonTitleKm(e.target.value)}
                placeholder={language === 'km' ? 'ចំណងជើងមេរៀន (ខ្មែរ)' : 'Lesson Title (Khmer)'}
                className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
              <input
                type="text"
                value={lessonTitleEn}
                onChange={(e) => setLessonTitleEn(e.target.value)}
                placeholder="Lesson Title (English)"
                className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
            </div>
            <textarea
              rows={2}
              value={lessonBody}
              onChange={(e) => setLessonBody(e.target.value)}
              placeholder={language === 'km' ? 'ខ្លឹមសារសង្ខេបនៃមេរៀន...' : 'Lesson content summary...'}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl bg-[#1255E8] text-white text-xs font-bold"
            >
              {language === 'km' ? 'បង្ហោះមេរៀនថ្មី' : 'Publish New Lesson'}
            </button>
          </form>

          {user.role === 'admin' && adminStats && (
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
                  <div className="text-lg font-extrabold tabular-nums">{adminStats.totalUsers}</div>
                  <div className="text-[11px] text-slate-500">Users</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
                  <div className="text-lg font-extrabold tabular-nums">{adminStats.totalSubjects}</div>
                  <div className="text-[11px] text-slate-500">Subjects</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
                  <div className="text-lg font-extrabold tabular-nums">{adminStats.totalLessons}</div>
                  <div className="text-[11px] text-slate-500">Lessons</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
                  <div className="text-lg font-extrabold tabular-nums">{adminStats.totalAttempts}</div>
                  <div className="text-[11px] text-slate-500">Quiz Attempts</div>
                </div>
              </div>

              {/* Broadcast Announcement */}
              <form onSubmit={handleSendAnnouncement} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  required
                  value={announceTitle}
                  onChange={(e) => setAnnounceTitle(e.target.value)}
                  placeholder="Announcement title"
                  className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
                <input
                  type="text"
                  required
                  value={announceBody}
                  onChange={(e) => setAnnounceBody(e.target.value)}
                  placeholder="Message for all students"
                  className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
                <button type="submit" className="px-4 py-2 rounded-xl bg-[#20C66B] text-white text-xs font-bold">
                  Send Announcement
                </button>
              </form>

              {/* Users List */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Users className="w-4 h-4" />
                  <span>Accounts ({adminUsers.length})</span>
                </div>
                {adminUsers.map((u) => (
                  <div
                    key={u.id}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs"
                  >
                    <div>
                      <span className="font-bold">{u.nameEn}</span> · <span className="text-slate-500">{u.email}</span>
                    </div>
                    <select
                      value={u.role}
                      onChange={async (e) => {
                        const res = await api.adminUpdateRole(u.id, e.target.value);
                        setAdminUsers((prev) => prev.map((x) => (x.id === u.id ? res.user : x)));
                      }}
                      className="px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-semibold"
                    >
                      <option value="student">student</option>
                      <option value="teacher">teacher</option>
                      <option value="admin">admin</option>
                    </select>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Edit Profile & Change Password Modal */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold">{t(language, 'editProfile')}</h3>
              <button type="button" onClick={() => setShowEditModal(false)} aria-label="Close modal">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveProfile} className="space-y-3">
              <input
                type="text"
                value={nameKm}
                onChange={(e) => setNameKm(e.target.value)}
                placeholder="Khmer Name"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
              <input
                type="text"
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                placeholder="English Name"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
              <input
                type="text"
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                placeholder="Grade"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
              <input
                type="text"
                value={school}
                onChange={(e) => setSchool(e.target.value)}
                placeholder="School"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
              <div>
                <label className="block text-xs font-semibold mb-1">
                  {t(language, 'dailyGoal')} ({dailyGoalMinutes} {t(language, 'minutes')})
                </label>
                <input
                  type="range"
                  min={15}
                  max={180}
                  step={5}
                  value={dailyGoalMinutes}
                  onChange={(e) => setDailyGoalMinutes(Number(e.target.value))}
                  className="w-full accent-[#1255E8]"
                />
              </div>
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <div className="text-xs font-bold text-slate-500">
                  {language === 'km' ? 'ផ្លាស់ប្តូរពាក្យសម្ងាត់ (ជាជម្រើស)' : 'Change Password (Optional)'}
                </div>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Current password"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                />
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="New password (min 6 chars)"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="w-full py-3 rounded-xl bg-[#1255E8] text-white font-bold text-sm"
              >
                {saving ? '...' : language === 'km' ? 'រក្សាទុក' : 'Save Changes'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Info Modal (About / Help & Privacy) */}
      {infoModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold">
                {infoModal === 'about' ? t(language, 'aboutAppLabel') : t(language, 'helpSupportLabel')}
              </h3>
              <button type="button" onClick={() => setInfoModal(null)} aria-label="Close">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {infoModal === 'about'
                ? 'KIKSMA Learning — Smart Education for Every Student. Designed for Cambodian high school students with bilingual Khmer/English curriculum, interactive multimedia lessons, multi-format quizzes, offline sync, and AI tutoring.'
                : 'Need assistance? Contact support@kiksma.edu.kh. Privacy Policy & Terms: All student passwords are salted and hashed with scrypt, and quiz records remain private to your academic account.'}
            </p>
            <button
              type="button"
              onClick={() => setInfoModal(null)}
              className="w-full py-2.5 rounded-xl bg-[#1255E8] text-white font-bold text-sm"
            >
              OK
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
