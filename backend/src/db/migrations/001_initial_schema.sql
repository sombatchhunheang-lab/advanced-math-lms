-- Migration 001: Complete Relational PostgreSQL Schema for Advanced Mathematics Teaching System (Grade 4-7)

CREATE TABLE IF NOT EXISTS schema_migrations (
  id SERIAL PRIMARY KEY,
  filename TEXT NOT NULL UNIQUE,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1. roles
CREATE TABLE IF NOT EXISTS roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(32) NOT NULL UNIQUE CHECK (name IN ('admin', 'teacher', 'student')),
  description TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. users
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role_id UUID NOT NULL REFERENCES roles(id) ON DELETE RESTRICT,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  full_name VARCHAR(200) NOT NULL,
  full_name_km VARCHAR(200) NOT NULL DEFAULT '',
  grade_level INTEGER CHECK (grade_level IS NULL OR (grade_level BETWEEN 4 AND 7)),
  preferred_language VARCHAR(8) NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'km')),
  avatar_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_users_role_id ON users(role_id);
CREATE INDEX IF NOT EXISTS idx_users_grade_level ON users(grade_level);

-- 5. subjects
CREATE TABLE IF NOT EXISTS subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(64) NOT NULL UNIQUE,
  name_en VARCHAR(200) NOT NULL,
  name_km VARCHAR(200) NOT NULL,
  description_en TEXT NOT NULL DEFAULT '',
  description_km TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. curricula
