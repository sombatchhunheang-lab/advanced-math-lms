import fs from 'fs';
import path from 'path';
import PptxGenJS from 'pptxgenjs';
import { v4 as uuidv4 } from 'uuid';
import { env } from '../config/env.js';

export type DeckTemplate = 'angkor_blue' | 'emerald_chalkboard' | 'sunrise_modern';
export type DeckType = 'full_lesson' | 'formula_deck' | 'exercise_slides' | 'exam_slides' | 'revision' | 'chapter_summary';

interface ThemeColors {
  primary: string;
  secondary: string;
  accent: string;
  bg: string;
  cardBg: string;
  text: string;
  muted: string;
}

const TEMPLATES: Record<DeckTemplate, ThemeColors> = {
  angkor_blue: {
    primary: '1E3A8A',
    secondary: '2563EB',
    accent: 'F59E0B',
    bg: 'F8FAFC',
    cardBg: 'FFFFFF',
    text: '0F172A',
    muted: '475569',
  },
  emerald_chalkboard: {
    primary: '065F46',
    secondary: '059669',
    accent: 'FBBF24',
    bg: 'ECFDF5',
    cardBg: 'FFFFFF',
    text: '064E3B',
    muted: '374151',
  },
  sunrise_modern: {
    primary: '7C2D12',
    secondary: 'EA580C',
    accent: '0EA5E9',
    bg: 'FFF7ED',
    cardBg: 'FFFFFF',
    text: '1E293B',
    muted: '475569',
  },
};

export interface LessonSlideData {
  gradeLevel: number;
  subjectCategory: string;
  titleEn: string;
  titleKm: string;
  objectivesEn: string[];
  objectivesKm: string[];
  prereqsEn: string[];
  prereqsKm: string[];
  theoryEn: string;
  theoryKm: string;
  definitionsEn: Array<{ term: string; definition: string }>;
  definitionsKm: Array<{ term: string; definition: string }>;
  formulasEn: Array<{ formula: string; name?: string; variables?: Array<{ symbol: string; meaning: string }> }>;
  formulasKm: Array<{ formula: string; name?: string; variables?: Array<{ symbol: string; meaning: string }> }>;
  examplesEn: Array<{ title: string; problem: string; steps: string[]; answer: string }>;
  examplesKm: Array<{ title: string; problem: string; steps: string[]; answer: string }>;
  applicationsEn: string[];
  applicationsKm: string[];
  easyExercisesEn: string[];
  mediumExercisesEn: string[];
  advancedExercisesEn: string[];
  answerKeysEn: string[];
  detailedSolutionsEn: string[];
  summaryEn: string;
  summaryKm: string;
  quizEn: Array<{ question: string; options: string[]; correctAnswer: string; explanation?: string }>;
}

export interface PptxGenerateOptions {
  deckType: DeckType;
  templateName: DeckTemplate;
  language: 'en' | 'km' | 'bilingual';
  schoolName: string;
  teacherName: string;
  lesson: LessonSlideData;
}

export interface SlideOutlineItem {
  slideNumber: number;
  title: string;
  subtitle: string;
  bullets: string[];
}

function pickLang(lang: 'en' | 'km' | 'bilingual', en: string, km: string): string {
  if (lang === 'en') return en;
  if (lang === 'km') return km || en;
  return km && km !== en ? `${en}\n${km}` : en;
}

