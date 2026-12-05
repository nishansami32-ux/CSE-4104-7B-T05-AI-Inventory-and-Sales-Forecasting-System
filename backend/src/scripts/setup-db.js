import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from '../db.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const dbDir = path.resolve(here, '../../../database');
const withSeed = process.argv.includes('--seed');

try {
  const schema = await fs.readFile(path.join(dbDir, 'schema.sql'), 'utf8');
  await pool.query(schema);
  console.log('âœ“ Schema applied');

  if (withSeed) {
    const seed = await fs.readFile(path.join(dbDir, 'seed.sql'), 'utf8');
    await pool.query(seed);
    console.log('âœ“ Demo data seeded');
    console.log('  admin@veltory.app / Admin@123');
    console.log('  staff@veltory.app / Staff@123');
  }
} catch (err) {
  console.error('âœ— Database setup failed:', err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}