CREATE TABLE IF NOT EXISTS curricula (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(32) NOT NULL UNIQUE CHECK (code IN ('cambodian', 'international', 'shared')),
  name_en VARCHAR(200) NOT NULL,
  name_km VARCHAR(200) NOT NULL,
  description_en TEXT NOT NULL DEFAULT '',
  description_km TEXT NOT NULL DEFAULT '',
  official_approval_disclaimer TEXT NOT NULL DEFAULT 'School-configurable alignment requiring qualified teacher review; not an official ministry certification.',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. grades
CREATE TABLE IF NOT EXISTS grades (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  level INTEGER NOT NULL UNIQUE CHECK (level BETWEEN 4 AND 7),
  name_en VARCHAR(100) NOT NULL,
  name_km VARCHAR(100) NOT NULL,
  age_range VARCHAR(50) NOT NULL,
  description_en TEXT NOT NULL DEFAULT '',
  description_km TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. classes
CREATE TABLE IF NOT EXISTS classes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  grade_id UUID NOT NULL REFERENCES grades(id) ON DELETE RESTRICT,
  name VARCHAR(150) NOT NULL,
  name_km VARCHAR(150) NOT NULL DEFAULT '',
  academic_year VARCHAR(32) NOT NULL DEFAULT '2026-2027',
  section VARCHAR(32) NOT NULL DEFAULT 'A',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_classes_teacher_id ON classes(teacher_id);
CREATE INDEX IF NOT EXISTS idx_classes_grade_id ON classes(grade_id);

-- 4. class_students
CREATE TABLE IF NOT EXISTS class_students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id UUID NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  enrolled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(class_id, student_id)
);
CREATE INDEX IF NOT EXISTS idx_class_students_student ON class_students(student_id);

-- 8. chapters
CREATE TABLE IF NOT EXISTS chapters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  grade_id UUID NOT NULL REFERENCES grades(id) ON DELETE CASCADE,
  subject_id UUID NOT NULL REFERENCES subjects(id) ON DELETE RESTRICT,
  curriculum_id UUID NOT NULL REFERENCES curricula(id) ON DELETE RESTRICT,
  topic_number INTEGER NOT NULL CHECK (topic_number BETWEEN 1 AND 30),
  order_index INTEGER NOT NULL DEFAULT 1,
  title_en VARCHAR(255) NOT NULL,
  title_km VARCHAR(255) NOT NULL,
  description_en TEXT NOT NULL DEFAULT '',
  description_km TEXT NOT NULL DEFAULT '',
  difficulty_level VARCHAR(32) NOT NULL DEFAULT 'beginner',
  prerequisites_en TEXT NOT NULL DEFAULT '',
  prerequisites_km TEXT NOT NULL DEFAULT '',
  review_status VARCHAR(32) NOT NULL DEFAULT 'in_review' CHECK (review_status IN ('draft', 'in_review', 'approved_by_teacher')),
  reviewed_by UUID REFERENCES users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_chapters_grade ON chapters(grade_id, topic_number);
CREATE INDEX IF NOT EXISTS idx_chapters_curriculum ON chapters(curriculum_id);

-- 9. lessons
CREATE TABLE IF NOT EXISTS lessons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chapter_id UUID NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
  grade_id UUID NOT NULL REFERENCES grades(id) ON DELETE CASCADE,
  curriculum_id UUID NOT NULL REFERENCES curricula(id) ON DELETE RESTRICT,
  slug VARCHAR(160) NOT NULL UNIQUE,
  order_index INTEGER NOT NULL DEFAULT 1,
  subject_category VARCHAR(120) NOT NULL,
  difficulty_level VARCHAR(32) NOT NULL DEFAULT 'easy',
  estimated_minutes INTEGER NOT NULL DEFAULT 40,
  diagram_type VARCHAR(64) NOT NULL DEFAULT 'number_line',
  diagram_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  review_status VARCHAR(32) NOT NULL DEFAULT 'approved_by_teacher' CHECK (review_status IN ('draft', 'in_review', 'approved_by_teacher')),
  reviewed_by UUID REFERENCES users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_lessons_chapter ON lessons(chapter_id);
CREATE INDEX IF NOT EXISTS idx_lessons_grade ON lessons(grade_id);

-- 10. lesson_translations
CREATE TABLE IF NOT EXISTS lesson_translations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  language VARCHAR(8) NOT NULL CHECK (language IN ('en', 'km')),
  title VARCHAR(255) NOT NULL,
  learning_objectives JSONB NOT NULL DEFAULT '[]'::jsonb,
  prerequisite_knowledge JSONB NOT NULL DEFAULT '[]'::jsonb,
  theory_explanation TEXT NOT NULL DEFAULT '',
  important_definitions JSONB NOT NULL DEFAULT '[]'::jsonb,
  formula_explanations JSONB NOT NULL DEFAULT '[]'::jsonb,
  worked_examples JSONB NOT NULL DEFAULT '[]'::jsonb,
  real_life_applications JSONB NOT NULL DEFAULT '[]'::jsonb,
  easy_exercises JSONB NOT NULL DEFAULT '[]'::jsonb,
  medium_exercises JSONB NOT NULL DEFAULT '[]'::jsonb,
  advanced_exercises JSONB NOT NULL DEFAULT '[]'::jsonb,
  answer_keys JSONB NOT NULL DEFAULT '[]'::jsonb,
  detailed_solutions JSONB NOT NULL DEFAULT '[]'::jsonb,
  common_mistakes JSONB NOT NULL DEFAULT '[]'::jsonb,
  lesson_summary TEXT NOT NULL DEFAULT '',
  end_quiz JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(lesson_id, language)
);
CREATE INDEX IF NOT EXISTS idx_lesson_translations_lesson ON lesson_translations(lesson_id);

-- 11. formulas
CREATE TABLE IF NOT EXISTS formulas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(80) NOT NULL UNIQUE,
  category VARCHAR(80) NOT NULL,
  name_en VARCHAR(200) NOT NULL,
  name_km VARCHAR(200) NOT NULL,
  expression_latex TEXT NOT NULL,
  expression_plain TEXT NOT NULL,
  variables JSONB NOT NULL DEFAULT '[]'::jsonb,
  explanation_en TEXT NOT NULL,
  explanation_km TEXT NOT NULL,
  conditions_en TEXT NOT NULL DEFAULT '',
  conditions_km TEXT NOT NULL DEFAULT '',
  applicable_grades JSONB NOT NULL DEFAULT '[4,5,6,7]'::jsonb,
  related_topics JSONB NOT NULL DEFAULT '[]'::jsonb,
  calculator_key VARCHAR(80) NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_formulas_category ON formulas(category);

