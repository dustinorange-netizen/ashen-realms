import { openDatabase } from './db.mjs';
const db = openDatabase();
console.log('ASHEN_STAGE03_DB_READY: schema 3');
db.close();