export function build15SlideOutline(opts: PptxGenerateOptions): SlideOutlineItem[] {
  const { lesson, language } = opts;
  const f0En = lesson.formulasEn[0];
  const f0Km = lesson.formulasKm[0];
  const ex0En = lesson.examplesEn[0];
  const ex0Km = lesson.examplesKm[0];

  const all15: SlideOutlineItem[] = [
    {
      slideNumber: 1,
      title: pickLang(language, lesson.titleEn, lesson.titleKm),
      subtitle: `Grade ${lesson.gradeLevel} • ${lesson.subjectCategory} | ${opts.schoolName}`,
      bullets: [`Teacher: ${opts.teacherName}`, 'Advanced Mathematics Teaching System (Grade 4–7)'],
    },
    {
      slideNumber: 2,
      title: pickLang(language, 'Learning Objectives', 'គោលបំណងសិក្សា'),
      subtitle: `Grade ${lesson.gradeLevel}`,
      bullets: (language === 'km' ? lesson.objectivesKm : lesson.objectivesEn).slice(0, 5),
    },
    {
      slideNumber: 3,
      title: pickLang(language, 'Previous Knowledge', 'ចំណេះដឹងមូលដ្ឋានមុន'),
      subtitle: 'Prerequisites',
      bullets: (language === 'km' ? lesson.prereqsKm : lesson.prereqsEn).slice(0, 5),
    },
    {
      slideNumber: 4,
      title: pickLang(language, 'Theory & Core Concept', 'ទ្រឹស្តី និងគោលគំនិតស្នូល'),
      subtitle: lesson.subjectCategory,
      bullets: [pickLang(language, lesson.theoryEn, lesson.theoryKm)],
    },
    {
      slideNumber: 5,
      title: pickLang(language, 'Important Definitions', 'និយមន័យសំខាន់ៗ'),
      subtitle: 'Key Vocabulary',
      bullets: (language === 'km' ? lesson.definitionsKm : lesson.definitionsEn)
        .slice(0, 4)
        .map((d) => `${d.term}: ${d.definition}`),
    },
    {
      slideNumber: 6,
      title: pickLang(language, 'Mathematical Formula', 'រូបមន្តគណិតវិទ្យា'),
      subtitle: f0En?.name || lesson.subjectCategory,
      bullets: lesson.formulasEn.slice(0, 3).map((f, idx) => `${f.name || `Formula ${idx + 1}`}: ${f.formula}`),
    },
    {
      slideNumber: 7,
      title: pickLang(language, 'Formula Variable Explanation', 'ការពន្យល់អថេរក្នុងរូបមន្ត'),
      subtitle: 'Variable Meanings',
      bullets: ((language === 'km' ? f0Km?.variables : f0En?.variables) || [])
        .slice(0, 5)
        .map((v) => `${v.symbol} → ${v.meaning}`),
    },
    {
      slideNumber: 8,
      title: pickLang(language, 'Worked Example', 'ឧទាហរណ៍គំរូ'),
      subtitle: ex0En?.title || 'Example Problem',
      bullets: [
        ex0En ? ex0En.problem : 'Solve the given example problem carefully.',
        ...(language !== 'en' && ex0Km ? [ex0Km.problem] : []),
      ],
    },
    {
      slideNumber: 9,
      title: pickLang(language, 'Step-by-Step Solution', 'ដំណោះស្រាយតាមលំដាប់'),
      subtitle: `Answer: ${ex0En?.answer || ''}`,
      bullets: (language === 'km' && ex0Km ? ex0Km.steps : ex0En?.steps || []).slice(0, 6),
    },
    {
      slideNumber: 10,
      title: pickLang(language, 'Real-Life Application', 'ការអនុវត្តក្នុងជីវភាពប្រចាំថ្ងៃ'),
      subtitle: 'Contextual Mathematics',
      bullets: (language === 'km' ? lesson.applicationsKm : lesson.applicationsEn).slice(0, 4),
    },
    {
      slideNumber: 11,
      title: pickLang(language, 'Practice Questions (Easy & Medium)', 'លំហាត់អនុវត្ត (ងាយ និងមធ្យម)'),
      subtitle: 'Classroom Practice',
      bullets: [...lesson.easyExercisesEn.slice(0, 2), ...lesson.mediumExercisesEn.slice(0, 2)],
    },
    {
      slideNumber: 12,
      title: pickLang(language, 'Challenge Questions', 'លំហាត់កម្រិតខ្ពស់'),
      subtitle: 'Critical Thinking',
      bullets: lesson.advancedExercisesEn.slice(0, 3),
    },
    {
      slideNumber: 13,
      title: pickLang(language, 'Lesson Summary', 'សង្ខេបមេរៀន'),
      subtitle: 'Key Takeaways',
      bullets: [pickLang(language, lesson.summaryEn, lesson.summaryKm)],
    },
    {
      slideNumber: 14,
      title: pickLang(language, 'Final Quiz', 'សំណួរត្រួតពិនិត្យចុងមេរៀន'),
      subtitle: 'Check Understanding',
      bullets: lesson.quizEn.slice(0, 3).map((q, i) => `Q${i + 1}: ${q.question} [${q.options.join(' | ')}]`),
    },
    {
      slideNumber: 15,
      title: pickLang(language, 'Answers & Explanations', 'ចម្លើយ និងការពន្យល់លម្អិត'),
      subtitle: 'Answer Key',
      bullets: [
        ...lesson.answerKeysEn.slice(0, 3).map((a, i) => `Exercise ${i + 1}: ${a}`),
        ...lesson.quizEn.slice(0, 3).map((q, i) => `Quiz Q${i + 1}: ${q.correctAnswer} — ${q.explanation || ''}`),
      ],
    },
  ];

  if (opts.deckType === 'formula_deck') {
    return [all15[0], all15[5], all15[6], all15[7], all15[8], all15[12]];
  }
  if (opts.deckType === 'exercise_slides') {
    return [all15[0], all15[10], all15[11], all15[14]];
  }
  if (opts.deckType === 'exam_slides') {
    return [all15[0], all15[10], all15[11], all15[13], all15[14]];
  }
  if (opts.deckType === 'revision' || opts.deckType === 'chapter_summary') {
    return [all15[0], all15[1], all15[5], all15[8], all15[12], all15[13], all15[14]];
  }
  return all15;
}

