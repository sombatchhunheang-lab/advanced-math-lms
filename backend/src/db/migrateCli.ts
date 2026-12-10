import { getDb } from './client.js';
import { runMigrations } from './migrate.js';

const db = getDb();
runMigrations(db)
  .then((files) => {
    console.log(files.length ? `Applied migrations: ${files.join(', ')}` : 'Database already up to date.');
    return db.close();
  })
  .catch((err) => {
    console.error('Migration failed:', err);
    process.exit(1);
  });