-- 12. formula_examples
CREATE TABLE IF NOT EXISTS formula_examples (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  formula_id UUID NOT NULL REFERENCES formulas(id) ON DELETE CASCADE,
  title_en VARCHAR(200) NOT NULL,
  title_km VARCHAR(200) NOT NULL,
  problem_en TEXT NOT NULL,
  problem_km TEXT NOT NULL,
  steps_en JSONB NOT NULL DEFAULT '[]'::jsonb,
  steps_km JSONB NOT NULL DEFAULT '[]'::jsonb,
  final_answer_en TEXT NOT NULL,
  final_answer_km TEXT NOT NULL,
  grade_level INTEGER NOT NULL DEFAULT 5 CHECK (grade_level BETWEEN 4 AND 7),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_formula_examples_formula ON formula_examples(formula_id);

-- 13. questions
CREATE TABLE IF NOT EXISTS questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  grade_id UUID NOT NULL REFERENCES grades(id) ON DELETE CASCADE,
  chapter_id UUID REFERENCES chapters(id) ON DELETE SET NULL,
  lesson_id UUID REFERENCES lessons(id) ON DELETE SET NULL,
  topic VARCHAR(120) NOT NULL,
  question_type VARCHAR(32) NOT NULL CHECK (
    question_type IN ('multiple_choice', 'true_false', 'fill_blank', 'numerical', 'short_answer', 'proof_explanation', 'word_problem')
  ),
  difficulty VARCHAR(24) NOT NULL CHECK (
    difficulty IN ('beginner', 'easy', 'medium', 'hard', 'advanced')
  ),
  prompt_en TEXT NOT NULL,
  prompt_km TEXT NOT NULL,
  correct_answer TEXT NOT NULL DEFAULT '',
  numeric_tolerance DOUBLE PRECISION NOT NULL DEFAULT 0.01,
  accepted_answers JSONB NOT NULL DEFAULT '[]'::jsonb,
  hint_en TEXT NOT NULL DEFAULT '',
  hint_km TEXT NOT NULL DEFAULT '',
  solution_en TEXT NOT NULL DEFAULT '',
  solution_km TEXT NOT NULL DEFAULT '',
  points INTEGER NOT NULL DEFAULT 10 CHECK (points > 0),
  is_auto_gradable BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_questions_grade_diff ON questions(grade_id, difficulty);
CREATE INDEX IF NOT EXISTS idx_questions_topic ON questions(topic);

-- 14. question_choices
CREATE TABLE IF NOT EXISTS question_choices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  label VARCHAR(8) NOT NULL,
  text_en TEXT NOT NULL,
  text_km TEXT NOT NULL,
  is_correct BOOLEAN NOT NULL DEFAULT FALSE,
  order_index INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_question_choices_q ON question_choices(question_id);

-- 15. exams
CREATE TABLE IF NOT EXISTS exams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title_en VARCHAR(255) NOT NULL,
  title_km VARCHAR(255) NOT NULL,
  description_en TEXT NOT NULL DEFAULT '',
  description_km TEXT NOT NULL DEFAULT '',
  grade_id UUID NOT NULL REFERENCES grades(id) ON DELETE CASCADE,
  chapter_id UUID REFERENCES chapters(id) ON DELETE SET NULL,
  class_id UUID REFERENCES classes(id) ON DELETE SET NULL,
  exam_type VARCHAR(32) NOT NULL DEFAULT 'quiz' CHECK (exam_type IN ('quiz', 'practice', 'chapter_test', 'midterm', 'final')),
  time_limit_minutes INTEGER NOT NULL DEFAULT 30 CHECK (time_limit_minutes > 0),
  passing_score_percent INTEGER NOT NULL DEFAULT 60 CHECK (passing_score_percent BETWEEN 0 AND 100),
  shuffle_questions BOOLEAN NOT NULL DEFAULT FALSE,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_exams_grade ON exams(grade_id);

-- 16. exam_questions
CREATE TABLE IF NOT EXISTS exam_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_id UUID NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  order_index INTEGER NOT NULL DEFAULT 1,
  points INTEGER NOT NULL DEFAULT 10,
  UNIQUE(exam_id, question_id)
);

