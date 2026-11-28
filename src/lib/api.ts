import type {
  AchievementBadge,
  AiChatMessage,
  Certificate,
  Language,
  LearningAnalytics,
  Lesson,
  NotificationItem,
  PublicUser,
  Quiz,
  QuizAttempt,
  Subject,
} from '../types.ts';

const ACCESS_KEY = 'kiksma_access_token';
const REFRESH_KEY = 'kiksma_refresh_token';
const USER_KEY = 'kiksma_user';
const OFFLINE_LESSONS_KEY = 'kiksma_offline_lessons';
const OFFLINE_SYNC_QUEUE_KEY = 'kiksma_sync_queue';

export interface SyncQueueItem {
  id: string;
  type: 'lesson_complete' | 'quiz_submit';
  payload: Record<string, unknown>;
  createdAt: string;
}

export function getStoredAuth(): { accessToken: string | null; refreshToken: string | null; user: PublicUser | null } {
  try {
    const accessToken = localStorage.getItem(ACCESS_KEY);
    const refreshToken = localStorage.getItem(REFRESH_KEY);
    const rawUser = localStorage.getItem(USER_KEY);
    return {
      accessToken,
      refreshToken,
      user: rawUser ? (JSON.parse(rawUser) as PublicUser) : null,
    };
  } catch {
    return { accessToken: null, refreshToken: null, user: null };
  }
}

