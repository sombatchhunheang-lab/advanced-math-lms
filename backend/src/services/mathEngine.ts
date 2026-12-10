export interface CalculationOutput {
  formulaCode: string;
  result: string | number;
  numericValue?: number;
  unit?: string;
  stepsEn: string[];
  stepsKm: string[];
}

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function round4(n: number): number {
  return Math.round((n + Number.EPSILON) * 10000) / 10000;
}

function num(v: unknown, name: string): number {
  const n = Number(v);
  if (!Number.isFinite(n)) {
    throw new Error(`Invalid numeric value for "${name}"`);
  }
  return n;
}

/**
 * Safe recursive-descent arithmetic expression evaluator (supports +, -, *, /, ^, parentheses).
 * Never uses eval() or Function().
 */
export function evaluateSafeArithmetic(expr: string): number {
  const cleaned = expr.replace(/\s+/g, '').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
  if (!cleaned || !/^[0-9+\-*/().^]+$/.test(cleaned)) {
    throw new Error('Expression contains unsupported characters. Use numbers and +, -, *, /, ^, ( )');
  }
  let pos = 0;

  function parseExpr(): number {
    let val = parseTerm();
    while (pos < cleaned.length && (cleaned[pos] === '+' || cleaned[pos] === '-')) {
      const op = cleaned[pos++];
      const right = parseTerm();
      val = op === '+' ? val + right : val - right;
    }
    return val;
  }

  function parseTerm(): number {
    let val = parsePower();
    while (pos < cleaned.length && (cleaned[pos] === '*' || cleaned[pos] === '/')) {
      const op = cleaned[pos++];
      const right = parsePower();
      if (op === '/') {
        if (right === 0) throw new Error('Division by zero is undefined');
        val = val / right;
      } else {
        val = val * right;
      }
    }
    return val;
  }

  function parsePower(): number {
    let base = parseUnary();
    if (pos < cleaned.length && cleaned[pos] === '^') {
      pos++;
      const exp = parsePower();
      base = Math.pow(base, exp);
    }
    return base;
  }

  function parseUnary(): number {
    if (cleaned[pos] === '-') {
      pos++;
      return -parseUnary();
    }
    if (cleaned[pos] === '+') {
      pos++;
      return parseUnary();
    }
    return parsePrimary();
  }

  function parsePrimary(): number {
    if (cleaned[pos] === '(') {
      pos++;
      const val = parseExpr();
      if (cleaned[pos] !== ')') throw new Error('Mismatched parentheses in expression');
      pos++;
      return val;
    }
    const start = pos;
    while (pos < cleaned.length && /[0-9.]/.test(cleaned[pos])) pos++;
    if (start === pos) throw new Error(`Unexpected token at position ${pos}`);
    const parsed = Number(cleaned.slice(start, pos));
    if (!Number.isFinite(parsed)) throw new Error('Invalid number in expression');
    return parsed;
  }

  const result = parseExpr();
  if (pos !== cleaned.length) {
    throw new Error(`Unexpected character "${cleaned[pos]}" in expression`);
  }
  return round4(result);
}

