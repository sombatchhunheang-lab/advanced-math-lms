import bcrypt from 'bcryptjs';
import { DbClient } from '../client.js';

export interface SeedContext {
  roles: Record<'admin' | 'teacher' | 'student', string>;
  users: Record<string, string>;
  grades: Record<number, string>;
  curricula: Record<'cambodian' | 'international' | 'shared', string>;
  subjects: Record<string, string>;
  classes: Record<number, string>;
}

export async function seedUsersAndFoundation(db: DbClient): Promise<SeedContext> {
  const rolesData = [
    { name: 'admin', description: 'School and platform administrator' },
    { name: 'teacher', description: 'Mathematics teacher and curriculum reviewer' },
    { name: 'student', description: 'Grade 4-7 mathematics student' },
  ] as const;

  const roles = {} as Record<'admin' | 'teacher' | 'student', string>;
  for (const r of rolesData) {
    const res = await db.query<{ id: string }>(
      `INSERT INTO roles (name, description) VALUES ($1, $2)
       ON CONFLICT (name) DO UPDATE SET description = EXCLUDED.description
       RETURNING id`,
      [r.name, r.description]
    );
    roles[r.name] = res.rows[0].id;
  }

  const demoUsers = [
    {
      key: 'admin',
      email: 'admin@mathschool.edu.kh',
      pass: 'Admin123!',
      role: 'admin' as const,
      fullName: 'Dr. Visal Keo',
      fullNameKm: 'បណ្ឌិត កែវ វិសាល',
      gradeLevel: null,
      lang: 'en',
    },
    {
      key: 'teacher1',
      email: 'teacher.sokha@mathschool.edu.kh',
      pass: 'Teacher123!',
      role: 'teacher' as const,
      fullName: 'Sokha Meas',
      fullNameKm: 'មាស សុខា',
      gradeLevel: null,
      lang: 'km',
    },
    {
      key: 'teacher2',
      email: 'teacher.dara@mathschool.edu.kh',
      pass: 'Teacher123!',
      role: 'teacher' as const,
      fullName: 'Dara Chan',
      fullNameKm: 'ចាន់ តារា',
      gradeLevel: null,
      lang: 'en',
    },
    {
      key: 'student4',
      email: 'student.g4@mathschool.edu.kh',
      pass: 'Student123!',
      role: 'student' as const,
      fullName: 'Bopha Prak',
      fullNameKm: 'ប្រាក់ បុប្ផា',
      gradeLevel: 4,
      lang: 'km',
    },
    {
      key: 'student5',
      email: 'student.g5@mathschool.edu.kh',
      pass: 'Student123!',
      role: 'student' as const,
      fullName: 'Rithy Seng',
      fullNameKm: 'សេង រិទ្ធី',
      gradeLevel: 5,
      lang: 'en',
    },
    {
      key: 'student6',
      email: 'student.g6@mathschool.edu.kh',
      pass: 'Student123!',
      role: 'student' as const,
      fullName: 'Sreyneang Lim',
      fullNameKm: 'លឹម ស្រីនាង',
      gradeLevel: 6,
      lang: 'km',
    },
    {
      key: 'student7',
      email: 'student.g7@mathschool.edu.kh',
      pass: 'Student123!',
      role: 'student' as const,
      fullName: 'Kosal Nhem',
      fullNameKm: 'ញ៉ែម កុសល',
      gradeLevel: 7,
      lang: 'en',
    },
  ];

  const users: Record<string, string> = {};
  for (const u of demoUsers) {
    const hash = await bcrypt.hash(u.pass, 10);
    const res = await db.query<{ id: string }>(
      `INSERT INTO users (role_id, email, password_hash, full_name, full_name_km, grade_level, preferred_language)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (email) DO UPDATE SET full_name = EXCLUDED.full_name, full_name_km = EXCLUDED.full_name_km
       RETURNING id`,
      [roles[u.role], u.email, hash, u.fullName, u.fullNameKm, u.gradeLevel, u.lang]
    );
    users[u.key] = res.rows[0].id;
  }

  const gradeList = [
    {
      level: 4,
      nameEn: 'Grade 4',
      nameKm: 'ថ្នាក់ទី៤',
      ageRange: '9–10 years',
      descEn: 'Foundational whole numbers, basic fractions, decimals, perimeter, area, and introductory data.',
      descKm: 'ចំនួនគត់ធំៗ ប្រភាគមូលដ្ឋាន ចំនួនទសភាគ បរិមាត្រ ក្រឡាផ្ទៃ និងស្ថិតិដំបូង។',
    },
    {
      level: 5,
      nameEn: 'Grade 5',
      nameKm: 'ថ្នាក់ទី៥',
      ageRange: '10–11 years',
      descEn: 'Fraction & decimal operations, percentages, ratios, angles, triangle/circle foundations, and volume.',
      descKm: 'ប្រមាណវិធីប្រភាគ និងទសភាគ ភាគរយ សមាមាត្រ មុំ ត្រីកោណ រង្វង់ និងមាឌ។',
    },
    {
      level: 6,
      nameEn: 'Grade 6',
      nameKm: 'ថ្នាក់ទី៦',
      ageRange: '11–12 years',
      descEn: 'Integers, proportions, algebraic expressions, linear equations, circle geometry, statistics, and financial math.',
      descKm: 'ចំនួនគត់រ៉ឺឡាទីប សមាមាត្រ កន្សោមពិជគណិត សមីការដឺក្រេទី១ រង្វង់ ស្ថិតិ និងគណិតវិទ្យាហិរញ្ញវត្ថុ។',
    },
    {
      level: 7,
      nameEn: 'Grade 7',
      nameKm: 'ថ្នាក់ទី៧',
      ageRange: '12–13 years',
      descEn: 'Lower-secondary algebra, multi-step equations & inequalities, geometric proofs, probability, and financial modeling.',
      descKm: 'ពិជគណិតអនុវិទ្យាល័យ សមីការ និងវិសមីការ ធរណីមាត្របញ្ជាក់ ប្រូបាប៊ីលីតេ និងគណិតវិទ្យាហិរញ្ញវត្ថុ។',
    },
  ];

  const grades: Record<number, string> = {};
  for (const g of gradeList) {
    const res = await db.query<{ id: string }>(
      `INSERT INTO grades (level, name_en, name_km, age_range, description_en, description_km)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (level) DO UPDATE SET name_en = EXCLUDED.name_en, name_km = EXCLUDED.name_km
       RETURNING id`,
      [g.level, g.nameEn, g.nameKm, g.ageRange, g.descEn, g.descKm]
    );
    grades[g.level] = res.rows[0].id;
  }

  const curriculaList = [
    {
      code: 'cambodian' as const,
      nameEn: 'Cambodian National Curriculum Alignment',
      nameKm: 'កម្មវិធីសិក្សាជាតិកម្ពុជា (ការផ្គូផ្គងសាលា)',
      descEn: 'Structured to support Cambodian primary (Grade 4–6) and lower-secondary (Grade 7) mathematics progression.',
      descKm: 'រៀបចំដើម្បីគាំទ្រការសិក្សាគណិតវិទ្យាបឋមសិក្សា (ថ្នាក់ទី៤–៦) និងមធ្យមសិក្សាបឋមភូមិ (ថ្នាក់ទី៧)។',
    },
    {
      code: 'international' as const,
      nameEn: 'International Mathematics Curriculum',
      nameKm: 'កម្មវិធីសិក្សាគណិតវិទ្យាអន្តរជាតិ',
      descEn: 'Aligned with international conceptual problem-solving, algebraic reasoning, and data literacy standards.',
      descKm: 'ផ្អែកលើស្តង់ដារអន្តរជាតិផ្នែកដោះស្រាយបញ្ហា ពិជគណិត និងការវិភាគទិន្នន័យ។',
    },
    {
      code: 'shared' as const,
      nameEn: 'Shared Core Topics',
      nameKm: 'ប្រធានបទស្នូលរួម',
      descEn: 'Core mathematical foundations shared across both Cambodian National and International pathways.',
      descKm: 'មូលដ្ឋានគណិតវិទ្យាស្នូលដែលមានរួមគ្នាទាំងក្នុងកម្មវិធីជាតិ និងអន្តរជាតិ។',
    },
  ];

  const curricula = {} as Record<'cambodian' | 'international' | 'shared', string>;
  for (const cu of curriculaList) {
    const res = await db.query<{ id: string }>(
      `INSERT INTO curricula (code, name_en, name_km, description_en, description_km)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (code) DO UPDATE SET name_en = EXCLUDED.name_en, name_km = EXCLUDED.name_km
       RETURNING id`,
      [cu.code, cu.nameEn, cu.nameKm, cu.descEn, cu.descKm]
    );
    curricula[cu.code] = res.rows[0].id;
  }

  const subjectsList = [
    { code: 'NUMBER_ARITHMETIC', nameEn: 'Numbers & Arithmetic', nameKm: 'ចំនួន និងនព្វន្ត' },
    { code: 'FRACTIONS_DECIMALS_PCT', nameEn: 'Fractions, Decimals & Percentages', nameKm: 'ប្រភាគ ទសភាគ និងភាគរយ' },
    { code: 'ALGEBRA_EQUATIONS', nameEn: 'Algebra & Equations', nameKm: 'ពិជគណិត និងសមីការ' },
    { code: 'GEOMETRY_MEASUREMENT', nameEn: 'Geometry & Measurement', nameKm: 'ធរណីមាត្រ និងរង្វាស់រង្វាល់' },
    { code: 'STATISTICS_PROBABILITY', nameEn: 'Statistics & Probability', nameKm: 'ស្ថិតិ និងប្រូបាប៊ីលីតេ' },
    { code: 'FINANCIAL_PROBLEM_SOLVING', nameEn: 'Financial Math & Problem Solving', nameKm: 'គណិតវិទ្យាហិរញ្ញវត្ថុ និងដោះស្រាយបញ្ហា' },
  ];

  const subjects: Record<string, string> = {};
  for (const s of subjectsList) {
    const res = await db.query<{ id: string }>(
      `INSERT INTO subjects (code, name_en, name_km) VALUES ($1, $2, $3)
       ON CONFLICT (code) DO UPDATE SET name_en = EXCLUDED.name_en, name_km = EXCLUDED.name_km
       RETURNING id`,
      [s.code, s.nameEn, s.nameKm]
    );
    subjects[s.code] = res.rows[0].id;
  }

  // Create 4 classes and enroll students
  const classes: Record<number, string> = {};
  const existingClasses = await db.query<{ id: string; grade_level: number }>(
    `SELECT c.id, g.level AS grade_level FROM classes c JOIN grades g ON g.id = c.grade_id`
  );
  if (existingClasses.rows.length === 0) {
    const classDefs = [
      { level: 4, teacher: users.teacher1, name: 'Grade 4A – Morning', nameKm: 'ថ្នាក់ទី៤ក – ពេលព្រឹក', student: users.student4 },
      { level: 5, teacher: users.teacher1, name: 'Grade 5A – Morning', nameKm: 'ថ្នាក់ទី៥ក – ពេលព្រឹក', student: users.student5 },
      { level: 6, teacher: users.teacher2, name: 'Grade 6A – Afternoon', nameKm: 'ថ្នាក់ទី៦ក – ពេលរសៀល', student: users.student6 },
      { level: 7, teacher: users.teacher2, name: 'Grade 7A – STEM Honors', nameKm: 'ថ្នាក់ទី៧ក – ថ្នាក់ពិសេស', student: users.student7 },
    ];
    for (const c of classDefs) {
      const ins = await db.query<{ id: string }>(
        `INSERT INTO classes (teacher_id, grade_id, name, name_km, academic_year, section)
         VALUES ($1, $2, $3, $4, '2026-2027', 'A') RETURNING id`,
        [c.teacher, grades[c.level], c.name, c.nameKm]
      );
      classes[c.level] = ins.rows[0].id;
      await db.query(
        `INSERT INTO class_students (class_id, student_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
        [ins.rows[0].id, c.student]
      );
    }
  } else {
    for (const c of existingClasses.rows) {
      classes[c.grade_level] = c.id;
    }
  }

  // Ensure school_settings exists
  const settingsCheck = await db.query('SELECT id FROM school_settings LIMIT 1');
  if (settingsCheck.rows.length === 0) {
    await db.query(
      `INSERT INTO school_settings (school_name_en, school_name_km, academic_year, default_curriculum, default_language, updated_by)
       VALUES ('Cambodia STEM Mathematics Academy', 'សាលាគណិតវិទ្យាកម្រិតខ្ពស់កម្ពុជា', '2026-2027', 'shared', 'en', $1)`,
      [users.admin]
    );
  }

  return { roles, users, grades, curricula, subjects, classes };
}
