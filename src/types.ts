export type UserRole = 'student' | 'teacher' | 'admin';
export type Language = 'km' | 'en';
export type LessonFormat = 'video' | 'pdf' | 'text' | 'audio' | 'interactive';
export type QuestionType =
  | 'multiple_choice'
  | 'true_false'
  | 'fill_blank'
  | 'short_answer'
  | 'matching'
  | 'image_based';

export interface UserRecord {
  id: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  nameKm: string;
  nameEn: string;
  avatarUrl: string;
  studentId: string;
  grade: string;
  school: string;
  totalPoints: number;
  dailyGoalMinutes: number;
  createdAt: string;
}

export interface PublicUser {
  id: string;
  email: string;
  role: UserRole;
  nameKm: string;
  nameEn: string;
  avatarUrl: string;
  studentId: string;
  grade: string;
  school: string;
  totalPoints: number;
  dailyGoalMinutes: number;
}

export interface Subject {
  id: string;
  slug: string;
  nameKm: string;
  nameEn: string;
  descriptionKm: string;
  descriptionEn: string;
  teacherNameKm: string;
  teacherNameEn: string;
  teacherTitle: string;
  lessonCount: number;
  progressPercent: number;
  iconKey: string;
  accentColor: string;
  categoryGroup: 'all' | 'math' | 'khmer' | 'science' | 'humanities' | 'tech';
  thumbnailUrl?: string;
}

export interface LessonMaterial {
  id: string;
  titleKm: string;
  titleEn: string;
  type: 'pdf' | 'slides' | 'worksheet' | 'audio';
  sizeLabel: string;
  contentSummaryKm: string;
  contentSummaryEn: string;
}

export interface SubtitleCue {
  startSec: number;
  endSec: number;
  km: string;
  en: string;
}

export interface Lesson {
  id: string;
  subjectId: string;
  titleKm: string;
  titleEn: string;
  subtitleKm: string;
  subtitleEn: string;
  format: LessonFormat;
  durationSec: number;
  durationLabel: string;
  keyPointsKm: string[];
  keyPointsEn: string[];
  bodyKm: string;
  bodyEn: string;
  thumbnailUrl: string;
  videoTopic: 'physics_motion' | 'angkor_history' | 'geometry' | 'khmer_lit' | 'general';
  subtitles: SubtitleCue[];
  materials: LessonMaterial[];
  completed: boolean;
  bookmarked: boolean;
  watchedSec: number;
  popularityRank?: number;
}

export interface AnswerOption {
  id: string;
  labelKm: string;
  labelEn: string;
  isCorrect: boolean;
}

export interface QuizQuestion {
  id: string;
  type: QuestionType;
  promptKm: string;
  promptEn: string;
  diagramType?: 'right_triangle' | 'force_vector' | 'angkor_map' | 'none';
  options?: AnswerOption[];
  correctTextAnswer?: string;
  matchingPairs?: { leftKm: string; leftEn: string; rightKm: string; rightEn: string }[];
  explanationKm: string;
  explanationEn: string;
}

export interface Quiz {
  id: string;
  subjectId: string;
  lessonId?: string;
  titleKm: string;
  titleEn: string;
  descriptionKm: string;
  descriptionEn: string;
  durationMinutes: number;
  isContest?: boolean;
  questions: QuizQuestion[];
}

export interface QuizAttemptAnswer {
  questionId: string;
  selectedOptionId?: string;
  textAnswer?: string;
  matchingAnswer?: Record<string, string>;
  isCorrect: boolean;
  correctDisplayKm: string;
  correctDisplayEn: string;
  explanationKm: string;
  explanationEn: string;
  promptKm: string;
  promptEn: string;
}

export interface QuizAttempt {
  id: string;
  userId: string;
  quizId: string;
  quizTitleKm: string;
  quizTitleEn: string;
  score: number;
  total: number;
  percentage: number;
  passed: boolean;
  pointsEarned: number;
  durationTakenSec: number;
  createdAt: string;
  answers: QuizAttemptAnswer[];
}

export interface AchievementBadge {
  id: string;
  titleKm: string;
  titleEn: string;
  descriptionKm: string;
  descriptionEn: string;
  unlocked: boolean;
  unlockedAt?: string;
  iconKey: string;
}

export interface Certificate {
  id: string;
  userId: string;
  titleKm: string;
  titleEn: string;
  subjectNameKm: string;
  subjectNameEn: string;
  issuedAt: string;
  scorePercent: number;
}

export interface NotificationItem {
  id: string;
  userId: string;
  titleKm: string;
  titleEn: string;
  bodyKm: string;
  bodyEn: string;
  category: 'lesson' | 'exam' | 'assignment' | 'achievement' | 'announcement';
  read: boolean;
  createdAt: string;
}

export interface WeeklyStudyDay {
  dayKey: string;
  labelKm: string;
  labelEn: string;
  minutes: number;
}

export interface LearningAnalytics {
  completedLessonsCount: number;
  completedQuizzesCount: number;
  totalPoints: number;
  overallCompletionPercent: number;
  dailyMinutes: number;
  weeklyMinutes: number;
  monthlyMinutes: number;
  rankPosition: number;
  subjectBreakdown: {
    subjectId: string;
    nameKm: string;
    nameEn: string;
    percent: number;
    color: string;
  }[];
  weeklyTrend: WeeklyStudyDay[];
}

export interface AiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  imagePreview?: string;
  createdAt: string;
}
