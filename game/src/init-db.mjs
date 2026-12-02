import { openDatabase } from './db.mjs';
const db = openDatabase();
console.log('ASHEN_STAGE04_DB_READY: schema 4');
db.close();