export function calculateFormula(calculatorKey: string, inputs: Record<string, unknown>): CalculationOutput {
  switch (calculatorKey) {
    case 'arithmetic_add': {
      const a = num(inputs.a, 'a');
      const b = num(inputs.b, 'b');
      const sum = round4(a + b);
      return {
        formulaCode: 'ARITH_ADD',
        result: sum,
        numericValue: sum,
        stepsEn: [`Given a = ${a} and b = ${b}`, `Compute ${a} + ${b} = ${sum}`],
        stepsKm: [`គេឱ្យ a = ${a} និង b = ${b}`, `គណនា ${a} + ${b} = ${sum}`],
      };
    }

    case 'arithmetic_sub': {
      const a = num(inputs.a, 'a');
      const b = num(inputs.b, 'b');
      const diff = round4(a - b);
      return {
        formulaCode: 'ARITH_SUB',
        result: diff,
        numericValue: diff,
        stepsEn: [`Given minuend a = ${a} and subtrahend b = ${b}`, `Compute ${a} − ${b} = ${diff}`],
        stepsKm: [`គេឱ្យ a = ${a} និង b = ${b}`, `គណនា ${a} − ${b} = ${diff}`],
      };
    }

    case 'arithmetic_mul': {
      const a = num(inputs.a, 'a');
      const b = num(inputs.b, 'b');
      const prod = round4(a * b);
      return {
        formulaCode: 'ARITH_MUL',
        result: prod,
        numericValue: prod,
        stepsEn: [`Multiply ${a} × ${b}`, `Result = ${prod}`],
        stepsKm: [`គុណ ${a} × ${b}`, `លទ្ធផល = ${prod}`],
      };
    }

    case 'arithmetic_div': {
      const a = num(inputs.a, 'a');
      const b = num(inputs.b, 'b');
      if (b === 0) throw new Error('Divisor b cannot be 0');
      const q = round4(a / b);
      return {
        formulaCode: 'ARITH_DIV',
        result: q,
        numericValue: q,
        stepsEn: [`Divide ${a} by ${b} (condition: b ≠ 0)`, `${a} ÷ ${b} = ${q}`],
        stepsKm: [`ចែក ${a} នឹង ${b} (លក្ខខណ្ឌ b ≠ 0)`, `${a} ÷ ${b} = ${q}`],
      };
    }

    case 'order_of_operations': {
      const expr = String(inputs.expression ?? inputs.expr ?? '').trim();
      const val = evaluateSafeArithmetic(expr);
      return {
        formulaCode: 'ARITH_BODMAS',
        result: val,
        numericValue: val,
        stepsEn: [
          `Expression: ${expr}`,
          `Apply order of operations: Brackets → Powers → Multiplication/Division (left to right) → Addition/Subtraction`,
          `Verified result = ${val}`,
        ],
        stepsKm: [
          `កន្សោម៖ ${expr}`,
          `អនុវត្តលំដាប់ប្រមាណវិធី៖ វង់ក្រចក → ស្វ័យគុណ → គុណ/ចែក (ពីឆ្វេងទៅស្តាំ) → បូក/ដក`,
          `លទ្ធផលត្រឹមត្រូវ = ${val}`,
        ],
      };
    }

    case 'fraction_add':
    case 'fraction_sub': {
      const a = num(inputs.a, 'a');
      const b = num(inputs.b, 'b');
      const c = num(inputs.c, 'c');
      const d = num(inputs.d, 'd');
      if (b === 0 || d === 0) throw new Error('Denominators b and d must be non-zero');
      const isAdd = calculatorKey === 'fraction_add';
      const rawNum = isAdd ? a * d + c * b : a * d - c * b;
      const rawDen = b * d;
      const g = gcd(rawNum, rawDen);
      const simpNum = rawNum / g;
      const simpDen = rawDen / g;
      const sign = simpDen < 0 ? -1 : 1;
      const fNum = simpNum * sign;
      const fDen = Math.abs(simpDen);
      const op = isAdd ? '+' : '−';
      const resultStr = fDen === 1 ? `${fNum}` : `${fNum}/${fDen}`;
      return {
        formulaCode: isAdd ? 'FRAC_ADD' : 'FRAC_SUB',
        result: resultStr,
        numericValue: round4(fNum / fDen),
        stepsEn: [
          `Common denominator: ${b} × ${d} = ${rawDen}`,
          `Numerator: (${a} × ${d}) ${op} (${c} × ${b}) = ${a * d} ${op} ${c * b} = ${rawNum}`,
          `Unreduced fraction: ${rawNum}/${rawDen}`,
          `Simplify by GCD(${Math.abs(rawNum)}, ${rawDen}) = ${g} → ${resultStr} (≈ ${round4(fNum / fDen)})`,
        ],
        stepsKm: [
          `រកភាគបែងរួម៖ ${b} × ${d} = ${rawDen}`,
          `ភាគយក៖ (${a} × ${d}) ${op} (${c} × ${b}) = ${rawNum}`,
          `ប្រភាគមិនទាន់សម្រួល៖ ${rawNum}/${rawDen}`,
          `សម្រួលដោយ ត.រ.ធ(${Math.abs(rawNum)}, ${rawDen}) = ${g} → ${resultStr} (≈ ${round4(fNum / fDen)})`,
        ],
      };
    }

    case 'fraction_mul': {
      const a = num(inputs.a, 'a');
      const b = num(inputs.b, 'b');
      const c = num(inputs.c, 'c');
      const d = num(inputs.d, 'd');
      if (b === 0 || d === 0) throw new Error('Denominators cannot be zero');
      const rawNum = a * c;
      const rawDen = b * d;
      const g = gcd(rawNum, rawDen);
      const fNum = rawNum / g;
      const fDen = rawDen / g;
      const resultStr = fDen === 1 ? `${fNum}` : `${fNum}/${fDen}`;
      return {
        formulaCode: 'FRAC_MUL',
        result: resultStr,
        numericValue: round4(fNum / fDen),
        stepsEn: [
          `Multiply numerators: ${a} × ${c} = ${rawNum}`,
          `Multiply denominators: ${b} × ${d} = ${rawDen}`,
          `Simplify ${rawNum}/${rawDen} by ${g} → ${resultStr}`,
        ],
        stepsKm: [
          `គុណភាគយក៖ ${a} × ${c} = ${rawNum}`,
          `គុណភាគបែង៖ ${b} × ${d} = ${rawDen}`,
          `សម្រួល ${rawNum}/${rawDen} នឹង ${g} → ${resultStr}`,
        ],
      };
    }

    case 'fraction_div': {
      const a = num(inputs.a, 'a');
      const b = num(inputs.b, 'b');
      const c = num(inputs.c, 'c');
      const d = num(inputs.d, 'd');
      if (b === 0 || d === 0 || c === 0) throw new Error('Denominators and divisor numerator c cannot be zero');
      const rawNum = a * d;
      const rawDen = b * c;
      const g = gcd(rawNum, rawDen);
      const sign = rawDen < 0 ? -1 : 1;
      const fNum = (rawNum / g) * sign;
      const fDen = Math.abs(rawDen / g);
      const resultStr = fDen === 1 ? `${fNum}` : `${fNum}/${fDen}`;
      return {
        formulaCode: 'FRAC_DIV',
        result: resultStr,
        numericValue: round4(fNum / fDen),
        stepsEn: [
          `Keep ${a}/${b}, change ÷ to ×, flip ${c}/${d} to its reciprocal ${d}/${c}`,
          `Multiply: (${a} × ${d}) / (${b} × ${c}) = ${rawNum}/${rawDen}`,
          `Simplify → ${resultStr}`,
        ],
        stepsKm: [
          `រក្សាទុក ${a}/${b} ប្តូរ ÷ ទៅជា × ហើយត្រឡប់ ${c}/${d} ទៅជា ${d}/${c}`,
          `គុណ៖ (${a} × ${d}) / (${b} × ${c}) = ${rawNum}/${rawDen}`,
          `សម្រួល → ${resultStr}`,
        ],
      };
    }

    case 'equivalent_fraction': {
      const a = num(inputs.a, 'a');
      const b = num(inputs.b, 'b');
      const k = num(inputs.k, 'k');
      if (b === 0 || k === 0) throw new Error('Denominator b and multiplier k cannot be zero');
      const na = a * k;
      const nb = b * k;
      return {
        formulaCode: 'FRAC_EQUIV',
        result: `${na}/${nb}`,
        numericValue: round4(na / nb),
        stepsEn: [
          `Multiply both numerator and denominator by k = ${k}`,
          `(${a} × ${k}) / (${b} × ${k}) = ${na}/${nb}`,
        ],
        stepsKm: [
          `គុណទាំងភាគយក និងភាគបែងនឹង k = ${k}`,
          `(${a} × ${k}) / (${b} × ${k}) = ${na}/${nb}`,
        ],
      };
    }

    case 'percentage_basic': {
      const part = num(inputs.part, 'part');
      const whole = num(inputs.whole, 'whole');
      if (whole === 0) throw new Error('Whole cannot be 0');
      const pct = round4((part / whole) * 100);
      return {
        formulaCode: 'PCT_BASIC',
        result: `${pct}%`,
        numericValue: pct,
        unit: '%',
        stepsEn: [
          `Formula: Percentage = (Part / Whole) × 100`,
          `(${part} / ${whole}) × 100 = ${round4(part / whole)} × 100 = ${pct}%`,
        ],
        stepsKm: [
          `រូបមន្ត៖ ភាគរយ = (ផ្នែក / ទាំងអស់) × 100`,
          `(${part} / ${whole}) × 100 = ${pct}%`,
        ],
      };
    }

    case 'percentage_change': {
      const original = num(inputs.original, 'original');
      const newVal = num(inputs.newVal ?? inputs.newValue, 'newVal');
      if (original === 0) throw new Error('Original value cannot be 0');
      const change = round4(((newVal - original) / original) * 100);
      return {
        formulaCode: 'PCT_CHANGE',
        result: `${change}%`,
        numericValue: change,
        unit: '%',
        stepsEn: [
          `Difference = ${newVal} − ${original} = ${round4(newVal - original)}`,
          `Percentage Change = (${round4(newVal - original)} / ${original}) × 100 = ${change}%`,
        ],
        stepsKm: [
          `ផលដក = ${newVal} − ${original} = ${round4(newVal - original)}`,
          `បម្រែបម្រួលភាគរយ = (${round4(newVal - original)} / ${original}) × 100 = ${change}%`,
        ],
      };
    }

    case 'percentage_of_number': {
      const rate = num(inputs.rate, 'rate');
      const number = num(inputs.number, 'number');
      const val = round4((rate / 100) * number);
      return {
        formulaCode: 'PCT_OF_NUM',
        result: val,
        numericValue: val,
        stepsEn: [
          `Convert ${rate}% to decimal: ${rate} / 100 = ${round4(rate / 100)}`,
          `Multiply: ${round4(rate / 100)} × ${number} = ${val}`,
        ],
        stepsKm: [
          `បំប្លែង ${rate}% ទៅជាចំនួនទសភាគ៖ ${rate} / 100 = ${round4(rate / 100)}`,
          `គុណ៖ ${round4(rate / 100)} × ${number} = ${val}`,
        ],
      };
    }

    case 'rectangle_area': {
      const l = num(inputs.length ?? inputs.l, 'length');
      const w = num(inputs.width ?? inputs.w, 'width');
      if (l <= 0 || w <= 0) throw new Error('Length and width must be positive');
      const area = round4(l * w);
      return {
        formulaCode: 'GEO_RECT_AREA',
        result: area,
        numericValue: area,
        unit: 'sq units',
        stepsEn: [`Area = Length × Width`, `A = ${l} × ${w} = ${area} square units`],
        stepsKm: [`ក្រឡាផ្ទៃ = បណ្តោយ × ទទឹង`, `A = ${l} × ${w} = ${area} ឯកតាការ៉េ`],
      };
    }

    case 'rectangle_perimeter': {
      const l = num(inputs.length ?? inputs.l, 'length');
      const w = num(inputs.width ?? inputs.w, 'width');
      if (l <= 0 || w <= 0) throw new Error('Length and width must be positive');
      const p = round4(2 * (l + w));
      return {
        formulaCode: 'GEO_RECT_PERIM',
        result: p,
        numericValue: p,
        unit: 'units',
        stepsEn: [`Perimeter = 2 × (Length + Width)`, `P = 2 × (${l} + ${w}) = 2 × ${round4(l + w)} = ${p}`],
        stepsKm: [`បរិមាត្រ = 2 × (បណ្តោយ + ទទឹង)`, `P = 2 × (${l} + ${w}) = ${p}`],
      };
    }

    case 'square_area': {
      const s = num(inputs.side ?? inputs.s, 'side');
      if (s <= 0) throw new Error('Side must be positive');
      const a = round4(s * s);
      return {
        formulaCode: 'GEO_SQ_AREA',
        result: a,
        numericValue: a,
        unit: 'sq units',
        stepsEn: [`Area = Side²`, `A = ${s}² = ${s} × ${s} = ${a}`],
        stepsKm: [`ក្រឡាផ្ទៃ = ជ្រុង²`, `A = ${s}² = ${a}`],
      };
    }

    case 'square_perimeter': {
      const s = num(inputs.side ?? inputs.s, 'side');
      if (s <= 0) throw new Error('Side must be positive');
      const p = round4(4 * s);
      return {
        formulaCode: 'GEO_SQ_PERIM',
        result: p,
        numericValue: p,
        stepsEn: [`Perimeter = 4 × Side`, `P = 4 × ${s} = ${p}`],
        stepsKm: [`បរិមាត្រ = 4 × ជ្រុង`, `P = 4 × ${s} = ${p}`],
      };
    }

    case 'triangle_area': {
      const b = num(inputs.base ?? inputs.b, 'base');
      const h = num(inputs.height ?? inputs.h, 'height');
      if (b <= 0 || h <= 0) throw new Error('Base and height must be positive');
      const area = round4(0.5 * b * h);
      return {
        formulaCode: 'GEO_TRI_AREA',
        result: area,
        numericValue: area,
        stepsEn: [`Area = ½ × Base × Height`, `A = 0.5 × ${b} × ${h} = ${area}`],
        stepsKm: [`ក្រឡាផ្ទៃត្រីកោណ = ½ × បាត × កម្ពស់`, `A = 0.5 × ${b} × ${h} = ${area}`],
      };
    }

    case 'circle_area': {
      const r = num(inputs.radius ?? inputs.r, 'radius');
      if (r <= 0) throw new Error('Radius r must be positive');
      const area = round4(Math.PI * r * r);
      return {
        formulaCode: 'GEO_CIRC_AREA',
        result: area,
        numericValue: area,
        stepsEn: [
          `Area = π × r² (using π ≈ 3.14159)`,
          `A = π × ${r}² = ${round4(r * r)}π ≈ ${area}`,
        ],
        stepsKm: [
          `ក្រឡាផ្ទៃរង្វង់ = π × r² (π ≈ 3.14159)`,
          `A = π × ${r}² = ${round4(r * r)}π ≈ ${area}`,
        ],
      };
    }

    case 'circle_circumference': {
      const r = num(inputs.radius ?? inputs.r, 'radius');
      if (r <= 0) throw new Error('Radius r must be positive');
      const c = round4(2 * Math.PI * r);
      return {
        formulaCode: 'GEO_CIRC_CIRCUM',
        result: c,
        numericValue: c,
        stepsEn: [`Circumference = 2 × π × r`, `C = 2 × π × ${r} = ${round4(2 * r)}π ≈ ${c}`],
        stepsKm: [`បរិមាត្ររង្វង់ = 2 × π × r`, `C = 2 × π × ${r} = ${round4(2 * r)}π ≈ ${c}`],
      };
    }

    case 'cuboid_volume': {
      const l = num(inputs.length ?? inputs.l, 'length');
      const w = num(inputs.width ?? inputs.w, 'width');
      const h = num(inputs.height ?? inputs.h, 'height');
      if (l <= 0 || w <= 0 || h <= 0) throw new Error('Dimensions must be positive');
      const v = round4(l * w * h);
      return {
        formulaCode: 'GEO_CUBOID_VOL',
        result: v,
        numericValue: v,
        stepsEn: [`Volume = Length × Width × Height`, `V = ${l} × ${w} × ${h} = ${v} cubic units`],
        stepsKm: [`មាឌប្រអប់កែង = បណ្តោយ × ទទឹង × កម្ពស់`, `V = ${l} × ${w} × ${h} = ${v} ឯកតាគូប`],
      };
    }

    case 'cube_volume': {
      const s = num(inputs.side ?? inputs.s, 'side');
      if (s <= 0) throw new Error('Side must be positive');
      const v = round4(s * s * s);
      return {
        formulaCode: 'GEO_CUBE_VOL',
        result: v,
        numericValue: v,
        stepsEn: [`Volume = Side³`, `V = ${s}³ = ${s} × ${s} × ${s} = ${v}`],
        stepsKm: [`មាឌគូប = ជ្រុង³`, `V = ${s}³ = ${v}`],
      };
    }

    case 'statistics_summary':
    case 'stats_mean':
    case 'stats_median':
    case 'stats_mode':
    case 'stats_range': {
      const raw = Array.isArray(inputs.values)
        ? inputs.values.map((x) => Number(x))
        : String(inputs.values ?? '')
            .split(/[,;\s]+/)
            .filter(Boolean)
            .map(Number);
      if (raw.length === 0 || raw.some((x) => !Number.isFinite(x))) {
        throw new Error('Provide a comma-separated list of valid numbers');
      }
      const sorted = [...raw].sort((a, b) => a - b);
      const sum = round4(raw.reduce((acc, v) => acc + v, 0));
      const mean = round4(sum / raw.length);
      const mid = Math.floor(sorted.length / 2);
      const median =
        sorted.length % 2 === 1 ? sorted[mid] : round4((sorted[mid - 1] + sorted[mid]) / 2);
      const freq = new Map<number, number>();
      let maxFreq = 0;
      for (const v of raw) {
        const c = (freq.get(v) || 0) + 1;
        freq.set(v, c);
        if (c > maxFreq) maxFreq = c;
      }
      const modes = maxFreq > 1 ? [...freq.entries()].filter(([, c]) => c === maxFreq).map(([v]) => v) : [];
      const range = round4(sorted[sorted.length - 1] - sorted[0]);

      if (calculatorKey === 'stats_median') {
        return {
          formulaCode: 'STAT_MEDIAN',
          result: median,
          numericValue: median,
          stepsEn: [`Sort values: [${sorted.join(', ')}]`, `Middle value (Median) = ${median}`],
          stepsKm: [`រៀបលំដាប់ពីតូចទៅធំ៖ [${sorted.join(', ')}]`, `តម្លៃកណ្តាល (មេដ្យាន) = ${median}`],
        };
      }
      if (calculatorKey === 'stats_mode') {
        return {
          formulaCode: 'STAT_MODE',
          result: modes.length ? modes.join(', ') : 'No mode',
          stepsEn: [
            `Count frequencies of [${raw.join(', ')}]`,
            modes.length ? `Most frequent value(s) (${maxFreq}×): ${modes.join(', ')}` : 'All values appear once (no mode)',
          ],
          stepsKm: [
            `រាប់ប្រេកង់នៃ [${raw.join(', ')}]`,
            modes.length ? `តម្លៃញឹកញាប់ជាងគេ (${maxFreq}ដង)៖ ${modes.join(', ')}` : 'គ្រប់តម្លៃកើតឡើងតែម្តង (គ្មានម៉ូដ)',
          ],
        };
      }
      if (calculatorKey === 'stats_range') {
        return {
          formulaCode: 'STAT_RANGE',
          result: range,
          numericValue: range,
          stepsEn: [`Maximum = ${sorted[sorted.length - 1]}, Minimum = ${sorted[0]}`, `Range = ${sorted[sorted.length - 1]} − ${sorted[0]} = ${range}`],
          stepsKm: [`តម្លៃអតិបរមា = ${sorted[sorted.length - 1]}, អប្បបរមា = ${sorted[0]}`, `គម្លាត = ${range}`],
        };
      }
      return {
        formulaCode: 'STAT_MEAN',
        result: mean,
        numericValue: mean,
        stepsEn: [
          `Sum = ${sum}, Count = ${raw.length}`,
          `Mean = ${sum} ÷ ${raw.length} = ${mean}`,
          `Sorted: [${sorted.join(', ')}] → Median = ${median}, Mode = ${modes.length ? modes.join(', ') : 'None'}, Range = ${range}`,
        ],
        stepsKm: [
          `ផលបូក = ${sum}, ចំនួនធាតុ = ${raw.length}`,
          `មធ្យមភាគ = ${sum} ÷ ${raw.length} = ${mean}`,
          `រៀបលំដាប់៖ [${sorted.join(', ')}] → មេដ្យាន = ${median}, ម៉ូដ = ${modes.length ? modes.join(', ') : 'គ្មាន'}, គម្លាត = ${range}`,
        ],
      };
    }

    case 'linear_equation': {
      const a = num(inputs.a, 'a');
      const b = num(inputs.b, 'b');
      const c = num(inputs.c, 'c');
      if (a === 0) throw new Error('Coefficient a cannot be 0 in linear equation ax + b = c');
      const rhs = round4(c - b);
      const x = round4(rhs / a);
      return {
        formulaCode: 'ALG_LINEAR_EQ',
        result: `x = ${x}`,
        numericValue: x,
        stepsEn: [
          `Equation: ${a}x + (${b}) = ${c}`,
          `Subtract ${b} from both sides: ${a}x = ${c} − (${b}) = ${rhs}`,
          `Divide by ${a}: x = ${rhs} ÷ ${a} = ${x}`,
        ],
        stepsKm: [
          `សមីការ៖ ${a}x + (${b}) = ${c}`,
          `ដក ${b} ពីអង្គទាំងសងខាង៖ ${a}x = ${rhs}`,
          `ចែកនឹង ${a}៖ x = ${x}`,
        ],
      };
    }

    case 'algebra_distributive': {
      const a = num(inputs.a, 'a');
      const b = num(inputs.b, 'b');
      const c = num(inputs.c, 'c');
      const x = inputs.x !== undefined && inputs.x !== '' ? num(inputs.x, 'x') : null;
      const ab = round4(a * b);
      const ac = round4(a * c);
      const expanded = `${ab}x ${ac >= 0 ? '+' : '−'} ${Math.abs(ac)}`;
      const evaluated = x !== null ? round4(a * (b * x + c)) : undefined;
      return {
        formulaCode: 'ALG_DISTRIBUTIVE',
        result: evaluated !== undefined ? `${expanded} (at x=${x}: ${evaluated})` : expanded,
        numericValue: evaluated,
        stepsEn: [
          `Distribute a = ${a}: a(bx + c) = a·bx + a·c`,
          `= (${a}·${b})x + (${a}·${c}) = ${expanded}`,
          ...(evaluated !== undefined ? [`Substitute x = ${x}: ${ab}(${x}) + ${ac} = ${evaluated}`] : []),
        ],
        stepsKm: [
          `ពន្លាតតាមលក្ខណៈបំបែក៖ ${a}(${b}x + ${c}) = (${a}×${b})x + (${a}×${c})`,
          `= ${expanded}`,
          ...(evaluated !== undefined ? [`ជំនួស x = ${x} → តម្លៃ = ${evaluated}`] : []),
        ],
      };
    }

    case 'algebra_substitution': {
      const a = num(inputs.a, 'a');
      const b = num(inputs.b, 'b');
      const x = num(inputs.x, 'x');
      const val = round4(a * x + b);
      return {
        formulaCode: 'ALG_SUBSTITUTION',
        result: val,
        numericValue: val,
        stepsEn: [`Expression: ${a}x + (${b})`, `Substitute x = ${x}: ${a}(${x}) + (${b}) = ${round4(a * x)} + (${b}) = ${val}`],
        stepsKm: [`កន្សោម៖ ${a}x + (${b})`, `ជំនួស x = ${x}៖ ${a}(${x}) + (${b}) = ${val}`],
      };
    }

    case 'algebra_inequality': {
      const a = num(inputs.a, 'a');
      const b = num(inputs.b, 'b');
      const c = num(inputs.c, 'c');
      if (a === 0) throw new Error('Coefficient a cannot be 0');
      const rhs = round4(c - b);
      const bound = round4(rhs / a);
      const symbol = a > 0 ? '>' : '<';
      return {
        formulaCode: 'ALG_INEQUALITY',
        result: `x ${symbol} ${bound}`,
        numericValue: bound,
        stepsEn: [
          `Inequality: ${a}x + (${b}) > ${c}`,
          `Subtract ${b}: ${a}x > ${rhs}`,
          a > 0
            ? `Divide by positive ${a} (keep sign): x > ${bound}`
            : `Divide by negative ${a} (flip sign!): x < ${bound}`,
        ],
        stepsKm: [
          `វិសមីការ៖ ${a}x + (${b}) > ${c}`,
          `ដក ${b}៖ ${a}x > ${rhs}`,
          a > 0 ? `ចែកនឹងចំនួនវិជ្ជមាន ${a}៖ x > ${bound}` : `ចែកនឹងចំនួនអវិជ្ជមាន ${a} (ប្តូរទិសសញ្ញា)៖ x < ${bound}`,
        ],
      };
    }

    case 'fin_profit': {
      const sp = num(inputs.sellingPrice ?? inputs.sp, 'sellingPrice');
      const cp = num(inputs.costPrice ?? inputs.cp, 'costPrice');
      const profit = round4(sp - cp);
      const pct = cp > 0 ? round4((profit / cp) * 100) : 0;
      return {
        formulaCode: 'FIN_PROFIT',
        result: `${profit} (${pct}%)`,
        numericValue: profit,
        stepsEn: [
          `Profit = Selling Price − Cost Price = ${sp} − ${cp} = ${profit}`,
          cp > 0 ? `Profit % = (${profit} / ${cp}) × 100 = ${pct}%` : 'Cost price is 0',
        ],
        stepsKm: [
          `ប្រាក់ចំណេញ = ថ្លៃលក់ − ថ្លៃដើម = ${sp} − ${cp} = ${profit}`,
          cp > 0 ? `ភាគរយចំណេញ = (${profit} / ${cp}) × 100 = ${pct}%` : 'ថ្លៃដើមស្មើ 0',
        ],
      };
    }

    case 'fin_loss': {
      const cp = num(inputs.costPrice ?? inputs.cp, 'costPrice');
      const sp = num(inputs.sellingPrice ?? inputs.sp, 'sellingPrice');
      const loss = round4(cp - sp);
      const pct = cp > 0 ? round4((loss / cp) * 100) : 0;
      return {
        formulaCode: 'FIN_LOSS',
        result: `${loss} (${pct}%)`,
        numericValue: loss,
        stepsEn: [
          `Loss = Cost Price − Selling Price = ${cp} − ${sp} = ${loss}`,
          cp > 0 ? `Loss % = (${loss} / ${cp}) × 100 = ${pct}%` : 'Cost price is 0',
        ],
        stepsKm: [
          `ការខាត = ថ្លៃដើម − ថ្លៃលក់ = ${cp} − ${sp} = ${loss}`,
          cp > 0 ? `ភាគរយខាត = (${loss} / ${cp}) × 100 = ${pct}%` : 'ថ្លៃដើមស្មើ 0',
        ],
      };
    }

    case 'fin_discount': {
      const mp = num(inputs.markedPrice ?? inputs.price, 'markedPrice');
      const rate = num(inputs.discountRate ?? inputs.rate, 'discountRate');
      if (mp < 0 || rate < 0 || rate > 100) throw new Error('Marked price must be ≥ 0 and discount rate 0–100%');
      const disc = round4((mp * rate) / 100);
      const finalPrice = round4(mp - disc);
      return {
        formulaCode: 'FIN_DISCOUNT',
        result: finalPrice,
        numericValue: finalPrice,
        stepsEn: [
          `Discount = (${mp} × ${rate}) / 100 = ${disc}`,
          `Sale Price = ${mp} − ${disc} = ${finalPrice}`,
        ],
        stepsKm: [
          `ប្រាក់បញ្ចុះតម្លៃ = (${mp} × ${rate}) / 100 = ${disc}`,
          `តម្លៃលក់ចុងក្រោយ = ${mp} − ${disc} = ${finalPrice}`,
        ],
      };
    }

    case 'fin_simple_interest': {
      const p = num(inputs.principal ?? inputs.p, 'principal');
      const r = num(inputs.rate ?? inputs.r, 'rate');
      const t = num(inputs.time ?? inputs.t, 'time');
      if (p < 0 || r < 0 || t < 0) throw new Error('P, R, and T must be non-negative');
      const interest = round4((p * r * t) / 100);
      const total = round4(p + interest);
      return {
        formulaCode: 'FIN_SIMPLE_INTEREST',
        result: `Interest = ${interest}, Total = ${total}`,
        numericValue: interest,
        stepsEn: [
          `Simple Interest = (P × R × T) / 100 = (${p} × ${r} × ${t}) / 100 = ${interest}`,
          `Total Amount = Principal + Interest = ${p} + ${interest} = ${total}`,
        ],
        stepsKm: [
          `ការប្រាក់ធម្មតា = (P × R × T) / 100 = (${p} × ${r} × ${t}) / 100 = ${interest}`,
          `ប្រាក់សរុប = ប្រាក់ដើម + ការប្រាក់ = ${p} + ${interest} = ${total}`,
        ],
      };
    }

    default:
      throw new Error(`Unsupported formula calculator key: ${calculatorKey}`);
  }
}
