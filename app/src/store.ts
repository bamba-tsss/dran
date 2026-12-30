import * as SecureStore from 'expo-secure-store';
import { openDatabaseSync } from 'expo-sqlite';

const KEY = 'claude-key';
export const loadKey = () => SecureStore.getItemAsync(KEY);
export const saveKey = (key: string) => SecureStore.setItemAsync(KEY, key);
export const deleteKey = () => SecureStore.deleteItemAsync(KEY);

const db = openDatabaseSync('deutsch.db');
db.execSync('PRAGMA journal_mode = WAL; CREATE TABLE IF NOT EXISTS items (key TEXT PRIMARY KEY NOT NULL, json TEXT NOT NULL); CREATE TABLE IF NOT EXISTS reviews (id INTEGER PRIMARY KEY, json TEXT NOT NULL);');

export const loadItems = () => db.getAllSync<{ key: string; json: string }>('SELECT key, json FROM items');
export const putItem = (key: string, value: unknown) => void db.runSync('INSERT OR REPLACE INTO items (key, json) VALUES (?, ?)', key, JSON.stringify(value));
export const dropItem = (key: string) => void db.runSync('DELETE FROM items WHERE key = ?', key);
export const addReview = (value: unknown) => void db.runSync('INSERT INTO reviews (json) VALUES (?)', JSON.stringify(value));
export const loadReviews = () => db.getAllSync<{ json: string }>('SELECT json FROM reviews ORDER BY id').map((r) => JSON.parse(r.json) as unknown);
/** Puts a backup in place of everything, or changes nothing if a step fails. */
export const replaceAll = (items: { key: string; json: string }[], reviews: unknown[]) => db.withTransactionSync(() => {
  db.execSync('DELETE FROM items; DELETE FROM reviews;');
  for (const i of items) db.runSync('INSERT INTO items (key, json) VALUES (?, ?)', i.key, i.json);
  for (const r of reviews) addReview(r);
});
