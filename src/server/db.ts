import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type {
  AchievementBadge,
  AiChatMessage,
  Certificate,
  LearningAnalytics,
  Lesson,
  NotificationItem,
  Quiz,
  QuizAttempt,
  Subject,
  UserRecord,
  WeeklyStudyDay,
} from '../types.ts';
import { hashPassword } from './auth.ts';

export interface DatabaseSchema {
  users: UserRecord[];
  refreshTokens: { jti: string; userId: string; expiresAt: number }[];
  subjects: Subject[];
  lessons: Lesson[];
  quizzes: Quiz[];
  quizAttempts: QuizAttempt[];
  completedLessonsByUser: Record<string, string[]>;
  bookmarkedLessonsByUser: Record<string, string[]>;
  watchedSecByUser: Record<string, Record<string, number>>;
  achievementsByUser: Record<string, AchievementBadge[]>;
  certificates: Certificate[];
  notifications: NotificationItem[];
  weeklyStudyByUser: Record<string, WeeklyStudyDay[]>;
  aiHistoryByUser: Record<string, AiChatMessage[]>;
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_PATH = path.join(DATA_DIR, 'kiksma-db.json');

const AVATAR_STUDENT = '/src/assets/images/avatar_sok_vanna_1795887089078.jpg';
const THUMB_PHYSICS = '/src/assets/images/teacher_physics_lesson_1795887090578.jpg';
const THUMB_ANGKOR = '/src/assets/images/angkor_history_thumb_1795887090621.jpg';

function createInitialDb(): DatabaseSchema {
  const studentId = 'user-student-1';
  const teacherId = 'user-teacher-1';
  const adminId = 'user-admin-1';

  const users: UserRecord[] = [
    {
      id: studentId,
      email: 'sok_vanna@gmail.com',
      passwordHash: hashPassword('Student@123'),
      role: 'student',
      nameKm: 'សុខ វណ្ណា',
      nameEn: 'Sok Vanna',
      avatarUrl: AVATAR_STUDENT,
      studentId: 'KKS-2026-0148',
      grade: 'ថ្នាក់ទី ១០',
      school: 'វិទ្យាល័យព្រះស៊ីសុវត្ថិ (Sisowath High School)',
      totalPoints: 850,
      dailyGoalMinutes: 45,
      createdAt: '2026-09-01T08:00:00.000Z',
    },
    {
      id: teacherId,
      email: 'teacher@kiksma.edu.kh',
      passwordHash: hashPassword('Teacher@123'),
      role: 'teacher',
      nameKm: 'ចាន់ តារា',
      nameEn: 'Chan Dara',
      avatarUrl: THUMB_PHYSICS,
      studentId: 'TCH-2026-0019',
      grade: 'គ្រូបង្រៀនរូបវិទ្យា & គណិតវិទ្យា',
      school: 'វិទ្យាល័យព្រះស៊ីសុវត្ថិ (Sisowath High School)',
      totalPoints: 1420,
      dailyGoalMinutes: 60,
      createdAt: '2026-08-15T08:00:00.000Z',
    },
    {
      id: adminId,
      email: 'admin@kiksma.edu.kh',
      passwordHash: hashPassword('Admin@123'),
      role: 'admin',
      nameKm: 'កែម វិសាល',
      nameEn: 'Kem Visal',
      avatarUrl: AVATAR_STUDENT,
      studentId: 'ADM-2026-0001',
      grade: 'អ្នកគ្រប់គ្រងប្រព័ន្ធ',
      school: 'KIKSMA Academy HQ',
      totalPoints: 2100,
      dailyGoalMinutes: 30,
      createdAt: '2026-08-01T08:00:00.000Z',
    },
  ];

  const subjects: Subject[] = [
    {
      id: 'subj-khmer',
      slug: 'khmer-literature',
      nameKm: 'ភាសាខ្មែរ',
      nameEn: 'Khmer Literature',
      descriptionKm: 'វេយ្យាករណ៍ អត្ថបទអក្សរសិល្ប៍ និងការតែងសេចក្តីសម្រាប់ថ្នាក់វិទ្យាល័យ។',
      descriptionEn: 'Khmer grammar, classical literature analysis, and academic composition.',
      teacherNameKm: 'អ្នកគ្រូ សុភី',
      teacherNameEn: 'Ms. Sophy',
      teacherTitle: 'Senior Khmer Literature Lead',
      lessonCount: 134,
      progressPercent: 90,
      iconKey: 'books',
      accentColor: '#1255E8',
      categoryGroup: 'khmer',
    },
    {
      id: 'subj-math',
      slug: 'mathematics',
      nameKm: 'គណិតវិទ្យា',
      nameEn: 'Mathematics',
      descriptionKm: 'ពិជគណិត ធរណីមាត្រ ត្រីកោណមាត្រ និងអនុគមន៍ដឺក្រេទី ២។',
      descriptionEn: 'Algebra, Euclidean geometry, trigonometry, and quadratic functions.',
      teacherNameKm: 'លោកគ្រូ ចាន់ តារា',
      teacherNameEn: 'Mr. Chan Dara',
      teacherTitle: 'National Olympiad Math Coach',
      lessonCount: 120,
      progressPercent: 80,
      iconKey: 'calculator',
      accentColor: '#0EA5E9',
      categoryGroup: 'math',
    },
    {
      id: 'subj-physics',
      slug: 'physics',
      nameKm: 'រូបវិទ្យា',
      nameEn: 'Physics',
      descriptionKm: 'មេកានិច ចលនា កម្លាំង ច្បាប់ញូតុន និងថាមពល។',
      descriptionEn: 'Kinematics, motion, Newton laws of force, and mechanical energy.',
      teacherNameKm: 'អ្នកគ្រូ ស្រីមុំ',
      teacherNameEn: 'Ms. Sreymom',
      teacherTitle: 'Physics Curriculum Specialist',
      lessonCount: 110,
      progressPercent: 75,
      iconKey: 'atom',
      accentColor: '#2563EB',
      categoryGroup: 'science',
      thumbnailUrl: THUMB_PHYSICS,
    },
    {
      id: 'subj-chemistry',
      slug: 'chemistry',
      nameKm: 'គីមីវិទ្យា',
      nameEn: 'Chemistry',
      descriptionKm: 'តារាងខួបធាតុគីមី សមីការគីមី និងប្រតិកម្មអាស៊ីត-បាស។',
      descriptionEn: 'Periodic table, stoichiometry, chemical bonding, and acid-base reactions.',
      teacherNameKm: 'លោកគ្រូ រតនា',
      teacherNameEn: 'Mr. Ratana',
      teacherTitle: 'STEM Lab Coordinator',
      lessonCount: 86,
      progressPercent: 72,
      iconKey: 'flask',
      accentColor: '#10B981',
      categoryGroup: 'science',
    },
    {
      id: 'subj-biology',
      slug: 'biology',
      nameKm: 'ជីវវិទ្យា',
      nameEn: 'Biology',
      descriptionKm: 'កោសិការុក្ខជាតិ និងសត្វ សេនេទិច និងប្រព័ន្ធសរីរាង្គ។',
      descriptionEn: 'Cell biology, genetics, photosynthesis, and human physiology.',
      teacherNameKm: 'អ្នកគ្រូ ផល្លា',
      teacherNameEn: 'Ms. Phalla',
      teacherTitle: 'Biology Educator',
      lessonCount: 82,
      progressPercent: 68,
      iconKey: 'dna',
      accentColor: '#20C66B',
      categoryGroup: 'science',
    },
    {
      id: 'subj-history',
      slug: 'history',
      nameKm: 'ប្រវត្តិសាស្ត្រ',
      nameEn: 'History',
      descriptionKm: 'ប្រវត្តិសាស្ត្រខ្មែរ សម័យអង្គរ និងអរិយធម៌ពិភពលោក។',
      descriptionEn: 'Khmer Empire heritage, Angkor civilization, and modern world history.',
      teacherNameKm: 'លោកគ្រូ វិចិត្រ',
      teacherNameEn: 'Mr. Vicheth',
      teacherTitle: 'Khmer Heritage Historian',
      lessonCount: 95,
      progressPercent: 85,
      iconKey: 'globe',
      accentColor: '#F59E0B',
      categoryGroup: 'humanities',
      thumbnailUrl: THUMB_ANGKOR,
    },
    {
      id: 'subj-geography',
      slug: 'geography',
      nameKm: 'ភូមិវិទ្យា',
      nameEn: 'Geography',
      descriptionKm: 'ភូមិសាស្ត្រកម្ពុជា អាកាសធាតុ ធនធានធម្មជាតិ និងសេដ្ឋកិច្ចតំបន់។',
      descriptionEn: 'Cambodia topography, Mekong basin ecosystems, climate, and ASEAN economy.',
      teacherNameKm: 'អ្នកគ្រូ បុប្ផា',
      teacherNameEn: 'Ms. Bopha',
      teacherTitle: 'Geography Lead',
      lessonCount: 74,
      progressPercent: 70,
      iconKey: 'map',
      accentColor: '#0D9488',
      categoryGroup: 'humanities',
    },
    {
      id: 'subj-english',
      slug: 'english',
      nameKm: 'ភាសាអង់គ្លេស',
      nameEn: 'English',
      descriptionKm: 'វេយ្យាករណ៍ ការអាន ការស្តាប់ និងការសន្ទនាភាសាអង់គ្លេស។',
      descriptionEn: 'Academic grammar, reading comprehension, listening, and essay writing.',
      teacherNameKm: 'Ms. Sophea K.',
      teacherNameEn: 'Ms. Sophea K.',
      teacherTitle: 'TESOL Certified Instructor',
      lessonCount: 100,
      progressPercent: 78,
      iconKey: 'flag',
      accentColor: '#EF4444',
      categoryGroup: 'humanities',
    },
    {
      id: 'subj-cs',
      slug: 'computer-science',
      nameKm: 'បច្ចេកវិទ្យា',
      nameEn: 'Computer Science',
      descriptionKm: 'មូលដ្ឋានគ្រឹះកូដ Python, Algorithms និងប្រព័ន្ធបណ្តាញកុំព្យូទ័រ។',
      descriptionEn: 'Programming fundamentals, algorithms, web engineering, and digital literacy.',
      teacherNameKm: 'លោកគ្រូ ភារម្យ',
      teacherNameEn: 'Mr. Phearom',
      teacherTitle: 'Software Engineering Mentor',
      lessonCount: 90,
      progressPercent: 82,
      iconKey: 'laptop',
      accentColor: '#6366F1',
      categoryGroup: 'tech',
    },
    {
      id: 'subj-general',
      slug: 'general-knowledge',
      nameKm: 'ចំណេះដឹងទូទៅ',
      nameEn: 'General Knowledge',
      descriptionKm: 'សីលធម៌ ពលរដ្ឋវិជ្ជា វិធីសាស្ត្រសិក្សា និងបំណិនជីវិតសតវត្សទី ២១។',
      descriptionEn: 'Civic leadership, critical thinking, study skills, and global awareness.',
      teacherNameKm: 'អ្នកគ្រូ ម៉ាលី',
      teacherNameEn: 'Ms. Mali',
      teacherTitle: 'Student Success Advisor',
      lessonCount: 64,
      progressPercent: 65,
      iconKey: 'sparkles',
      accentColor: '#8B5CF6',
      categoryGroup: 'humanities',
    },
  ];

  const lessons: Lesson[] = [
    {
      id: 'les-physics-motion',
      subjectId: 'subj-physics',
      titleKm: 'មេរៀន : រូបវិទ្យា — ចលនា និងកម្លាំង',
      titleEn: 'Physics: Motion, Velocity & Newton Force',
      subtitleKm: 'មេរៀនពន្យល់អំពីចលនា និងកម្លាំង',
      subtitleEn: 'Understanding kinematics, acceleration, and F = ma in daily life.',
      format: 'video',
      durationSec: 765,
      durationLabel: '12:45',
      keyPointsKm: [
        'ចលនា និងកម្លាំង (Motion & Force Vectors)',
        'ច្បាប់ទី ១ និងទី ២ របស់ញូតុន (F = m × a)',
        'ការអនុវត្តជាក់ស្តែងក្នុងជីវិតប្រចាំថ្ងៃ',
      ],
      keyPointsEn: [
        'Distinguishing speed, velocity, and acceleration',
        "Newton's First & Second Laws of Motion (F = m × a)",
        'Real-world mechanical applications in daily life',
      ],
      bodyKm:
        'ក្នុងមេរៀននេះ សិស្សនឹងសិក្សាអំពីទំនាក់ទំនងរវាងចម្ងាយ រយៈពេល ល្បឿន (v = Δx / Δt) និងសំទុះ (a = Δv / Δt)។ នៅពេលមានកម្លាំងសរុប F មានអំពើលើអង្គធាតុដែលមានម៉ាស m នោះអង្គធាតុនឹងទទួលសំទុះ a = F / m។',
      bodyEn:
        'In this lesson, students examine the relationship between displacement, time, velocity (v = Δx / Δt), and acceleration (a = Δv / Δt). Whenever an unbalanced net force F acts on mass m, it accelerates according to F = m × a.',
      thumbnailUrl: THUMB_PHYSICS,
      videoTopic: 'physics_motion',
      subtitles: [
        {
          startSec: 0,
          endSec: 12,
          km: 'សួស្តីប្អូនៗសិស្សានុសិស្ស! ថ្ងៃនេះយើងសិក្សាអំពីចលនា និងកម្លាំងក្នុងរូបវិទ្យា។',
          en: 'Welcome students! Today we explore motion and force in classical physics.',
        },
        {
          startSec: 12,
          endSec: 28,
          km: 'ល្បឿនមធ្យមគឺជាផលធៀបរវាងបម្រែបម្រួលទីតាំង Δx និងរយៈពេល Δt។',
          en: 'Average velocity equals the change in displacement Δx divided by elapsed time Δt.',
        },
        {
          startSec: 28,
          endSec: 60,
          km: 'តាមច្បាប់ទី២របស់ញូតុន កម្លាំងសរុបស្មើនឹងម៉ាសគុណនឹងសំទុះ F = m·a។',
          en: "By Newton's Second Law, net force equals mass multiplied by acceleration: F = m·a.",
        },
      ],
      materials: [
        {
          id: 'mat-phys-1',
          titleKm: 'សៀវភៅសង្ខេបរូបមន្តចលនា និងកម្លាំង (PDF)',
          titleEn: 'Kinematics & Force Formula Sheet (PDF)',
          type: 'pdf',
          sizeLabel: '2.4 MB',
          contentSummaryKm: 'រួមមានរូបមន្ត v = Δx/Δt, a = Δv/Δt, F = ma និងលំហាត់គំរូចំនួន ១៥។',
          contentSummaryEn: 'Includes v = Δx/Δt, a = Δv/Δt, F = ma plus 15 worked problems.',
        },
        {
          id: 'mat-phys-2',
          titleKm: 'សំឡេងស្តាប់រំលឹកមេរៀន (Audio Summary)',
          titleEn: 'Audio Revision Guide (5 min)',
          type: 'audio',
          sizeLabel: '4.1 MB',
          contentSummaryKm: 'ការពន្យល់ខ្លីៗសម្រាប់ស្តាប់រំលឹកមុនពេលប្រឡង។',
          contentSummaryEn: 'Quick spoken recap of key equations before your quiz.',
        },
      ],
      completed: false,
      bookmarked: true,
      watchedSec: 210,
      popularityRank: 2,
    },
    {
      id: 'les-khmer-history',
      subjectId: 'subj-history',
      titleKm: 'ប្រវត្តិសាស្ត្រខ្មែរ — អច្ឆរិយភាពអង្គរវត្ត',
      titleEn: 'Khmer History: The Golden Age of Angkor',
      subtitleKm: '12 មេរៀន · 85%',
      subtitleEn: 'Architecture, hydraulic engineering, and leadership of Jayavarman VII.',
      format: 'video',
      durationSec: 840,
      durationLabel: '14:00',
      keyPointsKm: [
        'ស្ថាបត្យកម្មប្រាសាទអង្គរវត្ត និងប្រព័ន្ធធារាសាស្ត្របុរាណ',
        'រជ្ជកាលព្រះបាទសូរ្យវរ្ម័នទី ២ និងព្រះបាទជ័យវរ្ម័នទី ៧',
        'មរតកវប្បធម៌ខ្មែរលើឆាកអន្តរជាតិ',
      ],
      keyPointsEn: [
        'Angkor Wat temple geometry and ancient Baray irrigation networks',
        'Reigns of Suryavarman II and Jayavarman VII',
        'Preserving Khmer cultural heritage globally',
      ],
      bodyKm:
        'អង្គរវត្តត្រូវបានកសាងឡើងនៅសតវត្សទី ១២ ក្រោមរជ្ជកាលព្រះបាទសូរ្យវរ្ម័នទី ២។ សម័យអង្គរគឺជាយុគសម័យមាសនៃអរិយធម៌ខ្មែរ ដែលល្បីល្បាញខាងវិស្វកម្មទឹក សិល្បៈចម្លាក់ និងរដ្ឋបាលរឹងមាំ។',
      bodyEn:
        'Angkor Wat was constructed in the 12th century under King Suryavarman II. The Angkorian era marks the pinnacle of Khmer engineering, hydraulic urbanism, and stone artistry.',
      thumbnailUrl: THUMB_ANGKOR,
      videoTopic: 'angkor_history',
      subtitles: [
        {
          startSec: 0,
          endSec: 15,
          km: 'សម័យអង្គរ (៨០២–១៤៣១) គឺជាយុគមាសនៃអរិយធម៌ខ្មែរ។',
          en: 'The Angkorian era (802–1431) represents the golden age of Khmer civilization.',
        },
        {
          startSec: 15,
          endSec: 45,
          km: 'បារាយណ៍ទឹកថ្លា និងប្រព័ន្ធប្រឡាយបានជួយកសិកម្មរីកចម្រើនពេញមួយឆ្នាំ។',
          en: 'Massive Baray reservoirs supported year-round rice agriculture across Angkor.',
        },
      ],
      materials: [
        {
          id: 'mat-hist-1',
          titleKm: 'ផែនទីសម័យអង្គរ និងកាលប្បវត្តិ (PDF)',
          titleEn: 'Angkor Era Map & Timeline (PDF)',
          type: 'pdf',
          sizeLabel: '3.1 MB',
          contentSummaryKm: 'តារាងកាលប្បវត្តិព្រះមហាក្សត្រខ្មែរ និងផែនទីបារាយណ៍។',
          contentSummaryEn: 'Chronological timeline of Khmer kings and hydraulic maps.',
        },
      ],
      completed: true,
      bookmarked: true,
      watchedSec: 840,
      popularityRank: 1,
    },
    {
      id: 'les-math-geometry',
      subjectId: 'subj-math',
      titleKm: 'ធរណីមាត្រ — ត្រីកោណកែង និងទ្រឹស្តីបទពីតាគ័រ',
      titleEn: 'Geometry: Right Triangles & Pythagorean Theorem',
      subtitleKm: 'ទ្រឹស្តីបទ a² + b² = c² និងការគណនាជ្រុងត្រីកោណ',
      subtitleEn: 'Mastering right-angled triangles, hypotenuse c, and trigonometric ratios.',
      format: 'interactive',
      durationSec: 690,
      durationLabel: '11:30',
      keyPointsKm: [
        'លក្ខណៈសម្គាល់ត្រីកោណកែង (មុំ ៩០ ដឺក្រេ)',
        'ទ្រឹស្តីបទពីតាគ័រ: a² + b² = c²',
        'ការរកប្រវែងជ្រុងអ៊ីប៉ូតេនុស c',
      ],
      keyPointsEn: [
        'Identifying right-angled triangles (90° interior angle)',
        'Pythagorean Theorem: a² + b² = c²',
        'Solving hypotenuse length and area cleanly',
      ],
      bodyKm:
        'ក្នុងត្រីកោណកែង ABC ដែលមានមុំកែង ៩០ ដឺក្រេ ការ៉េនៃប្រវែងជ្រុងអ៊ីប៉ូតេនុស c ស្មើនឹងផលបូកការ៉េនៃប្រវែងជ្រុងជាប់មុំកែងទាំងពីរ a និង b: a² + b² = c²។',
      bodyEn:
        'In any right-angled triangle with legs a and b and hypotenuse c opposite the 90° angle, the square of the hypotenuse equals the sum of the squares of the other two sides: a² + b² = c².',
      thumbnailUrl: THUMB_PHYSICS,
      videoTopic: 'geometry',
      subtitles: [
        {
          startSec: 0,
          endSec: 20,
          km: 'ត្រីកោណកែងមានមុំមួយស្មើ ៩០ ដឺក្រេ ហើយជ្រុងឈមមុំកែងហៅថា អ៊ីប៉ូតេនុស c។',
          en: 'A right triangle has one 90-degree angle; the side opposite it is the hypotenuse c.',
        },
      ],
      materials: [
        {
          id: 'mat-math-1',
          titleKm: 'លំហាត់ធរណីមាត្រ ២០ ខ្ទង់ (PDF)',
          titleEn: '20 Geometry Practice Exercises (PDF)',
          type: 'worksheet',
          sizeLabel: '1.8 MB',
          contentSummaryKm: 'លំហាត់ត្រៀមប្រឡងឆមាសទី ១ ផ្នែកធរណីមាត្រ។',
          contentSummaryEn: 'Semester 1 geometry drill problems with answer key.',
        },
      ],
      completed: true,
      bookmarked: false,
      watchedSec: 690,
      popularityRank: 3,
    },
    {
      id: 'les-khmer-poetry',
      subjectId: 'subj-khmer',
      titleKm: 'អក្សរសិល្ប៍ខ្មែរ — កំណាព្យបទកាកគតិ និងការវិភាគអត្ថបទ',
      titleEn: 'Khmer Literature: Poetic Meter & Literary Analysis',
      subtitleKm: 'រចនាសម្ព័ន្ធព្យាង្គ ចួន និងសិល្ប៍វិធីតែងកំណាព្យខ្មែរ',
      subtitleEn: 'Syllable cadence, rhyme schemes, and classical Khmer literary devices.',
      format: 'text',
      durationSec: 540,
      durationLabel: '09:00',
      keyPointsKm: [
        'ចំនួនព្យាង្គក្នុងមួយឃ្លា (៤ ព្យាង្គ × ៧ ឃ្លា)',
        'ការចួនក្នុងវគ្គ និងឆ្លងវគ្គ',
        'ការបកស្រាយអត្ថន័យអប់រំក្នុងអត្ថបទ',
      ],
      keyPointsEn: [
        'Meter structure: 4 syllables per line across 7-line stanzas',
        'Internal and cross-stanza rhyme placement',
        'Interpreting moral and cultural themes',
      ],
      bodyKm:
        'បទកាកគតិ គឺជាបទកំណាព្យខ្មែរដ៏ពេញនិយមដែលមាន ៧ ឃ្លាក្នុងមួយល្បះ ដោយមួយឃ្លាមាន ៤ ព្យាង្គ។ កំណាព្យខ្មែរជួយបណ្តុះសោភ័ណភាពភាសា និងគំនិតអប់រំសីលធម៌។',
      bodyEn:
        'Kakagati is one of the foundational Khmer poetic meters consisting of seven lines per stanza and four syllables per line, prized for rhythmic clarity and moral storytelling.',
      thumbnailUrl: THUMB_ANGKOR,
      videoTopic: 'khmer_lit',
      subtitles: [],
      materials: [
        {
          id: 'mat-kh-1',
          titleKm: 'គំរូកំណាព្យបទកាកគតិ (PDF)',
          titleEn: 'Classical Kakagati Anthology (PDF)',
          type: 'pdf',
          sizeLabel: '1.5 MB',
          contentSummaryKm: 'ឧទាហរណ៍កំណាព្យ និងវិធីវិភាគលម្អិត។',
          contentSummaryEn: 'Annotated classical stanzas and rhyme diagrams.',
        },
      ],
      completed: true,
      bookmarked: false,
      watchedSec: 540,
    },
    {
      id: 'les-english-tenses',
      subjectId: 'subj-english',
      titleKm: 'ភាសាអង់គ្លេស — Academic Tenses & Essay Clarity',
      titleEn: 'English Grammar: Perfect Tenses & Essay Structure',
      subtitleKm: 'ការប្រើប្រាស់ Present Perfect និងការសរសេរកថាខណ្ឌសិក្សា',
      subtitleEn: 'Using Present Perfect accurately and structuring persuasive paragraphs.',
      format: 'audio',
      durationSec: 600,
      durationLabel: '10:00',
      keyPointsKm: [
        'ភាពខុសគ្នារវាង Past Simple និង Present Perfect',
        'រចនាសម្ព័ន្ធ Topic Sentence និង Supporting Evidence',
        'ពាក្យតភ្ជាប់សំខាន់ៗ (However, Therefore, Moreover)',
      ],
      keyPointsEn: [
        'Past Simple vs. Present Perfect time horizons',
        'Topic sentences, evidence, and synthesis',
        'Academic transition markers for clear essays',
      ],
      bodyKm:
        'Present Perfect (have/has + V3) ប្រើសម្រាប់សកម្មភាពដែលមានទំនាក់ទំនងជាមួយបច្ចុប្បន្ន ឬបទពិសោធន៍ជីវិត។',
      bodyEn:
        'The Present Perfect (have/has + past participle) connects past actions to present relevance, making it essential for academic reporting and reflection.',
      thumbnailUrl: THUMB_PHYSICS,
      videoTopic: 'general',
      subtitles: [],
      materials: [
        {
          id: 'mat-en-1',
          titleKm: 'English Essay Transitions Cheat Sheet (PDF)',
          titleEn: 'Academic Writing Guide (PDF)',
          type: 'pdf',
          sizeLabel: '1.2 MB',
          contentSummaryKm: 'តារាងពាក្យតភ្ជាប់ និងឧទាហរណ៍ប្រយោគ។',
          contentSummaryEn: 'Transition bank and annotated paragraph templates.',
        },
      ],
      completed: false,
      bookmarked: false,
      watchedSec: 120,
    },
    {
      id: 'les-cs-algorithms',
      subjectId: 'subj-cs',
      titleKm: 'បច្ចេកវិទ្យា — Algorithms, Loops & Binary Search',
      titleEn: 'Computer Science: Algorithms & Binary Search',
      subtitleKm: 'ការគិតជាប្រព័ន្ធ និងការស្វែងរកទិន្នន័យលឿន O(log n)',
      subtitleEn: 'Problem decomposition, iteration, and logarithmic search efficiency.',
      format: 'pdf',
      durationSec: 720,
      durationLabel: '12:00',
      keyPointsKm: [
        'គោលការណ៍ Divide and Conquer',
        'ភាពខុសគ្នារវាង Linear Search និង Binary Search',
        'ការវិភាគល្បឿន Big-O',
      ],
      keyPointsEn: [
        'Divide-and-conquer algorithm thinking',
        'Linear Search O(n) vs. Binary Search O(log n)',
        'Tracing sorted array midpoints step by step',
      ],
      bodyKm:
        'Binary Search កាត់បន្ថយទំហំទិន្នន័យពាក់កណ្តាលរៀងរាល់ជំហាន ដោយទាមទារឱ្យទិន្នន័យត្រូវបានតម្រៀបជាមុនសិន។',
      bodyEn:
        'Binary search halves the remaining search interval on every comparison, achieving O(log n) lookup time on sorted lists.',
      thumbnailUrl: THUMB_PHYSICS,
      videoTopic: 'general',
      subtitles: [],
      materials: [
        {
          id: 'mat-cs-1',
          titleKm: 'Python Binary Search Lab (PDF)',
          titleEn: 'Python Algorithms Workbook (PDF)',
          type: 'pdf',
          sizeLabel: '2.0 MB',
          contentSummaryKm: 'កូដ Python គំរូ និងលំហាត់អនុវត្ត។',
          contentSummaryEn: 'Annotated Python examples and dry-run tables.',
        },
      ],
      completed: false,
      bookmarked: false,
      watchedSec: 0,
    },
  ];

  const quizzes: Quiz[] = [
    {
      id: 'quiz-geometry-1',
      subjectId: 'subj-math',
      lessonId: 'les-math-geometry',
      titleKm: 'លំហាត់សាកល្បង — ធរណីមាត្រ និងវិទ្យាសាស្ត្រ',
      titleEn: 'Practice Quiz — Geometry & Applied Science',
      descriptionKm: 'តេស្តវាស់ស្ទង់ចំណេះដឹង ៦ ប្រភេទសំណួរ (ត្រីកោណកែង រូបវិទ្យា និងអក្សរសិល្ប៍)',
      descriptionEn: 'Comprehensive multi-format quiz covering geometry, physics, and Khmer studies.',
      durationMinutes: 10,
      isContest: false,
      questions: [
        {
          id: 'q-tri-1',
          type: 'image_based',
          promptKm: '១. តើរូបនេះជារូបរាងអ្វី?',
          promptEn: '1. What geometric shape is shown in the diagram?',
          diagramType: 'right_triangle',
          options: [
            { id: 'opt-1', labelKm: 'ចតុកោណកែង', labelEn: 'Rectangle', isCorrect: false },
            { id: 'opt-2', labelKm: 'ត្រីកោណស្មើជ្រុង', labelEn: 'Equilateral Triangle', isCorrect: false },
            { id: 'opt-3', labelKm: 'ត្រីកោណកែង', labelEn: 'Right-Angled Triangle', isCorrect: true },
            { id: 'opt-4', labelKm: 'រង្វង់មូល', labelEn: 'Circle', isCorrect: false },
          ],
          explanationKm: 'រូបនេះមានជ្រុង ៣ (a, b, c) និងមានមុំកែង ៩០ ដឺក្រេ ដូច្នេះវាគឺជា «ត្រីកោណកែង»។',
          explanationEn: 'The diagram shows 3 sides (a, b, c) with a 90° corner symbol, which defines a Right-Angled Triangle.',
        },
        {
          id: 'q-pyth-2',
          type: 'multiple_choice',
          promptKm: '២. ប្រសិនបើ a = 3 និង b = 4 តើអ៊ីប៉ូតេនុស c ស្មើប៉ុន្មាន?',
          promptEn: '2. If legs a = 3 and b = 4 in a right triangle, what is hypotenuse c?',
          diagramType: 'right_triangle',
          options: [
            { id: 'opt-2a', labelKm: '5', labelEn: '5', isCorrect: true },
            { id: 'opt-2b', labelKm: '7', labelEn: '7', isCorrect: false },
            { id: 'opt-2c', labelKm: '6', labelEn: '6', isCorrect: false },
            { id: 'opt-2d', labelKm: '12', labelEn: '12', isCorrect: false },
          ],
          explanationKm: 'តាមទ្រឹស្តីបទពីតាគ័រ c = √(3² + 4²) = √(9 + 16) = √25 = 5។',
          explanationEn: 'By Pythagorean theorem: c = √(3² + 4²) = √(9 + 16) = √25 = 5.',
        },
        {
          id: 'q-tf-3',
          type: 'true_false',
          promptKm: '៣. ពិត ឬ មិនពិត: តាមច្បាប់ទី ២ របស់ញូតុន កម្លាំងស្មើនឹងម៉ាសគុណនឹងសំទុះ (F = m × a)។',
          promptEn: "3. True or False: According to Newton's Second Law, Net Force equals Mass times Acceleration (F = m × a).",
          diagramType: 'none',
          options: [
            { id: 'opt-3a', labelKm: 'ពិត (True)', labelEn: 'True', isCorrect: true },
            { id: 'opt-3b', labelKm: 'មិនពិត (False)', labelEn: 'False', isCorrect: false },
          ],
          explanationKm: 'ពិតប្រាកដ! F = m × a គឺជារូបមន្តមូលដ្ឋាននៃច្បាប់ទី ២ របស់ញូតុន។',
          explanationEn: "True! F = m × a is the fundamental mathematical form of Newton's Second Law.",
        },
        {
          id: 'q-fill-4',
          type: 'fill_blank',
          promptKm: '៤. បំពេញចន្លោះ: ប្រាសាទអង្គរវត្តត្រូវបានកសាងនៅសតវត្សទី ___ ក្រោមរជ្ជកាលព្រះបាទសូរ្យវរ្ម័នទី ២។ (សរសេរលេខ 12)',
          promptEn: '4. Fill in the blank: Angkor Wat was built in the ___th century under King Suryavarman II. (Type number)',
          diagramType: 'none',
          correctTextAnswer: '12',
          explanationKm: 'ប្រាសាទអង្គរវត្តត្រូវបានកសាងនៅសតវត្សទី ១២ (ឆ្នាំ ១១១៣–១១៥០)។',
          explanationEn: 'Angkor Wat was constructed in the 12th century (approx. 1113–1150 CE).',
        },
        {
          id: 'q-short-5',
          type: 'short_answer',
          promptKm: '៥. សរសេរនិមិត្តសញ្ញាគីមីសម្រាប់ទឹក (ឧទាហរណ៍ H2O):',
          promptEn: '5. Write the chemical formula for water (e.g., H2O):',
          diagramType: 'none',
          correctTextAnswer: 'H2O',
          explanationKm: 'ម៉ូលេគុលទឹកផ្សំឡើងពីអ៊ីដ្រូសែន ២ អាតូម និងអុកស៊ីសែន ១ អាតូម (H2O)។',
          explanationEn: 'Water consists of two hydrogen atoms bonded to one oxygen atom: H2O.',
        },
        {
          id: 'q-match-6',
          type: 'matching',
          promptKm: '៦. ផ្គូផ្គងមុខវិជ្ជាទៅនឹងរូបមន្ត ឬគោលគំនិតត្រឹមត្រូវ៖',
          promptEn: '6. Match each subject concept with its accurate formula or definition:',
          diagramType: 'none',
          matchingPairs: [
            { leftKm: 'ល្បឿនមធ្យម', leftEn: 'Average Velocity', rightKm: 'v = Δx / Δt', rightEn: 'v = Δx / Δt' },
            { leftKm: 'ទ្រឹស្តីបទពីតាគ័រ', leftEn: 'Pythagorean Theorem', rightKm: 'a² + b² = c²', rightEn: 'a² + b² = c²' },
            { leftKm: 'Binary Search', leftEn: 'Binary Search', rightKm: 'O(log n)', rightEn: 'O(log n)' },
          ],
          explanationKm: 'រូបមន្តនីមួយៗផ្គូផ្គងតាមមេរៀនរូបវិទ្យា គណិតវិទ្យា និងបច្ចេកវិទ្យា។',
          explanationEn: 'Velocity uses Δx/Δt, right triangles satisfy a²+b²=c², and binary search runs in O(log n).',
        },
      ],
    },
    {
      id: 'quiz-physics-contest',
      subjectId: 'subj-physics',
      lessonId: 'les-physics-motion',
      titleKm: 'ការប្រកួតប្រជែងប្រចាំសប្តាហ៍ — រូបវិទ្យា និងបច្ចេកវិទ្យា',
      titleEn: 'Weekly Scholarship Contest — Physics & Tech',
      descriptionKm: 'ប្រកួតប្រជែងយកពិន្ទុបន្ថែម និងប័ណ្ណសរសើរប្រចាំខែ',
      descriptionEn: 'Timed contest quiz to earn bonus leaderboard points and certificates.',
      durationMinutes: 8,
      isContest: true,
      questions: [
        {
          id: 'qc-1',
          type: 'multiple_choice',
          promptKm: '១. រថយន្តមួយបើកបរបានចម្ងាយ 150 m ក្នុងរយៈពេល 10 s។ តើល្បឿនមធ្យមរបស់វាស្មើប៉ុន្មាន?',
          promptEn: '1. A car travels 150 meters in 10 seconds. What is its average speed?',
          diagramType: 'none',
          options: [
            { id: 'qc-1a', labelKm: '15 m/s', labelEn: '15 m/s', isCorrect: true },
            { id: 'qc-1b', labelKm: '1500 m/s', labelEn: '1500 m/s', isCorrect: false },
            { id: 'qc-1c', labelKm: '1.5 m/s', labelEn: '1.5 m/s', isCorrect: false },
            { id: 'qc-1d', labelKm: '30 m/s', labelEn: '30 m/s', isCorrect: false },
          ],
          explanationKm: 'v = Δx / Δt = 150 m / 10 s = 15 m/s។',
          explanationEn: 'v = Δx / Δt = 150 m / 10 s = 15 m/s.',
        },
        {
          id: 'qc-2',
          type: 'multiple_choice',
          promptKm: '២. តើខ្នាតអន្តរជាតិ (SI) របស់កម្លាំងគឺជាអ្វី?',
          promptEn: '2. What is the SI unit of Force?',
          diagramType: 'none',
          options: [
            { id: 'qc-2a', labelKm: 'ស៊ូល (Joule)', labelEn: 'Joule (J)', isCorrect: false },
            { id: 'qc-2b', labelKm: 'ញូតុន (Newton)', labelEn: 'Newton (N)', isCorrect: true },
            { id: 'qc-2c', labelKm: 'វ៉ាត់ (Watt)', labelEn: 'Watt (W)', isCorrect: false },
            { id: 'qc-2d', labelKm: 'ប៉ាស្កាល់ (Pascal)', labelEn: 'Pascal (Pa)', isCorrect: false },
          ],
          explanationKm: 'ខ្នាត SI របស់កម្លាំងគឺ ញូតុន (N) ដែល 1 N = 1 kg·m/s²។',
          explanationEn: 'Force is measured in Newtons (N), where 1 N = 1 kg·m/s².',
        },
        {
          id: 'qc-3',
          type: 'true_false',
          promptKm: '៣. ពិត ឬ មិនពិត: Binary Search អាចដំណើរការលើបញ្ជីទិន្នន័យដែលមិនទាន់តម្រៀប។',
          promptEn: '3. True or False: Binary Search works correctly on an unsorted list.',
          diagramType: 'none',
          options: [
            { id: 'qc-3a', labelKm: 'ពិត (True)', labelEn: 'True', isCorrect: false },
            { id: 'qc-3b', labelKm: 'មិនពិត (False)', labelEn: 'False', isCorrect: true },
          ],
          explanationKm: 'មិនពិត! Binary Search ទាមទារឱ្យទិន្នន័យត្រូវបានតម្រៀបជាលំដាប់ជាមុនសិន។',
          explanationEn: 'False! Binary Search requires the array or list to be sorted first.',
        },
      ],
    },
  ];

  const initialAttempt: QuizAttempt = {
    id: 'attempt-seed-1',
    userId: studentId,
    quizId: 'quiz-geometry-1',
    quizTitleKm: 'លំហាត់សាកល្បង — ធរណីមាត្រ និងវិទ្យាសាស្ត្រ',
    quizTitleEn: 'Practice Quiz — Geometry & Applied Science',
    score: 9,
    total: 10,
    percentage: 90,
    passed: true,
    pointsEarned: 90,
    durationTakenSec: 245,
    createdAt: '2026-11-27T14:20:00.000Z',
    answers: [],
  };

  const achievements: AchievementBadge[] = [
    {
      id: 'ach-first-lesson',
      titleKm: 'អ្នករៀនដំបូង (First Steps)',
      titleEn: 'First Lesson Master',
      descriptionKm: 'បានបញ្ចប់មេរៀនដំបូងដោយជោគជ័យ',
      descriptionEn: 'Completed your very first interactive lesson',
      unlocked: true,
      unlockedAt: '2026-11-20',
      iconKey: 'book',
    },
    {
      id: 'ach-quiz-90',
      titleKm: 'ជើងឯក Quiz 90%+',
      titleEn: 'Honor Roll 90%+',
      descriptionKm: 'ទទួលបានពិន្ទុលើសពី ៩០% ក្នុងការប្រឡង',
      descriptionEn: 'Scored 90% or higher in an examination',
      unlocked: true,
      unlockedAt: '2026-11-27',
      iconKey: 'trophy',
    },
    {
      id: 'ach-streak-7',
      titleKm: 'សិក្សា ៧ ថ្ងៃជាប់គ្នា',
      titleEn: '7-Day Study Streak',
      descriptionKm: 'រក្សាទម្លាប់សិក្សាប្រចាំថ្ងៃបាន ៧ ថ្ងៃ',
      descriptionEn: 'Studied consistently for 7 consecutive days',
      unlocked: true,
      unlockedAt: '2026-11-28',
      iconKey: 'flame',
    },
    {
      id: 'ach-ai-explorer',
      titleKm: 'អ្នករុករក AI Tutor',
      titleEn: 'AI Curiosity Badge',
      descriptionKm: 'ប្រើប្រាស់ AI Learning Assistant ដើម្បីដោះស្រាយលំហាត់',
      descriptionEn: 'Used KIKSMA AI Tutor to solve an academic problem',
      unlocked: false,
      iconKey: 'sparkles',
    },
  ];

  const certificates: Certificate[] = [
    {
      id: 'cert-1',
      userId: studentId,
      titleKm: 'វិញ្ញាបនបត្របញ្ជាក់ការសិក្សាឆ្នើម — ប្រវត្តិសាស្ត្រខ្មែរ',
      titleEn: 'Certificate of Excellence — Khmer History',
      subjectNameKm: 'ប្រវត្តិសាស្ត្រ',
      subjectNameEn: 'History',
      issuedAt: '2026-11-25',
      scorePercent: 92,
    },
    {
      id: 'cert-2',
      userId: studentId,
      titleKm: 'វិញ្ញាបនបត្រគណិតវិទ្យា — ធរណីមាត្រថ្នាក់ទី ១០',
      titleEn: 'Mathematics Achievement — Grade 10 Geometry',
      subjectNameKm: 'គណិតវិទ្យា',
      subjectNameEn: 'Mathematics',
      issuedAt: '2026-11-27',
      scorePercent: 90,
    },
  ];

  const notifications: NotificationItem[] = [
    {
      id: 'notif-1',
      userId: studentId,
      titleKm: 'មេរៀនរូបវិទ្យាថ្មីត្រូវបានបន្ថែម!',
      titleEn: 'New Physics Video Lesson Available',
      bodyKm: 'អ្នកគ្រូ ស្រីមុំ បានបង្ហោះមេរៀន «ចលនា និងកម្លាំង» ជាមួយលំហាត់អនុវត្ត។',
      bodyEn: 'Ms. Sreymom uploaded "Motion & Force" with interactive practice problems.',
      category: 'lesson',
      read: false,
      createdAt: '2026-11-28T07:30:00.000Z',
    },
    {
      id: 'notif-2',
      userId: studentId,
      titleKm: 'រំលឹកការប្រឡងប្រចាំសប្តាហ៍',
      titleEn: 'Weekly Scholarship Quiz Reminder',
      bodyKm: 'ចូលរួមធ្វើលំហាត់ប្រកួតប្រជែងថ្ងៃនេះ ដើម្បីទទួលបាន +១០០ ពិន្ទុបន្ថែម!',
      bodyEn: 'Take the Weekly Scholarship Contest today to earn +100 bonus points!',
      category: 'exam',
      read: false,
      createdAt: '2026-11-28T08:45:00.000Z',
    },
    {
      id: 'notif-3',
      userId: studentId,
      titleKm: 'សូមអបអរសាទរ! ទទួលបានពិន្ទុ 9/10',
      titleEn: 'Congratulations! You scored 9/10',
      bodyKm: 'អ្នកបានឈ្នះស្លាកសញ្ញា «ជើងឯក Quiz 90%+» ក្នុងមុខវិជ្ជាគណិតវិទ្យា។',
      bodyEn: 'You unlocked the Honor Roll 90%+ badge in Geometry.',
      category: 'achievement',
      read: true,
      createdAt: '2026-11-27T14:25:00.000Z',
    },
  ];

  const weeklyStudy: WeeklyStudyDay[] = [
    { dayKey: 'mon', labelKm: 'ច័ន្ទ', labelEn: 'Mon', minutes: 38 },
    { dayKey: 'tue', labelKm: 'អង្គារ', labelEn: 'Tue', minutes: 44 },
    { dayKey: 'wed', labelKm: 'ពុធ', labelEn: 'Wed', minutes: 58 },
    { dayKey: 'thu', labelKm: 'ព្រហ', labelEn: 'Thu', minutes: 64 },
    { dayKey: 'fri', labelKm: 'សុក្រ', labelEn: 'Fri', minutes: 60 },
    { dayKey: 'sat', labelKm: 'សៅរ៍', labelEn: 'Sat', minutes: 66 },
    { dayKey: 'sun', labelKm: 'អាទិត្យ', labelEn: 'Sun', minutes: 52 },
  ];

  return {
    users,
    refreshTokens: [],
    subjects,
    lessons,
    quizzes,
    quizAttempts: [initialAttempt],
    completedLessonsByUser: {
      [studentId]: ['les-khmer-history', 'les-math-geometry', 'les-khmer-poetry'],
    },
    bookmarkedLessonsByUser: {
      [studentId]: ['les-physics-motion', 'les-khmer-history'],
    },
    watchedSecByUser: {
      [studentId]: {
        'les-physics-motion': 210,
        'les-khmer-history': 840,
        'les-math-geometry': 690,
      },
    },
    achievementsByUser: {
      [studentId]: achievements,
    },
    certificates,
    notifications,
    weeklyStudyByUser: {
      [studentId]: weeklyStudy,
    },
    aiHistoryByUser: {},
  };
}

class LocalJsonDatabase {
  private data: DatabaseSchema;