-- 17. exam_attempts
CREATE TABLE IF NOT EXISTS exam_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_id UUID NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  submitted_at TIMESTAMPTZ,
  status VARCHAR(24) NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'submitted', 'graded')),
  auto_score DOUBLE PRECISION NOT NULL DEFAULT 0,
  manual_score DOUBLE PRECISION NOT NULL DEFAULT 0,
  total_score DOUBLE PRECISION NOT NULL DEFAULT 0,
  max_score DOUBLE PRECISION NOT NULL DEFAULT 0,
  percentage DOUBLE PRECISION NOT NULL DEFAULT 0,
  time_spent_seconds INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_exam_attempts_student ON exam_attempts(student_id);
CREATE INDEX IF NOT EXISTS idx_exam_attempts_exam ON exam_attempts(exam_id);

-- 18. student_answers
CREATE TABLE IF NOT EXISTS student_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id UUID NOT NULL REFERENCES exam_attempts(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  answer_text TEXT NOT NULL DEFAULT '',
  selected_choice_id UUID REFERENCES question_choices(id) ON DELETE SET NULL,
  is_correct BOOLEAN,
  points_awarded DOUBLE PRECISION NOT NULL DEFAULT 0,
  max_points DOUBLE PRECISION NOT NULL DEFAULT 10,
  needs_manual_grading BOOLEAN NOT NULL DEFAULT FALSE,
  teacher_feedback TEXT NOT NULL DEFAULT '',
  graded_by UUID REFERENCES users(id) ON DELETE SET NULL,
  graded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(attempt_id, question_id)
);
CREATE INDEX IF NOT EXISTS idx_student_answers_attempt ON student_answers(attempt_id);
CREATE INDEX IF NOT EXISTS idx_student_answers_pending ON student_answers(needs_manual_grading) WHERE needs_manual_grading = TRUE;

-- 19. lesson_progress
CREATE TABLE IF NOT EXISTS lesson_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  status VARCHAR(24) NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started', 'in_progress', 'completed')),
  progress_percent INTEGER NOT NULL DEFAULT 0 CHECK (progress_percent BETWEEN 0 AND 100),
  time_spent_seconds INTEGER NOT NULL DEFAULT 0,
  quiz_score DOUBLE PRECISION,
  last_accessed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(student_id, lesson_id)
);
CREATE INDEX IF NOT EXISTS idx_lesson_progress_student ON lesson_progress(student_id);

-- 20. assignments
CREATE TABLE IF NOT EXISTS assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id UUID NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  teacher_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title_en VARCHAR(255) NOT NULL,
  title_km VARCHAR(255) NOT NULL DEFAULT '',
  description_en TEXT NOT NULL DEFAULT '',
  description_km TEXT NOT NULL DEFAULT '',
  lesson_id UUID REFERENCES lessons(id) ON DELETE SET NULL,
  exam_id UUID REFERENCES exams(id) ON DELETE SET NULL,
  due_date TIMESTAMPTZ,
  max_score INTEGER NOT NULL DEFAULT 100,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_assignments_class ON assignments(class_id);

-- 21. assignment_submissions
CREATE TABLE IF NOT EXISTS assignment_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id UUID NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status VARCHAR(24) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'submitted', 'graded')),
  submission_text TEXT NOT NULL DEFAULT '',
  score DOUBLE PRECISION,
  teacher_feedback TEXT NOT NULL DEFAULT '',
  submitted_at TIMESTAMPTZ,
  graded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(assignment_id, student_id)
);

