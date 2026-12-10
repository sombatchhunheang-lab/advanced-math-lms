import { env } from '../config/env.js';
import { getDb } from '../db/client.js';
import { calculateFormula, evaluateSafeArithmetic } from './mathEngine.js';

export type TutorMode = 'hint' | 'step_by_step' | 'explain' | 'practice';

export interface TutorRequest {
  message: string;
  gradeLevel: number;
  language: 'en' | 'km';
  mode: TutorMode;
  topic?: string;
}

export interface TutorResponse {
  reply: string;
  providerUsed: string;
  verifiedCalculation?: unknown;
}

function buildSystemPrompt(req: TutorRequest): string {
  return [
    `You are an encouraging bilingual Mathematics Tutor for Grade ${req.gradeLevel} students (ages 9–13).`,
    `Language: respond clearly in ${req.language === 'km' ? 'Khmer (with English math terms in parentheses where helpful)' : 'English (simple and clear for Grade ' + req.gradeLevel + ')'}.`,
    `Pedagogical rules:`,
    `1. NEVER invent mathematical formulas. Only use standard verified formulas.`,
    `2. Verify every arithmetic step carefully.`,
    `3. Mode is "${req.mode}":`,
    req.mode === 'hint'
      ? `   - Give a helpful guiding hint and ask the student what the next step should be. Do NOT reveal the final answer yet.`
      : req.mode === 'practice'
      ? `   - Generate 3 Grade-${req.gradeLevel} practice problems related to the student's question, with brief hints.`
      : req.mode === 'explain'
      ? `   - Explain the mathematical concept simply, define each formula variable, and give one worked example.`
      : `   - Solve the problem step-by-step using LaTeX ($...$) for formulas and clearly show the final answer.`,
  ].join('\n');
}

