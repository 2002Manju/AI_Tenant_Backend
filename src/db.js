import pg from 'pg';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../.env.local') });

const { Pool } = pg;
const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.warn('⚠️ DATABASE_URL is not set in backend/.env.local');
}

export const pool = new Pool({
  connectionString,
  ssl: connectionString?.includes('supabase') || connectionString?.includes('pooler')
    ? { rejectUnauthorized: false }
    : false,
});

export async function query(text, params) {
  const start = Date.now();
  const res = await pool.query(text, params);
  const duration = Date.now() - start;
  console.log('⚡ DB Query:', { text: text.trim().split('\n')[0], duration: `${duration}ms`, rows: res.rowCount });
  return res;
}