  constructor() {
    this.data = this.load();
  }

  private load(): DatabaseSchema {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      if (fs.existsSync(DB_PATH)) {
        const raw = fs.readFileSync(DB_PATH, 'utf8');
        return JSON.parse(raw) as DatabaseSchema;
      }
    } catch (err) {
      console.error('Failed to read database file, re-initializing:', err);
    }
    const fresh = createInitialDb();
    this.saveData(fresh);
    return fresh;
  }

  private saveData(target: DatabaseSchema) {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmp = `${DB_PATH}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(target, null, 2), 'utf8');
    fs.renameSync(tmp, DB_PATH);
  }

  public get snapshot(): DatabaseSchema {
    return this.data;
  }

  public persist() {
    this.saveData(this.data);
  }

  public getUserLessons(userId: string): Lesson[] {
    const completedSet = new Set(this.data.completedLessonsByUser[userId] || []);
    const bookmarkedSet = new Set(this.data.bookmarkedLessonsByUser[userId] || []);
    const watchedMap = this.data.watchedSecByUser[userId] || {};
    return this.data.lessons.map((l) => ({
      ...l,
      completed: completedSet.has(l.id),
      bookmarked: bookmarkedSet.has(l.id),
      watchedSec: watchedMap[l.id] ?? l.watchedSec,
    }));
  }

  public getUserAnalytics(userId: string): LearningAnalytics {
    const user = this.data.users.find((u) => u.id === userId);
    const completed = this.data.completedLessonsByUser[userId] || [];
    const attempts = this.data.quizAttempts.filter((a) => a.userId === userId);
    const weekly = this.data.weeklyStudyByUser[userId] || [
      { dayKey: 'mon', labelKm: 'ច័ន្ទ', labelEn: 'Mon', minutes: 35 },
      { dayKey: 'tue', labelKm: 'អង្គារ', labelEn: 'Tue', minutes: 45 },
      { dayKey: 'wed', labelKm: 'ពុធ', labelEn: 'Wed', minutes: 55 },
      { dayKey: 'thu', labelKm: 'ព្រហ', labelEn: 'Thu', minutes: 60 },
      { dayKey: 'fri', labelKm: 'សុក្រ', labelEn: 'Fri', minutes: 50 },
      { dayKey: 'sat', labelKm: 'សៅរ៍', labelEn: 'Sat', minutes: 65 },
      { dayKey: 'sun', labelKm: 'អាទិត្យ', labelEn: 'Sun', minutes: 48 },
    ];
    const weeklyMinutes = weekly.reduce((sum, d) => sum + d.minutes, 0);
    const dailyMinutes = weekly[weekly.length - 1]?.minutes || 42;
    const completedLessonsCount = 45 + completed.length; // Base historical + newly completed
    const completedQuizzesCount = 119 + attempts.length;

    const subjectBreakdown = [
      { subjectId: 'subj-khmer', nameKm: 'ភាសាខ្មែរ', nameEn: 'Khmer', percent: 90, color: '#1255E8' },
      { subjectId: 'subj-math', nameKm: 'គណិតវិទ្យា', nameEn: 'Math', percent: 80, color: '#F59E0B' },
      { subjectId: 'subj-physics', nameKm: 'វិទ្យាសាស្ត្រ', nameEn: 'Science', percent: 75, color: '#20C66B' },
      { subjectId: 'subj-general', nameKm: 'ផ្សេងៗ', nameEn: 'Other', percent: 70, color: '#38BDF8' },
    ];

    const overallCompletionPercent = Math.min(
      99,
      Math.round(subjectBreakdown.reduce((s, b) => s + b.percent, 0) / subjectBreakdown.length)
    );

    const sortedUsers = [...this.data.users].sort((a, b) => b.totalPoints - a.totalPoints);
    const rankPosition = Math.max(1, sortedUsers.findIndex((u) => u.id === userId) + 1);

    return {
      completedLessonsCount,
      completedQuizzesCount,
      totalPoints: user?.totalPoints ?? 850,
      overallCompletionPercent,
      dailyMinutes,
      weeklyMinutes,
      monthlyMinutes: weeklyMinutes * 4,
      rankPosition,
      subjectBreakdown,
      weeklyTrend: weekly,
    };
  }

  public ensureUserDefaults(userId: string) {
    if (!this.data.completedLessonsByUser[userId]) {
      this.data.completedLessonsByUser[userId] = [];
    }
    if (!this.data.bookmarkedLessonsByUser[userId]) {
      this.data.bookmarkedLessonsByUser[userId] = [];
    }
    if (!this.data.watchedSecByUser[userId]) {
      this.data.watchedSecByUser[userId] = {};
    }
    if (!this.data.achievementsByUser[userId]) {
      this.data.achievementsByUser[userId] = [
        {
          id: `ach-${crypto.randomUUID().slice(0, 6)}`,
          titleKm: 'សមាជិកថ្មី KIKSMA',
          titleEn: 'KIKSMA Welcome Badge',
          descriptionKm: 'ចាប់ផ្តើមដំណើរសិក្សាជាមួយ KIKSMA Learning',
          descriptionEn: 'Joined KIKSMA Learning community',
          unlocked: true,
          unlockedAt: new Date().toISOString().slice(0, 10),
          iconKey: 'sparkles',
        },
      ];
    }
    if (!this.data.weeklyStudyByUser[userId]) {
      this.data.weeklyStudyByUser[userId] = [
        { dayKey: 'mon', labelKm: 'ច័ន្ទ', labelEn: 'Mon', minutes: 20 },
        { dayKey: 'tue', labelKm: 'អង្គារ', labelEn: 'Tue', minutes: 25 },
        { dayKey: 'wed', labelKm: 'ពុធ', labelEn: 'Wed', minutes: 35 },
        { dayKey: 'thu', labelKm: 'ព្រហ', labelEn: 'Thu', minutes: 40 },
        { dayKey: 'fri', labelKm: 'សុក្រ', labelEn: 'Fri', minutes: 30 },
        { dayKey: 'sat', labelKm: 'សៅរ៍', labelEn: 'Sat', minutes: 45 },
        { dayKey: 'sun', labelKm: 'អាទិត្យ', labelEn: 'Sun', minutes: 35 },
      ];
    }
  }
}

export const db = new LocalJsonDatabase();
