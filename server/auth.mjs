// 密码与登录态：scrypt 加盐哈希 + 随机 token（存 sessions 表，服务端可随时吊销）
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { newId, nowIso } from './db.mjs';

const KEY_LEN = 64;

export function hashPassword(password, salt = randomBytes(16).toString('hex')) {
  const hash = scryptSync(password, salt, KEY_LEN).toString('hex');
  return { hash, salt };
}

export function verifyPassword(password, salt, expectedHash) {
  const actual = scryptSync(password, salt, KEY_LEN);
  const expected = Buffer.from(expectedHash, 'hex');
  if (actual.length !== expected.length) return false;
  return timingSafeEqual(actual, expected);
}

export function issueToken(db, userId) {
  const token = randomBytes(24).toString('hex');
  db.prepare('INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)').run(
    token,
    userId,
    nowIso(),
  );
  return token;
}

export function userByToken(db, token) {
  if (!token) return undefined;
  return db
    .prepare(
      `SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?`,
    )
    .get(token);
}

export function revokeToken(db, token) {
  db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
}

export function ageInYears(birthDate, today = new Date()) {
  const born = new Date(`${birthDate}T00:00:00`);
  if (Number.isNaN(born.getTime())) return -1;
  let age = today.getFullYear() - born.getFullYear();
  const m = today.getMonth() - born.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < born.getDate())) age -= 1;
  return age;
}

export { newId };
