import { openDatabase } from './db.mjs';
const db = openDatabase();
console.log('ASHEN_STAGE02_DB_READY: schema 2');
db.close();
