import { randomUUID } from 'node:crypto';
import { authenticatedAccount } from './auth.mjs';
// Provisional balance; all attributes derive from server-owned class and level.
const definitions = [
  ['warrior','Warrior','Frontline fighter with heavy armor.',10,5,3,9],
  ['mage','Mage','Elemental spellcaster with a deep mana pool.',3,5,12,5],
  ['ranger','Ranger','Precision ranged fighter.',5,11,4,7],
  ['assassin','Assassin','Agile melee specialist.',6,12,3,6],
  ['necromancer','Necromancer','Dark magic and future summons.',3,4,11,7],
  ['paladin','Paladin','Defensive holy warrior.',8,4,7,9]
];
const classes = Object.freeze(Object.fromEntries(definitions.map(([id,name,description,strength,dexterity,intelligence,vitality])=>[id,Object.freeze({id,name,description,strength,dexterity,intelligence,vitality})])));
const maxCharacters=3;
export function characterView(row) {
  const c=classes[row.class_id], growth=(row.level-1)*2;
  const strength=c.strength+growth,dexterity=c.dexterity+growth,intelligence=c.intelligence+growth,vitality=c.vitality+growth;
  const maxHealth=50+vitality*10,maxMana=20+intelligence*8;
  return {id:row.id,name:row.name,classId:c.id,className:c.name,level:row.level,xp:row.xp,gold:row.gold,
    xpForNextLevel:row.level>=100?null:100*row.level,
    stats:{strength,dexterity,intelligence,vitality,maxHealth,maxMana,
      health:Math.max(0,Math.min(maxHealth,Number.isInteger(row.health)?row.health:maxHealth)),
      mana:Math.max(0,Math.min(maxMana,Number.isInteger(row.mana)?row.mana:maxMana))}};
}
export function createCharacters(db,{clock=Date.now}={}) {
  const list=db.prepare('SELECT id,name,class_id,level,xp,gold,health,mana FROM characters WHERE account_id=? ORDER BY created_at,id');
  const byName=db.prepare('SELECT 1 FROM characters WHERE name=? COLLATE NOCASE');
  const insert=db.prepare('INSERT INTO characters(id,account_id,name,class_id,health,mana) VALUES (?,?,?,?,?,?)');
  const read=db.prepare('SELECT id,name,class_id,level,xp,gold,health,mana FROM characters WHERE id=? AND account_id=?');
  return async function characters(request,path,json) {
    if(path!=='/api/characters')return json({error:'not_found'},404);
    if(!['GET','POST'].includes(request.method))return json({error:'method_not_allowed'},405,{Allow:'GET, POST'});
    if(request.method==='POST'&&request.headers.get('origin')!==new URL(request.url).origin)return json({error:'invalid_origin'},403);
    const account=authenticatedAccount(db,request,clock);
    if(!account)return json({error:'not_authenticated'},401);
    if(request.method==='GET')return json({characters:list.all(account.id).map(characterView),classes:Object.values(classes),maxCharacters});
    if(request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')return json({error:'invalid_content_type'},415);
    const raw=await request.text();if(Buffer.byteLength(raw)>2048)return json({error:'body_too_large'},413);
    let body;try{body=JSON.parse(raw);}catch{return json({error:'invalid_json'},400);}
    if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).length!==2||!Object.hasOwn(body,'name')||!Object.hasOwn(body,'classId')||typeof body.name!=='string'||!/^[A-Za-z][A-Za-z0-9_]{2,23}$/.test(body.name)||typeof body.classId!=='string'||!Object.hasOwn(classes,body.classId))return json({error:'invalid_input'},400);
    // Recheck session after the awaited body read, then perform all writes synchronously.
    const current=authenticatedAccount(db,request,clock);
    if(!current||current.id!==account.id)return json({error:'not_authenticated'},401);
    db.exec('BEGIN IMMEDIATE');
    try {
      if(list.all(current.id).length>=maxCharacters){db.exec('ROLLBACK');return json({error:'character_limit'},409);}
      if(byName.get(body.name)){db.exec('ROLLBACK');return json({error:'name_unavailable'},409);}
      const id=randomUUID(),definition=classes[body.classId];
      insert.run(id,current.id,body.name,body.classId,50+definition.vitality*10,20+definition.intelligence*8);
      const result=characterView(read.get(id,current.id));db.exec('COMMIT');return json({character:result},201);
    }catch(error){try{db.exec('ROLLBACK');}catch{}throw error;}
  };
}