async function tryExternalProvider(req: TutorRequest): Promise<TutorResponse | null> {
  if (env.geminiApiKey) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${env.aiModel || 'gemini-2.5-flash'}:generateContent?key=${encodeURIComponent(env.geminiApiKey)}`;
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: buildSystemPrompt(req) }] },
          contents: [{ role: 'user', parts: [{ text: req.message }] }],
          generationConfig: { temperature: 0.2, maxOutputTokens: 1024 },
        }),
      });
      if (resp.ok) {
        const data = (await resp.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (text) {
          return { reply: text, providerUsed: `gemini:${env.aiModel || 'gemini-2.5-flash'}` };
        }
      }
    } catch {
      // Fall through cleanly to verified fallback engine
    }
  }

  if (env.openaiApiKey) {
    try {
      const resp = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${env.openaiApiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          temperature: 0.2,
          messages: [
            { role: 'system', content: buildSystemPrompt(req) },
            { role: 'user', content: req.message },
          ],
        }),
      });
      if (resp.ok) {
        const data = (await resp.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const text = data.choices?.[0]?.message?.content?.trim();
        if (text) {
          return { reply: text, providerUsed: 'openai:gpt-4o-mini' };
        }
      }
    } catch {
      // Fall through cleanly to verified fallback engine
    }
  }

  return null;
}

function generatePracticeQuestions(topicHint: string, grade: number, lang: 'en' | 'km'): string {
  const isKm = lang === 'km';
  const lower = topicHint.toLowerCase();
  if (lower.includes('fraction') || lower.includes('ប្រភាគ') || /\d+\/\d+/.test(lower)) {
    return isKm
      ? `**លំហាត់អនុវត្តបន្ថែម (ថ្នាក់ទី${grade} — ប្រភាគ)**\n1. គណនា $\\frac{1}{3} + \\frac{1}{6}$\n2. គណនា $\\frac{3}{4} - \\frac{1}{2}$\n3. រកប្រភាគសមមូលនឹង $\\frac{2}{5}$ ដែលមានភាគបែង 15\n\n*គន្លឹះ៖ រកភាគបែងរួមមុននឹងបូក ឬដកប្រភាគ។*`
      : `**Extra Practice Problems (Grade ${grade} — Fractions)**\n1. Compute $\\frac{1}{3} + \\frac{1}{6}$\n2. Compute $\\frac{3}{4} - \\frac{1}{2}$\n3. Find an equivalent fraction to $\\frac{2}{5}$ with denominator 15\n\n*Hint: Find a common denominator before adding or subtracting.*`;
  }
  if (lower.includes('percent') || lower.includes('ភាគរយ') || lower.includes('%')) {
    return isKm
      ? `**លំហាត់អនុវត្តបន្ថែម (ថ្នាក់ទី${grade} — ភាគរយ)**\n1. គណនា $25\\%$ នៃ $80$\n2. សិស្ស 18 នាក់ក្នុងចំណោម 30 នាក់ប្រឡងជាប់។ តើគិតជាប៉ុន្មានភាគរយ?\n3. អាវមួយថ្លៃ $20 បញ្ចុះតម្លៃ $15\\%$។ តើតម្លៃលក់ថ្មីប៉ុន្មាន?\n\n*គន្លឹះ៖ $P\\% = \\frac{\\text{ផ្នែក}}{\\text{ទាំងអស់}} \\times 100$*`
      : `**Extra Practice Problems (Grade ${grade} — Percentages)**\n1. Find $25\\%$ of $80$\n2. 18 out of 30 students passed a quiz. What percentage passed?\n3. A \\$20 shirt is discounted by $15\\%$. What is the sale price?\n\n*Hint: Percentage = $(\\text{Part} / \\text{Whole}) \\times 100$.*`;
  }
  if (lower.includes('equation') || lower.includes('algebra') || lower.includes('x') || lower.includes('សមីការ')) {
    return isKm
      ? `**លំហាត់អនុវត្តបន្ថែម (ថ្នាក់ទី${grade} — ពិជគណិត)**\n1. ដោះស្រាយ $x + 9 = 17$\n2. ដោះស្រាយ $3x - 4 = 11$\n3. ពន្លាត $2(x + 5)$\n\n*គន្លឹះ៖ អនុវត្តប្រមាណវិធីដូចគ្នាលើអង្គទាំងសងខាងនៃសមីការ។*`
      : `**Extra Practice Problems (Grade ${grade} — Algebra)**\n1. Solve $x + 9 = 17$\n2. Solve $3x - 4 = 11$\n3. Expand $2(x + 5)$\n\n*Hint: Do the same inverse operation on both sides of the equals sign.*`;
  }
  return isKm
    ? `**លំហាត់អនុវត្តបន្ថែម (ថ្នាក់ទី${grade})**\n1. គណនា $(12 + 8) \\times 3 - 10$\n2. រកក្រឡាផ្ទៃ និងបរិមាត្រចតុកោណកែងដែលមានបណ្តោយ $9\\text{ cm}$ និងទទឹង $4\\text{ cm}$\n3. រកមធ្យមភាគនៃទិន្នន័យ $[6, 8, 10, 12]$\n\n*សាកល្បងដោះស្រាយលំហាត់ទី១ ហើយប្រាប់ខ្ញុំពីចម្លើយរបស់អ្នក!*`
    : `**Extra Practice Problems (Grade ${grade})**\n1. Evaluate $(12 + 8) \\times 3 - 10$\n2. Find the area and perimeter of a rectangle with length $9\\text{ cm}$ and width $4\\text{ cm}$\n3. Find the mean of $[6, 8, 10, 12]$\n\n*Try problem 1 and tell me your answer!*`;
}

export async function runFallbackVerifiedTutor(req: TutorRequest): Promise<TutorResponse> {
  const msg = req.message.trim();
  const lower = msg.toLowerCase();
  const isKm = req.language === 'km';

  if (req.mode === 'practice') {
    return {
      reply: generatePracticeQuestions(msg, req.gradeLevel, req.language),
      providerUsed: 'verified_math_engine',
    };
  }

  // 1. Detect fraction operations: a/b + c/d, a/b - c/d, a/b * c/d, a/b / c/d
  const fracMatch = msg.match(/(-?\d+)\s*\/\s*(\d+)\s*([+\-*×÷])\s*(-?\d+)\s*\/\s*(\d+)/);
  if (fracMatch) {
    const [, a, b, op, c, d] = fracMatch;
    const key =
      op === '+' ? 'fraction_add' : op === '-' ? 'fraction_sub' : op === '*' || op === '×' ? 'fraction_mul' : 'fraction_div';
    const calc = calculateFormula(key, { a: Number(a), b: Number(b), c: Number(c), d: Number(d) });
    if (req.mode === 'hint') {
      const hintReply = isKm
        ? `**គន្លឹះសម្រាប់ប្រភាគ (${a}/${b} ${op} ${c}/${d})**\n1. មើលភាគបែង ${b} និង ${d}។\n2. ${op === '+' || op === '-' ? `តើភាគបែងរួមតូចបំផុតនៃ ${b} និង ${d} គឺជាអ្វី?` : op === '÷' ? 'ចាំក្បួន Keep–Change–Flip (ត្រឡប់ប្រភាគទីពីរ)។' : 'គុណភាគយកនឹងភាគយក និងភាគបែងនឹងភាគបែង។'}\n\nសាកល្បងជំហានដំបូង ហើយផ្ញើមកខ្ញុំ!`
        : `**Guiding Hint for ${a}/${b} ${op} ${c}/${d}**\n1. Look at the denominators ${b} and ${d}.\n2. ${op === '+' || op === '-' ? `What is a common denominator for ${b} and ${d}?` : op === '÷' ? 'Remember Keep–Change–Flip: multiply by the reciprocal of the second fraction.' : 'Multiply the numerators together and the denominators together.'}\n\nTry the first step and tell me what you get!`;
      return { reply: hintReply, providerUsed: 'verified_math_engine' };
    }
    const steps = isKm ? calc.stepsKm : calc.stepsEn;
    return {
      reply: `${steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}\n\n**${isKm ? 'ចម្លើយផ្ទៀងផ្ទាត់រួច' : 'Verified Answer'}:** \`${calc.result}\``,
      providerUsed: 'verified_math_engine',
      verifiedCalculation: calc,
    };
  }

  // 2. Detect linear equation: ax + b = c or x + b = c
  const eqMatch = msg.replace(/\s+/g, '').match(/(-?\d*)x([+-]\d+)?=(-?\d+)/i);
  if (eqMatch) {
    const aStr = eqMatch[1];
    const a = aStr === '' || aStr === '+' ? 1 : aStr === '-' ? -1 : Number(aStr);
    const b = eqMatch[2] ? Number(eqMatch[2]) : 0;
    const c = Number(eqMatch[3]);
    const calc = calculateFormula('linear_equation', { a, b, c });
    if (req.mode === 'hint') {
      const hintReply = isKm
        ? `**គន្លឹះដោះស្រាយសមីការ $${a}x ${b >= 0 ? '+' : ''}${b !== 0 ? b : ''} = ${c}$**\nជំហានដំបូង៖ ដើម្បីឱ្យនៅសល់តែតួ $x$ នៅអង្គខាងឆ្វេង តើយើងត្រូវធ្វើអ្វីជាមួយ ${b} លើអង្គទាំងសងខាង?`
        : `**Guiding Hint for $${a}x ${b >= 0 ? '+' : ''}${b !== 0 ? b : ''} = ${c}$**\nStep 1: To isolate the $x$ term on the left side, what inverse operation should you apply to ${b} on both sides?`;
      return { reply: hintReply, providerUsed: 'verified_math_engine' };
    }
    const steps = isKm ? calc.stepsKm : calc.stepsEn;
    return {
      reply: `${steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}\n\n**${isKm ? 'ចម្លើយផ្ទៀងផ្ទាត់រួច' : 'Verified Solution'}:** $${calc.result}$`,
      providerUsed: 'verified_math_engine',
      verifiedCalculation: calc,
    };
  }

  // 3. Detect percentage of number: "25% of 80"
  const pctOfMatch = msg.match(/(\d+(?:\.\d+)?)\s*%\s*(?:of|នៃ)\s*(\d+(?:\.\d+)?)/i);
  if (pctOfMatch) {
    const calc = calculateFormula('percentage_of_number', { rate: Number(pctOfMatch[1]), number: Number(pctOfMatch[2]) });
    if (req.mode === 'hint') {
      return {
        reply: isKm
          ? `**គន្លឹះ៖** បំប្លែង $${pctOfMatch[1]}\\%$ ទៅជាចំនួនទសភាគ ឬប្រភាគ $\\frac{${pctOfMatch[1]}}{100}$ រួចគុណនឹង $${pctOfMatch[2]}$។ តើ $\\frac{${pctOfMatch[1]}}{100}$ ស្មើប៉ុន្មាន?`
          : `**Hint:** Convert $${pctOfMatch[1]}\\%$ to $\\frac{${pctOfMatch[1]}}{100}$ (or a decimal), then multiply by $${pctOfMatch[2]}$. What is ${pctOfMatch[1]} ÷ 100?`,
        providerUsed: 'verified_math_engine',
      };
    }
    const steps = isKm ? calc.stepsKm : calc.stepsEn;
    return {
      reply: `${steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}\n\n**${isKm ? 'ចម្លើយ' : 'Verified Answer'}:** \`${calc.result}\``,
      providerUsed: 'verified_math_engine',
      verifiedCalculation: calc,
    };
  }

  // 4. Detect pure arithmetic expression like "12 + 4 * 5" or "(8 + 2) * 3"
  const mathExprMatch = msg.match(/([0-9]+(?:\.[0-9]+)?(?:\s*[+\-*/×÷^()]\s*[0-9()]+(?:\.[0-9]+)?)+)/);
  if (mathExprMatch && !lower.includes('mean') && !lower.includes('average')) {
    try {
      const expr = mathExprMatch[1].trim();
      const val = evaluateSafeArithmetic(expr);
      if (req.mode === 'hint') {
        return {
          reply: isKm
            ? `**គន្លឹះសម្រាប់ \`${expr}\`:** អនុវត្តតាមលំដាប់ប្រមាណវិធី (វង់ក្រចក → ស្វ័យគុណ → គុណ/ចែក → បូក/ដក)។ តើផ្នែកណាត្រូវគណនាមុនគេ?`
            : `**Hint for \`${expr}\`:** Follow BODMAS/PEMDAS (Brackets → Powers → Multiply/Divide → Add/Subtract). Which part should you compute first?`,
          providerUsed: 'verified_math_engine',
        };
      }
      return {
        reply: isKm
          ? `កន្សោម៖ \`${expr}\`\n1. អនុវត្តលំដាប់ប្រមាណវិធី (វង់ក្រចក → គុណ/ចែក → បូក/ដក)\n2. **ចម្លើយផ្ទៀងផ្ទាត់រួច៖** \`${val}\``
          : `Expression: \`${expr}\`\n1. Apply order of operations (Brackets → Multiplication/Division → Addition/Subtraction)\n2. **Verified Answer:** \`${val}\``,
        providerUsed: 'verified_math_engine',
        verifiedCalculation: { expression: expr, result: val },
      };
    } catch {
      // continue to formula lookup
    }
  }

  // 5. Look up matching formula or lesson from PostgreSQL
  const db = getDb();
  const formulas = await db.query<{
    name_en: string;
    name_km: string;
    expression_latex: string;
    expression_plain: string;
    explanation_en: string;
    explanation_km: string;
    variables: Array<{ symbol: string; meaningEn: string; meaningKm: string }>;
  }>('SELECT name_en, name_km, expression_latex, expression_plain, explanation_en, explanation_km, variables FROM formulas');

  const matchedFormula = formulas.rows.find((f) => {
    const tokens = f.name_en.toLowerCase().split(/\s+/);
    return tokens.some((t) => t.length > 3 && lower.includes(t)) || (f.name_km && msg.includes(f.name_km));
  });

  if (matchedFormula) {
    const vars = (matchedFormula.variables || [])
      .map((v) => `- $${v.symbol}$: ${isKm ? v.meaningKm : v.meaningEn}`)
      .join('\n');
    const reply = isKm
      ? `**${matchedFormula.name_km} (${matchedFormula.name_en})**\n\nរូបមន្ត៖ $$${matchedFormula.expression_latex}$$\n\n${matchedFormula.explanation_km}\n\n${vars ? `**អថេរ៖**\n${vars}` : ''}`
      : `**${matchedFormula.name_en}** (${matchedFormula.name_km})\n\nFormula: $$${matchedFormula.expression_latex}$$\n\n${matchedFormula.explanation_en}\n\n${vars ? `**Variables:**\n${vars}` : ''}`;
    return { reply, providerUsed: 'verified_math_engine' };
  }

  // 6. Helpful structured Grade 4-7 fallback guidance
  return {
    reply: isKm
      ? `សួស្តីសិស្សថ្នាក់ទី${req.gradeLevel}! ខ្ញុំជាគ្រូជំនួយគណិតវិទ្យា (ម៉ាស៊ីនគណនាផ្ទៀងផ្ទាត់ត្រឹមត្រូវ)។\nអ្នកអាចសួរខ្ញុំដូចជា៖\n- \`3/4 + 1/6\` (ប្រភាគ)\n- \`2x + 5 = 15\` (សមីការ)\n- \`25% of 80\` (ភាគរយ)\n- \`(12 + 8) * 3\` (លំដាប់ប្រមាណវិធី)\n- ឬសួររករូបមន្តដូចជា *Triangle Area*, *Circle Area*, *Simple Interest*។`
      : `Hello Grade ${req.gradeLevel} learner! I am your verified Mathematics Tutor.\nYou can ask me to solve or give hints for:\n- Fractions like \`3/4 + 1/6\` or \`2/3 * 3/5\`\n- Equations like \`2x + 5 = 15\`\n- Percentages like \`25% of 80\`\n- Expressions like \`(12 + 8) * 3\`\n- Formulas such as *Rectangle Area*, *Triangle Area*, *Circle Area*, *Mean*, or *Simple Interest*.`,
    providerUsed: 'verified_math_engine',
  };
}

export async function askAiTutor(req: TutorRequest): Promise<TutorResponse> {
  const external = await tryExternalProvider(req);
  if (external) return external;
  return runFallbackVerifiedTutor(req);
}
