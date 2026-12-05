import { openDatabase } from './db.mjs';
const db = openDatabase();
console.log('ASHEN_STAGE080_DEV_DB_READY: schema 7');
db.close();
