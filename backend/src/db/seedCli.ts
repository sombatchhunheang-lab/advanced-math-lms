import { getDb } from './client.js';
import { runMigrations } from './migrate.js';
import { seedDatabase } from './seed.js';

const db = getDb();
runMigrations(db)
  .then(() => seedDatabase(db))
  .then(async () => {
    const counts = await db.query<{
      users: number;
      chapters: number;
      lessons: number;
      formulas: number;
      questions: number;
      exams: number;
    }>(`
      SELECT
        (SELECT COUNT(*)::int FROM users) AS users,
        (SELECT COUNT(*)::int FROM chapters) AS chapters,
        (SELECT COUNT(*)::int FROM lessons) AS lessons,
        (SELECT COUNT(*)::int FROM formulas) AS formulas,
        (SELECT COUNT(*)::int FROM questions) AS questions,
        (SELECT COUNT(*)::int FROM exams) AS exams
    `);
    console.log('Seed complete:', counts.rows[0]);
    await db.close();
  })
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