export async function generatePptxDeck(opts: PptxGenerateOptions): Promise<{
  filePath: string;
  fileName: string;
  slidesOutline: SlideOutlineItem[];
}> {
  type PptxConstructor = new () => PptxGenJS.default;
  const mod = PptxGenJS as unknown as { default?: PptxConstructor } & PptxConstructor;
  const PptxCtor = mod.default || mod;
  const pptx = new PptxCtor();
  pptx.layout = 'LAYOUT_16x9';
  pptx.author = opts.teacherName;
  pptx.company = opts.schoolName;
  pptx.title = opts.lesson.titleEn;

  const theme = TEMPLATES[opts.templateName] || TEMPLATES.angkor_blue;
  const outline = build15SlideOutline(opts);
  const fontFace = opts.language === 'en' ? 'Calibri' : 'Khmer OS Battambang';

  for (const item of outline) {
    const slide = pptx.addSlide();
    slide.background = { color: theme.bg };

    if (item.slideNumber === 1) {
      // Hero Title Slide
      slide.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 10, h: 5.625, fill: { color: theme.primary } });
      slide.addShape(pptx.ShapeType.rect, { x: 0, y: 4.55, w: 10, h: 0.12, fill: { color: theme.accent } });
      slide.addText(opts.schoolName, {
        x: 0.7,
        y: 0.6,
        w: 8.6,
        h: 0.4,
        fontSize: 14,
        bold: true,
        color: theme.accent,
        fontFace,
      });
      slide.addText(item.title, {
        x: 0.7,
        y: 1.4,
        w: 8.6,
        h: 1.6,
        fontSize: 28,
        bold: true,
        color: 'FFFFFF',
        fontFace,
      });
      slide.addText(item.subtitle, {
        x: 0.7,
        y: 3.3,
        w: 8.6,
        h: 0.5,
        fontSize: 16,
        color: 'E2E8F0',
        fontFace,
      });
      slide.addText(item.bullets.join('  •  '), {
        x: 0.7,
        y: 4.85,
        w: 8.6,
        h: 0.45,
        fontSize: 12,
        color: 'CBD5E1',
        fontFace,
      });
    } else {
      // Top Header Bar
      slide.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 10, h: 0.95, fill: { color: theme.primary } });
      slide.addShape(pptx.ShapeType.rect, { x: 0, y: 0.95, w: 10, h: 0.06, fill: { color: theme.accent } });
      slide.addText(`Slide ${item.slideNumber}: ${item.title}`, {
        x: 0.5,
        y: 0.15,
        w: 8.4,
        h: 0.65,
        fontSize: 18,
        bold: true,
        color: 'FFFFFF',
        fontFace,
      });
      slide.addText(`G${opts.lesson.gradeLevel}`, {
        x: 9.0,
        y: 0.22,
        w: 0.6,
        h: 0.45,
        fontSize: 14,
        bold: true,
        color: theme.accent,
        align: 'center',
        fontFace,
      });

      // Content Card
      slide.addShape(pptx.ShapeType.roundRect, {
        x: 0.5,
        y: 1.25,
        w: 9.0,
        h: 3.8,
        fill: { color: theme.cardBg },
        line: { color: 'CBD5E1', width: 1 },
      });

      slide.addText(item.subtitle, {
        x: 0.75,
        y: 1.4,
        w: 8.5,
        h: 0.4,
        fontSize: 13,
        bold: true,
        color: theme.secondary,
        fontFace,
      });

      const bodyLines = (item.bullets.length ? item.bullets : ['No additional notes.']).map((b) => ({
        text: b,
        options: { bullet: true, breakLine: true, fontSize: 14, color: theme.text, fontFace },
      }));

      slide.addText(bodyLines, {
        x: 0.75,
        y: 1.9,
        w: 8.5,
        h: 2.95,
        valign: 'top',
      });

      // Footer branding
      slide.addText(`${opts.schoolName}  |  ${opts.teacherName}  |  Slide ${item.slideNumber}/${outline.length}`, {
        x: 0.5,
        y: 5.2,
        w: 9.0,
        h: 0.3,
        fontSize: 10,
        color: theme.muted,
        fontFace,
      });
    }
  }

  const outDir = path.join(env.generatedDir, 'slides');
  fs.mkdirSync(outDir, { recursive: true });
  const fileName = `deck-${opts.deckType}-g${opts.lesson.gradeLevel}-${uuidv4().slice(0, 8)}.pptx`;
  const filePath = path.join(outDir, fileName);
  await pptx.writeFile({ fileName: filePath });

  return { filePath, fileName, slidesOutline: outline };
}
