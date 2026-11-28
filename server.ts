import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { createServer as createViteServer } from 'vite';
import { db } from './src/server/db.ts';
import {
  type AuthedRequest,
  hashPassword,
  issueTokenPair,
  rateLimit,
  requireAuth,
  requireRole,
  toPublicUser,
  verifyPassword,
  verifyToken,
} from './src/server/auth.ts';
import { runAiChat, runAiGenerateQuestions, runAiSolve, runAiSummarize } from './src/server/ai.ts';
import type { Language, Lesson, Quiz, QuizAttemptAnswer, UserRole } from './src/types.ts';

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  const authRateLimit = rateLimit(40, 60_000);
  const aiRateLimit = rateLimit(25, 60_000);

  // ---------------------------------------------------------------------------
  // 1. AUTHENTICATION ENDPOINTS
  // ---------------------------------------------------------------------------
  app.post('/api/auth/register', authRateLimit, (req, res) => {
    const { email, password, nameKm, nameEn, grade, school, role } = req.body as {
      email?: string;
      password?: string;
      nameKm?: string;
      nameEn?: string;
      grade?: string;
      school?: string;
      role?: UserRole;
    };

    if (!email || !password || password.length < 6) {
      res.status(400).json({ error: 'Valid email and password (minimum 6 characters) are required.' });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (db.snapshot.users.some((u) => u.email === normalizedEmail)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    // Only allow student or teacher self-registration; admin must be provisioned by existing admin
    const safeRole: UserRole = role === 'teacher' ? 'teacher' : 'student';
    const userId = `user-${crypto.randomUUID().slice(0, 8)}`;

    const newUser = {
      id: userId,
      email: normalizedEmail,
      passwordHash: hashPassword(password),
      role: safeRole,
      nameKm: nameKm?.trim() || nameEn?.trim() || 'សិស្ស KIKSMA',
      nameEn: nameEn?.trim() || nameKm?.trim() || 'KIKSMA Student',
      avatarUrl: '/src/assets/images/avatar_sok_vanna_1795887089078.jpg',
      studentId: `KKS-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      grade: grade?.trim() || 'ថ្នាក់ទី ១០',
      school: school?.trim() || 'វិទ្យាល័យកម្ពុជា',
      totalPoints: 100,
      dailyGoalMinutes: 30,
      createdAt: new Date().toISOString(),
    };

    db.snapshot.users.push(newUser);
    db.ensureUserDefaults(userId);
    db.snapshot.notifications.unshift({
      id: `notif-${crypto.randomUUID().slice(0, 8)}`,
      userId,
      titleKm: 'សូមស្វាគមន៍មកកាន់ KIKSMA Learning!',
      titleEn: 'Welcome to KIKSMA Learning!',
      bodyKm: 'អ្នកទទួលបាន +១០០ ពិន្ទុស្វាគមន៍សម្រាប់ការចាប់ផ្តើមសិក្សា។',
      bodyEn: 'You received +100 welcome points to kickstart your learning journey.',
      category: 'achievement',
      read: false,
      createdAt: new Date().toISOString(),
    });

    const tokens = issueTokenPair(newUser);
    db.snapshot.refreshTokens.push({
      jti: tokens.refreshJti,
      userId: newUser.id,
      expiresAt: Date.now() + 14 * 24 * 60 * 60 * 1000,
    });
    db.persist();

    res.status(201).json({
      user: toPublicUser(newUser),
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    });
  });

  app.post('/api/auth/login', authRateLimit, (req, res) => {
    const { email, password } = req.body as { email?: string; password?: string };
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const user = db.snapshot.users.find((u) => u.email === email.trim().toLowerCase());
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const tokens = issueTokenPair(user);
    db.snapshot.refreshTokens.push({
      jti: tokens.refreshJti,
      userId: user.id,
      expiresAt: Date.now() + 14 * 24 * 60 * 60 * 1000,
    });
    db.persist();

    res.json({
      user: toPublicUser(user),
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    });
  });

  app.post('/api/auth/refresh', (req, res) => {
    const { refreshToken } = req.body as { refreshToken?: string };
    if (!refreshToken) {
      res.status(400).json({ error: 'Refresh token required.' });
      return;
    }

    const payload = verifyToken(refreshToken);
    if (!payload || payload.type !== 'refresh') {
      res.status(401).json({ error: 'Invalid or expired refresh token.' });
      return;
    }

    const storedIdx = db.snapshot.refreshTokens.findIndex((t) => t.jti === payload.jti && t.userId === payload.sub);
    if (storedIdx === -1) {
      res.status(401).json({ error: 'Refresh token already rotated or revoked.' });
      return;
    }

    // Rotate refresh token
    db.snapshot.refreshTokens.splice(storedIdx, 1);
    const user = db.snapshot.users.find((u) => u.id === payload.sub);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }

    const tokens = issueTokenPair(user);
    db.snapshot.refreshTokens.push({
      jti: tokens.refreshJti,
      userId: user.id,
      expiresAt: Date.now() + 14 * 24 * 60 * 60 * 1000,
    });
    db.persist();

    res.json({
      user: toPublicUser(user),
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    });
  });

  app.post('/api/auth/logout', (req, res) => {
    const { refreshToken } = req.body as { refreshToken?: string };
    if (refreshToken) {
      const payload = verifyToken(refreshToken);
      if (payload) {
        db.snapshot.refreshTokens = db.snapshot.refreshTokens.filter((t) => t.jti !== payload.jti);
        db.persist();
      }
    }
    res.json({ success: true });
  });

  app.post('/api/auth/forgot-password', authRateLimit, (req, res) => {
    const { email, newPassword } = req.body as { email?: string; newPassword?: string };
    if (!email || !newPassword || newPassword.length < 6) {
      res.status(400).json({ error: 'Valid email and new password (min 6 chars) are required.' });
      return;
    }
    const user = db.snapshot.users.find((u) => u.email === email.trim().toLowerCase());
    if (!user) {
      res.status(404).json({ error: 'No account found for that email address.' });
      return;
    }
    user.passwordHash = hashPassword(newPassword);
    db.persist();
    res.json({ success: true, message: 'Password updated successfully.' });
  });

  // ---------------------------------------------------------------------------
  // 2. STUDENTS PROFILE & PROGRESS
  // ---------------------------------------------------------------------------
  app.get('/api/students/profile', requireAuth, (req: AuthedRequest, res) => {
    const user = db.snapshot.users.find((u) => u.id === req.auth!.sub);
    if (!user) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }
    const achievements = db.snapshot.achievementsByUser[user.id] || [];
    const certificates = db.snapshot.certificates.filter((c) => c.userId === user.id);
    res.json({ user: toPublicUser(user), achievements, certificates });
  });

  app.put('/api/students/profile', requireAuth, (req: AuthedRequest, res) => {
    const user = db.snapshot.users.find((u) => u.id === req.auth!.sub);
    if (!user) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }
    const { nameKm, nameEn, grade, school, dailyGoalMinutes, currentPassword, newPassword } = req.body as {
      nameKm?: string;
      nameEn?: string;
      grade?: string;
      school?: string;
      dailyGoalMinutes?: number;
      currentPassword?: string;
      newPassword?: string;
    };

    if (newPassword) {
      if (!currentPassword || !verifyPassword(currentPassword, user.passwordHash)) {
        res.status(400).json({ error: 'Current password is incorrect.' });
        return;
      }
      if (newPassword.length < 6) {
        res.status(400).json({ error: 'New password must be at least 6 characters.' });
        return;
      }
      user.passwordHash = hashPassword(newPassword);
    }

    if (typeof nameKm === 'string' && nameKm.trim()) user.nameKm = nameKm.trim();
    if (typeof nameEn === 'string' && nameEn.trim()) user.nameEn = nameEn.trim();
    if (typeof grade === 'string' && grade.trim()) user.grade = grade.trim();
    if (typeof school === 'string' && school.trim()) user.school = school.trim();
    if (typeof dailyGoalMinutes === 'number' && dailyGoalMinutes >= 10 && dailyGoalMinutes <= 240) {
      user.dailyGoalMinutes = dailyGoalMinutes;
    }
    db.persist();
    res.json({ user: toPublicUser(user) });
  });

  app.get('/api/students/progress', requireAuth, (req: AuthedRequest, res) => {
    const analytics = db.getUserAnalytics(req.auth!.sub);
    const achievements = db.snapshot.achievementsByUser[req.auth!.sub] || [];
    const certificates = db.snapshot.certificates.filter((c) => c.userId === req.auth!.sub);
    const attempts = db.snapshot.quizAttempts.filter((a) => a.userId === req.auth!.sub);
    res.json({ analytics, achievements, certificates, recentAttempts: attempts.slice(0, 10) });
  });

  // ---------------------------------------------------------------------------
  // 3. SUBJECTS & LESSONS
  // ---------------------------------------------------------------------------
  app.get('/api/subjects', (req, res) => {
    const search = String(req.query.q || '').trim().toLowerCase();
    const group = String(req.query.group || 'all');
    let list = db.snapshot.subjects;
    if (group !== 'all') {
      list = list.filter((s) => s.categoryGroup === group);
    }
    if (search) {
      list = list.filter(
        (s) =>
          s.nameKm.toLowerCase().includes(search) ||
          s.nameEn.toLowerCase().includes(search) ||
          s.descriptionEn.toLowerCase().includes(search)
      );
    }
    res.json({ subjects: list });
  });

  app.get('/api/subjects/:id', (req, res) => {
    const subject = db.snapshot.subjects.find((s) => s.id === req.params.id);
    if (!subject) {
      res.status(404).json({ error: 'Subject not found.' });
      return;
    }
    res.json({ subject });
  });

  app.get('/api/subjects/:id/lessons', requireAuth, (req: AuthedRequest, res) => {
    const lessons = db.getUserLessons(req.auth!.sub).filter((l) => l.subjectId === req.params.id);
    res.json({ lessons });
  });

  app.get('/api/lessons', requireAuth, (req: AuthedRequest, res) => {
    const subjectId = req.query.subjectId ? String(req.query.subjectId) : undefined;
    const search = String(req.query.q || '').trim().toLowerCase();
    const bookmarkedOnly = req.query.bookmarked === 'true';

    let list = db.getUserLessons(req.auth!.sub);
    if (subjectId) list = list.filter((l) => l.subjectId === subjectId);
    if (bookmarkedOnly) list = list.filter((l) => l.bookmarked);
    if (search) {
      list = list.filter(
        (l) =>
          l.titleKm.toLowerCase().includes(search) ||
          l.titleEn.toLowerCase().includes(search) ||
          l.subtitleKm.toLowerCase().includes(search) ||
          l.subtitleEn.toLowerCase().includes(search)
      );
    }
    res.json({ lessons: list });
  });

  app.get('/api/lessons/:id', requireAuth, (req: AuthedRequest, res) => {
    const lesson = db.getUserLessons(req.auth!.sub).find((l) => l.id === req.params.id);
    if (!lesson) {
      res.status(404).json({ error: 'Lesson not found.' });
      return;
    }
    res.json({ lesson });
  });

  app.post('/api/lessons/:id/complete', requireAuth, (req: AuthedRequest, res) => {
    const userId = req.auth!.sub;
    const lesson = db.snapshot.lessons.find((l) => l.id === req.params.id);
    if (!lesson) {
      res.status(404).json({ error: 'Lesson not found.' });
      return;
    }
    const { watchedSec } = req.body as { watchedSec?: number };
    db.ensureUserDefaults(userId);
    const completedList = db.snapshot.completedLessonsByUser[userId];
    let pointsAwarded = 0;
    if (!completedList.includes(lesson.id)) {
      completedList.push(lesson.id);
      pointsAwarded = 25;
      const user = db.snapshot.users.find((u) => u.id === userId);
      if (user) user.totalPoints += pointsAwarded;
    }
    if (typeof watchedSec === 'number') {
      db.snapshot.watchedSecByUser[userId][lesson.id] = watchedSec;
    }
    // Increment today's study minutes slightly
    const weekly = db.snapshot.weeklyStudyByUser[userId];
    if (weekly && weekly.length > 0) {
      weekly[weekly.length - 1].minutes += 5;
    }
    db.persist();
    res.json({ success: true, pointsAwarded, analytics: db.getUserAnalytics(userId) });
  });

  app.post('/api/lessons/:id/bookmark', requireAuth, (req: AuthedRequest, res) => {
    const userId = req.auth!.sub;
    db.ensureUserDefaults(userId);
    const list = db.snapshot.bookmarkedLessonsByUser[userId];
    const idx = list.indexOf(req.params.id);
    let bookmarked = false;
    if (idx === -1) {
      list.push(req.params.id);
      bookmarked = true;
    } else {
      list.splice(idx, 1);
      bookmarked = false;
    }
    db.persist();
    res.json({ bookmarked });
  });

  // ---------------------------------------------------------------------------
  // 4. QUIZZES & EXAMINATIONS
  // ---------------------------------------------------------------------------
  app.get('/api/quizzes', (_req, res) => {
    res.json({ quizzes: db.snapshot.quizzes });
  });

  app.get('/api/quizzes/results', requireAuth, (req: AuthedRequest, res) => {
    const results = db.snapshot.quizAttempts
      .filter((a) => a.userId === req.auth!.sub)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    res.json({ results });
  });

  app.get('/api/quizzes/:id', (req, res) => {
    const quiz = db.snapshot.quizzes.find((q) => q.id === req.params.id);
    if (!quiz) {
      res.status(404).json({ error: 'Quiz not found.' });
      return;
    }
    res.json({ quiz });
  });

  app.post('/api/quizzes/:id/submit', requireAuth, (req: AuthedRequest, res) => {
    const userId = req.auth!.sub;
    const quiz = db.snapshot.quizzes.find((q) => q.id === req.params.id);
    if (!quiz) {
      res.status(404).json({ error: 'Quiz not found.' });
      return;
    }

    const { answers, durationTakenSec } = req.body as {
      answers: {
        questionId: string;
        selectedOptionId?: string;
        textAnswer?: string;
        matchingAnswer?: Record<string, string>;
      }[];
      durationTakenSec?: number;
    };

    const evaluated: QuizAttemptAnswer[] = [];
    let score = 0;

    for (const q of quiz.questions) {
      const submitted = (answers || []).find((a) => a.questionId === q.id);
      let isCorrect = false;
      let correctDisplayKm = '';
      let correctDisplayEn = '';

      if (q.type === 'multiple_choice' || q.type === 'true_false' || q.type === 'image_based') {
        const correctOpt = (q.options || []).find((o) => o.isCorrect);
        correctDisplayKm = correctOpt?.labelKm || '';
        correctDisplayEn = correctOpt?.labelEn || '';
        isCorrect = Boolean(submitted?.selectedOptionId && correctOpt && submitted.selectedOptionId === correctOpt.id);
      } else if (q.type === 'fill_blank' || q.type === 'short_answer') {
        const expected = (q.correctTextAnswer || '').trim().toLowerCase();
        const given = (submitted?.textAnswer || '').trim().toLowerCase();
        correctDisplayKm = q.correctTextAnswer || '';
        correctDisplayEn = q.correctTextAnswer || '';
        isCorrect = Boolean(expected && given === expected);
      } else if (q.type === 'matching') {
        const pairs = q.matchingPairs || [];
        correctDisplayKm = pairs.map((p) => `${p.leftKm} → ${p.rightKm}`).join(' | ');
        correctDisplayEn = pairs.map((p) => `${p.leftEn} → ${p.rightEn}`).join(' | ');
        const map = submitted?.matchingAnswer || {};
        isCorrect = pairs.length > 0 && pairs.every((p) => map[p.leftEn] === p.rightEn);
      }

      if (isCorrect) score += 1;
      evaluated.push({
        questionId: q.id,
        selectedOptionId: submitted?.selectedOptionId,
        textAnswer: submitted?.textAnswer,
        matchingAnswer: submitted?.matchingAnswer,
        isCorrect,
        correctDisplayKm,
        correctDisplayEn,
        explanationKm: q.explanationKm,
        explanationEn: q.explanationEn,
        promptKm: q.promptKm,
        promptEn: q.promptEn,
      });
    }

    const total = quiz.questions.length;
    const percentage = total > 0 ? Math.round((score / total) * 100) : 0;
    const passed = percentage >= 60;
    const pointsEarned = score * 15 + (passed ? 20 : 0);

    const user = db.snapshot.users.find((u) => u.id === userId);
    if (user) {
      user.totalPoints += pointsEarned;
    }

    const attempt = {
      id: `attempt-${crypto.randomUUID().slice(0, 8)}`,
      userId,
      quizId: quiz.id,
      quizTitleKm: quiz.titleKm,
      quizTitleEn: quiz.titleEn,
      score,
      total,
      percentage,
      passed,
      pointsEarned,
      durationTakenSec: durationTakenSec || 120,
      createdAt: new Date().toISOString(),
      answers: evaluated,
    };

    db.snapshot.quizAttempts.unshift(attempt);

    if (percentage >= 80) {
      const subj = db.snapshot.subjects.find((s) => s.id === quiz.subjectId);
      db.snapshot.certificates.unshift({
        id: `cert-${crypto.randomUUID().slice(0, 8)}`,
        userId,
        titleKm: `វិញ្ញាបនបត្រ — ${quiz.titleKm}`,
        titleEn: `Certificate — ${quiz.titleEn}`,
        subjectNameKm: subj?.nameKm || 'ចំណេះដឹងទូទៅ',
        subjectNameEn: subj?.nameEn || 'General Studies',
        issuedAt: new Date().toISOString().slice(0, 10),
        scorePercent: percentage,
      });
    }

    db.persist();
    res.json({ attempt, totalPoints: user?.totalPoints ?? 850 });
  });

  // ---------------------------------------------------------------------------
  // 5. AI LEARNING ASSISTANT (SERVER-SIDE GEMINI)
  // ---------------------------------------------------------------------------
  app.post('/api/ai/chat', requireAuth, aiRateLimit, async (req: AuthedRequest, res) => {
    try {
      const userId = req.auth!.sub;
      const { message, language, subjectContext, imageBase64, imageMimeType } = req.body as {
        message?: string;
        language?: Language;
        subjectContext?: string;
        imageBase64?: string;
        imageMimeType?: string;
      };

      if (!message || !message.trim()) {
        res.status(400).json({ error: 'Please enter a question or prompt.' });
        return;
      }

      const history = db.snapshot.aiHistoryByUser[userId] || [];
      const reply = await runAiChat({
        message: message.trim(),
        history: history.map((m) => ({ role: m.role, content: m.content })),
        language: language || 'km',
        subjectContext,
        imageBase64,
        imageMimeType,
      });

      const userMsg = {
        id: `ai-u-${crypto.randomUUID().slice(0, 8)}`,
        role: 'user' as const,
        content: message.trim(),
        createdAt: new Date().toISOString(),
      };
      const assistantMsg = {
        id: `ai-a-${crypto.randomUUID().slice(0, 8)}`,
        role: 'assistant' as const,
        content: reply,
        createdAt: new Date().toISOString(),
      };

      db.snapshot.aiHistoryByUser[userId] = [...history, userMsg, assistantMsg].slice(-30);

      // Unlock AI Explorer badge if present
      const achList = db.snapshot.achievementsByUser[userId] || [];
      const aiBadge = achList.find((a) => a.id === 'ach-ai-explorer');
      if (aiBadge && !aiBadge.unlocked) {
        aiBadge.unlocked = true;
        aiBadge.unlockedAt = new Date().toISOString().slice(0, 10);
      }

      db.persist();
      res.json({ reply, messages: db.snapshot.aiHistoryByUser[userId] });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'AI service error.';
      res.status(502).json({ error: msg });
    }
  });

  app.get('/api/ai/history', requireAuth, (req: AuthedRequest, res) => {
    res.json({ messages: db.snapshot.aiHistoryByUser[req.auth!.sub] || [] });
  });

  app.post('/api/ai/solve', requireAuth, aiRateLimit, async (req, res) => {
    try {
      const { problem, subject, language, imageBase64, imageMimeType } = req.body as {
        problem?: string;
        subject?: string;
        language?: Language;
        imageBase64?: string;
        imageMimeType?: string;
      };
      if (!problem && !imageBase64) {
        res.status(400).json({ error: 'Provide a problem statement or image.' });
        return;
      }
      const solution = await runAiSolve({
        problem: problem || 'Solve the problem shown in the attached image step by step.',
        subject: subject || 'Mathematics / Physics',
        language: language || 'km',
        imageBase64,
        imageMimeType,
      });
      res.json({ solution });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'AI solver error.';
      res.status(502).json({ error: msg });
    }
  });

  app.post('/api/ai/summarize', requireAuth, aiRateLimit, async (req, res) => {
    try {
      const { title, content, language } = req.body as {
        title?: string;
        content?: string;
        language?: Language;
      };
      if (!content) {
        res.status(400).json({ error: 'Lesson content is required.' });
        return;
      }
      const summary = await runAiSummarize({
        title: title || 'Lesson Summary',
        content,
        language: language || 'km',
      });
      res.json({ summary });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'AI summarization error.';
      res.status(502).json({ error: msg });
    }
  });

  app.post('/api/ai/generate-questions', requireAuth, aiRateLimit, async (req, res) => {
    try {
      const { topic, subject, count, language } = req.body as {
        topic?: string;
        subject?: string;
        count?: number;
        language?: Language;
      };
      if (!topic) {
        res.status(400).json({ error: 'Topic is required.' });
        return;
      }
      const questions = await runAiGenerateQuestions({
        topic,
        subject: subject || 'General Studies',
        count: count || 3,
        language: language || 'km',
      });
      res.json({ questions });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'AI question generation error.';
      res.status(502).json({ error: msg });
    }
  });

  // ---------------------------------------------------------------------------
  // 6. NOTIFICATIONS
  // ---------------------------------------------------------------------------
  app.get('/api/notifications', requireAuth, (req: AuthedRequest, res) => {
    const items = db.snapshot.notifications
      .filter((n) => n.userId === req.auth!.sub || n.userId === '*')
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    res.json({ notifications: items });
  });

  app.put('/api/notifications/:id/read', requireAuth, (req: AuthedRequest, res) => {
    const item = db.snapshot.notifications.find((n) => n.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: 'Notification not found.' });
      return;
    }
    item.read = true;
    db.persist();
    res.json({ notification: item });
  });

  // ---------------------------------------------------------------------------
  // 7. ROLE-BASED TEACHER & ADMIN ENDPOINTS (BACKEND ENFORCED RBAC)
  // ---------------------------------------------------------------------------
  app.post('/api/teacher/lessons', requireAuth, requireRole('teacher', 'admin'), (req, res) => {
    const { subjectId, titleKm, titleEn, subtitleKm, subtitleEn, format, bodyKm, bodyEn } = req.body as {
      subjectId?: string;
      titleKm?: string;
      titleEn?: string;
      subtitleKm?: string;
      subtitleEn?: string;
      format?: Lesson['format'];
      bodyKm?: string;
      bodyEn?: string;
    };
    if (!subjectId || !titleKm || !titleEn) {
      res.status(400).json({ error: 'subjectId, titleKm, and titleEn are required.' });
      return;
    }
    const newLesson: Lesson = {
      id: `les-${crypto.randomUUID().slice(0, 8)}`,
      subjectId,
      titleKm: titleKm.trim(),
      titleEn: titleEn.trim(),
      subtitleKm: subtitleKm?.trim() || titleKm.trim(),
      subtitleEn: subtitleEn?.trim() || titleEn.trim(),
      format: format || 'video',
      durationSec: 600,
      durationLabel: '10:00',
      keyPointsKm: [subtitleKm?.trim() || titleKm.trim()],
      keyPointsEn: [subtitleEn?.trim() || titleEn.trim()],
      bodyKm: bodyKm?.trim() || subtitleKm?.trim() || titleKm.trim(),
      bodyEn: bodyEn?.trim() || subtitleEn?.trim() || titleEn.trim(),
      thumbnailUrl: '/src/assets/images/teacher_physics_lesson_1795887090578.jpg',
      videoTopic: 'general',
      subtitles: [],
      materials: [],
      completed: false,
      bookmarked: false,
      watchedSec: 0,
    };
    db.snapshot.lessons.unshift(newLesson);
    const subj = db.snapshot.subjects.find((s) => s.id === subjectId);
    if (subj) subj.lessonCount += 1;

    // Broadcast notification
    db.snapshot.notifications.unshift({
      id: `notif-${crypto.randomUUID().slice(0, 8)}`,
      userId: '*',
      titleKm: `មេរៀនថ្មី: ${newLesson.titleKm}`,
      titleEn: `New Lesson: ${newLesson.titleEn}`,
      bodyKm: 'គ្រូបង្រៀនបានបន្ថែមមេរៀនថ្មីសម្រាប់ការសិក្សា។',
      bodyEn: 'A teacher published a new lesson for your curriculum.',
      category: 'lesson',
      read: false,
      createdAt: new Date().toISOString(),
    });
    db.persist();
    res.status(201).json({ lesson: newLesson });
  });

  app.post('/api/teacher/quizzes', requireAuth, requireRole('teacher', 'admin'), (req, res) => {
    const { subjectId, titleKm, titleEn, questions } = req.body as {
      subjectId?: string;
      titleKm?: string;
      titleEn?: string;
      questions?: Quiz['questions'];
    };
    if (!subjectId || !titleKm || !questions || questions.length === 0) {
      res.status(400).json({ error: 'subjectId, titleKm, and at least one question are required.' });
      return;
    }
    const newQuiz: Quiz = {
      id: `quiz-${crypto.randomUUID().slice(0, 8)}`,
      subjectId,
      titleKm: titleKm.trim(),
      titleEn: titleEn?.trim() || titleKm.trim(),
      descriptionKm: 'លំហាត់បង្កើតដោយគ្រូបង្រៀន',
      descriptionEn: 'Instructor-published assessment',
      durationMinutes: 10,
      questions,
    };
    db.snapshot.quizzes.unshift(newQuiz);
    db.persist();
    res.status(201).json({ quiz: newQuiz });
  });

  app.get('/api/admin/overview', requireAuth, requireRole('admin'), (_req, res) => {
    res.json({
      users: db.snapshot.users.map(toPublicUser),
      stats: {
        totalUsers: db.snapshot.users.length,
        totalSubjects: db.snapshot.subjects.length,
        totalLessons: db.snapshot.lessons.length,
        totalQuizzes: db.snapshot.quizzes.length,
        totalAttempts: db.snapshot.quizAttempts.length,
      },
    });
  });

  app.post('/api/admin/notifications', requireAuth, requireRole('admin', 'teacher'), (req, res) => {
    const { titleKm, titleEn, bodyKm, bodyEn } = req.body as {
      titleKm?: string;
      titleEn?: string;
      bodyKm?: string;
      bodyEn?: string;
    };
    if (!titleKm || !bodyKm) {
      res.status(400).json({ error: 'Notification title and message are required.' });
      return;
    }
    const item = {
      id: `notif-${crypto.randomUUID().slice(0, 8)}`,
      userId: '*',
      titleKm,
      titleEn: titleEn || titleKm,
      bodyKm,
      bodyEn: bodyEn || bodyKm,
      category: 'announcement' as const,
      read: false,
      createdAt: new Date().toISOString(),
    };
    db.snapshot.notifications.unshift(item);
    db.persist();
    res.status(201).json({ notification: item });
  });

  app.patch('/api/admin/users/:id/role', requireAuth, requireRole('admin'), (req, res) => {
    const { role } = req.body as { role?: UserRole };
    if (!role || !['student', 'teacher', 'admin'].includes(role)) {
      res.status(400).json({ error: 'Invalid role.' });
      return;
    }
    const target = db.snapshot.users.find((u) => u.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    target.role = role;
    db.persist();
    res.json({ user: toPublicUser(target) });
  });

  // ---------------------------------------------------------------------------
  // VITE / STATIC SERVING ON PORT 3000
  // ---------------------------------------------------------------------------
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.resolve(process.cwd(), 'dist'));

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`KIKSMA Learning server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