-- 22. teaching_slides
CREATE TABLE IF NOT EXISTS teaching_slides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id UUID REFERENCES lessons(id) ON DELETE SET NULL,
  grade_id UUID REFERENCES grades(id) ON DELETE SET NULL,
  title_en VARCHAR(255) NOT NULL,
  title_km VARCHAR(255) NOT NULL DEFAULT '',
  deck_type VARCHAR(64) NOT NULL DEFAULT 'full_lesson',
  template_name VARCHAR(64) NOT NULL DEFAULT 'angkor_blue',
  language VARCHAR(16) NOT NULL DEFAULT 'bilingual',
  school_branding JSONB NOT NULL DEFAULT '{}'::jsonb,
  slides_payload JSONB NOT NULL DEFAULT '[]'::jsonb,
  file_path TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 23. learning_resources
CREATE TABLE IF NOT EXISTS learning_resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  grade_id UUID REFERENCES grades(id) ON DELETE SET NULL,
  lesson_id UUID REFERENCES lessons(id) ON DELETE SET NULL,
  title_en VARCHAR(255) NOT NULL,
  title_km VARCHAR(255) NOT NULL DEFAULT '',
  resource_type VARCHAR(64) NOT NULL DEFAULT 'worksheet_pdf',
  language VARCHAR(16) NOT NULL DEFAULT 'bilingual',
  file_path TEXT NOT NULL,
  mime_type VARCHAR(120) NOT NULL DEFAULT 'application/pdf',
  file_size_bytes INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 24. ai_tutor_sessions
CREATE TABLE IF NOT EXISTS ai_tutor_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  grade_level INTEGER NOT NULL DEFAULT 5 CHECK (grade_level BETWEEN 4 AND 7),
  language VARCHAR(8) NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'km')),
  topic VARCHAR(120) NOT NULL DEFAULT 'General Mathematics',
  mode VARCHAR(32) NOT NULL DEFAULT 'step_by_step',
  messages JSONB NOT NULL DEFAULT '[]'::jsonb,
  provider_used VARCHAR(64) NOT NULL DEFAULT 'verified_math_engine',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_ai_tutor_user ON ai_tutor_sessions(user_id);

-- 25. notifications
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title_en VARCHAR(255) NOT NULL,
  title_km VARCHAR(255) NOT NULL DEFAULT '',
  body_en TEXT NOT NULL,
  body_km TEXT NOT NULL DEFAULT '',
  type VARCHAR(48) NOT NULL DEFAULT 'info',
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  link VARCHAR(255) NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read);

-- 26. audit_logs
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  action VARCHAR(120) NOT NULL,
  entity_type VARCHAR(80) NOT NULL,
  entity_id VARCHAR(120) NOT NULL DEFAULT '',
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip_address VARCHAR(64) NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at DESC);

-- 27. school_settings
CREATE TABLE IF NOT EXISTS school_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_name_en VARCHAR(255) NOT NULL DEFAULT 'Cambodia STEM Mathematics Academy',
  school_name_km VARCHAR(255) NOT NULL DEFAULT 'សាលាគណិតវិទ្យាកម្រិតខ្ពស់កម្ពុជា',
  academic_year VARCHAR(32) NOT NULL DEFAULT '2026-2027',
  default_curriculum VARCHAR(32) NOT NULL DEFAULT 'shared',
  default_language VARCHAR(8) NOT NULL DEFAULT 'en',
  khmer_font VARCHAR(80) NOT NULL DEFAULT 'Khmer OS Battambang',
  ai_tutor_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  ai_provider VARCHAR(64) NOT NULL DEFAULT 'auto',
  curriculum_disclaimer_en TEXT NOT NULL DEFAULT 'Curriculum alignments are school-configured educational mappings reviewed by qualified teachers and do not claim official MoEYS certification.',
  curriculum_disclaimer_km TEXT NOT NULL DEFAULT 'ការផ្គូផ្គងកម្មវិធីសិក្សាត្រូវបានរៀបចំ និងត្រួតពិនិត្យដោយគ្រូបង្រៀនមានសមត្ថភាព ហើយមិនមែនជាការបញ្ជាក់ផ្លូវការពីក្រសួងអប់រំឡើយ។',
  updated_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
