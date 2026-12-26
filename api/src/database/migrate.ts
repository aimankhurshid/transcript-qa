import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import pg from 'pg';

// Runs each file in migrations/ once, in name order.
const dir = join(process.cwd(), 'migrations');
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  await client.query(
    'CREATE TABLE IF NOT EXISTS migrations (name TEXT PRIMARY KEY, run_at TIMESTAMPTZ DEFAULT now())',
  );
  const done = await client.query<{ name: string }>('SELECT name FROM migrations');
  const applied = new Set(done.rows.map((r) => r.name));

  for (const name of (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort()) {
    if (applied.has(name)) continue;
    await client.query('BEGIN');
    await client.query(await readFile(join(dir, name), 'utf8'));
    await client.query('INSERT INTO migrations (name) VALUES ($1)', [name]);
    await client.query('COMMIT');
    console.log(`applied ${name}`);
  }
  console.log('migrations up to date');
} finally {
  await client.end();
}
