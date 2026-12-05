import { openDatabase } from './db.mjs';
const db = openDatabase();
console.log('ASHEN_DEV_DB_READY: schema 19');
db.close();