export function setStoredAuth(accessToken: string, refreshToken: string, user: PublicUser) {
  localStorage.setItem(ACCESS_KEY, accessToken);
  localStorage.setItem(REFRESH_KEY, refreshToken);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearStoredAuth() {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
  localStorage.removeItem(USER_KEY);
}

export function getOfflineLessons(): Lesson[] {
  try {
    const raw = localStorage.getItem(OFFLINE_LESSONS_KEY);
    return raw ? (JSON.parse(raw) as Lesson[]) : [];
  } catch {
    return [];
  }
}

export function saveLessonOffline(lesson: Lesson): Lesson[] {
  const existing = getOfflineLessons().filter((l) => l.id !== lesson.id);
  const next = [lesson, ...existing];
  localStorage.setItem(OFFLINE_LESSONS_KEY, JSON.stringify(next));
  return next;
}

export function removeOfflineLesson(lessonId: string): Lesson[] {
  const next = getOfflineLessons().filter((l) => l.id !== lessonId);
  localStorage.setItem(OFFLINE_LESSONS_KEY, JSON.stringify(next));
  return next;
}

export function getSyncQueue(): SyncQueueItem[] {
  try {
    const raw = localStorage.getItem(OFFLINE_SYNC_QUEUE_KEY);
    return raw ? (JSON.parse(raw) as SyncQueueItem[]) : [];
  } catch {
    return [];
  }
}

export function enqueueOfflineSync(item: Omit<SyncQueueItem, 'id' | 'createdAt'>): SyncQueueItem[] {
  const queue = getSyncQueue();
  const next = [
    ...queue,
    {
      ...item,
      id: `sync-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
    },
  ];
  localStorage.setItem(OFFLINE_SYNC_QUEUE_KEY, JSON.stringify(next));
  return next;
}

async function refreshAccessToken(): Promise<string | null> {
  const { refreshToken } = getStoredAuth();
  if (!refreshToken) return null;
  try {
    const res = await fetch('/api/auth/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
    if (!res.ok) {
      clearStoredAuth();
      return null;
    }
    const data = (await res.json()) as { accessToken: string; refreshToken: string; user: PublicUser };
    setStoredAuth(data.accessToken, data.refreshToken, data.user);
    return data.accessToken;
  } catch {
    return null;
  }
}

export async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const { accessToken } = getStoredAuth();
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  let res = await fetch(url, { ...options, headers });
  if (res.status === 401 && accessToken) {
    const newAccess = await refreshAccessToken();
    if (newAccess) {
      headers.set('Authorization', `Bearer ${newAccess}`);
      res = await fetch(url, { ...options, headers });
    }
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

export async function syncPendingQueue(): Promise<number> {
  const queue = getSyncQueue();
  if (queue.length === 0) return 0;
  const remaining: SyncQueueItem[] = [];
  let synced = 0;

  for (const item of queue) {
    try {
      if (item.type === 'lesson_complete') {
        const lessonId = String(item.payload.lessonId);
        await apiFetch(`/api/lessons/${lessonId}/complete`, {
          method: 'POST',
          body: JSON.stringify({ watchedSec: item.payload.watchedSec }),
        });
        synced += 1;
      } else if (item.type === 'quiz_submit') {
        const quizId = String(item.payload.quizId);
        await apiFetch(`/api/quizzes/${quizId}/submit`, {
          method: 'POST',
          body: JSON.stringify(item.payload.body),
        });
        synced += 1;
      }
    } catch {
      remaining.push(item);
    }
  }
  localStorage.setItem(OFFLINE_SYNC_QUEUE_KEY, JSON.stringify(remaining));
  return synced;
}

export const api = {
  login: (email: string, password: string) =>
    apiFetch<{ user: PublicUser; accessToken: string; refreshToken: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  register: (payload: {
    email: string;
    password: string;
    nameKm: string;
    nameEn: string;
    grade: string;
    school: string;
    role?: 'student' | 'teacher';
  }) =>
    apiFetch<{ user: PublicUser; accessToken: string; refreshToken: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  forgotPassword: (email: string, newPassword: string) =>
    apiFetch<{ success: boolean; message: string }>('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email, newPassword }),
    }),
  logout: (refreshToken: string | null) =>
    apiFetch<{ success: boolean }>('/api/auth/logout', {
      method: 'POST',
      body: JSON.stringify({ refreshToken }),
    }),
  getProfile: () =>
    apiFetch<{ user: PublicUser; achievements: AchievementBadge[]; certificates: Certificate[] }>(
      '/api/students/profile'
    ),
  updateProfile: (payload: Record<string, unknown>) =>
    apiFetch<{ user: PublicUser }>('/api/students/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  getProgress: () =>
    apiFetch<{
      analytics: LearningAnalytics;
      achievements: AchievementBadge[];
      certificates: Certificate[];
      recentAttempts: QuizAttempt[];
    }>('/api/students/progress'),
  getSubjects: (q = '', group = 'all') =>
    apiFetch<{ subjects: Subject[] }>(`/api/subjects?q=${encodeURIComponent(q)}&group=${encodeURIComponent(group)}`),
  getLessons: (q = '', subjectId = '', bookmarked = false) => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (subjectId) params.set('subjectId', subjectId);
    if (bookmarked) params.set('bookmarked', 'true');
    return apiFetch<{ lessons: Lesson[] }>(`/api/lessons?${params.toString()}`);
  },
  completeLesson: (lessonId: string, watchedSec?: number) =>
    apiFetch<{ success: boolean; pointsAwarded: number; analytics: LearningAnalytics }>(
      `/api/lessons/${lessonId}/complete`,
      {
        method: 'POST',
        body: JSON.stringify({ watchedSec }),
      }
    ),
  toggleBookmark: (lessonId: string) =>
    apiFetch<{ bookmarked: boolean }>(`/api/lessons/${lessonId}/bookmark`, { method: 'POST' }),
  getQuizzes: () => apiFetch<{ quizzes: Quiz[] }>('/api/quizzes'),
  submitQuiz: (quizId: string, body: { answers: unknown[]; durationTakenSec: number }) =>
    apiFetch<{ attempt: QuizAttempt; totalPoints: number }>(`/api/quizzes/${quizId}/submit`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  getQuizResults: () => apiFetch<{ results: QuizAttempt[] }>('/api/quizzes/results'),
  getNotifications: () => apiFetch<{ notifications: NotificationItem[] }>('/api/notifications'),
  markNotificationRead: (id: string) =>
    apiFetch<{ notification: NotificationItem }>(`/api/notifications/${id}/read`, { method: 'PUT' }),
  aiHistory: () => apiFetch<{ messages: AiChatMessage[] }>('/api/ai/history'),
  aiChat: (payload: {
    message: string;
    language: Language;
    subjectContext?: string;
    imageBase64?: string;
    imageMimeType?: string;
  }) =>
    apiFetch<{ reply: string; messages: AiChatMessage[] }>('/api/ai/chat', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  aiSolve: (payload: {
    problem: string;
    subject: string;
    language: Language;
    imageBase64?: string;
    imageMimeType?: string;
  }) =>
    apiFetch<{
      solution: {
        title: string;
        givenData?: string[];
        formulaUsed?: string;
        steps: string[];
        finalAnswer: string;
        studyTip?: string;
      };
    }>('/api/ai/solve', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  aiSummarize: (payload: { title: string; content: string; language: Language }) =>
    apiFetch<{
      summary: { summary: string; keyPoints: string[]; memorizeTip: string };
    }>('/api/ai/summarize', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  aiGenerateQuestions: (payload: { topic: string; subject: string; count: number; language: Language }) =>
    apiFetch<{
      questions: { prompt: string; options: string[]; correctIndex: number; explanation: string }[];
    }>('/api/ai/generate-questions', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  teacherCreateLesson: (payload: Record<string, unknown>) =>
    apiFetch<{ lesson: Lesson }>('/api/teacher/lessons', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  adminOverview: () =>
    apiFetch<{
      users: PublicUser[];
      stats: {
        totalUsers: number;
        totalSubjects: number;
        totalLessons: number;
        totalQuizzes: number;
        totalAttempts: number;
      };
    }>('/api/admin/overview'),
  adminSendAnnouncement: (payload: Record<string, string>) =>
    apiFetch<{ notification: NotificationItem }>('/api/admin/notifications', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  adminUpdateRole: (userId: string, role: string) =>
    apiFetch<{ user: PublicUser }>(`/api/admin/users/${userId}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    }),
};
