export interface ChoiceRow {
  id: string;
  question_id: string;
  label: string;
  text_en: string;
  text_km: string;
  is_correct: boolean;
  order_index: number;
}

export interface QuestionRow {
  id: string;
  grade_id: string;
  grade_level?: number;
  chapter_id: string | null;
  lesson_id: string | null;
  topic: string;
  question_type:
    | 'multiple_choice'
    | 'true_false'
    | 'fill_blank'
    | 'numerical'
    | 'short_answer'
    | 'proof_explanation'
    | 'word_problem';
  difficulty: 'beginner' | 'easy' | 'medium' | 'hard' | 'advanced';
  prompt_en: string;
  prompt_km: string;
  correct_answer: string;
  numeric_tolerance: number;
  accepted_answers: string[];
  hint_en: string;
  hint_km: string;
  solution_en: string;
  solution_km: string;
  points: number;
  is_auto_gradable: boolean;
}

export function sanitizeQuestionForAttempt(question: QuestionRow, choices: ChoiceRow[]) {
  return {
    id: question.id,
    gradeLevel: question.grade_level,
    topic: question.topic,
    questionType: question.question_type,
    difficulty: question.difficulty,
    promptEn: question.prompt_en,
    promptKm: question.prompt_km,
    hintEn: question.hint_en,
    hintKm: question.hint_km,
    points: question.points,
    isAutoGradable: question.is_auto_gradable,
    choices: choices
      .slice()
      .sort((a, b) => a.order_index - b.order_index)
      .map((c) => ({
        id: c.id,
        label: c.label,
        textEn: c.text_en,
        textKm: c.text_km,
      })),
  };
}

function normalizeAnswer(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, '');
}

function parseNumericOrFraction(raw: string): number | null {
  const s = raw.trim().replace(/,/g, '').replace(/%$/, '');
  if (!s) return null;
  if (/^-?\d+(\.\d+)?$/.test(s)) {
    return Number(s);
  }
  const frac = s.match(/^(-?\d+)\s*\/\s*(-?\d+)$/);
  if (frac) {
    const num = Number(frac[1]);
    const den = Number(frac[2]);
    if (den !== 0) return num / den;
  }
  return null;
}

export interface GradeEvaluation {
  isCorrect: boolean | null;
  pointsAwarded: number;
  needsManualGrading: boolean;
}

export function evaluateAnswer(
  question: QuestionRow,
  choices: ChoiceRow[],
  answerText: string,
  selectedChoiceId?: string | null,
  maxPoints = question.points
): GradeEvaluation {
  if (!question.is_auto_gradable || question.question_type === 'short_answer' || question.question_type === 'proof_explanation') {
    return {
      isCorrect: null,
      pointsAwarded: 0,
      needsManualGrading: true,
    };
  }

  if (question.question_type === 'multiple_choice' || question.question_type === 'true_false') {
    const chosen = selectedChoiceId
      ? choices.find((c) => c.id === selectedChoiceId)
      : choices.find(
          (c) =>
            normalizeAnswer(c.label) === normalizeAnswer(answerText) ||
            normalizeAnswer(c.text_en) === normalizeAnswer(answerText) ||
            normalizeAnswer(c.text_km) === normalizeAnswer(answerText)
        );
    if (chosen) {
      return {
        isCorrect: chosen.is_correct,
        pointsAwarded: chosen.is_correct ? maxPoints : 0,
        needsManualGrading: false,
      };
    }
    const isDirect = normalizeAnswer(answerText) === normalizeAnswer(question.correct_answer);
    return {
      isCorrect: isDirect,
      pointsAwarded: isDirect ? maxPoints : 0,
      needsManualGrading: false,
    };
  }

  if (question.question_type === 'numerical' || question.question_type === 'word_problem') {
    const studentNum = parseNumericOrFraction(answerText);
    const expectedNum = parseNumericOrFraction(question.correct_answer);
    if (studentNum !== null && expectedNum !== null) {
      const tol = question.numeric_tolerance ?? 0.01;
      const ok = Math.abs(studentNum - expectedNum) <= tol;
      return {
        isCorrect: ok,
        pointsAwarded: ok ? maxPoints : 0,
        needsManualGrading: false,
      };
    }
  }

  const candidates = [question.correct_answer, ...(question.accepted_answers || [])].map(normalizeAnswer).filter(Boolean);
  const normalizedStudent = normalizeAnswer(answerText);
  const matched = candidates.includes(normalizedStudent);
  return {
    isCorrect: matched,
    pointsAwarded: matched ? maxPoints : 0,
    needsManualGrading: false,
  };
}
