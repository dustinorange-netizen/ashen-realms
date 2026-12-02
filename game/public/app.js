const $=id=>document.getElementById(id);
const form=$('auth-form'),message=$('message'),buttons=[...document.querySelectorAll('button')];
const node=(tag,text,css)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(css)el.className=css;return el;};
const makeButton=(label,handler,css='')=>{const b=node('button',label,css);b.type='button';b.addEventListener('click',handler);return b;};
const requestId=()=>crypto.randomUUID();

async function refresh(){
  const response=await fetch('/api/auth/me');
  if(response.status===401){form.hidden=false;$('signed-in').hidden=true;clearRoster();return;}
  if(!response.ok)throw new Error('Unavailable');
  const {account}=await response.json();
  $('account').textContent=`Signed in as ${account.username}`;
  form.hidden=true;$('signed-in').hidden=false;
  await refreshCharacters();
}
async function action(kind){
  if(kind!=='logout'&&!form.reportValidity())return;
  buttons.forEach(b=>b.disabled=true);message.textContent='Working…';
  try{
    const body=kind==='logout'?{}:{username:$('username').value,password:$('password').value};
    const response=await fetch(`/api/auth/${kind}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    const result=await response.json();$('password').value='';
    if(!response.ok){message.textContent=({invalid_credentials:'Incorrect username or password.',username_unavailable:'Username unavailable.',try_again_later:'Too many attempts. Try again in a minute.',invalid_input:'Check username and password requirements.'})[result.error]??'Request failed.';return;}
    message.textContent=kind==='register'?'Account created. Sign in with your password.':kind==='login'?'Welcome, adventurer.':'Signed out.';
    await refresh();
  }catch{message.textContent='Local service unavailable.';}
  finally{buttons.forEach(b=>b.disabled=false);}
}
form.addEventListener('submit',e=>{e.preventDefault();action('login');});
$('register').addEventListener('click',()=>action('register'));
$('logout').addEventListener('click',()=>action('logout'));

const characterForm=$('character-form'),classSelect=$('class-id'),characterMessage=$('character-message');
let classOptions=[];
function clearRoster(){
  classOptions=[];$('roster').replaceChildren();classSelect.replaceChildren();$('class-preview').replaceChildren();
  $('slots').textContent='';characterForm.reset();characterMessage.textContent='';
}
function renderPreview(){
  const c=classOptions.find(x=>x.id===classSelect.value);$('class-preview').replaceChildren();if(!c)return;
  $('class-preview').append(node('p',c.description),node('p',`STR ${c.strength} · DEX ${c.dexterity} · INT ${c.intelligence} · VIT ${c.vitality}`,'muted'));
}
function meter(label,value,max,kind){
  const wrap=node('div',undefined,'meter-wrap');
  const row=node('div',undefined,'meter-label');
  row.append(node('span',label),node('strong',`${value} / ${max}`));
  const bar=node('progress',undefined,`meter ${kind}`);bar.max=max;bar.value=value;
  wrap.append(row,bar);return wrap;
}
function renderCharacter(c){
  const card=node('article',undefined,'hero-card');
  card.append(node('h3',c.name),node('p',`Level ${c.level} ${c.className}`,'gold'),
    node('p',`XP ${c.xp} / ${c.xpForNextLevel??'MAX'} · Gold ${c.gold}`,'muted'));
  const stats=node('dl',undefined,'stats');
  for(const [label,value] of [['Health',`${c.stats.health} / ${c.stats.maxHealth}`],['Mana',`${c.stats.mana} / ${c.stats.maxMana}`],['Strength',c.stats.strength],['Dexterity',c.stats.dexterity],['Intelligence',c.stats.intelligence],['Vitality',c.stats.vitality]]){
    const pair=node('div');pair.append(node('dt',label),node('dd',String(value)));stats.append(pair);
  }
  card.append(stats);
  const panel=node('div',undefined,'combat-panel');panel.dataset.characterId=c.id;
  panel.append(node('p','Preparing the Ashen Wilds…','muted'));card.append(panel);
  return card;
}
async function refreshCharacters(){
  const response=await fetch('/api/characters');
  if(response.status===401){form.hidden=false;$('signed-in').hidden=true;clearRoster();return;}
  if(!response.ok)throw new Error('Character service unavailable');
  const data=await response.json(),selected=classSelect.value;
  classOptions=data.classes;
  classSelect.replaceChildren(...classOptions.map(c=>{const option=node('option',c.name);option.value=c.id;return option;}));
  if(classOptions.some(c=>c.id===selected))classSelect.value=selected;
  renderPreview();
  $('roster').replaceChildren(...data.characters.map(renderCharacter));
  if(!data.characters.length)$('roster').append(node('p','No adventurers yet. Create your first character.','muted'));
  $('slots').textContent=`${data.characters.length} / ${data.maxCharacters} character slots used`;
  characterForm.hidden=data.characters.length>=data.maxCharacters;
  await Promise.all([...document.querySelectorAll('.combat-panel')].map(loadCombatPanel));
}
classSelect.addEventListener('change',renderPreview);
characterForm.addEventListener('submit',async e=>{
  e.preventDefault();if(!characterForm.reportValidity())return;
  buttons.forEach(b=>b.disabled=true);characterMessage.textContent='Creating adventurer…';
  try{
    const response=await fetch('/api/characters',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:$('character-name').value,classId:classSelect.value})});
    const result=await response.json();
    if(response.status===401){await refresh();return;}
    if(!response.ok){characterMessage.textContent=({name_unavailable:'That character name is already taken.',character_limit:'All character slots are occupied.',invalid_input:'Check the character name and class.'})[result.error]??'Could not create character.';return;}
    $('character-name').value='';await refreshCharacters();characterMessage.textContent='Adventurer created.';
  }catch{characterMessage.textContent='Local character service unavailable. Refresh to check your roster before retrying.';}
  finally{buttons.forEach(b=>b.disabled=false);}
});

async function postCombat(path,body,panel){
  const controls=[...panel.querySelectorAll('button')];controls.forEach(b=>b.disabled=true);
  const notice=node('p','The battle is unfolding…','combat-notice');panel.append(notice);
  try{
    const response=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    const result=await response.json();
    if(response.status===401){await refresh();return;}
    if(!response.ok){
      const message=({stale_turn:'The battle state changed. Refreshing…',encounter_active:'An encounter is already active.',recovery_required:'Recover at camp before fighting again.',insufficient_mana:'Not enough mana for that ability.',encounter_finished:'That encounter has ended.',request_expired:'That encounter request was already processed. Refreshing your roster.'})[result.error]??'That action could not be completed.';
      await loadCombatPanel(panel);panel.append(node('p',message,'combat-notice'));return;
    }
    await refreshCharacters();
  }catch{
    await loadCombatPanel(panel);
    panel.append(node('p','Connection interrupted. The server will confirm the saved battle state when refreshed.','combat-notice'));
  }
}
async function loadCombatPanel(panel){
  const characterId=panel.dataset.characterId;
  panel.replaceChildren(node('p','Loading encounter…','muted'));
  try{
    const response=await fetch(`/api/combat?characterId=${encodeURIComponent(characterId)}`);
    if(response.status===401){form.hidden=false;$('signed-in').hidden=true;clearRoster();return;}
    if(!response.ok)throw new Error('Combat service unavailable');
    const data=await response.json();
    renderCombatPanel(panel,data);
  }catch{panel.replaceChildren(node('p','Combat service unavailable. Refresh the page to retry.','combat-notice'));}
}
function renderCombatPanel(panel,data){
  panel.replaceChildren();
  const c=data.character,e=data.encounter;
  panel.append(node('h3','The Ashen Wilds'));
  panel.append(meter('Health',c.stats.health,c.stats.maxHealth,'health-meter'),
    meter('Mana',c.stats.mana,c.stats.maxMana,'mana-meter'));
  if(e?.status==='active'){
    panel.append(node('p',`Encounter · Turn ${e.turn+1}`,'gold'),
      node('h4',`${e.enemy.name} · Level ${e.enemy.level}`),
      meter('Enemy health',e.enemy.health,e.enemy.maxHealth,'enemy-meter'));
    if(e.lastEvents.length){
      const log=node('div',undefined,'combat-log');
      for(const line of e.lastEvents)log.append(node('p',line));
      panel.append(log);
    }
    const controls=node('div',undefined,'combat-controls');
    controls.append(makeButton('Attack',()=>postCombat('/api/combat/action',{
      characterId:c.id,encounterId:e.id,expectedTurn:e.turn,action:'attack',requestId:requestId()
    },panel)));
    controls.append(makeButton(`${data.ability.name} · ${data.ability.manaCost} MP`,()=>postCombat('/api/combat/action',{
      characterId:c.id,encounterId:e.id,expectedTurn:e.turn,action:'ability',abilityId:data.ability.id,requestId:requestId()
    },panel),'secondary-button'));
    controls.append(makeButton('Flee',()=>postCombat('/api/combat/action',{
      characterId:c.id,encounterId:e.id,expectedTurn:e.turn,action:'flee',requestId:requestId()
    },panel),'secondary-button'));
    panel.append(controls);
    return;
  }
  if(e&&e.status!=='active'){
    const label={victory:'Victory',defeat:'Defeat',fled:'You escaped'}[e.status]??'Last encounter';
    panel.append(node('p',`${label} · ${e.enemy.name}`,'gold'));
    if(e.lastEvents.length){const log=node('div',undefined,'combat-log');for(const line of e.lastEvents)log.append(node('p',line));panel.append(log);}
  }
  if(c.stats.health<=0){
    panel.append(node('p','Your adventurer needs to recover before entering another fight.','muted'),
      makeButton('Recover at Ashen Camp',()=>postCombat('/api/combat/recover',{characterId:c.id,requestId:requestId()},panel)));
    return;
  }
  panel.append(node('p','Choose a creature to challenge. Victory awards the XP and gold shown.','muted'));
  const foes=node('div',undefined,'enemy-list');
  for(const enemy of data.enemies){
    const b=makeButton(`${enemy.name} · Lv ${enemy.level} · ${enemy.xpReward} XP / ${enemy.goldReward} gold`,
      ()=>postCombat('/api/combat/start',{characterId:c.id,enemyId:enemy.id,requestId:requestId()},panel),'enemy-button');
    foes.append(b,node('p',enemy.description,'muted'));
  }
  panel.append(foes);
}

(async()=>{
  try{
    const response=await fetch('/api/health'),result=await response.json();
    $('status').textContent=response.ok&&result.database==='ready'?'Local server and database ready.':'Local database unavailable.';
    await refresh();
  }catch{$('status').textContent='Cannot reach local server.';}
})();
