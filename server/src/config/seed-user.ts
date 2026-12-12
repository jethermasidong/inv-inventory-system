import crypto from 'node:crypto';
import { query } from '../config/db.js';

const salt = crypto.randomBytes(16).toString('hex');
const hash = crypto.scryptSync('Admin@2026', salt, 64).toString('hex');
const passwordHash = `${salt}:${hash}`;

await query(
  'INSERT INTO users (email, password_hash) VALUES ($1, $2) ON CONFLICT (email) DO NOTHING',
  ['admin@email', passwordHash]
);

console.log('Seeded admin@inventory.local');
process.exit(0);