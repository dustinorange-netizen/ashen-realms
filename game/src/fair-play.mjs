import {randomInt, randomUUID} from 'node:crypto';
const labels=['Ruby','Sapphire','Emerald','Amethyst'];
export const combatCooldownMs=800;
export function createFairPlay(db,{clock=Date.now,threshold=()=>randomInt(15*60_000,30*60_000+1),cooldown=combatCooldownMs}={}){
 const read=db.prepare('SELECT * FROM account_fair_play WHERE account_id=?');
 const init=db.prepare('INSERT OR IGNORE INTO account_fair_play(account_id,threshold_ms) VALUES (?,?)');
 const state=id=>{let row=read.get(id);if(!row){init.run(id,threshold());row=read.get(id);}return row;};
 const newChallenge=()=>{const choices=labels.map(label=>({label,id:randomUUID()}));for(let i=choices.length-1;i>0;i--){const j=randomInt(i+1);[choices[i],choices[j]]=[choices[j],choices[i]];}const correct=choices[randomInt(choices.length)];return {id:randomUUID(),prompt:`Select the ${correct.label} gem.`,choices,answer:correct.id};};
 const view=id=>{const row=read.get(id);if(!row)return null;const c=row.challenge_json?JSON.parse(row.challenge_json):null;return {challenge:c?{id:c.id,prompt:c.prompt,choices:c.choices}:null,retryAfterMs:Math.max(0,row.retry_after_ms-clock()),cooldownMs:cooldown,cooldownRemainingMs:row.last_action_ms<0?0:Math.max(0,cooldown-(clock()-row.last_action_ms))};};
 return {
  view,
  cooldown(id){const row=read.get(id);return !row||row.last_action_ms<0?0:Math.max(0,cooldown-(clock()-row.last_action_ms));},
  stamp(id){state(id);db.prepare('UPDATE account_fair_play SET last_action_ms=? WHERE account_id=?').run(clock(),id);},
  // Called only for validated, repeatable encounter starts inside the combat transaction.
  repeat(id){const row=state(id),now=clock();if(row.challenge_json)return false;
   const gap=now-row.last_repeat_ms,continuous=row.last_repeat_ms>=0&&gap>=0&&gap<=120_000;
   const duration=continuous?row.repeat_ms+gap:0,count=continuous?row.repeat_count+1:1;
   const challenge=duration>=row.threshold_ms&&count>=12?JSON.stringify(newChallenge()):null;
   db.prepare('UPDATE account_fair_play SET last_repeat_ms=?,repeat_ms=?,repeat_count=?,challenge_json=? WHERE account_id=?').run(now,duration,count,challenge,id);
   return !challenge;
  },
  verify(id,challengeId,choiceId){const row=read.get(id),now=clock();if(!row?.challenge_json)return 'activity_not_required';if(now<row.retry_after_ms)return 'activity_retry';const c=JSON.parse(row.challenge_json);if(c.id!==challengeId)return 'activity_stale';if(!c.choices.some(x=>x.id===choiceId))return 'invalid_input';
   if(c.answer!==choiceId){db.prepare('UPDATE account_fair_play SET challenge_json=?,retry_after_ms=?,checks_failed=checks_failed+1 WHERE account_id=?').run(JSON.stringify(newChallenge()),now+3000,id);return 'activity_incorrect';}
   db.prepare('UPDATE account_fair_play SET challenge_json=NULL,retry_after_ms=0,last_repeat_ms=-1,repeat_ms=0,repeat_count=0,threshold_ms=?,checks_passed=checks_passed+1 WHERE account_id=?').run(threshold(),id);return null;
  }
 };
}
