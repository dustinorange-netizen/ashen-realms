import { randomBytes, randomUUID, createHash, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
const derive = promisify(scrypt);
const digest = token => createHash('sha256').update(token).digest('hex');
const ttl = 8 * 60 * 60 * 1000;
const cookieName = 'ashen_session';
const cookie = (token, age) => `${cookieName}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}`;
const dummySalt = randomBytes(16).toString('hex');
const dummyHash = randomBytes(64);
const hashPassword = (password,salt) => derive(password,Buffer.from(salt,'hex'),64,{N:32768,r:8,p:3,maxmem:64*1024*1024});
function readToken(request) {
  const matches = (request.headers.get('cookie') ?? '').split(';').map(x=>x.trim()).filter(x=>x.startsWith(`${cookieName}=`));
  if(matches.length !== 1) return null;
  const token=matches[0].slice(cookieName.length+1);
  return /^[a-f0-9]{64}$/.test(token) ? token : null;
}
export function authenticatedAccount(db,request,clock=Date.now) {
  const token=readToken(request);
  return token ? db.prepare('SELECT c.account_id AS id,c.username FROM sessions s JOIN credentials c ON c.account_id=s.account_id WHERE s.token_hash=? AND s.expires_at>?').get(digest(token),clock()) : null;
}
export function createAuth(db,{clock=Date.now}={}) {
  // Loopback-only, process-wide bounds; reset on restart. No unbounded per-user map.
  let windowStart=clock(), attempts=0, active=0;
  const reserve=()=>{const now=clock();if(now-windowStart>=60000){windowStart=now;attempts=0;}if(attempts>=20||active>=2)return false;attempts++;active++;return true;};
  const account = request => authenticatedAccount(db,request,clock);
  const transact = fn => {db.exec('BEGIN IMMEDIATE');try{const result=fn();db.exec('COMMIT');return result;}catch(e){db.exec('ROLLBACK');throw e;}};
  return async function auth(request,path,json) {
    if(path==='/api/auth/me') {
      if(request.method!=='GET') return json({error:'method_not_allowed'},405,{Allow:'GET'});
      const current=account(request);return current?json({account:current}):json({error:'not_authenticated'},401);
    }
    if(!['/api/auth/register','/api/auth/login','/api/auth/logout'].includes(path)) return json({error:'not_found'},404);
    if(request.method!=='POST') return json({error:'method_not_allowed'},405,{Allow:'POST'});
    if(request.headers.get('origin')!==new URL(request.url).origin) return json({error:'invalid_origin'},403);
    if(request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json') return json({error:'invalid_content_type'},415);
    const raw=await request.text();if(Buffer.byteLength(raw)>2048) return json({error:'body_too_large'},413);
    let body;try{body=JSON.parse(raw);}catch{return json({error:'invalid_json'},400);}
    if(!body||typeof body!=='object'||Array.isArray(body)) return json({error:'invalid_input'},400);
    if(path==='/api/auth/logout') {
      if(Object.keys(body).length) return json({error:'invalid_input'},400);
      const token=readToken(request);if(token)db.prepare('DELETE FROM sessions WHERE token_hash=?').run(digest(token));
      return json({ok:true},200,{'Set-Cookie':cookie('',0)});
    }
    const {username,password}=body;
    if(Object.keys(body).length!==2||typeof username!=='string'||!/^[a-zA-Z0-9_]{3,24}$/.test(username)||typeof password!=='string'||password.length<12||Buffer.byteLength(password)>256) return json({error:'invalid_input'},400);
    if(!reserve()) return json({error:'try_again_later'},429,{'Retry-After':'60'});
    try {
      const normalized=username.toLowerCase();
      if(path==='/api/auth/register') {
        const salt=randomBytes(16).toString('hex'), hashed=await hashPassword(password,salt), id=randomUUID();
        const created=transact(()=>{if(db.prepare('SELECT 1 FROM credentials WHERE username=?').get(normalized))return false;db.prepare('INSERT INTO accounts(id) VALUES (?)').run(id);db.prepare('INSERT INTO credentials(account_id,username,salt,password_hash) VALUES (?,?,?,?)').run(id,normalized,salt,hashed.toString('hex'));return true;});
        return created ? json({ok:true},201) : json({error:'username_unavailable'},409);
      }
      const row=db.prepare('SELECT account_id,salt,password_hash FROM credentials WHERE username=?').get(normalized);
      const hashed=await hashPassword(password,row?.salt??dummySalt);
      const valid=timingSafeEqual(hashed,row?Buffer.from(row.password_hash,'hex'):dummyHash);
      if(!row||!valid) return json({error:'invalid_credentials'},401);
      const token=randomBytes(32).toString('hex'), previous=readToken(request), now=clock();
      transact(()=>{db.prepare('DELETE FROM sessions WHERE expires_at<=?').run(now);if(previous)db.prepare('DELETE FROM sessions WHERE token_hash=?').run(digest(previous));db.prepare('INSERT INTO sessions(token_hash,account_id,expires_at) VALUES (?,?,?)').run(digest(token),row.account_id,now+ttl);});
      return json({ok:true},200,{'Set-Cookie':cookie(token,ttl/1000)});
    } finally {active--;}
  };
}
