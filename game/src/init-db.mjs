import { openDatabase } from './db.mjs';
const db = openDatabase();
console.log('ASHEN_STAGE01_DB_READY: schema 1');
db.close();
