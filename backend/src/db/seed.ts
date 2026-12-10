import { DbClient, getDb } from './client.js';
import { seedCurriculumAndLessons } from './seeds/curriculumAndLessons.js';
import { seedFormulas } from './seeds/formulaData.js';
import { seedQuestionsExamsAndActivity } from './seeds/questionData.js';
import { seedUsersAndFoundation } from './seeds/usersAndClasses.js';

export async function seedDatabase(db: DbClient = getDb()): Promise<void> {
  const ctx = await seedUsersAndFoundation(db);
  await seedFormulas(db);
  const { chaptersByGradeTopic, lessonsBySlug } = await seedCurriculumAndLessons(db, ctx);
  await seedQuestionsExamsAndActivity(db, ctx, chaptersByGradeTopic, lessonsBySlug);
}

