export type UserRole = 'admin' | 'teacher' | 'student';
export type UserStatus = 'invited' | 'active' | 'locked' | 'disabled';
export type AuthTokenType = 'invite' | 'password_reset';
export type TagKey = 'math' | 'lang' | 'flang' | 'sci' | 'hist_geo' | 'civic' | 'tech' | 'info';

export type QuestionType =
  | 'multiple_choice'
  | 'true_false'
  | 'fill_blank'
  | 'short_answer'
  | 'essay'
  | 'multiple_select'
  | 'matching'
  | 'ordering'
  | 'numeric';

export type QuestionStatus = 'draft' | 'review' | 'published' | 'archived';
export type Difficulty = 'easy' | 'medium' | 'hard';
export type ExamType =
  | 'practice'
  | 'quiz'
  | 'homework'
  | 'worksheet'
  | 'midterm'
  | 'final'
  | 'lesson';
export type ExamStatus = 'draft' | 'published' | 'archived';

export interface User {
  id: string;
  /** null for students created without an email (import / teacher-made accounts). */
  email: string | null;
  username: string;
  displayName: string | null;
  role: UserRole;
  status: UserStatus;
  mustChangePassword: boolean;
  temporaryPasswordExpiresAt: string | null;
  failedLoginAttempts: number;
  lockedUntil: string | null;
  emailVerifiedAt: string | null;
  lastLoginAt: string | null;
  leaderboardHidden: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PublicUser {
  id: string;
  email: string | null;
  username: string;
  displayName: string | null;
  role: UserRole;
  status: UserStatus;
  mustChangePassword: boolean;
  leaderboardHidden: boolean;
}

export interface SessionRecord {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: string;
  revokedAt: string | null;
  createdAt: string;
}

export type ContentBlock =
  | { type: 'text'; value: string }
  | { type: 'latex'; value: string }
  | { type: 'image'; mediaId: string };

export type QuestionAnswer =
  | { type: 'single'; value: string }
  | { type: 'multiple'; value: string[] }
  | { type: 'text'; value: string[] }
  | { type: 'numeric'; value: number; tolerance?: number }
  | { type: 'pairs'; value: Record<string, string> }
  | { type: 'sequence'; value: string[] }
  | { type: 'manual' };

export interface QuestionExplanation {
  text?: string;
  steps?: string[];
}

export interface QuestionOption {
  id: string;
  content: ContentBlock | ContentBlock[] | Record<string, unknown>;
  order: number;
}

export interface Question {
  id: string;
  type: QuestionType;
  subjectId: TagKey;
  grade: number;
  topicIds: string[];
  difficulty: Difficulty;
  content: ContentBlock[];
  options: QuestionOption[];
  answer: QuestionAnswer;
  explanation: QuestionExplanation;
  points: number;
  tags: string[];
  status: QuestionStatus;
  version: number;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExamSettings {
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  showResult: boolean;
  showExplanation: boolean;
}

export interface Exam {
  id: string;
  title: string;
  description: string;
  subjectId: TagKey;
  grade: number;
  type: ExamType;
  difficulty: Difficulty;
  /** Minutes; 0 = unlimited (assignment deadline still applies). */
  duration: number;
  totalPoints: number;
  instructions: string;
  settings: ExamSettings;
  status: ExamStatus;
  version: number;
  createdBy: string;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExamSection {
  id: string;
  examId: string;
  title: string;
  description: string;
  /** Theory blocks shown before the section's questions. Empty for ordinary exams. */
  content: ContentBlock[];
  order: number;
}

export interface ExamQuestion {
  examId: string;
  sectionId: string | null;
  questionId: string;
  order: number;
  points: number;
}

export interface Topic {
  id: string;
  subjectId: TagKey;
  name: string;
  grade: number | null;
  createdAt: string;
}

export interface Subject {
  id: TagKey;
  label: string;
}

export type AssignmentStatus =
  | 'assigned'
  | 'available'
  | 'in_progress'
  | 'completed'
  | 'expired'
  | 'cancelled';

export interface ClassRecord {
  id: string;
  name: string;
  grade: number;
  ownerId: string;
  memberCount?: number;
  createdAt: string;
  updatedAt?: string;
}

export interface ClassMember {
  classId: string;
  userId: string;
  joinedAt: string;
  email?: string;
  username?: string;
  displayName?: string | null;
}

export interface ExamAssignment {
  id: string;
  examId: string;
  targetType: 'user';
  targetId: string;
  sourceClassId: string | null;
  assignedBy: string;
  assignedAt: string;
  availableFrom: string;
  deadline: string;
  attemptLimit: number;
  status: AssignmentStatus;
  settings: Partial<ExamSettings>;
  createdAt: string;
  /** Enriched on read */
  examTitle?: string;
  targetEmail?: string;
  targetUsername?: string;
  /** Student list only. Counts non-cancelled attempts against attemptLimit. */
  remainingAttempts?: number;
  inProgressAttemptId?: string | null;
  latestFinishedAttempt?: {
    id: string;
    status: 'graded' | 'needs_grading' | 'submitted' | 'expired';
    percentage: number | null;
  } | null;
}

export interface MediaRecord {
  id: string;
  url: string;
  publicId: string;
  mimeType: string;
  byteSize: number;
  uploadedBy: string;
  createdAt: string;
}

export type AttemptStatus =
  | 'in_progress'
  | 'submitted'
  | 'needs_grading'
  | 'graded'
  | 'expired'
  | 'cancelled';

/** Student answer payload stored in attempt_answers.value. Pair maps are leftId → rightId. */
export type StudentAnswerValue = string | string[] | number | Record<string, string> | null;

export interface Attempt {
  id: string;
  assignmentId: string;
  userId: string;
  examId: string;
  examVersion: number;
  status: AttemptStatus;
  startedAt: string;
  submittedAt: string | null;
  expiresAt: string | null;
  score: number | null;
  maxScore: number;
  percentage: number | null;
}

export interface AttemptAnswer {
  id: string;
  attemptId: string;
  questionId: string;
  value: StudentAnswerValue;
  isCorrect: boolean | null;
  pointsEarned: number | null;
  feedback: string | null;
  answeredAt: string;
  /** Set when a teacher scored this answer by hand; null = not graded manually yet. */
  manualGradedAt?: string | null;
}

export interface SnapshotQuestion {
  id: string;
  type: QuestionType;
  content: ContentBlock[];
  options: QuestionOption[];
  /** Present in DB snapshot; stripped for students before reveal */
  answer?: QuestionAnswer;
  explanation?: QuestionExplanation;
  points: number;
  version: number;
  sectionId: string | null;
  order: number;
  requiresManualGrade?: boolean;
}

export interface AttemptSnapshotPayload {
  exam: {
    id: string;
    title: string;
    description: string;
    subjectId: TagKey;
    grade: number;
    type: ExamType;
    duration: number;
    totalPoints: number;
    instructions: string;
    settings: ExamSettings;
    version: number;
  };
  sections: ExamSection[];
  questions: SnapshotQuestion[];
  effectiveSettings: ExamSettings;
}

export interface GradingRecord {
  id: string;
  attemptId: string;
  gradedBy: string;
  gradedAt: string;
  notes: string | null;
}

export interface ExpLedgerEntry {
  id: string;
  attemptId: string;
  userId: string;
  subjectId: TagKey;
  expEarned: number;
  examType: ExamType | null;
  idempotencyKey: string | null;
  createdAt: string;
  updatedAt: string;
}

export const USER_ROLES: UserRole[] = ['admin', 'teacher', 'student'];
export const USER_STATUSES: UserStatus[] = ['invited', 'active', 'locked', 'disabled'];

export const TAG_KEYS: TagKey[] = ['math', 'lang', 'flang', 'sci', 'hist_geo', 'civic', 'tech', 'info'];

export const QUESTION_TYPES_MVP: QuestionType[] = [
  'multiple_choice',
  'true_false',
  'fill_blank',
  'short_answer',
  'essay',
];

export const QUESTION_TYPES_ALL: QuestionType[] = [
  ...QUESTION_TYPES_MVP,
  'multiple_select',
  'matching',
  'ordering',
  'numeric',
];

export const EXAM_TYPES: ExamType[] = [
  'practice',
  'quiz',
  'homework',
  'worksheet',
  'midterm',
  'final',
  'lesson',
];

export const ASSIGNMENT_STATUSES: AssignmentStatus[] = [
  'assigned',
  'available',
  'in_progress',
  'completed',
  'expired',
  'cancelled',
];

export const ATTEMPT_STATUSES: AttemptStatus[] = [
  'in_progress',
  'submitted',
  'needs_grading',
  'graded',
  'expired',
  'cancelled',
];

export const DEFAULT_EXAM_SETTINGS: ExamSettings = {
  shuffleQuestions: false,
  shuffleOptions: true,
  showResult: true,
  showExplanation: true,
};

export const SUBJECT_EXP_COLUMNS: Record<TagKey, string> = {
  math: 'math_exp',
  lang: 'lang_exp',
  flang: 'flang_exp',
  sci: 'sci_exp',
  hist_geo: 'hist_geo_exp',
  civic: 'civic_exp',
  tech: 'tech_exp',
  info: 'info_exp',
};

/** Spaced-repetition intervals (days) keyed by intervalStep 0..4 */
export const VOCABULARY_INTERVAL_DAYS = [1, 3, 7, 14, 30] as const;

export type VocabularyEntryStatus = 'draft' | 'published' | 'archived';
export type VocabularyAssignmentStatus = 'active' | 'completed' | 'cancelled';
export type VocabularyCardStatus = 'learning' | 'mastered' | 'suspended';
/** `hard`: remembered with effort — keep the current interval, neither advance nor reset. */
export type VocabularyReviewResult = 'pass' | 'fail' | 'hard';

export interface VocabularyEntry {
  id: string;
  subjectId: TagKey;
  grade: number;
  term: string;
  reading: string | null;
  definition: string;
  example: string | null;
  mediaId: string | null;
  tags: string[];
  status: VocabularyEntryStatus;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface VocabularyBank {
  id: string;
  name: string;
  description: string;
  subjectId: TagKey;
  grade: number;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
}

export interface VocabularyAssignment {
  id: string;
  bankId: string;
  targetType: 'user';
  targetId: string;
  sourceClassId: string | null;
  assignedBy: string;
  assignedAt: string;
  availableFrom: string;
  deadline: string | null;
  status: VocabularyAssignmentStatus;
  createdAt: string;
  /** Enriched on read */
  bankName?: string;
  targetEmail?: string;
  targetUsername?: string;
}

export interface StudentVocabularyCard {
  id: string;
  assignmentId: string;
  userId: string;
  entryId: string;
  intervalStep: number;
  nextReviewAt: string;
  lastReviewedAt: string | null;
  reviewCount: number;
  passCount: number;
  failCount: number;
  status: VocabularyCardStatus;
  createdAt: string;
  updatedAt: string;
}

export interface VocabularyReviewEvent {
  id: string;
  cardId: string;
  result: VocabularyReviewResult;
  intervalStepBefore: number;
  intervalStepAfter: number;
  reviewedAt: string;
}

/** Due queue item for student flashcard UI */
export interface DueVocabularyCard {
  card: StudentVocabularyCard;
  entry: VocabularyEntry;
  assignmentId: string;
  bankName?: string;
}
