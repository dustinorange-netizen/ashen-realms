const $=id=>document.getElementById(id);
const form=$('auth-form'),message=$('message'),buttons=[...document.querySelectorAll('button')];
const gateHeading=$('gate-heading'),statusLine=$('status'),characterDialog=$('character-dialog');
const node=(tag,text,css)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(css)el.className=css;return el;};
const makeButton=(label,handler,css='')=>{const b=node('button',label,css);b.type='button';b.addEventListener('click',handler);return b;};
const requestId=()=>{
  if(typeof crypto.randomUUID==='function')return crypto.randomUUID();
  const bytes=crypto.getRandomValues(new Uint8Array(16));
  bytes[6]=(bytes[6]&0x0f)|0x40;
  bytes[8]=(bytes[8]&0x3f)|0x80;
  const hex=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
  return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
};
const lastRenderedTurns=new Map();
const worldMapModes=new Map();
const activeGameTabs=new Map();
const towerPageStates=new Map();
const campStates=new Map();
const equipmentPending=new Set();
const combatPending=new Set();
const combatRecoveryStates=new WeakMap();
const celebratedMilestones=new Set();
const pendingVictories=new Map();
let celebrationAudio=null;
const romanRank=n=>['','I','II','III','IV','V','VI'][n]??String(n);
let activeCharacterId=null, rosterAccountId=null, rosterRequest=0, rosterBusy=false, creatingCharacter=false;
const heroArt={warrior:'warrior',mage:'mage',ranger:'ranger',assassin:'assassin',necromancer:'necromancer',paladin:'paladin'};
const enemyArt={ash_wolf:'ash-wolf-premium',mire_slime:'mire-slime-premium',hollow_bandit:'hollow-bandit-premium',thorn_stalker:'thorn-stalker-premium',grave_warden:'grave-warden-premium'};
const artPath=(kind,id)=>kind==='hero'?`/art/hero-${heroArt[id]}.svg`:`/art/mob-${enemyArt[id]}.webp`;
const classPortraitFiles=Object.freeze({warrior:'hero-warrior-portrait.webp',mage:'hero-mage-portrait.webp',ranger:'hero-ranger-portrait.webp',assassin:'hero-assassin-portrait.webp',necromancer:'hero-necromancer-portrait.webp',paladin:'hero-paladin-portrait.webp'});
const profileArtPath=id=>Object.hasOwn(classPortraitFiles,id)?`/art/${classPortraitFiles[id]}`:artPath('hero',id);
const image=(src,alt,css,fallback)=>{const el=document.createElement('img');el.src=src;el.alt=alt;el.className=css;el.loading='lazy';if(fallback)el.addEventListener('error',()=>{if(!el.dataset.fallbackUsed){el.dataset.fallbackUsed='1';el.src=fallback;}},{once:true});return el;};
const equipmentArtFiles=Object.freeze({weapon:'gear-weapon-premium.webp',helmet:'gear-helmet-premium.webp',armor:'gear-armor-premium.webp',boots:'gear-boots-premium.webp',ring:'gear-ring-premium.webp',necklace:'gear-necklace-premium.webp'});
// Stable catalog identities survive enhancements, sale, buyback and multiple instances.
const uniqueEquipmentArtFiles=Object.freeze({frontier_riftseal_band:'gear-riftseal-band.webp',frontier_gatekeepers_crown:'gear-gatekeepers-crown.webp',frontier_voidglass_heart:'gear-voidglass-heart.webp',frontier_archon_treads:'gear-archon-treads.webp',frontier_basalt_oath:'gear-basalt-oath.webp',frontier_hellforged_plate:'gear-hellforged-plate.webp',tower_reward_floor_48_eternal_striders:'gear-eternal-striders.webp',tower_reward_floor_50_monarchs_legacy:'gear-monarchs-legacy.webp',tower_reward_floor_45_astral_sovereign_helm:'gear-astral-sovereign-helm.webp',frontier_winter_sovereign_signet:'gear-winter-sovereign-signet.webp',tower_reward_floor_38_emberheart_pendant:'gear-emberheart-pendant.webp',tower_reward_floor_40_cinderking_plate:'gear-cinderking-plate.webp',tower_reward_floor_28_frostbound_pendant:'gear-frostbound-pendant.webp',tower_reward_floor_30_dreadlord_signet:'gear-dreadlord-signet.webp',tower_reward_floor_35_regents_bane:'gear-regents-bane.webp',camp_iron_weapon:'gear-camp-iron-weapon.webp',tower_reward_floor_03_ashglass_edge:'gear-ashglass-edge.webp',tower_reward_floor_17_hollowforged_edge:'gear-hollowforged-edge.webp',camp_scout_helm:'gear-scout-reinforced-helm.webp',tower_reward_floor_05_gilded_visor:'gear-gilded-visor.webp',tower_reward_floor_25_sovereign_crown:'gear-sovereign-crown.webp',camp_padded_armor:'gear-wayfarer-padded-armor.webp',tower_reward_floor_07_wardenplate:'gear-wardenplate.webp',tower_reward_floor_20_sanctum_plate:'gear-sanctum-plate.webp',frontier_regent_bulwark:'gear-regent-bulwark.webp',camp_trail_boots:'gear-pathrunner-boots.webp',tower_reward_floor_10_ascendant_striders:'gear-ascendant-striders.webp',tower_reward_floor_22_dusk_striders:'gear-dusk-striders.webp',camp_silver_ring:'gear-wayfarer-silver-ring.webp',tower_reward_floor_12_veilbound_ring:'gear-veilbound-ring.webp',frontier_glasswing_signet:'gear-glasswing-signet.webp',frontier_rimeclad_striders:'gear-rimeclad-striders.webp',frontier_tyrant_edge:'gear-glacier-tyrant-edge.webp',frontier_ironfrost_helm:'gear-ironfrost-helm.webp',frontier_winter_crown_plate:'gear-winter-crown-plate.webp',camp_amber_pendant:'gear-amber-focus-pendant.webp',tower_reward_floor_15_inquisitor_pendant:'gear-inquisitor-pendant.webp'});
const uniqueEquipmentArtSlots=Object.freeze({frontier_riftseal_band:'ring',frontier_gatekeepers_crown:'helmet',frontier_voidglass_heart:'necklace',frontier_archon_treads:'boots',frontier_basalt_oath:'ring',frontier_hellforged_plate:'armor',tower_reward_floor_48_eternal_striders:'boots',tower_reward_floor_50_monarchs_legacy:'weapon',tower_reward_floor_45_astral_sovereign_helm:'helmet',frontier_winter_sovereign_signet:'ring',tower_reward_floor_38_emberheart_pendant:'necklace',tower_reward_floor_40_cinderking_plate:'armor',tower_reward_floor_28_frostbound_pendant:'necklace',tower_reward_floor_30_dreadlord_signet:'ring',tower_reward_floor_35_regents_bane:'weapon',camp_iron_weapon:'weapon',tower_reward_floor_03_ashglass_edge:'weapon',tower_reward_floor_17_hollowforged_edge:'weapon',camp_scout_helm:'helmet',tower_reward_floor_05_gilded_visor:'helmet',tower_reward_floor_25_sovereign_crown:'helmet',camp_padded_armor:'armor',tower_reward_floor_07_wardenplate:'armor',tower_reward_floor_20_sanctum_plate:'armor',frontier_regent_bulwark:'armor',camp_trail_boots:'boots',tower_reward_floor_10_ascendant_striders:'boots',tower_reward_floor_22_dusk_striders:'boots',camp_silver_ring:'ring',tower_reward_floor_12_veilbound_ring:'ring',frontier_glasswing_signet:'ring',frontier_rimeclad_striders:'boots',frontier_tyrant_edge:'weapon',frontier_ironfrost_helm:'helmet',frontier_winter_crown_plate:'armor',camp_amber_pendant:'necklace',tower_reward_floor_15_inquisitor_pendant:'necklace'});
const equipmentArt=(slot,alt,frameClass,item=null)=>{const frame=node('span',undefined,`gear-art-frame ${frameClass}`);const fallback=`/art/${Object.hasOwn(equipmentArtFiles,slot)?equipmentArtFiles[slot]:equipmentArtFiles.weapon}`;const id=item?.itemId??item?.id;const file=Object.hasOwn(uniqueEquipmentArtFiles,id)&&uniqueEquipmentArtSlots[id]===slot?uniqueEquipmentArtFiles[id]:null;frame.append(image(file?`/art/${file}`:fallback,alt,'gear-art-image',file?fallback:undefined));return frame;};
const formatEnhancement=value=>value>0?`+${value}`:'Base';
function towerRewardPreview(reward,earned=false){const wrap=node('div',undefined,`tower-reward-preview rarity-${reward.rarity}`);wrap.append(equipmentArt(reward.slot,`${reward.name} reward artwork`,'tower-reward-art-frame',reward));const copy=node('div',undefined,'tower-reward-copy');copy.append(node('strong',reward.name),node('small',`${earned?'Reward earned':'First-clear reward'} · ${reward.slot.toUpperCase()} · ${reward.rarity.toUpperCase()}`,'tower-reward-label'));wrap.append(copy);return wrap;}
function rewardFromTower(data,floor){return data?.tower?.floors?.find(x=>x.floor===floor)?.reward??null;}
function enhancementSummary(item){const e=item?.enhancement;if(!e)return 'No enhancement data';if(!e.available)return `MAX +${item.enhancementLevel}`;return `${formatEnhancement(item.enhancementLevel)} → +${e.nextLevel} · ${Math.round(e.successChance*100)}% · ${e.goldCost} Gold`; }
const svgNS='http://www.w3.org/2000/svg';
function resourceIcon(kind){
  const svg=document.createElementNS(svgNS,'svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.classList.add('resource-icon');
  const add=(tag,attrs)=>{const el=document.createElementNS(svgNS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);svg.append(el);};
  if(kind==='xp'){
    add('path',{d:'M12 2.2l2.8 5.65 6.25.9-4.52 4.4 1.07 6.22L12 16.43l-5.6 2.94 1.07-6.22-4.52-4.4 6.25-.9L12 2.2z',fill:'currentColor',stroke:'currentColor','stroke-width':'0.7','stroke-linejoin':'round'});
    add('path',{d:'M12 6.2l1.55 3.15 3.48.5-2.52 2.45.6 3.46L12 14.12l-3.1 1.64.6-3.46-2.52-2.45 3.48-.5L12 6.2z',fill:'#fff8'});
  }else{
    add('ellipse',{cx:'8',cy:'17.5',rx:'5.4',ry:'2.5',fill:'currentColor',opacity:'.92'});
    add('path',{d:'M2.6 14.2v3.3c0 1.35 2.4 2.5 5.4 2.5s5.4-1.15 5.4-2.5v-3.3',fill:'none',stroke:'currentColor','stroke-width':'1.5'});
    add('ellipse',{cx:'8',cy:'14.2',rx:'5.4',ry:'2.5',fill:'currentColor',stroke:'#ffe6a7','stroke-width':'1'});
    add('ellipse',{cx:'16.2',cy:'7.5',rx:'5.1',ry:'2.4',fill:'currentColor',stroke:'#ffe6a7','stroke-width':'1'});
    add('path',{d:'M11.1 7.5v3.1c0 1.3 2.3 2.4 5.1 2.4s5.1-1.1 5.1-2.4V7.5',fill:'none',stroke:'currentColor','stroke-width':'1.4'});
    add('ellipse',{cx:'16.2',cy:'7.5',rx:'5.1',ry:'2.4',fill:'currentColor',stroke:'#ffe6a7','stroke-width':'1'});
  }
  return svg;
}
function resourcePill(kind,label){const pill=node('span',undefined,`resource-pill resource-${kind}`);pill.append(resourceIcon(kind),node('span',label));return pill;}


async function refresh(){
  const response=await fetch('/api/auth/me');
  if(response.status===401){gateHeading.hidden=false;statusLine.hidden=false;form.hidden=false;$('signed-in').hidden=true;clearRoster();return;}
  if(!response.ok)throw new Error('Unavailable');
  const {account}=await response.json();
  rosterAccountId=account.id;
  $('account').textContent=`Signed in as ${account.username}`;
  gateHeading.hidden=true;statusLine.hidden=true;form.hidden=true;$('signed-in').hidden=false;
  await refreshCharacters();
}
async function action(kind){
  if(kind!=='logout'&&!form.reportValidity())return;
  if(kind==='logout'){const panel=$('roster').querySelector('.combat-panel');if(panel)cancelCombatRecovery(panel);}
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
let classOptions=[], activeHeroSummary=null, deleteTarget=null, deletingHero=false;
const deleteHeroDialog=$('delete-hero-dialog');
function clearRoster(){
  if($('milestone-dialog')?.open)$('milestone-dialog').close();
  celebratedMilestones.clear();pendingVictories.clear();
  activeHeroSummary=null;deleteTarget=null;$('manage-hero').hidden=true;if(deleteHeroDialog.open)deleteHeroDialog.close();
  rosterRequest++;activeCharacterId=null;rosterAccountId=null;rosterBusy=false;combatPending.clear();$('character-switch').replaceChildren();$('character-switcher').hidden=true;
  classOptions=[];lastRenderedTurns.clear();worldMapModes.clear();selectedAreas.clear();activeGameTabs.clear();towerPageStates.clear();campStates.clear();equipmentPending.clear();$('roster').replaceChildren();classSelect.replaceChildren();$('class-preview').replaceChildren();$('class-gallery').replaceChildren();
  $('slots').textContent='';characterForm.reset();characterMessage.textContent='';$('new-character').hidden=true;
  if(characterDialog.open)characterDialog.close();
}
function renderClassGallery(){
  const gallery=$('class-gallery');gallery.replaceChildren();
  for(const c of classOptions){
    const button=makeButton('',()=>{classSelect.value=c.id;renderPreview();},'class-choice');
    button.dataset.classChoice=c.id;button.setAttribute('aria-label',`Choose ${c.name}`);
    const portrait=image(profileArtPath(c.id),'','class-choice-art',artPath('hero',c.id));portrait.loading='eager';
    button.append(portrait,node('span',c.name,'class-choice-name'));gallery.append(button);
  }
}
function renderPreview(){
  const c=classOptions.find(x=>x.id===classSelect.value);$('class-preview').replaceChildren();
  for(const button of $('class-gallery').querySelectorAll('[data-class-choice]'))button.setAttribute('aria-pressed',String(button.dataset.classChoice===classSelect.value));
  if(!c)return;
  const art=image(profileArtPath(c.id),`${c.name} class portrait`,'preview-portrait',artPath('hero',c.id));art.loading='eager';
  const details=node('div',undefined,'class-preview-details');details.append(node('p','SELECTED PATH','kicker'),node('h3',c.name),node('p',c.description));
  const stats=node('div',undefined,'class-preview-stats');
  for(const [label,value] of [['Strength',c.strength],['Dexterity',c.dexterity],['Intelligence',c.intelligence],['Vitality',c.vitality]]){
    const stat=node('div',undefined,'class-preview-stat');stat.append(node('span',label),node('strong',String(value)));stats.append(stat);
  }
  details.append(stats);$('class-preview').append(art,details);
}
function meter(label,value,max,kind){
  const wrap=node('div',undefined,'meter-wrap');
  const row=node('div',undefined,'meter-label');
  row.append(node('span',label),node('strong',`${value} / ${max}`));
  const bar=node('progress',undefined,`meter ${kind}`);bar.max=max;bar.value=value;
  wrap.append(row,bar);return wrap;
}
const statIconShapes=Object.freeze({
  health:'M12 21S2 14.5 2 8.1C2 2.5 9 1 12 6c3-5 10-3.5 10 2.1C22 14.5 12 21 12 21Z',
  mana:'M12 2C9.5 6.5 4 12 4 16a8 8 0 0 0 16 0c0-4-5.5-9.5-8-14Z',
  strength:'M3 18l3 3 5-5-3-3-5 5Zm5-8 3 3L21 3l-5 1L8 10Zm-4 1 9 9 2-2-9-9-2 2Z',
  dexterity:'M3 3l5 1 11 11-3 3L5 7 3 3Zm18 0-5 1-4 4 3 3 4-4 2-4ZM4 14l6 6 2-2-6-6-2 2Zm13 3 4 4 1-2-3-4-2 2Z',
  intelligence:'M3 4c4-1 7 0 9 2v15c-2-2-5-3-9-2V4Zm18 0c-4-1-7 0-9 2v15c2-2 5-3 9-2V4Z',
  vitality:'M12 2 21 6v6c0 5-5 8-9 10-4-2-9-5-9-10V6l9-4Zm-1.5 5v4H7v3h3.5v4h3v-4H17v-3h-3.5V7h-3Z',
  weaponPower:'M3 3l5 1 12 12-3 3L5 7 3 3Zm18 0-5 1-5 5 3 3 5-5 2-4ZM3 18l3 3 5-5-3-3-5 5Zm12 0 3 3 3-3-3-3-3 3Z',
  defense:'M12 2 21 6v6c0 5-5 8-9 10-4-2-9-5-9-10V6l9-4Zm0 4v12c3-1.7 5-4 5-7V8l-5-2Z'
});
function statIcon(key){
  const svg=document.createElementNS(svgNS,'svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.setAttribute('class',`core-stat-icon stat-icon-${key}`);
  const path=document.createElementNS(svgNS,'path');path.setAttribute('d',statIconShapes[key]);path.setAttribute('fill','currentColor');path.setAttribute('fill-rule','evenodd');svg.append(path);return svg;
}
// Presentation only: never infer promotion from a character's name.
const auraBaseClasses=Object.freeze({shadowblade:'assassin',warlord:'warrior',archmage:'mage',deadeye:'ranger',lich:'necromancer',templar:'paladin'});
function earnedAuraId(c){const id=c?.advancedClassId;return Object.hasOwn(auraBaseClasses,id)&&auraBaseClasses[id]===c.classId?id:null;}
function applyAscensionAura(host,c,surface){
 const id=earnedAuraId(c);if(!id)return false;
 host.dataset.ascensionAura=id;
 const aura=node('span',undefined,`ascension-aura-layer aura-${surface}`);aura.setAttribute('aria-hidden','true');
 aura.append(node('span',undefined,'aura-orbit'),node('span',undefined,'aura-sparks'));host.append(aura);return true;
}
function ascensionPortrait(c,preview=false){
 const portrait=image(profileArtPath(c.classId),`${c.className} portrait`,'hero-portrait',artPath('hero',c.classId));
 if(!earnedAuraId(c))return portrait;
 const wrap=node('div',undefined,`ascension-portrait${preview?' ascension-preview-portrait':''}`);wrap.append(portrait);applyAscensionAura(wrap,c,'portrait');return wrap;
}
function renderCharacter(c){
  const card=node('article',undefined,'hero-card');
  const profile=node('aside',undefined,'hero-profile');
  profile.append(ascensionPortrait(c));
  const info=node('div',undefined,'hero-info');
  const nameLine=node('h3',undefined,'hero-name-line');nameLine.append(node('span',c.name));
  if(c.equippedTitle)nameLine.append(node('span',c.equippedTitle,'hero-earned-title'));
  info.append(node('p','YOUR ADVENTURER','kicker'),nameLine,node('p',`Level ${c.level} ${c.className}`,'gold'));
  const resources=node('div',undefined,'resource-row');
  resources.append(resourcePill('xp',`XP ${c.xp} / ${c.xpForNextLevel??'MAX'}`),resourcePill('gold',`${c.gold} Gold`));
  info.append(resources);
  profile.append(info);
  const stats=node('dl',undefined,'stats');stats.setAttribute('aria-label','Core stats');
  const base=c.baseStats??{},gear=c.equipmentBonuses??{},title=c.titleBonuses??{},skills=c.skillBonuses??{},relic=c.relicBonuses??{};
  const statRows=[
    ['Health',`${c.stats.health} / ${c.stats.maxHealth}`,`Max HP: ${base.maxHealth??c.stats.maxHealth} base + ${c.stats.maxHealth-(base.maxHealth??c.stats.maxHealth)} gear`,'Your remaining hit points. If Health reaches 0, you are defeated and must recover before fighting again.'],
    ['Mana',`${c.stats.mana} / ${c.stats.maxMana}`,`Max MP: ${base.maxMana??c.stats.maxMana} base + ${c.stats.maxMana-(base.maxMana??c.stats.maxMana)} gear`,'Your ability energy. Casters have larger Mana pools; abilities cost more only when their own rank increases. Basic attacks cost no Mana.'],
    ['Strength',c.stats.strength,`${base.strength??c.stats.strength} base + ${gear.strength??0} gear + ${title.strength??0} title + ${skills.strength??0} skill = ${c.stats.strength}`,'Increases basic attack damage. It also powers Warrior and Paladin abilities, and contributes to Assassin ability damage.'],
    ['Dexterity',c.stats.dexterity,`${base.dexterity??c.stats.dexterity} base + ${gear.dexterity??0} gear + ${title.dexterity??0} title + ${skills.dexterity??0} skill = ${c.stats.dexterity}`,'Improves your chance to hit, critical-hit chance, chance to avoid enemy hits and chance to escape. It also powers Ranger and Assassin abilities.'],
    ['Intelligence',c.stats.intelligence,`${base.intelligence??c.stats.intelligence} base + ${gear.intelligence??0} gear + ${title.intelligence??0} title = ${c.stats.intelligence}`,'Gear Intelligence increases maximum Mana by a class-specific amount. It strengthens Mage and Necromancer abilities and contributes to Paladin ability damage.'],
    ['Vitality',c.stats.vitality,`${base.vitality??c.stats.vitality} base + ${gear.vitality??0} gear + ${title.vitality??0} title = ${c.stats.vitality}`,'Increases maximum Health and reduces the damage you take from enemy attacks.'],
    ['Weapon Power',`+${c.stats.weaponPower??0}`,`Base 0 + Gear ${gear.weaponPower??0} + Title ${title.weaponPower??0} + Skill ${skills.weaponPower??0} + Relic ${relic.weaponPower??0}`,'Adds flat damage to both basic attacks and class abilities.'],
    ['Defense',`+${c.stats.defense??0}`,`Base 0 + Gear ${gear.defense??0} + Title ${title.defense??0} + Skill ${skills.defense??0} + Relic ${relic.defense??0}`,'Reduces incoming enemy damage. Higher Defense means less Health lost when an enemy hits you.']
  ];
  const statKeys=['health','mana','strength','dexterity','intelligence','vitality','weaponPower','defense'];
  const statGear=[c.stats.maxHealth-(base.maxHealth??c.stats.maxHealth),c.stats.maxMana-(base.maxMana??c.stats.maxMana),gear.strength??0,gear.dexterity??0,gear.intelligence??0,gear.vitality??0,gear.weaponPower??0,gear.defense??0];
  for(const [i,[label,value,breakdown,helpText]] of statRows.entries()){
    const pair=node('div',undefined,'core-stat-row');
    const term=node('dt');term.append(statIcon(statKeys[i]),node('span',label));
    const help=node('details',undefined,'stat-help');
    const tip=node('span',helpText,'stat-tooltip');tip.append(node('small',breakdown,'stat-breakdown'));
    help.append(node('summary','?'),tip);
    help.querySelector('summary').setAttribute('aria-label',`${label} explanation and gear breakdown`);
    term.append(help);
    const total=node('dd',String(value));
    if(statGear[i]!==0 && i<6){const bonus=node('small',`${statGear[i]>0?'+':''}${statGear[i]}`,'stat-gear-delta');bonus.title='Equipment bonus included in total';bonus.setAttribute('aria-label',`Equipment bonus ${statGear[i]}`);total.append(bonus);}
    if(title[statKeys[i]]){const bonus=node('small',`+${title[statKeys[i]]}`,'stat-title-delta');bonus.title='Equipped title bonus included in total';bonus.setAttribute('aria-label',`Title bonus ${title[statKeys[i]]}`);total.append(bonus);}
    if(skills[statKeys[i]]){const bonus=node('small',`+${skills[statKeys[i]]}`,'stat-skill-delta');bonus.title='Skill bonus included in total';bonus.setAttribute('aria-label',`Skill bonus ${skills[statKeys[i]]}`);total.append(bonus);}
    pair.append(term,total);stats.append(pair);
  }
  profile.append(stats);card.append(profile);
  const panel=node('div',undefined,'combat-panel');panel.dataset.characterId=c.id;
  panel.append(node('p','Preparing the Ashen Wilds…','muted'));card.append(panel);
  const guide=node('aside',undefined,'realm-guide');guide.append(node('h4','EQUIPMENT RARITY'));for(const [rarity,desc] of [['common','Basic equipment'],['uncommon','Improved equipment'],['rare','Stronger bonuses'],['epic','Powerful equipment'],['legendary','Exceptional equipment'],['mythic','Highest rarity']]){const entry=node('div',undefined,`realm-guide-rarity rarity-${rarity}`);entry.append(node('span',undefined,'rarity-swatch'),node('strong',rarity[0].toUpperCase()+rarity.slice(1)),node('span',desc));guide.append(entry);}card.append(guide);
  return card;
}
function updateCharacterProfile(panel,c){
  const profile=panel.closest('.hero-card')?.querySelector('.hero-profile');
  if(!profile)return;
  const template=renderCharacter(c).querySelector('.hero-profile');
  const currentPortrait=profile.querySelector('.ascension-portrait')??profile.querySelector('.hero-portrait');
  const nextPortrait=template?.querySelector('.ascension-portrait')??template?.querySelector('.hero-portrait');
  if(currentPortrait&&nextPortrait&&currentPortrait.dataset.ascensionAura!==nextPortrait.dataset.ascensionAura)currentPortrait.replaceWith(nextPortrait);
  const nextInfo=template?.querySelector('.hero-info');
  const nextStats=template?.querySelector('.stats');
  if(nextInfo)profile.querySelector('.hero-info')?.replaceWith(nextInfo);
  if(nextStats)profile.querySelector('.stats')?.replaceWith(nextStats);
}
// The account owns up to three saves, but only one gameplay view is mounted.
function savedCharacterSelection(){
  try{return rosterAccountId?sessionStorage.getItem(`ashen-active:${rosterAccountId}`):null;}catch{return null;}
}
function selectActiveCharacter(characters,preferred){
  return [preferred,activeCharacterId,savedCharacterSelection()].map(id=>characters.find(c=>c.id===id)).find(Boolean)??characters[0]??null;
}
function syncCharacterSwitch(){
  const busy=rosterBusy||creatingCharacter||combatPending.size>0||equipmentPending.size>0;
  $('character-switch').disabled=busy;
  $('new-character').disabled=busy;
  if($('manage-hero'))$('manage-hero').disabled=busy;
}
async function refreshCharacters(preferred=null){
  const generation=++rosterRequest;
  rosterBusy=true;syncCharacterSwitch();
  try{
    const response=await fetch('/api/characters',typeof AbortSignal==='undefined'?{}:{signal:AbortSignal.timeout(10000)});
    if(generation!==rosterRequest)return;
    if(response.status===401){gateHeading.hidden=false;statusLine.hidden=false;form.hidden=false;$('signed-in').hidden=true;clearRoster();return;}
    if(!response.ok)throw new Error(`Character service HTTP ${response.status}`);
    const data=await response.json(),selected=classSelect.value;
    if(generation!==rosterRequest)return;
    classOptions=data.classes;
    classSelect.replaceChildren(...classOptions.map(c=>{const option=node('option',c.name);option.value=c.id;return option;}));
    if(classOptions.some(c=>c.id===selected))classSelect.value=selected;
    renderClassGallery();renderPreview();
    const character=selectActiveCharacter(data.characters,preferred);
    activeCharacterId=character?.id??null;
    activeHeroSummary=character;if($('manage-hero'))$('manage-hero').hidden=!character;
    const picker=$('character-switch');
    picker.replaceChildren(...data.characters.map(c=>{const option=node('option',`${c.displayName??c.name} · Lv ${c.level} ${c.className}`);option.value=c.id;return option;}));
    picker.dataset.ascensionAura=character?.advancedClassId?earnedAuraId(character)??'':'';
    $('character-switcher').hidden=!character;
    if(character){
      picker.value=character.id;
      try{if(rosterAccountId)sessionStorage.setItem(`ashen-active:${rosterAccountId}`,character.id);}catch{}
      const card=renderCharacter(character);
      $('roster').replaceChildren(card);
      await loadCombatPanel(card.querySelector('.combat-panel'));
    }else $('roster').replaceChildren(node('p','No adventurers yet. Create your first character.','muted'));
    if(generation!==rosterRequest)return;
    $('slots').textContent=`${data.characters.length} / ${data.maxCharacters} character slots used`;
    $('new-character').hidden=data.characters.length>=data.maxCharacters;
    if(!data.characters.length&&!characterDialog.open)characterDialog.showModal();
  }finally{if(generation===rosterRequest){rosterBusy=false;syncCharacterSwitch();}}
}
$('character-switch').addEventListener('change',async()=>{
  const picker=$('character-switch'),id=picker.value;
  if(rosterBusy||creatingCharacter||combatPending.size||equipmentPending.size){picker.value=activeCharacterId;return;}
  try{await refreshCharacters(id);$('characters-panel').scrollIntoView({block:'start',behavior:'instant'});}
  catch(error){picker.value=activeCharacterId;message.textContent='Could not switch adventurers. Try again.';console.error('Character switch failed:',error);const panel=$('roster').querySelector('.combat-panel');if(panel)showCombatRefreshError(panel,error);}
});
classSelect.addEventListener('change',renderPreview);
$('new-character').addEventListener('click',()=>{if(!rosterBusy&&!creatingCharacter&&!combatPending.size&&!equipmentPending.size&&!characterDialog.open)characterDialog.showModal();});
$('close-character-dialog').addEventListener('click',()=>characterDialog.close());
characterForm.addEventListener('submit',async e=>{
  e.preventDefault();if(creatingCharacter||rosterBusy||combatPending.size||equipmentPending.size||!characterForm.reportValidity())return;
  creatingCharacter=true;syncCharacterSwitch();
  buttons.forEach(b=>b.disabled=true);characterMessage.textContent='Creating adventurer…';
  try{
    const response=await fetch('/api/characters',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:$('character-name').value,classId:classSelect.value})});
    const result=await response.json();
    if(!response.ok)console.warn('Game action rejected:',path,response.status,result.error??'unknown');
    if(response.status===401){await refresh();return;}
    if(!response.ok){characterMessage.textContent=({name_unavailable:'That character name is already taken.',character_limit:'All character slots are occupied.',invalid_input:'Check the character name and class.'})[result.error]??'Could not create character.';return;}
    $('character-name').value='';characterDialog.close();await refreshCharacters(result.character.id);$('characters-panel').scrollIntoView({block:'start',behavior:'instant'});message.textContent='Adventurer created.';
  }catch{characterMessage.textContent='Local character service unavailable. Refresh to check your roster before retrying.';}
  finally{creatingCharacter=false;buttons.forEach(b=>b.disabled=false);syncCharacterSwitch();}
});

function updateDeleteConfirmation(){
  $('delete-hero-submit').disabled=deletingHero||!deleteTarget||$('delete-hero-name').value!==deleteTarget.name||!$('delete-hero-ack').checked;
}
$('manage-hero').addEventListener('click',()=>{
  if(rosterBusy||creatingCharacter||combatPending.size||equipmentPending.size||!activeHeroSummary)return;
  deleteTarget={...activeHeroSummary};$('delete-hero-form').reset();$('delete-hero-message').textContent='';
  $('delete-hero-summary').textContent=`${deleteTarget.name} · Level ${deleteTarget.level} ${deleteTarget.className}`;
  updateDeleteConfirmation();deleteHeroDialog.showModal();
});
$('delete-hero-name').addEventListener('input',updateDeleteConfirmation);
$('delete-hero-ack').addEventListener('change',updateDeleteConfirmation);
$('cancel-hero-delete').addEventListener('click',()=>{if(!deletingHero)deleteHeroDialog.close();});
deleteHeroDialog.addEventListener('cancel',event=>{if(deletingHero)event.preventDefault();});
$('delete-hero-form').addEventListener('submit',async event=>{
  event.preventDefault();updateDeleteConfirmation();
  if($('delete-hero-submit').disabled||!deleteTarget||deleteTarget.id!==activeCharacterId||rosterBusy||creatingCharacter||combatPending.size||equipmentPending.size)return;
  const target={...deleteTarget};
  if(!confirm(`Final confirmation: permanently delete ${target.name}? This cannot be undone.`))return;
  deletingHero=true;rosterBusy=true;syncCharacterSwitch();updateDeleteConfirmation();$('cancel-hero-delete').disabled=true;
  $('delete-hero-message').textContent='Removing adventurer…';
  try{
    const response=await fetch('/api/characters/delete',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({characterId:target.id,confirmName:target.name,confirmDelete:true})});
    if(response.status===401){deleteHeroDialog.close();await refresh();return;}
    const result=await response.json();
    if(!response.ok){$('delete-hero-message').textContent=result.error==='confirmation_mismatch'?'Name does not match. Refresh and try again.':'Deletion was not completed. Refresh to check your roster.';return;}
    for(const state of [lastRenderedTurns,worldMapModes,selectedAreas,activeGameTabs,towerPageStates,campStates,pendingVictories])state.delete(target.id);
    deleteTarget=null;deleteHeroDialog.close();activeCharacterId=null;await refreshCharacters();message.textContent=`${target.name} was deleted.`;
  }catch{$('delete-hero-message').textContent='Connection interrupted. Refresh to check your roster before retrying.';if(!deleteHeroDialog.open)message.textContent='Refresh to confirm your roster.';}
  finally{deletingHero=false;rosterBusy=false;$('cancel-hero-delete').disabled=false;updateDeleteConfirmation();syncCharacterSwitch();}
});

const battleHeroFiles = Object.freeze({
  warrior:'hero-warrior-battle.webp', mage:'hero-mage-battle.webp', ranger:'hero-ranger-battle.webp',
  assassin:'hero-assassin-cutout.svg', necromancer:'hero-necromancer-battle.webp', paladin:'hero-paladin-battle.webp'
});
const premiumBattleClasses=Object.freeze(['warrior','mage','ranger','necromancer','paladin']);
const premiumBasicFx=Object.freeze({warrior:'melee',mage:'arcane',ranger:'piercing',necromancer:'soul',paladin:'radiant'});

const expandedEnemyIds=Object.freeze([
  'cinderback_boar','emberwing_harrier','blackbark_husk','briarhorn_stag','dreadmaw_bear',
  'fen_leech','rotspore_crawler','drowned_revenant','bogscale_basilisk','mirehide_behemoth',
  'ruin_skulker','ironbound_marauder','ashen_crossbowman','hexbound_sentry','ruinblade_captain',
  'needlewing_moth','bramble_gnasher','vinebound_horror','thornback_mantis','briarheart_colossus',
  'barrow_wraith','crypt_scarab','bonebound_archer','sepulcher_knight','pale_castellan','frostveil_prowler','rimebound_raider','glasswing_drake','winterforged_sentinel','frostgate_regent','glacier_fang','shardwing_harrier','rimeclad_giant','crevasse_wraith','glacier_tyrant','citadel_snowguard','frozen_spellweaver','ironfrost_colossus','pale_royal_duelist','winter_crown','fissure_hellhound','slagborn_raider','magma_basilisk','cinderveil_sorcerer','fissure_overlord','obsidian_stalker','riftbound_executioner','voidglass_matriarch','hollowflame_oracle','obsidian_archon','abyssal_gatehound','riftseal_knight','abyssal_hexweaver','gatebound_behemoth','abyssal_gatekeeper','demon_ashmaw','demon_soulreaver','demon_bloodweaver','demon_iron_tyrant','demon_trial_sovereign'
]);
const expandedPremiumEnemyArt=Object.freeze({
  cinderback_boar:'mob-cinderback_boar-premium.webp',
  emberwing_harrier:'mob-emberwing_harrier-premium.webp',
  blackbark_husk:'mob-blackbark_husk-premium.webp',
  briarhorn_stag:'mob-briarhorn_stag-premium.webp',
  dreadmaw_bear:'mob-dreadmaw_bear-premium.webp',
  fen_leech:'mob-fen_leech-premium.webp',
  rotspore_crawler:'mob-rotspore_crawler-premium.webp',
  drowned_revenant:'mob-drowned_revenant-premium.webp',
  bogscale_basilisk:'mob-bogscale_basilisk-premium.webp',
  mirehide_behemoth:'mob-mirehide_behemoth-premium.webp',
  ruin_skulker:'mob-ruin_skulker-premium.webp',
  ironbound_marauder:'mob-ironbound_marauder-premium.webp',
  ashen_crossbowman:'mob-ashen_crossbowman-premium.webp',
  hexbound_sentry:'mob-hexbound_sentry-premium.webp',
  ruinblade_captain:'mob-ruinblade_captain-premium.webp',
  needlewing_moth:'mob-needlewing_moth-premium.webp',
  bramble_gnasher:'mob-bramble_gnasher-premium.webp',
  vinebound_horror:'mob-vinebound_horror-premium.webp',
  thornback_mantis:'mob-thornback_mantis-premium.webp',
  briarheart_colossus:'mob-briarheart_colossus-premium.webp',
  barrow_wraith:'mob-barrow_wraith-premium.webp',
  crypt_scarab:'mob-crypt_scarab-premium.webp',
  bonebound_archer:'mob-bonebound_archer-premium.webp',
  sepulcher_knight:'mob-sepulcher_knight-premium.webp',
  pale_castellan:'mob-pale_castellan-premium.webp',
  frostveil_prowler:'mob-frostveil_prowler-premium.webp',
  rimebound_raider:'mob-rimebound_raider-premium.webp',
  glasswing_drake:'mob-glasswing_drake-premium.webp',
  winterforged_sentinel:'mob-winterforged_sentinel-premium.webp',
  frostgate_regent:'mob-frostgate_regent-premium.webp',
  glacier_fang:'mob-glacier_fang-premium.webp',
  shardwing_harrier:'mob-shardwing_harrier-premium.webp',
  rimeclad_giant:'mob-rimeclad_giant-premium.webp',
  crevasse_wraith:'mob-crevasse_wraith-premium.webp',
  glacier_tyrant:'mob-glacier_tyrant-premium.webp',
  citadel_snowguard:'mob-citadel_snowguard-premium.webp',
  frozen_spellweaver:'mob-frozen_spellweaver-premium.webp',
  ironfrost_colossus:'mob-ironfrost_colossus-premium.webp',
  pale_royal_duelist:'mob-pale_royal_duelist-premium.webp',
  winter_crown:'mob-winter_crown-premium.webp',
  fissure_hellhound:'mob-fissure_hellhound-premium.webp',
  slagborn_raider:'mob-slagborn_raider-premium.webp',
  magma_basilisk:'mob-magma_basilisk-premium.webp',
  cinderveil_sorcerer:'mob-cinderveil_sorcerer-premium.webp',
  fissure_overlord:'mob-fissure_overlord-premium.webp',
  obsidian_stalker:'mob-obsidian_stalker-premium.webp',
  riftbound_executioner:'mob-riftbound_executioner-premium.webp',
  voidglass_matriarch:'mob-voidglass_matriarch-premium.webp',
  hollowflame_oracle:'mob-hollowflame_oracle-premium.webp',
  obsidian_archon:'mob-obsidian_archon-premium.webp',
  abyssal_gatehound:'mob-abyssal_gatehound-premium.webp',
  riftseal_knight:'mob-riftseal_knight-premium.webp',
  abyssal_hexweaver:'mob-abyssal_hexweaver-premium.webp',
  gatebound_behemoth:'mob-gatebound_behemoth-premium.webp',
  abyssal_gatekeeper:'mob-abyssal_gatekeeper-premium.webp',
  demon_ashmaw:'mob-demon_ashmaw-premium.webp',
  demon_soulreaver:'mob-demon_soulreaver-premium.webp',
  demon_bloodweaver:'mob-demon_bloodweaver-premium.webp',
  demon_iron_tyrant:'mob-demon_iron_tyrant-premium.webp',
  demon_trial_sovereign:'mob-demon_trial_sovereign-premium.webp'
});
const expandedEnemyArt=Object.freeze(Object.fromEntries(expandedEnemyIds.map(id=>[id,expandedPremiumEnemyArt[id]??`mob-${id}-placeholder.svg`])));
const towerEnemyIds=Object.freeze([
  'tower_ashbound_acolyte','tower_rift_hound','tower_ironroot_sentinel','tower_ember_hexer',
  'tower_gilded_executioner','tower_voidfang_stalker','tower_soulbound_duelist','tower_ashen_warlock',
  'tower_graveglass_juggernaut','tower_ascendant_warden'
]);
const sanctumEnemyIds=Object.freeze(["tower_hollow_sentry","tower_veil_weaver","tower_ossuary_hound","tower_rune_carver","tower_hollow_inquisitor","tower_cinder_seraph","tower_mirror_wraith","tower_obsidian_guard","tower_rift_oracle","tower_sanctum_reaver","tower_ashen_manticore","tower_dusk_paladin","tower_void_archon","tower_thronekeeper","tower_hollow_sovereign"]);
const sanctumPremiumIds=new Set(sanctumEnemyIds);
const spireEnemyIds=Object.freeze(["tower_frostbound_sentinel", "tower_riftclaw_beast", "tower_glacial_confessor", "tower_voidforged_knight", "tower_frozen_dreadlord"]);
const bastionEnemyIds=Object.freeze(["tower_ashen_justiciar", "tower_abyssal_harbinger", "tower_rune_devourer", "tower_obsidian_judicator", "tower_sundered_regent"]);
const emberThroneEnemyIds=Object.freeze(["tower_emberbound_vanguard", "tower_soulfire_witch", "tower_onyx_behemoth", "tower_eclipse_knight", "tower_cinder_king"]);
const astralCitadelEnemyIds=Object.freeze(["tower_astral_sentinel", "tower_starfall_huntress", "tower_celestial_devourer", "tower_eclipsed_archon", "tower_astral_sovereign"]);
const eternalSummitEnemyIds=Object.freeze(["tower_eternal_warden", "tower_nightmare_seraph", "tower_worldbreaker", "tower_oblivion_reaper", "tower_eternal_monarch"]);
const towerEnemyArt=Object.freeze({...Object.fromEntries(eternalSummitEnemyIds.map(id=>[id,`mob-${id}-premium.webp`])),...Object.fromEntries(astralCitadelEnemyIds.map(id=>[id,`mob-${id}-premium.webp`])),...Object.fromEntries(emberThroneEnemyIds.map(id=>[id,`mob-${id}-premium.webp`])),...Object.fromEntries(bastionEnemyIds.map(id=>[id,`mob-${id}-premium.webp`])),...Object.fromEntries(spireEnemyIds.map(id=>[id,`mob-${id}-premium.webp`])),...Object.fromEntries(towerEnemyIds.map(id=>[id,`mob-${id}-premium.webp`])),...Object.fromEntries(sanctumEnemyIds.map(id=>[id,`mob-${id}-${sanctumPremiumIds.has(id)?'premium.webp':'placeholder.svg'}`]))});
const battleEnemyFiles = Object.freeze({
  ash_wolf:'mob-ash-wolf-premium.webp', mire_slime:'mob-mire-slime-premium.webp',
  // The selection cards must preview the same full-body cutouts used in battle.
  hollow_bandit:'mob-hollow-bandit-realistic.png', thorn_stalker:'mob-thorn-stalker-realistic.png',
  grave_warden:'mob-grave-warden-realistic.png',ascension_guardian:'mob-ascension_guardian-premium.webp',vault_crystal_sentinel:'mob-vault_crystal_sentinel-premium.webp',vault_geode_guardian:'mob-vault_geode_guardian-premium.webp',vault_prismatic_colossus:'mob-vault_prismatic_colossus-premium.webp', ...expandedEnemyArt, ...towerEnemyArt
});
const battleEnemySceneFiles=Object.freeze({...battleEnemyFiles});
const battleEnemyFallbacks=Object.freeze({
  ash_wolf:'/art/mob-ash-wolf-scene.svg',mire_slime:'/art/mob-mire-slime-scene.svg',
  hollow_bandit:'/art/mob-hollow-bandit-premium.webp',thorn_stalker:'/art/mob-thorn-stalker-premium.webp',
  grave_warden:'/art/mob-grave-warden-realistic.png',
  ascension_guardian:'/art/mob-ascension_guardian-placeholder.svg',
  ...Object.fromEntries([...expandedEnemyIds,...towerEnemyIds,...sanctumEnemyIds,...spireEnemyIds,...bastionEnemyIds,...emberThroneEnemyIds,...astralCitadelEnemyIds,...eternalSummitEnemyIds].map(id=>[id,`/art/mob-${id}-placeholder.svg`]))
});
const battleArtPath=(kind,id)=>kind==='hero'?`/art/${battleHeroFiles[id]}`:`/art/${battleEnemySceneFiles[id]}`;
const enemyCardArtPath=id=>`/art/${battleEnemyFiles[id]}`;
const enemyAttackFx=Object.freeze({ash_wolf:'claw',mire_slime:'acid',hollow_bandit:'steel',thorn_stalker:'thorn',grave_warden:'rune'});
const abilityFx = Object.freeze({
  shieldbreaker:'breaker', arcane_bolt:'arcane', piercing_shot:'piercing',
  shadow_strike:'shadow', soul_drain:'soul', radiant_smite:'radiant',
  guarded_slash:'breaker', frost_lance:'arcane', pinning_shot:'piercing', veil_cut:'shadow', night_pierce:'shadow', bone_spear:'soul', aegis_strike:'radiant',
  sundering_cleave:'breaker', runic_burst:'arcane', eagle_eye_shot:'piercing', grave_rupture:'soul', judgment_strike:'radiant',
  phantom_execution:'shadow', iron_dominion:'breaker', astral_overload:'arcane', horizon_breaker:'piercing', soul_requiem:'soul', celestial_verdict:'radiant'
});

const advancedAbilityArtFiles=Object.freeze({phantom_execution:'skill-phantom_execution.webp',iron_dominion:'skill-iron_dominion.webp',astral_overload:'skill-astral_overload.webp',horizon_breaker:'skill-horizon_breaker.webp',soul_requiem:'skill-soul_requiem.webp',celestial_verdict:'skill-celestial_verdict.webp'});
const advancedAbilityArt=id=>Object.hasOwn(advancedAbilityArtFiles,id)?`/art/${advancedAbilityArtFiles[id]}`:null;

const assassinPoseFiles = Object.freeze({
  idle:'hero-assassin-idle.png',
  attack:'hero-assassin-attack.png',
  ability:'hero-assassin-shadow-strike.png',
  combo:'hero-assassin-combo.png',
  hurt:'hero-assassin-hurt.png',
  victory:'hero-assassin-victory.png',
  defeat:'hero-assassin-defeat.png',
  flee:'hero-assassin-run.png'
});
const assassinStaticPoseFiles = Object.freeze({
  idle:'hero-assassin-idle-static.png',
  attack:'hero-assassin-attack-static.png',
  ability:'hero-assassin-victory.png',
  combo:'hero-assassin-hurt-static.png',
  hurt:'hero-assassin-hurt-static.png',
  victory:'hero-assassin-victory.png',
  defeat:'hero-assassin-defeat.png',
  flee:'hero-assassin-run-static.png'
});
const assassinAbilityPoses=Object.freeze({
  shadow_strike:{file:'hero-assassin-shadow-strike-full.png',name:'Shadow Strike',duration:745},
  veil_cut:{file:'hero-assassin-veil-cut-full.png',name:'Veil Cut',duration:860}
});
function makeAssassinPose(name,motion='idle',abilityId='none',status='active',animate=false,effectId=null){
  const reducedMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false;
  let file=assassinPoseFiles[motion]??assassinPoseFiles.idle;
  if(motion==='ability')file=abilityId==='shadow'?'hero-assassin-shadow-strike.png':'hero-assassin-attack.png';
  if(motion==='combo')file=abilityId==='shadow'?'hero-assassin-shadow-combo.png':'hero-assassin-combo.png';
  if(status==='victory'&&animate&&(motion==='attack'||motion==='ability')){
    file=abilityId==='shadow'?'hero-assassin-shadow-victory.png':'hero-assassin-attack-victory.png';
  }
  if(status==='defeat'&&animate&&motion==='defeat')file='hero-assassin-defeat-sequence.png';
  if(reducedMotion){
    file=status==='victory'?'hero-assassin-victory.png':
      status==='defeat'?'hero-assassin-defeat.png':
      status==='fled'?'hero-assassin-run-static.png':
      (assassinStaticPoseFiles[motion]??assassinStaticPoseFiles.idle);
  }
  // Stage 09.5d.6: keep the legacy files as recovery/failure fallbacks, but
  // use the new aligned dagger poses for guard and all confirmed strike routes.
  const legacyFile=file;
  const strikePose=['attack','ability','combo'].includes(motion);
  const striking=animate&&!reducedMotion&&strikePose;
  const premium=striking||motion==='idle'||motion==='victory'||strikePose;
  const abilityPose=striking&&Object.hasOwn(assassinAbilityPoses,effectId)?assassinAbilityPoses[effectId]:null;
  if(premium)file=striking?(abilityPose?.file??(abilityId==='shadow'||motion==='ability'?'hero-assassin-premium-shadow.png':'hero-assassin-premium-slash.png')):'hero-assassin-premium-guard.png';
  const cacheKey=striking?`?play=${makeAssassinPose.serial=(makeAssassinPose.serial??0)+1}`:'';
  const labels={
    idle:'standing guard',attack:'dual-dagger attack',ability:'Shadow Strike',
    combo:'attack and recoil',hurt:'hit reaction',victory:'victory stance',
    defeat:'defeat pose',flee:'escape run'
  };
  const label=abilityPose?.name??labels[motion]??'battle pose';
  const pose=image(`/art/${file}${cacheKey}`,`${name} ${label}`,'battle-sprite actor-art assassin-pose',`/art/${premium?legacyFile:'hero-assassin-idle-static.png'}`);
  pose.loading='eager';pose.decoding='async';pose.draggable=false;pose.dataset.motion=motion;pose.dataset.keyframes=striking?'true':'false';
  if(abilityPose)pose.dataset.sequenceDuration=String(abilityPose.duration);
  pose.setAttribute('aria-label',`${name}: ${label}`);
  return pose;
}
function returnAssassinToIdle(actor,pose,name,motion,abilityId,status,animate){
  if(!animate||status!=='active'||!['attack','ability','combo','hurt'].includes(motion))return;
  // The new single-play APNG ends on the exact new guard; don't cut off its frames.
  const keyframed=pose.dataset.keyframes==='true';
  const legacyDuration=motion==='combo'?(abilityId==='shadow'?1530:1790):
    motion==='ability'?(abilityId==='shadow'?1045:1110):motion==='attack'?1110:580;
  const idleAsset='/art/hero-assassin-premium-guard.png';
  let armed=false;
  const beginReturn=()=>{
    if(armed)return;armed=true;
    const duration=keyframed&&!pose.dataset.fallbackUsed
      ? Number(pose.dataset.sequenceDuration)||(motion==='combo'?legacyDuration:abilityId==='shadow'?745:570)
      : legacyDuration;
    window.setTimeout(()=>{
      if(!pose.isConnected)return;
      pose.src=idleAsset;
      pose.dataset.motion='idle';pose.dataset.keyframes='false';
      pose.alt=`${name} standing guard`;
      pose.setAttribute('aria-label',`${name}: standing guard`);
      actor.dataset.motion='idle';
      const battlefield=actor.closest('.battlefield');
      if(battlefield?.dataset.ability==='shadow')battlefield.dataset.ability='none';
    },duration+100);
  };
  if(pose.complete&&pose.naturalWidth>0)beginReturn();
  else {pose.addEventListener('load',beginReturn,{once:true});pose.addEventListener('error',beginReturn,{once:true});}
}
// Warrior animation: genuine keyframes, one playback per confirmed action.
function makeWarriorPose(name,motion,abilityId,status,animate,effectId=null){
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false;
  const swinging=animate&&!reduced&&['attack','ability','combo'].includes(motion);
  const special=motion==='ability'||abilityId==='breaker';
  const legacyFile=swinging?(special?'hero-warrior-shieldbreaker.png':'hero-warrior-swing.png'):'hero-warrior-guard.png';
  const technique=swinging&&special?(effectId==='guarded_slash'?'guarded-slash':effectId==='shieldbreaker'?'shieldbreaker':null):null;
  const file=technique?`hero-warrior-${technique}-full.png`:legacyFile;
  // Distinct URL per accepted action avoids sharing the playback clock of a cached APNG.
  const serial=swinging?`?play=${makeWarriorPose.serial=(makeWarriorPose.serial??0)+1}`:'';
  const label=swinging?(special?(technique==='guarded-slash'?'Guarded Slash':'Shieldbreaker'):'sword swing'):'standing guard';
  const fallback=technique?`/art/${legacyFile}${serial}`:'/art/hero-warrior-battle.webp';
  const art=image(`/art/${file}${serial}`,`${name} ${label}`,'battle-sprite actor-art premium-hero-sprite warrior-pose',fallback);
  art.loading='eager';art.decoding='async';art.draggable=false;art.dataset.motion=motion;art.dataset.keyframes=swinging?'true':'false';
  return art;
}
// Mage: aligned casting poses with separate normal and charged timing.
function makeMagePose(name,motion,abilityId,status,animate,effectId=null){
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false;
  const casting=animate&&!reduced&&['attack','ability','combo'].includes(motion);
  const special=motion==='ability'||abilityId==='arcane';
  const legacyFile=casting?(special?'hero-mage-arcane-bolt.png':'hero-mage-cast.png'):'hero-mage-guard.png';
  const techniques={
    arcane_bolt:{file:'hero-mage-arcane-bolt-full.png',label:'Arcane Bolt'},
    frost_lance:{file:'hero-mage-frost-lance-full.png',label:'Frost Lance'}
  };
  const technique=casting&&special&&Object.hasOwn(techniques,effectId)?techniques[effectId]:null;
  const file=technique?.file??legacyFile;
  const serial=casting?`?play=${makeMagePose.serial=(makeMagePose.serial??0)+1}`:'';
  const label=technique?.label??(casting?(special?'Arcane Bolt':'staff cast'):'standing guard');
  const fallback=technique?`/art/${legacyFile}${serial}`:'/art/hero-mage-battle.webp';
  const art=image(`/art/${file}${serial}`,`${name} ${label}`,'battle-sprite actor-art premium-hero-sprite mage-pose',fallback);
  art.loading='eager';art.decoding='async';art.draggable=false;art.dataset.motion=motion;art.dataset.keyframes=casting?'true':'false';
  return art;
}
// Ranger: six aligned archery poses and separate release timing.
function makeRangerPose(name,motion,abilityId,status,animate,effectId=null){
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false;
  const shooting=animate&&!reduced&&['attack','ability','combo'].includes(motion);
  const special=motion==='ability'||abilityId==='piercing';
  const legacyFile=shooting?(special?'hero-ranger-piercing-shot.png':'hero-ranger-shot.png'):'hero-ranger-guard.png';
  const techniques={
    piercing_shot:{file:'hero-ranger-piercing-shot-full.png',label:'Piercing Shot'},
    pinning_shot:{file:'hero-ranger-pinning-shot-full.png',label:'Pinning Shot'}
  };
  const technique=shooting&&special&&Object.hasOwn(techniques,effectId)?techniques[effectId]:null;
  const file=technique?.file??legacyFile;
  const serial=shooting?`?play=${makeRangerPose.serial=(makeRangerPose.serial??0)+1}`:'';
  const label=technique?.label??(shooting?(special?'Piercing Shot':'bow shot'):'standing guard');
  const fallback=technique?`/art/${legacyFile}${serial}`:'/art/hero-ranger-battle.webp';
  const art=image(`/art/${file}${serial}`,`${name} ${label}`,'battle-sprite actor-art premium-hero-sprite ranger-pose',fallback);
  art.loading='eager';art.decoding='async';art.draggable=false;art.dataset.motion=motion;art.dataset.keyframes=shooting?'true':'false';
  return art;
}
// Necromancer: aligned spectral casting poses, with a longer Soul Drain charge.
function makeNecromancerPose(name,motion,abilityId,status,animate,effectId=null){
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false;
  const casting=animate&&!reduced&&['attack','ability','combo'].includes(motion);
  const special=motion==='ability'||abilityId==='soul';
  const legacyFile=casting?(special?'hero-necromancer-soul-drain.png':'hero-necromancer-cast.png'):'hero-necromancer-guard.png';
  const techniques={
    soul_drain:{file:'hero-necromancer-soul-drain-full.png',label:'Soul Drain'},
    bone_spear:{file:'hero-necromancer-bone-spear-full.png',label:'Bone Spear'}
  };
  const technique=casting&&special&&Object.hasOwn(techniques,effectId)?techniques[effectId]:null;
  const file=technique?.file??legacyFile;
  const serial=casting?`?play=${makeNecromancerPose.serial=(makeNecromancerPose.serial??0)+1}`:'';
  const label=technique?.label??(casting?(special?'Soul Drain':'spectral cast'):'standing guard');
  const fallback=technique?`/art/${legacyFile}${serial}`:'/art/hero-necromancer-battle.webp';
  const art=image(`/art/${file}${serial}`,`${name} ${label}`,'battle-sprite actor-art premium-hero-sprite necromancer-pose',fallback);
  art.loading='eager';art.decoding='async';art.draggable=false;art.dataset.motion=motion;art.dataset.keyframes=casting?'true':'false';
  return art;
}
function makePaladinPose(name,motion,abilityId,status,animate,effectId=null){
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false;
  const striking=animate&&!reduced&&['attack','ability','combo'].includes(motion);
  const special=motion==='ability'||abilityId==='radiant';
  const legacyFile=striking?(special?'hero-paladin-radiant-smite.png':'hero-paladin-strike.png'):'hero-paladin-guard.png';
  const techniques={
    radiant_smite:{file:'hero-paladin-radiant-smite-full.png',label:'Radiant Smite'},
    aegis_strike:{file:'hero-paladin-aegis-strike-full.png',label:'Aegis Strike'}
  };
  const technique=striking&&special&&Object.hasOwn(techniques,effectId)?techniques[effectId]:null;
  const file=technique?.file??legacyFile;
  const serial=striking?`?play=${makePaladinPose.serial=(makePaladinPose.serial??0)+1}`:'';
  const label=technique?.label??(striking?(special?'Radiant Smite':'sword strike'):'standing guard');
  const fallback=technique?`/art/${legacyFile}${serial}`:'/art/hero-paladin-battle.webp';
  const art=image(`/art/${file}${serial}`,`${name} ${label}`,'battle-sprite actor-art premium-hero-sprite paladin-pose',fallback);
  art.loading='eager';art.decoding='async';art.draggable=false;art.dataset.motion=motion;art.dataset.keyframes=striking?'true':'false';
  return art;
}
function makeBattleActor(kind,id,name,label,motion='idle',abilityId='none',status='active',animate=false,effectId=null){
  const actor=node('div',undefined,`battle-combatant battle-${kind} battle-${kind}-${id}`);
  actor.dataset.motion=motion;
  if(kind==='hero')actor.dataset.classId=id;
  else actor.dataset.enemyId=id;
  if(kind==='hero'&&id==='assassin'){
    actor.classList.add('battle-hero-assassin');
    const pose=makeAssassinPose(name,motion,abilityId,status,animate,effectId);
    actor.append(pose);
    returnAssassinToIdle(actor,pose,name,motion,abilityId,status,animate);
  }else if(kind==='hero'&&id==='warrior'){
    actor.classList.add('premium-battle-hero','warrior-keyframe-hero');
    const pose=makeWarriorPose(name,motion,abilityId,status,animate,effectId);
    pose.addEventListener('error',()=>{actor.append(node('small','Warrior animation unavailable · reinstall latest patch','battle-art-warning'));},{once:true});
    actor.append(pose);
  }else if(kind==='hero'&&id==='mage'){
    actor.classList.add('premium-battle-hero','mage-keyframe-hero');
    const pose=makeMagePose(name,motion,abilityId,status,animate,effectId);
    pose.addEventListener('error',()=>{actor.append(node('small','Mage animation unavailable · reinstall latest patch','battle-art-warning'));},{once:true});
    actor.append(pose);
  }else if(kind==='hero'&&id==='ranger'){
    actor.classList.add('premium-battle-hero','ranger-keyframe-hero');
    const pose=makeRangerPose(name,motion,abilityId,status,animate,effectId);
    pose.addEventListener('error',()=>{actor.append(node('small','Ranger animation unavailable · reinstall latest patch','battle-art-warning'));},{once:true});
    actor.append(pose);
  }else if(kind==='hero'&&id==='necromancer'){
    actor.classList.add('premium-battle-hero','necromancer-keyframe-hero');
    const pose=makeNecromancerPose(name,motion,abilityId,status,animate,effectId);
    pose.addEventListener('error',()=>{actor.append(node('small','Necromancer animation unavailable · reinstall latest patch','battle-art-warning'));},{once:true});
    actor.append(pose);
  }else if(kind==='hero'&&id==='paladin'){
    actor.classList.add('premium-battle-hero','paladin-keyframe-hero');
    const pose=makePaladinPose(name,motion,abilityId,status,animate,effectId);
    pose.addEventListener('error',()=>{actor.append(node('small','Paladin animation unavailable · reinstall latest patch','battle-art-warning'));},{once:true});
    actor.append(pose);
  }else{
    const art=image(battleArtPath(kind,id),`${name} artwork`,'battle-sprite actor-art',kind==='enemy'?battleEnemyFallbacks[id]:`/art/hero-${id}-portrait.webp`);
    art.loading='eager';art.decoding='async';
    art.dataset.motion=motion;
    if(kind==='enemy'&&id==='ash_wolf'){
      art.loading='eager';art.decoding='async';
      art.addEventListener('error',()=>{art.src='/art/mob-ash-wolf-scene.svg';},{once:true});
    }
    if(kind==='hero'&&premiumBattleClasses.includes(id)){
      actor.classList.add('premium-battle-hero');
      art.classList.add('premium-hero-sprite');art.draggable=false;
      art.addEventListener('error',()=>{actor.append(node('small','Battle artwork unavailable · reinstall latest patch','battle-art-warning'));},{once:true});
      if(animate&&status==='active'&&['attack','ability','combo','hurt'].includes(motion)){
        art.addEventListener('animationend',()=>{if(!art.isConnected)return;art.dataset.motion='idle';actor.dataset.motion='idle';},{once:true});
      }
    }
    actor.append(art);
    if(kind==='enemy'&&expandedEnemyIds.includes(id)&&!expandedPremiumEnemyArt[id])actor.append(node('small','TEMPORARY ART','battle-placeholder-label'));
  }
  const shadow=node('span',undefined,'actor-ground-shadow');
  shadow.setAttribute('aria-hidden','true');
  actor.append(shadow,node('strong',label,'battle-name'));
  return actor;
}
function damageFrom(line){
  const match=typeof line==='string'?line.match(/(\d+)\s+damage/i):null;
  return match?Number(match[1]):null;
}
function deriveBattleBeat(encounter,ability,animate){
  if(!encounter)return {type:'idle',heroMotion:'idle',enemyMotion:'idle',retaliation:'none',abilityId:'none',banner:''};
  const lines=Array.isArray(encounter.lastEvents)?encounter.lastEvents:[];
  const abilityLine=ability?lines.find(line=>line.startsWith(ability.name)&&line!==`${ability.name} misses.`):null;
  const basicLine=lines.find(line=>line.startsWith('You strike for')||line.startsWith('Critical hit! You deal'));
  const attackMiss=lines.includes('Your attack misses.');
  const abilityMiss=ability?lines.includes(`${ability.name} misses.`):false;
  const enemyHitLine=lines.find(line=>line.startsWith(`${encounter.enemy.name} hits you for `));
  const enemyMissLine=lines.find(line=>line.startsWith(`${encounter.enemy.name} misses.`));
  const actionLine=abilityLine||basicLine;
  const critical=!!actionLine&&/critical/i.test(actionLine);
  const outgoingDamage=damageFrom(actionLine);
  const incomingDamage=damageFrom(enemyHitLine);
  const retaliation=enemyHitLine?'hit':enemyMissLine?'miss':'none';
  let type='idle',heroMotion='idle',enemyMotion='idle';
  let banner='';
  if(encounter.status==='victory'){
    type=animate?'victory':'victory-static';
    heroMotion=abilityLine?'ability':basicLine?'attack':'victory';
    enemyMotion='defeat';
    banner='VICTORY';
  }else if(encounter.status==='defeat'){
    type=animate?'defeat':'defeat-static';
    heroMotion='defeat';
    enemyMotion='idle';
    banner='DEFEATED';
  }else if(encounter.status==='fled'){
    type=animate?'fled':'fled-static';
    heroMotion='flee';
    enemyMotion='idle';
    banner='YOU ESCAPED';
  }else if(animate){
    if(abilityLine||basicLine||attackMiss||abilityMiss){
      heroMotion=enemyHitLine&&outgoingDamage?'combo':abilityLine||abilityMiss?'ability':'attack';
      // A completed player action can be followed by the enemy's turn in the same
      // server response. Give the enemy a distinct counterattack state instead of
      // replaying the old single-image recoil/lunge as if it were one movement.
      enemyMotion=enemyHitLine&&outgoingDamage?'combo':enemyHitLine||enemyMissLine?'attack':outgoingDamage?'hurt':'idle';
      type=enemyHitLine||enemyMissLine?'retaliation':abilityLine||abilityMiss?'ability':'attack';
      banner=abilityLine?ability.name:abilityMiss?`${ability.name} · MISSED`:critical?'CRITICAL STRIKE':attackMiss?'ATTACK MISSED':'STRIKE';
    }else if(enemyHitLine||enemyMissLine){
      type='enemy-attack';
      heroMotion=enemyHitLine?'hurt':'idle';
      enemyMotion='attack';
      banner=enemyHitLine?'ENEMY STRIKE':'ENEMY MISSED';
    }
  }
  return {
    type,heroMotion,enemyMotion,retaliation,abilityId:abilityLine||abilityMiss?(abilityFx[ability?.id]??'arcane'):basicLine||attackMiss?'basic':'none',
    effectId:(abilityLine||abilityMiss)&&Object.hasOwn(abilityFx,ability?.id)?ability.id:null,
    outgoingDamage,incomingDamage,critical,banner,
    hasHeroAction:!!(abilityLine||basicLine||attackMiss||abilityMiss)
  };
}
function addBattleAtmosphere(battlefield){
  const atmosphere=node('div',undefined,'battle-atmosphere');
  const mistBack=node('div',undefined,'battle-mist battle-mist-back');
  const mistFront=node('div',undefined,'battle-mist battle-mist-front');
  const stageGlow=node('div',undefined,'battle-stage-glow');
  const embers=node('div',undefined,'battle-embers');
  embers.setAttribute('aria-hidden','true');
  for(let i=0;i<12;i++)embers.append(node('i'));
  battlefield.append(atmosphere,mistBack,mistFront,stageGlow,embers);
}
function addBattleEffect(battlefield,fx){
  if(!fx||fx==='none')return;
  const effect=node('div',undefined,`battle-fx fx-${fx}`);
  effect.setAttribute('aria-hidden','true');
  effect.append(node('i'),node('i'),node('i'));
  battlefield.append(effect);
}
// Stage 09.5e.15: canonical ability-specific choreography, separate from the
// legacy pose family. All geometry is authored locally; no event text is markup.
const abilityChoreography=Object.freeze({
  shieldbreaker:{color:'#ff8d40',release:280,impact:420,cast:'draw',trail:'<path d="M370 92 Q570 76 755 220 M435 75 Q612 130 733 244"/>',hit:'<path d="M740 130 L704 172 730 192 689 227 735 258 M740 130 L780 166 752 191 795 226 735 258 M730 192 L688 152 M752 191 L807 183"/><path d="M674 111 l-24 -16 M803 252 l27 23 M765 108 l12 -28"/>'},
  guarded_slash:{color:'#ffad65',release:280,impact:420,cast:'draw',trail:'<path d="M410 235 Q570 90 755 180 Q620 110 480 256"/>',hit:'<path d="M700 130 L790 196 705 253"/>',guard:'<path d="M250 108 L330 137 322 217 Q304 257 250 279 Q196 257 178 217 L170 137 Z"/><path d="M250 129 V252 M193 174 H307"/>'},
  arcane_bolt:{color:'#4eb6ff',release:510,impact:890,cast:'fly',trail:'<circle cx="310" cy="190" r="24" fill="currentColor" fill-opacity=".45"/><circle cx="310" cy="190" r="12" fill="#fff"/><path d="M200 173 Q255 204 304 190 M220 215 Q263 182 304 190"/>',hit:'<circle cx="750" cy="190" r="52" stroke-dasharray="12 8"/><path d="M750 119 V153 M750 227 V262 M679 190 H715 M785 190 H821"/>'},
  frost_lance:{color:'#a4eaff',release:510,impact:890,cast:'fly',trail:'<path d="M222 197 L333 174 360 190 333 205 Z" fill="currentColor" fill-opacity=".5"/><path d="M248 190 H349 M281 177 L294 190 281 204"/>',hit:'<path d="M750 122 V258 M691 156 L809 224 M691 224 L809 156 M750 149 l-14 -14 M750 149 l14 -14 M750 231 l-14 14 M750 231 l14 14 M714 169 l-18 2 M786 211 l18 -2"/><circle cx="750" cy="190" r="62" stroke-dasharray="3 12"/>'},
  piercing_shot:{color:'#a6e66a',release:525,impact:805,cast:'fly',trail:'<path d="M198 190 H355 M326 176 L355 190 326 204 M209 190 l-18 -11 M209 190 l-18 11"/>',hit:'<circle cx="750" cy="190" r="42"/><path d="M686 190 H815 M750 132 V248 M724 165 L776 215 M724 215 L776 165"/>'},
  pinning_shot:{color:'#77e7a0',release:525,impact:805,cast:'fly',trail:'<path d="M190 173 H348 l-20 -12 M348 173 l-20 12 M205 211 H350 l-20 -12 M350 211 l-20 12"/>',hit:'<path d="M694 155 L770 198 754 180 M770 198 l-23 5 M702 230 L781 179 760 181 M781 179 l-8 22 M698 247 Q750 286 810 247"/><circle cx="750" cy="190" r="58" stroke-dasharray="9 10"/>'},
  shadow_strike:{color:'#cb83ff',release:170,impact:430,cast:'draw',trail:'<path d="M424 108 Q650 92 790 252 M444 276 Q650 278 789 115 M485 95 Q670 139 752 265"/>',hit:'<path d="M690 124 L804 258 M804 124 L690 258 M728 120 L768 260"/><circle cx="750" cy="190" r="50" stroke-dasharray="4 14"/>'},
  veil_cut:{color:'#a897f5',release:170,impact:430,cast:'draw',trail:'<path d="M410 252 Q566 74 795 146 Q635 122 450 273"/><path d="M440 265 Q590 194 718 145" stroke-dasharray="8 10"/>',hit:'<path d="M680 146 Q760 95 821 160 Q745 145 704 220 Q768 265 817 227 Q762 296 680 234 Z" fill="currentColor" fill-opacity=".13"/>',guard:'<path d="M165 235 Q211 101 319 119 Q249 141 235 222 Q264 269 342 248 Q263 302 165 235 Z" fill="currentColor" fill-opacity=".12"/>'},
  soul_drain:{color:'#49e4c4',release:500,impact:800,cast:'draw',trail:'<path d="M285 190 C375 83 604 296 750 190 M285 190 C415 294 599 80 750 190"/>',hit:'<circle cx="750" cy="190" r="61" stroke-dasharray="18 12"/><path d="M750 190 C804 124 841 230 750 243 C674 257 681 140 750 190"/>',guard:'',return:'<path d="M750 190 C590 90 420 296 285 190 M750 190 C600 280 428 90 285 190" stroke-dasharray="18 10"/>'},
  bone_spear:{color:'#97f3da',release:500,impact:800,cast:'fly',trail:'<path d="M190 190 L320 181 362 190 320 199 Z" fill="#e4e0c8"/><path d="M231 189 l-11 -12 M265 188 l-11 12 M299 185 l-11 -12"/>',hit:'<path d="M710 138 L738 178 717 189 750 202 728 245 M790 138 L762 178 783 189 750 202 772 245 M750 122 V160 M750 230 V259"/>'},
  radiant_smite:{color:'#ffe083',release:300,impact:400,cast:'draw',trail:'<path d="M750 24 V182 M730 78 L750 117 770 78 M704 104 H796" stroke-width="11"/>',hit:'<path d="M750 115 V265 M675 190 H825 M700 140 L800 240 M800 140 L700 240"/><circle cx="750" cy="190" r="67"/>'},
  aegis_strike:{color:'#f4d28c',release:300,impact:400,cast:'draw',trail:'<path d="M420 240 Q595 112 786 172 Q641 137 460 262"/>',hit:'<path d="M701 143 L750 126 799 143 791 213 Q776 239 750 251 Q724 239 709 213 Z"/><path d="M750 148 V227 M724 181 H776"/>',guard:'<path d="M250 90 L339 130 327 222 Q310 259 250 289 Q190 259 173 222 L161 130 Z"/><path d="M250 126 V252 M196 178 H304"/><circle cx="250" cy="190" r="105" stroke-dasharray="4 15"/>'}
});
function addAbilityEffect(battlefield,beat){
  const fx=Object.hasOwn(abilityChoreography,beat.effectId)?abilityChoreography[beat.effectId]:null;
  if(!fx)return false;
  const landed=Number.isFinite(beat.outgoingDamage)&&beat.outgoingDamage>0;
  const effect=node('div',undefined,`ability-cinematic ability-${beat.effectId}${landed?' ability-landed':' ability-missed'}${landed&&beat.critical?' ability-critical':''}`);
  effect.setAttribute('aria-hidden','true');
  effect.style.setProperty('--ability-color',fx.color);
  effect.style.setProperty('--ability-release',`${fx.release}ms`);
  effect.style.setProperty('--ability-impact',`${fx.impact}ms`);
  effect.style.setProperty('--ability-travel',`${Math.max(100,fx.impact-fx.release)}ms`);
  // Static, allowlisted SVG fragments only. Never interpolate server text.
  effect.innerHTML=`<svg viewBox="0 0 1000 400" preserveAspectRatio="none" focusable="false" aria-hidden="true"><g class="ability-trail ability-${fx.cast}">${fx.trail}</g>${landed?`<g class="ability-impact">${fx.hit}</g>${fx.guard&&beat.retaliation!=='none'?`<g class="ability-guard">${fx.guard}</g>`:''}${fx.return?`<g class="ability-return">${fx.return}</g>`:''}${beat.critical?'<g class="ability-crit-ring"><circle cx="750" cy="190" r="82" stroke-dasharray="3 12"/></g>':''}`:''}</svg>`;
  battlefield.append(effect);return true;
}
function addDamageNumber(battlefield,value,target,critical=false){
  if(!Number.isFinite(value)||value<=0)return;
  const damage=node('span',`-${value}`,`damage-number damage-${target}${critical?' critical':''}`);
  damage.setAttribute('aria-label',`${value} damage`);
  battlefield.append(damage);
}

function restoreScrollPosition(top){
  requestAnimationFrame(()=>window.scrollTo(0,Math.max(0,top)));
}
// Account for the sticky navigation and, during combat, sticky resource meters.
function jumpToPanelTarget(panel,target,behavior='instant'){
  if(!target?.isConnected)return;
  const nav=panel.querySelector('.adventure-hub');
  const vitals=panel.querySelector('.vitals');
  const active=!!panel.querySelector('.active-battle-layout');
  const navTop=nav?parseFloat(getComputedStyle(nav).top)||0:0;
  const offset=Math.max(navTop,active?(vitals?.offsetHeight??0):0)+(nav?.offsetHeight??0)+12;
  window.scrollTo({top:Math.max(0,window.scrollY+target.getBoundingClientRect().top-offset),behavior});
}
function celebrationSoundEnabled(){try{return localStorage.getItem('ashen-celebration-sound')!=='off';}catch{return false;}}
function prepareCelebrationAudio(){
  if(!celebrationSoundEnabled())return;
  try{const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;celebrationAudio??=new Audio();if(celebrationAudio.state==='suspended')celebrationAudio.resume().catch(()=>{});}catch{}
}
function playCelebrationSound(event){
  if(!celebrationSoundEnabled()||celebrationAudio?.state!=='running')return;
  try{const ctx=celebrationAudio,t=ctx.currentTime,notes=event.level?[392,523.25,659.25,783.99]:event.mastery?[440,554.37,659.25]:[523.25,659.25,783.99];
    notes.forEach((hz,i)=>{const osc=ctx.createOscillator(),gain=ctx.createGain(),start=t+i*.09;osc.type='sine';osc.frequency.value=hz;gain.gain.setValueAtTime(0,start);gain.gain.linearRampToValueAtTime(.055,start+.025);gain.gain.exponentialRampToValueAtTime(.001,start+.32);osc.connect(gain);gain.connect(ctx.destination);osc.start(start);osc.stop(start+.34);});
  }catch{}
}
// Presentation only: every accepted move is still validated by the server.
function cancelCombatRecovery(panel){
  const state=combatRecoveryStates.get(panel);
  if(state){clearTimeout(state.timer);state.queued=null;combatRecoveryStates.delete(panel);}
}
function combatVisualRecovery(data,beat,animate){
  if(!animate||data.encounter?.status!=='active'||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return 0;
  if(beat.type==='retaliation')return data.character.classId==='assassin'&&beat.abilityId!=='shadow'?1890:1720;
  if(beat.type==='enemy-attack')return 1000;
  if(beat.type==='ability'||beat.type==='attack')return 1340;
  return 0;
}
function buildCombatRecovery(panel,data,beat,animate){
  const remaining=Math.max(0,Number(data.fairPlay?.cooldownRemainingMs)||0);
  const serverWindow=Math.max(1,Number(data.fairPlay?.cooldownMs)||800);
  const duration=Math.max(remaining,combatVisualRecovery(data,beat,animate));
  const encounter=data.encounter;
  if(encounter?.status!=='active'&&!duration)return null;
  const section=node('div',undefined,'combat-recovery');section.setAttribute('aria-label','Combat recovery');
  const status=node('span',duration?'Recovering · next move':'Ready','combat-recovery-status');status.setAttribute('role','status');
  const track=node('span',undefined,'combat-recovery-track');track.setAttribute('aria-hidden','true');
  const fill=node('span',undefined,'combat-recovery-fill');track.append(fill);section.append(status,track);
  return {heroId:data.character.id,encounterId:encounter?.id,turn:encounter?.turn,active:encounter?.status==='active',duration,serverWindow,section,status,fill,queued:null,timer:null,readyAt:0};
}
function mountCombatRecovery(panel,state){
  cancelCombatRecovery(panel);if(!state)return;
  combatRecoveryStates.set(panel,state);state.readyAt=performance.now()+state.duration;
  state.fill.style.setProperty('--recovery-from',String(state.duration?Math.max(0,1-state.duration/Math.max(state.serverWindow,state.duration)):1));
  state.fill.style.setProperty('--recovery-duration',`${state.duration}ms`);
  const finish=()=>{
    if(combatRecoveryStates.get(panel)!==state)return;
    const expired=performance.now()-state.readyAt>1000;
    state.readyAt=0;state.status.textContent='Ready';state.fill.style.animation='none';state.fill.style.transform='scaleX(1)';
    const queued=state.queued;state.queued=null;state.section.classList.remove('has-queued-move');
    if(queued&&!expired&&document.visibilityState!=='hidden'&&panel.isConnected&&state.active&&activeCharacterId===state.heroId&&!rosterBusy&&!creatingCharacter&&!combatPending.has(state.heroId)&&!equipmentPending.has(state.heroId)&&!document.querySelector('dialog[open]'))postCombat('/api/combat/action',queued,panel);
  };
  if(state.duration>0)state.timer=setTimeout(finish,state.duration);else finish();
}
function deferCombatDuringRecovery(path,body,panel){
  const state=combatRecoveryStates.get(panel);if(!state||state.heroId!==body.characterId)return false;
  const action=path==='/api/combat/action',start=path==='/api/combat/start';
  if(action&&body.action==='flee'){state.queued=null;state.section.classList.remove('has-queued-move');return false;}
  if(!action&&!start)return false;
  const remaining=state.readyAt-performance.now();if(remaining<=0&&!state.queued)return false;
  const eligible=action&&state.active&&['attack','ability'].includes(body.action)&&body.encounterId===state.encounterId&&body.expectedTurn===state.turn;
  if(eligible&&document.visibilityState!=='hidden'&&remaining<=350&&remaining>0&&!state.queued){state.queued={...body};state.status.textContent=body.action==='ability'?'Special queued · next move':'Attack queued · next move';state.section.classList.add('has-queued-move');}
  else if(!state.queued)state.status.textContent=eligible?'Recovering · tap near the end to queue':'Recovering · wait for Ready';
  return true;
}

function milestoneTitle(event){return [event.advancement?`Class advancement · ${event.advancement.name}`:'',event.level?`Level ${event.level.from} → ${event.level.to}`:'',event.mastery?`${event.mastery.name} ${romanRank(event.mastery.to)}`:'',...(event.techniqueMasteries??[]).map(m=>`${m.name} ${romanRank(m.to)}`),...(event.achievements??[]).map(a=>a.title),...(event.rewards??[]).map(r=>r.name)].filter(Boolean).join(' · ');}
function buildMilestoneContent(event,history=false){
  const content=node('div',undefined,'milestone-card');
  content.append(node('p',history?'ADVENTURER JOURNAL · PAST MILESTONE':'YOUR LEGEND GROWS','kicker'));
  const emblem=node('div',event.level?String(event.level.to):'✦','milestone-emblem');emblem.setAttribute('aria-hidden','true');content.append(emblem);
  const heading=node('h2',event.advancement?'CLASS ADVANCEMENT!':event.level?'LEVEL UP!':event.mastery?'ABILITY MASTERY INCREASED':event.achievements?.length?'ACHIEVEMENT UNLOCKED':'RARE REWARD ACQUIRED');heading.id='milestone-heading';content.append(heading,node('p',`${event.heroName}${event.level?` · Level ${event.level.from} → ${event.level.to}`:''}`,'milestone-subtitle'));
  if(event.advancement){
    const a=event.advancement,base=a.baseClassId.charAt(0).toUpperCase()+a.baseClassId.slice(1),section=node('section',undefined,'milestone-upgrade advancement-milestone');
    section.append(node('p','PERMANENT CLASS MILESTONE','kicker'),node('h3',`${base} → ${a.name}`),node('p',a.level===null?'Historical advancement · exact level not recorded':`Advanced at level ${a.level}`,'muted'));
    const labels={strength:'Strength',dexterity:'Dexterity',intelligence:'Intelligence',vitality:'Vitality',maxHealth:'Maximum Health',maxMana:'Maximum Mana'};
    for(const [key,value] of Object.entries(a.bonuses))if(value>0)section.append(node('p',`+${value} ${labels[key]??key}`,'gold'));
    section.append(node('p',`Relic consumed: ${a.relicName}`),node('p','Ascension Guardian defeated · Class aura unlocked.','muted'));if(a.ability)section.append(node('h4',`New ability: ${a.ability.name} ${romanRank(a.ability.rank)}`),node('p',a.ability.description),node('p',`${a.ability.manaCost} MP per cast`,'gold'));content.append(section);
  }
  if(event.level){
    content.append(node('h3','Attribute increases'));
    const stats=node('div',undefined,'milestone-stats');const labels={maxHealth:'Maximum Health',maxMana:'Maximum Mana',strength:'Strength',dexterity:'Dexterity',intelligence:'Intelligence',vitality:'Vitality',weaponPower:'Weapon Power',defense:'Defense'};
    for(const change of event.level.stats){const row=node('div',undefined,'milestone-stat');row.append(node('span',labels[change.key]??change.key),node('small',`${change.from} → ${change.to}`),node('strong',`+${change.to-change.from}`));stats.append(row);}content.append(stats);
  }
  if(event.level){const l=event.level;const unlocks=node('section',undefined,'milestone-upgrade');unlocks.append(node('h3','New at this level'));
    if(l.skillPointsGained>0)unlocks.append(node('p',`+${l.skillPointsGained} skill point${l.skillPointsGained===1?'':'s'} · ${l.unspentSkillPoints} unspent`,'gold'));
    for(const a of l.techniques??[]){unlocks.append(node('strong',a.name),node('p',a.unlocked?a.description:`Level requirement met · Requires ${a.prerequisiteName} rank ${a.prerequisiteRank}.`,'muted'));}
    for(const n of l.newSkillNodes??[])unlocks.append(node('p',`${n.name} · level requirement met${n.prerequisiteName?` · Requires ${n.prerequisiteName} rank ${n.prerequisiteRank}`:''}`,'muted'));
    if(l.ascensionLevelReached)unlocks.append(node('p','Ascension level requirement met. Complete Shattered Glacier and accept the trial.','gold'));
    if(unlocks.children.length>1)content.append(unlocks);
  }
  for(const m of [event.mastery,...(event.techniqueMasteries??[])].filter(Boolean)){const section=node('section',undefined,'milestone-upgrade');section.append(node('p','ABILITY MASTERY INCREASED','kicker'),node('h3',`${m.name} ${romanRank(m.to)}`),node('p',`Rank ${romanRank(m.from)} → ${romanRank(m.to)} · Mastery power bonus +${m.oldPower}% → +${m.newPower}%`),node('p',`Mana cost: ${m.oldCost} → ${m.newCost} MP`),node('p',m.nextRankLevel?`Next mastery at level ${m.nextRankLevel}.`:'Maximum mastery achieved.','muted'));content.append(section);}
  for(const a of event.achievements??[]){const section=node('section',undefined,'milestone-upgrade');section.append(node('p','ACHIEVEMENT & TITLE EARNED','kicker'),node('h3',a.title),node('p',a.name),node('p',`${titleBonusText(a.bonuses)} when equipped. Select in Journal.`,'muted'));content.append(section);}
  for(const r of event.rewards??[]){const section=node('section',undefined,`milestone-upgrade rarity-${r.rarity}`);section.append(node('p',`${r.rarity.toUpperCase()} REWARD`,'kicker'),node('h3',r.name),node('p','Added to your inventory.','muted'));content.append(section);}
  return content;
}
function showMilestone(event,history=false){
  if(!event||event.characterId!==activeCharacterId)return;
  const dialog=$('milestone-dialog');if(!dialog||dialog.open)return;
  if(!history&&celebratedMilestones.has(event.id))return;
  $('milestone-content').replaceChildren(buildMilestoneContent(event,history));dialog.showModal();
  if(!history){celebratedMilestones.add(event.id);playCelebrationSound(event);}
}
$('milestone-continue').addEventListener('click',()=>$('milestone-dialog').close());

async function postCombat(path,body,panel){
  if(panel.dataset?.refreshFailed==='true'||combatPending.has(body.characterId)||deferCombatDuringRecovery(path,body,panel))return;
  if(path==='/api/combat/action'||path==='/api/combat/ascension-complete')prepareCelebrationAudio();
  combatPending.add(body.characterId);syncCharacterSwitch();
  const scrollTop=window.scrollY;
  const controls=[...panel.querySelectorAll('button')].filter(b=>!b.disabled);controls.forEach(b=>b.disabled=true);
  const recovery=combatRecoveryStates.get(panel);
  if(recovery){clearTimeout(recovery.timer);recovery.queued=null;recovery.readyAt=0;}
  const notice=recovery?.status??node('p','Resolving your action…','combat-notice');
  notice.textContent=path==='/api/combat/action'?'Resolving move…':'Resolving your action…';
  if(!recovery)panel.append(notice);
  try{
    const response=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),...(typeof AbortSignal==='undefined'?{}:{signal:AbortSignal.timeout(15000)})});
    const result=await response.json();
    if(!response.ok)console.warn('Game action rejected:',path,response.status,result.error??'unknown');
    if(response.status===401){await refresh();return;}
    if(!response.ok){
      const message=({vault_locked:'Finish the introductory route first.',vault_daily_claimed:'Both daily Vault rewards are claimed. Return after the UTC reset.',mail_day_changed:'A new UTC day has begun. Review the refreshed mail.',mail_already_claimed:'Today’s mail has already been claimed.',route_locked:'Complete the previous story encounter first.',area_locked:'Clear preceding encounters or areas first.',ascension_locked:'Clear Shattered Glacier and reach level 50 first.',ascension_already_completed:'Your class advancement is already complete.',ascension_already_accepted:'Your advancement quest is already accepted.',ascension_already_defeated:'You have already earned your class-change relic.',tower_locked:'Clear the first three expanded areas to unlock the Trial Tower.',tower_floor_locked:'Clear the previous floor before challenging this one.',area_content_pending:'Expanded creature artwork is still in development.',hunt_locked:'Reach that region on the World Map before accepting its bounty.',stale_turn:'The battle state changed. Refreshing…',encounter_active:'An encounter is already active.',recovery_required:'Recover at camp before fighting again.',ability_cooldown:'That ability is recovering. Use another move first.',insufficient_mana:'Not enough mana for that ability.',insufficient_gold:'Not enough Gold for that purchase or recovery service.',potion_empty:'You have no potions of that type.',potion_battle_limit:'You have used both potions allowed in this battle.',potion_stock_limit:'You can carry at most 99 of each potion.',restore_not_needed:'That resource does not need recovery.',encounter_finished:'That encounter has ended.',request_expired:'That encounter request was already processed. Refreshing your roster.',combat_cooldown:'Your hero is preparing the next move. Please try again in a moment.',activity_required:'Complete the activity check above before starting another repeat encounter.',activity_incorrect:'Not quite. A new gem check is ready in three seconds.',activity_retry:'Please wait three seconds before trying again.',activity_stale:'The activity check changed. Choose from the current gems.',activity_not_required:'No activity check is currently needed.',quest_day_changed:'A new UTC day has begun. The journal has been refreshed.',quest_week_changed:'A new UTC week has begun. The journal has been refreshed.',quest_unavailable:'This quest is incomplete or already claimed.',gem_stock_limit:'Gem storage is full. Free space before claiming.',title_locked:'Earn this achievement before equipping its title.',relic_locked:'Earn this relic before equipping it.',companion_locked:'Earn this companion before selecting it.',ability_level_locked:'Reach the required level to unlock this ability.',ability_prerequisite:'Train the required skill to rank III.',skill_stale_build:'Your build changed. Review the refreshed tree before resetting.',skill_reset_empty:'No invested skill points to reset.',skill_points_empty:'No skill points available.',skill_stale_rank:'Skill rank changed. Review the refreshed tree.',skill_prerequisite:'Train the preceding skill to rank III first.',skill_level_locked:'Reach the required level first.',skill_max_rank:'This skill is already at maximum rank.',invalid_skill:'This skill is not available to your class.'})[result.error]??'That action could not be completed.';
      await loadCombatPanel(panel);if(result.error==='combat_cooldown'){restoreScrollPosition(scrollTop);return;}const feedback=node('p',message,'combat-notice');feedback.setAttribute('role','status');panel.prepend(feedback);if(result.error?.startsWith('activity_'))requestAnimationFrame(()=>jumpToPanelTarget(panel,panel.querySelector('.fair-play-check')??feedback));else restoreScrollPosition(scrollTop);return;
    }
    if(path==='/api/combat/mail-claim')campState(body.characterId).feedback={kind:'success',text:result.events?.[0]??'Daily mail claimed.'};
    if(path==='/api/combat/potion-buy')campState(body.characterId).feedback={kind:'success',text:result.events?.[0]??'Potions purchased.'};
    const victory=path==='/api/combat/action'&&result.encounter?.status==='victory'&&result.reward;
    if(victory)rememberVictory(body.characterId,result);
    await loadCombatPanel(panel);
    if(path==='/api/combat/quest-claim'&&result.questReward){const r=result.questReward;const message=node('p',`Weekly Chronicle reward: ${r.gold} Gold, ${r.potions} Health and ${r.potions} Mana potions${r.gem?`, ${r.gem.name} ${r.gem.stars}★`:''}.`,'combat-notice');message.setAttribute('role','status');panel.prepend(message);}
    if(victory&&panel.querySelector('.battle-result-layout')){
      requestAnimationFrame(()=>jumpToPanelTarget(panel,panel.querySelector('.battle-result-layout')));
    }else if(path==='/api/combat/start'&&panel.querySelector('.active-battle-layout')){
      requestAnimationFrame(()=>jumpToPanelTarget(panel,panel.querySelector('.active-battle-layout')));
    }else if(path==='/api/combat/action'&&panel.querySelector('.tower-board')&&body.action!=='flee'){
      requestAnimationFrame(()=>jumpToPanelTarget(panel,panel.querySelector('.tower-board')));
    }else restoreScrollPosition(scrollTop);
    if(!victory&&result.milestone&&panel.isConnected&&activeCharacterId===body.characterId)showMilestone(result.milestone);
  }catch{
    await loadCombatPanel(panel);
    panel.append(node('p','Connection interrupted. The server will confirm the saved battle state when refreshed.','combat-notice'));
    restoreScrollPosition(scrollTop);
  }finally{for(const b of controls)if(b.isConnected&&panel.dataset?.refreshFailed!=='true')b.disabled=false;if(recovery&&combatRecoveryStates.get(panel)===recovery)recovery.status.textContent='Refresh to confirm battle state';combatPending.delete(body.characterId);syncCharacterSwitch();}
}
async function postEquipment(path,body,panel){
  if(panel.dataset?.refreshFailed==='true'||equipmentPending.has(body.characterId))return;
  equipmentPending.add(body.characterId);syncCharacterSwitch();
  const scrollTop=window.scrollY,state=campState(body.characterId);
  const controls=[...(panel.closest('.hero-card')??panel).querySelectorAll('button,input,select')].filter(el=>!el.disabled);controls.forEach(el=>el.disabled=true);
  state.feedback=null;
  try{
    const response=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),...(typeof AbortSignal==='undefined'?{}:{signal:AbortSignal.timeout(15000)})});
    const result=await response.json();
    if(!response.ok)console.warn('Game action rejected:',path,response.status,result.error??'unknown');
    if(response.status===401){await refresh();return;}
    if(!response.ok){
      const message=({insufficient_demon_shards:'Not enough Demon Shards.',stale_star_rank:'Equipment star rank changed. Review the refreshed item.',max_equipment_stars:'Maximum equipment star rank reached.',insufficient_gold:'Not enough Gold.',already_owned:'You already own this item.',item_unavailable:'That item is unavailable.',item_not_owned:'That item is no longer in your inventory.',item_equipped:'Unequip this item before selling it.',buyback_not_found:'That item is no longer in buyback.',slot_empty:'There is no item equipped in that slot.',encounter_active:'Finish or leave your encounter first.',max_enhancement:'This item is at the enhancement cap.',socket_locked:'Enhance this item to +3 to unlock its socket.',stale_socket:'The socket changed. Review the refreshed item.',invalid_gem:'This gem does not fit that item.',gem_not_owned:'You do not own that loose gem.',socket_unchanged:'The socket is already set that way.',insufficient_gems:'You need three identical gems of the same rank.',gem_max_rank:'This gem is already at the maximum rank.',gem_stock_limit:'Gem storage is full.',transfer_slot:'Choose two different items of the same slot.',transfer_rank:'The source must have a higher enhancement rank.',transfer_invalid_bonuses:'The item enhancement data cannot be safely transferred.',stale_transfer:'Transfer preview changed. Review the refreshed item.',request_id_conflict:'Request conflict. Refresh and try again.'})[result.error]??'The equipment action could not be completed.';
      state.feedback={text:message,kind:'failure'};
    }else if(result.action==='enhanced')state.feedback={text:result.success?`Success! ${result.itemName} · ${result.goldSpent} Gold spent.`:`Enhancement failed. ${result.itemName} is unchanged. ${result.goldSpent} Gold spent.`,kind:result.success?'success':'failure'};
    else if(result.action==='star_ascended')state.feedback={text:`Equipment ascended to ${result.rank}★ · ${result.shardsSpent} Demon Shards spent.`,kind:'success'};
    else if(result.action==='transferred')state.feedback={text:`Transferred to ${result.transfer.resultName} · ${result.goldSpent} Gold spent.${result.transfer.returnedGem?' Source gem returned to inventory.':''}`,kind:'success'};
    else if(result.action==='gem_fused')state.feedback={text:`Fusion successful · ${result.fusion.stars}★ gem created.`,kind:'success'};
    else if(result.action==='socketed')state.feedback={text:result.gemId?`Socketed gem · ${result.stars}★`:'Gem returned to inventory.',kind:'success'};
    else state.feedback={text:({purchased:'Item purchased.',repurchased:'Item restored to your inventory.',sold:'Item sold.',equipped:'Item equipped.',unequipped:'Item unequipped.'})[result.action]??'Equipment updated.',kind:'success'};
    await loadCombatPanel(panel);
    if(!panel.querySelector('.camp-tab-view')&&state.feedback){const notice=node('p',state.feedback.text,'combat-notice');notice.setAttribute('role','status');panel.append(notice);}
    restoreScrollPosition(scrollTop);
  }catch{
    state.feedback={text:'Connection interrupted. Refresh to confirm the saved equipment state.',kind:'failure'};await loadCombatPanel(panel);
    if(!panel.querySelector('.camp-tab-view'))panel.append(node('p',state.feedback.text,'combat-notice'));restoreScrollPosition(scrollTop);
  }finally{equipmentPending.delete(body.characterId);syncCharacterSwitch();for(const el of controls)if(el.isConnected&&panel.dataset?.refreshFailed!=='true')el.disabled=false;}
}
// Stage 09.5d.5 — per-hero, browser-local discovery indicators; quest readiness is live.
const noticeCache=new Map(),journalSections=new Map();
function noticeKeys(data){
  return [...(data.equipment?.inventory??[]).filter(i=>i.instanceId).map(i=>`gear:${i.instanceId}`),
    ...(data.journal?.achievements??[]).filter(a=>a.unlocked).map(a=>`title:${a.id}`),
    ...(data.milestones??[]).filter(e=>e.id).map(e=>`milestone:${e.id}`)];
}
function noticeStorageKey(data){return `ashen-new-notices-v1:${data.character.id}`;}
function persistNotices(data,state){noticeCache.set(noticeStorageKey(data),state);try{localStorage.setItem(noticeStorageKey(data),JSON.stringify([...state.seen]));}catch{}}
function observeNewNotices(data){
  const key=noticeStorageKey(data),current=noticeKeys(data);let state=noticeCache.get(key);
  if(!state){let saved=null;try{const raw=localStorage.getItem(key);if(raw!==null){const parsed=JSON.parse(raw);if(Array.isArray(parsed))saved=parsed.filter(x=>typeof x==='string');}}catch{}
    state={seen:new Set(saved??current)};persistNotices(data,state);}
  data.newNoticeState=state;
}
function noticePending(data,scope){
  const state=data.newNoticeState;
  const keys=state?noticeKeys(data).filter(k=>!state.seen.has(k)):[];
  const gear=keys.some(k=>k.startsWith('gear:')),titles=keys.some(k=>k.startsWith('title:')),history=keys.some(k=>k.startsWith('milestone:'));
  const quests=(data.journal?.quests??[]).some(q=>!q.claimed&&q.progress>=q.target);
  const weekly=(data.journal?.weeklyQuests??[]).some(q=>!q.claimed&&q.progress>=q.target);
  if(scope==='weekly')return weekly;
  if(scope==='camp')return gear||!!data.mail?.unread;
  if(scope==='gear')return gear;
  if(scope==='titles')return titles;
  if(scope==='history')return history;
  if(scope==='quests')return quests;
  if(scope==='journal')return titles||history||quests||weekly;
  if(scope==='skills')return (data.skills?.available??0)>0;
  if(scope==='adventure')return gear||titles||history||quests||weekly||(data.skills?.available??0)>0;
  return keys.includes(scope);
}
function noticeDot(el,data,scope){
  const pending=noticePending(data,scope);el.dataset??={};el.dataset.newScope=scope;el.dataset.newUnread=String(pending);
  if(pending)el.setAttribute?.('aria-description','New content or reward available');else el.removeAttribute?.('aria-description');return el;
}
function refreshNoticeDots(panel,data){
  const root=panel.closest?.('.hero-card')??panel;
  for(const el of root.querySelectorAll?.('[data-new-scope]')??[])noticeDot(el,data,el.dataset.newScope);
}
function markNoticeViewed(panel,data,key){
  if(!data.newNoticeState||!noticeKeys(data).includes(key))return;
  data.newNoticeState.seen.add(key);persistNotices(data,data.newNoticeState);refreshNoticeDots(panel,data);
}

function equipmentBonusText(bonuses){
  const labels={weaponPower:'Weapon Power',defense:'Defense',strength:'Strength',dexterity:'Dexterity',intelligence:'Intelligence',vitality:'Vitality'};
  return Object.entries(bonuses??{}).filter(([,v])=>Number(v)>0).map(([k,v])=>`+${v} ${labels[k]??k}`).join(' · ')||'No stat bonuses';
}
const gearComparisonLabels=Object.freeze({weaponPower:'Weapon Power',defense:'Defense',strength:'Strength',dexterity:'Dexterity',intelligence:'Intelligence',vitality:'Vitality'});
function compareEquipment(item,equipped){
  if(!item)return null;
  const current=equipped.find(slot=>slot.slot===item.slot)?.item;
  if(item.equipped||(current?.instanceId&&current.instanceId===item.instanceId))return {state:'equipped',label:'Currently equipped',deltas:[]};
  const deltas=Object.entries(gearComparisonLabels).map(([key,label])=>({key,label,value:Number(item.bonuses?.[key]??0)-Number(current?.bonuses?.[key]??0)})).filter(d=>d.value!==0);
  const up=deltas.some(d=>d.value>0),down=deltas.some(d=>d.value<0);
  const state=up&&down?'mixed':up?'up':down?'down':'equal';
  return {state,label:!current?'Empty slot':{mixed:'Stat trade-off',up:'Stronger',down:'Weaker',equal:'Equal stats'}[state],current:current?.name??'Empty slot',deltas};
}
function equipmentComparison(item,equipped){
  const comparison=compareEquipment(item,equipped);
  const wrap=node('div',undefined,`gear-comparison comparison-${comparison.state}`);
  const symbols={up:'▲',down:'▼',equal:'＝',mixed:'▲▼',equipped:'✓'};
  const headline=node('strong',`${symbols[comparison.state]} ${comparison.label}`,'gear-comparison-label');
  wrap.append(headline);
  if(comparison.state==='equipped')return wrap;
  wrap.append(node('small',`vs. ${comparison.current}`,'gear-comparison-reference'));
  if(comparison.deltas.length){
    const changes=node('div',undefined,'gear-comparison-deltas');
    for(const d of comparison.deltas)changes.append(node('span',`${d.value>0?'▲ +':'▼ −'}${Math.abs(d.value)} ${d.label}`,d.value>0?'gear-gain':'gear-loss'));
    wrap.append(changes);
  }else wrap.append(node('small','No stat change','gear-comparison-reference'));
  return wrap;
}
function renderEnhancementTransfer(panel,data,target,activeEncounter){
  const {equipment,character:c}=data;
  const wrap=node('details',undefined,'forge-socket enhancement-transfer');
  wrap.append(node('summary','Enhancement transfer'),node('p','Move an existing enhancement rank to this item. Same slot only; guaranteed success. Both items are kept.','muted'));
  const sources=equipment.inventory.filter(i=>i.instanceId!==target.instanceId&&i.slot===target.slot&&i.enhancementLevel>target.enhancementLevel).sort((a,b)=>Number(b.equipped)-Number(a.equipped)||b.enhancementLevel-a.enhancementLevel);
  if(!sources.length){wrap.append(node('p','No higher-enhanced item of this slot available to transfer.','muted'));return wrap;}
  const label=node('label',undefined,'camp-filter-label');label.append(node('span','Transfer from'));
  const select=node('select');for(const item of sources){const option=node('option',`${item.name}${item.equipped?' (equipped)':''}`);option.value=item.instanceId;select.append(option);}label.append(select);wrap.append(label);
  const result=node('div',undefined,'transfer-preview');wrap.append(result);let seq=0;
  async function refreshQuote(){
    const stamp=++seq;result.replaceChildren(node('p','Loading transfer preview…','muted'));
    try{
      const params=new URLSearchParams({characterId:c.id,sourceId:select.value,targetId:target.instanceId});
      const response=await fetch('/api/equipment/transfer-quote?'+params);const value=await response.json();if(stamp!==seq)return;
      result.replaceChildren();if(!response.ok){result.append(node('p',value.error==='encounter_active'?'Finish or leave your encounter first.':'Transfer not available. Refresh and check your items.','combat-notice'));return;}
      const q=value.quote;
      const stats=node('div',undefined,'forge-stat-preview');const source=node('div'),dest=node('div');source.append(node('small',`${q.sourceName} → +0`),node('strong',equipmentBonusText(q.sourceEffectiveBonuses??q.sourceBonuses)));dest.append(node('small',`${q.targetName} → ${q.resultName}`),node('strong',equipmentBonusText(q.targetEffectiveBonuses)));stats.append(source,dest);result.append(stats);
      result.append(node('p',`100% success · ${q.goldCost.toLocaleString()} Gold${q.rarityFee?` (includes ${q.rarityFee.toLocaleString()} rarity adjustment)`:''}`,'gold'));
      const notes=[q.previousRank?`Destination's existing +${q.previousRank} is replaced, not added.`:'',q.returnedGem?`${q.returnedGem.stars}★ ${q.returnedGem.name} returns to inventory.`:'',q.targetGem?`Destination's ${q.targetGem.stars}★ ${q.targetGem.name} stays socketed.`:'',q.autoEquip?'Destination will automatically replace the equipped source.':'Equipped items remain as they are.'].filter(Boolean);
      for(const note of notes)result.append(node('p',note,'muted'));
      if(value.currentGold<q.goldCost)result.append(node('p',`Need ${(q.goldCost-value.currentGold).toLocaleString()} more Gold.`,'combat-notice'));
      const button=makeButton(`Transfer +${q.rank} · ${q.goldCost.toLocaleString()} Gold`,()=>{if(confirm(`Transfer +${q.rank} from ${q.sourceName} to ${q.targetName} for ${q.goldCost} Gold? Source resets to +0. Equipment stars stay on their original items. ${notes.join(' ')}`))return postEquipment('/api/equipment/transfer',{characterId:c.id,sourceId:q.sourceId,targetId:q.targetId,quoteId:q.quoteId,requestId:requestId()},panel);},'forge-action');button.disabled=activeEncounter||value.currentGold<q.goldCost;result.append(button);
    }catch{if(stamp===seq)result.replaceChildren(node('p','Could not load transfer preview. Re-select the item to retry.','combat-notice'));}
  }
  select.disabled=activeEncounter;select.addEventListener('change',refreshQuote);wrap.addEventListener('toggle',()=>{if(wrap.open)refreshQuote();});return wrap;
}
function renderSidebarEquipment(panel,data){
  const profile=panel.closest('.hero-card')?.querySelector('.realm-guide');
  if(!profile||!data.equipment)return;
  let section=profile.querySelector('.sidebar-equipment');
  if(!section){section=node('section',undefined,'sidebar-equipment');profile.prepend(section);}
  section.replaceChildren();
  const heading=node('div',undefined,'sidebar-equipment-heading');
  heading.append(node('p','EQUIPPED GEAR','kicker'));
  const manage=makeButton('Manage',()=>{
    const campTab=panel.querySelector('[data-adventure-tab="camp"]');
    if(campTab&&!campTab.disabled){campTab.click();campState(data.character.id).destination='pack';const old=panel.querySelector('.camp-tab-view');if(old)old.replaceWith(renderCampTab(panel,data));requestAnimationFrame(()=>jumpToPanelTarget(panel,panel.querySelector('.camp-tab-view')));}
  },'secondary-button sidebar-gear-manage');
  manage.setAttribute('aria-label','Manage gear in Ashen Camp');
  if(victoryFor(data))manage.disabled=true;
  noticeDot(manage,data,'gear');heading.append(manage);section.append(heading);
  const grid=node('div',undefined,'sidebar-equipment-grid');
  for(const slot of data.equipment.equipped){
    const item=slot.item;
    const card=node('div',undefined,`sidebar-equipment-slot ${item?'is-equipped':'is-empty'} ${item?`rarity-${item.rarity}`:''}`);
    card.title=item?`${slot.name}: ${item.name}. ${equipmentBonusText(item.bonuses)}`:`${slot.name}: no equipment equipped`;
    card.append(equipmentArt(slot.slot,item?`${item.name} artwork`:`${slot.name} premium equipment artwork`,'sidebar-equipment-art-frame',item),node('span',slot.name,'sidebar-equipment-label'),node('strong',item?.name??'Empty'));
    if(item){
      if(item.ascensionStars)card.append(node('small',`Equipment · ${'★'.repeat(item.ascensionStars)}`,'gold'));
      card.append(node('small',`${item.rarity.toUpperCase()} · ${equipmentBonusText(item.bonuses)}`,'sidebar-equipment-bonus'));
      const remove=makeButton('Unequip',()=>postEquipment('/api/equipment/unequip',{characterId:data.character.id,slot:slot.slot,requestId:requestId()},panel),'tiny-gear-button');
      if(data.encounter?.status==='active'||victoryFor(data)){remove.disabled=true;remove.title='Finish or acknowledge the encounter before changing equipment.';}
      card.append(remove);
    }
    grid.append(card);
  }
  section.append(grid);
}
// Each adventurer has its own camp location, filters, page and selected item.
function campState(id){
  if(!campStates.has(id))campStates.set(id,{destination:'home',views:{},feedback:null});
  return campStates.get(id);
}
const campLabels={mail:'Mailbox',home:'Ashen Camp',store:'General Store',blacksmith:'Blacksmith Forge',pack:'Inventory',buyback:'Camp Buyback',rest:'Rest & Recover',hunts:'Contract Board',potions:'Potion Shop',vault:'Gemstone Vault'};
const campRarityOrder=['common','uncommon','rare','epic','legendary','mythic'];
function campItemKey(item){return item.instanceId??item.buybackId??item.id;}
function campFilteredItems(items,state){
  const result=items.filter(item=>(state.slot==='all'||item.slot===state.slot)&&(!state.hideEquipped||!item.equipped));
  if(state.sort==='rarity')result.sort((a,b)=>campRarityOrder.indexOf(b.rarity)-campRarityOrder.indexOf(a.rarity));
  if(state.sort==='enhancement')result.sort((a,b)=>(b.enhancementLevel??0)-(a.enhancementLevel??0));
  if(state.sort==='newest')result.sort((a,b)=>String(b.acquiredAt??b.soldAt??'').localeCompare(String(a.acquiredAt??a.soldAt??'')));
  return result;
}
// Dedicated Vault illustrations keyed to server catalog IDs; decorative images retain text labels.
const gemArtFiles=Object.freeze({ember_ruby:'gem-ember_ruby.webp',ward_jade:'gem-ward_jade.webp',frost_sapphire:'gem-frost_sapphire.webp',vital_amethyst:'gem-vital_amethyst.webp',war_topaz:'gem-war_topaz.webp',swift_amber:'gem-swift_amber.webp'});
const vaultPortraitFiles=Object.freeze({vault_crystal_sentinel:'card-vault_crystal_sentinel-portrait.webp',vault_geode_guardian:'card-vault_geode_guardian-portrait.webp',vault_prismatic_colossus:'card-vault_prismatic_colossus-portrait.webp'});
function gemArt(id){return Object.hasOwn(gemArtFiles,id)?image(`/art/${gemArtFiles[id]}`,'','gem-icon'):null;}
function gemLabel(id,label,css=''){const line=node('span',undefined,`gem-label ${css}`);const art=gemArt(id);if(art)line.append(art);line.append(node('span',label));return line;}
function vaultPortrait(tier){return Object.hasOwn(vaultPortraitFiles,tier.id)?image(`/art/${vaultPortraitFiles[tier.id]}`,`${tier.name} portrait`,'vault-portrait'):null;}
function renderGemFusion(panel,data,view={}){
  const gems=data.equipment.gems,wrap=node('section',undefined,'forge-socket gem-fusion-panel gem-workshop');
  const owned=gems.items.filter(g=>g.quantity>0&&gems.types.some(t=>t.id===g.gemId));
  const socketed=(data.equipment.inventory??[]).filter(i=>i.socket?.gemId);
  const stock=owned.reduce((n,g)=>n+g.quantity,0);
  const inventory=node('section',undefined,'loose-gem-inventory');
  inventory.append(node('h4','Loose Gem Inventory'),node('p',`${stock} loose gem${stock===1?'':'s'} · ${owned.length} stack${owned.length===1?'':'s'} · ${socketed.length} socketed in owned equipment (not available to fuse)`,'gold'));
  inventory.append(node('p','Loose gems are available for socketing or fusion. Socketed gems are shown separately on equipment.','muted'));
  if(!gems.rewardSourceAvailable)inventory.append(node('p','Gemstone Vault is coming soon. Existing sockets remain unchanged.','muted'));
  if(!owned.length)inventory.append(node('p','No loose gems yet. Earn them in the Gemstone Vault or remove a socketed gem.','muted'));
  const grid=node('div',undefined,'loose-gem-grid'),workshop=node('section',undefined,'fusion-workshop');
  const key=g=>`${g.gemId}:${g.stars}`;
  let selected=owned.find(g=>key(g)===view.fusionSelection)??owned.find(g=>g.canFuse)??owned[0];
  const buttons=[];
  function renderRecipe(){
    workshop.replaceChildren(node('h4','Fusion Workshop'),node('p','Three identical loose gems of the same star rank → one higher-star gem. 100% success; no Gold cost.','muted'));
    if(!selected){workshop.append(node('p','Select a loose gem to preview fusion.','muted'));return;}
    const type=gems.types.find(t=>t.id===selected.gemId),rank=selected.stars;
    workshop.append(node('strong',`${type.name} · ${rank}★ · ${selected.quantity} owned`,'gold'));
    if(rank===gems.maxStars){workshop.append(node('p','Maximum rank · cannot fuse further.','muted'));return;}
    const preview=node('div',undefined,'fusion-preview'),input=node('div',undefined,'fusion-input');
    for(let i=0;i<3;i++)input.append(gemLabel(type.id,`${rank}★`,i>=selected.quantity?'fusion-missing':''));
    preview.append(input,node('span','→','fusion-arrow'),gemLabel(type.id,`${rank+1}★ · +${type.bonusesByRank[rank]} ${type.stat}`,'fusion-result'));workshop.append(preview);
    workshop.append(node('p',selected.canFuse?`${selected.quantity-3} left after fusion · produces 1 ${rank+1}★ gem`:`Need ${3-selected.quantity} more ${rank}★ ${type.name}.`,'muted'));
    const chosen=selected;
    const button=makeButton(`Fuse 3 → 1 (${rank+1}★)`,()=>{if(confirm(`Fuse three ${rank}★ ${type.name} into one ${rank+1}★ gem?`))return postEquipment('/api/equipment/gem-fuse',{characterId:data.character.id,gemId:chosen.gemId,stars:rank,requestId:requestId()},panel);},'forge-action');
    button.disabled=!selected.canFuse||data.encounter?.status==='active';workshop.append(button);
  }
  for(const type of gems.types){
    const family=owned.filter(g=>g.gemId===type.id).sort((a,b)=>b.stars-a.stars);
    if(!family.length)continue;
    for(const entry of family){
      const b=makeButton('',()=>{selected=entry;view.fusionSelection=key(entry);for(const [button,g] of buttons)button.setAttribute('aria-pressed',String(g===selected));renderRecipe();},'loose-gem-stack');
      b.setAttribute('aria-pressed',String(entry===selected));buttons.push([b,entry]);
      b.append(gemLabel(type.id,`${type.name} · ${entry.stars}★`,'gem-fusion-name'),node('strong',`×${entry.quantity}`,'loose-gem-quantity'),node('small',`+${type.bonusesByRank[entry.stars-1]} ${type.stat}`,'muted'),node('small',entry.stars===gems.maxStars?'Maximum rank':entry.canFuse?'Ready to fuse':`${3-entry.quantity} more to fuse`,'muted'));
      grid.append(b);
    }
  }
  inventory.append(grid);wrap.append(inventory,workshop);renderRecipe();return wrap;
}
function renderCampHub(panel,data,mode,redraw){
  const c=data.character,equipment=data.equipment;
  const section=node('section',undefined,'camp-destination-content');
  if(!equipment){section.append(node('p','Equipment is unavailable. Refresh to retry.','combat-notice'));return section;}
  const state=campState(c.id);
  const view=state.views[mode]??(state.views[mode]={slot:'all',sort:'newest',hideEquipped:false,page:0,selected:null});
  const activeEncounter=data.encounter?.status==='active';
  const source=mode==='store'?equipment.shop:mode==='buyback'?equipment.buyback:equipment.inventory;
  const items=campFilteredItems(source,view);
  const size=12,pages=Math.max(1,Math.ceil(items.length/size));
  const selectedIndex=items.findIndex(item=>campItemKey(item)===view.selected);
  if(selectedIndex>=0)view.page=Math.floor(selectedIndex/size);
  view.page=Math.max(0,Math.min(view.page,pages-1));
  const visible=items.slice(view.page*size,(view.page+1)*size);
  if(!visible.some(item=>campItemKey(item)===view.selected))view.selected=visible[0]?campItemKey(visible[0]):null;
  const selected=visible.find(item=>campItemKey(item)===view.selected);
  const filters=node('div',undefined,'camp-item-filters');
  function selectControl(label,choices,value,onChange){
    const wrap=node('label',undefined,'camp-filter-label');wrap.append(node('span',label));
    const input=node('select');for(const [key,name] of choices){const option=node('option',name);option.value=key;input.append(option);}input.value=value;
    input.addEventListener('change',()=>{onChange(input.value);view.page=0;view.selected=null;redraw();});wrap.append(input);return wrap;
  }
  filters.append(selectControl('Slot',[['all','All equipment'],...equipment.slots.map(slot=>[slot.id,slot.name])],view.slot,value=>view.slot=value));
  if(mode!=='store')filters.append(selectControl('Sort by',[['newest','Newest'],['rarity','Rarity'],['enhancement','Enhancement']],view.sort,value=>view.sort=value));
  if(mode==='pack'){
    const label=node('label',undefined,'camp-hide-equipped');const check=node('input');check.type='checkbox';check.checked=view.hideEquipped;
    check.addEventListener('change',()=>{view.hideEquipped=check.checked;view.page=0;view.selected=null;redraw();});label.append(check,node('span','Hide equipped items'));filters.append(label);
  }
  if(mode==='blacksmith'&&equipment.gems) section.append(renderGemFusion(panel,data,view));
  section.append(filters,node('p',`${items.length} ${items.length===1?'item':'items'} · Select an item to view details`,'camp-item-count'));
  const layout=node('div',undefined,'camp-item-layout');
  const list=node('div',undefined,'camp-item-list');const grid=node('div',undefined,`camp-item-grid ${mode==='blacksmith'?'blacksmith-inventory':''}`);
  for(const item of visible){
    const key=campItemKey(item),isSelected=key===view.selected;
    const tile=makeButton('',()=>{if(mode==='pack'||mode==='blacksmith')markNoticeViewed(panel,data,`gear:${key}`);view.selected=key;state.feedback=null;redraw();requestAnimationFrame(()=>{const detail=panel.querySelector(".camp-item-detail");if(detail&&window.matchMedia("(max-width:1050px)").matches)jumpToPanelTarget(panel,detail);});},`camp-item-tile rarity-${item.rarity}${isSelected?' is-selected':''}${mode==='blacksmith'?' blacksmith-item':''}`);
    tile.setAttribute('aria-pressed',String(isSelected));tile.dataset.itemKey=key;
    tile.append(equipmentArt(item.slot,`${item.name} artwork`,'inventory-item-art-frame',item),node('strong',item.name),node('small',`${item.slot.toUpperCase()} · ${item.rarity.toUpperCase()}`));
    if(item.ascensionStars)tile.append(node('small',`Equipment · ${'★'.repeat(item.ascensionStars)}`,'gold'));
    if(item.equipped)tile.append(node('small','✓ Equipped','camp-equipped-label'));
    else if(mode==='store')tile.append(node('small',item.owned?'Owned':`${item.price} Gold`,'camp-item-price'));
    else if(mode==='buyback')tile.append(node('small',`${item.repurchasePrice} Gold`,'camp-item-price'));
    else if(mode==='pack'){
      const comparison=compareEquipment(item,equipment.equipped);tile.append(node('small',({up:'▲ ',down:'▼ ',mixed:'▲▼ ',equal:'＝ ',equipped:'✓ '})[comparison.state]+comparison.label,`camp-tile-comparison comparison-${comparison.state}`));
    }
    if(mode==='pack'||mode==='blacksmith'){if(item.socket?.gemId)tile.append(gemLabel(item.socket.gemId,`Socketed · ${item.socket.stars}★`,'item-socket-tag'));noticeDot(tile,data,`gear:${key}`);}grid.append(tile);
  }
  list.append(grid);
  if(!visible.length)list.append(node('p',source.length?'No items match these filters.':mode==='buyback'?'No sold items to repurchase.':'No equipment available yet.','muted'));
  if(pages>1){const nav=node('nav',undefined,'camp-item-pagination');nav.setAttribute('aria-label','Equipment pages');const prev=makeButton('‹ Previous',()=>{view.page--;view.selected=null;redraw();},'secondary-button'),next=makeButton('Next ›',()=>{view.page++;view.selected=null;redraw();},'secondary-button');prev.disabled=view.page===0;next.disabled=view.page===pages-1;nav.append(prev,node('span',`Page ${view.page+1} / ${pages}`),next);list.append(nav);}
  layout.append(list);
  if(selected){
    const item=selected;const detail=node('article',undefined,`camp-item-detail rarity-${item.rarity}`);
    const title=node('div',undefined,'camp-detail-title');title.append(equipmentArt(item.slot,`${item.name} artwork`,'camp-detail-art',item),node('h4',item.name));detail.append(title,node('p',`${item.rarity.toUpperCase()} · ${item.slot.toUpperCase()}${item.equipped?' · EQUIPPED':''}`,'camp-item-meta'));
    if(item.ascensionStars)detail.append(node('p',`Equipment ascension · ${'★'.repeat(item.ascensionStars)} (${item.ascensionStars}/5)`,'gold'));
    const actions=node('div',undefined,'camp-detail-actions');
    if((mode==='pack'||mode==='blacksmith')&&noticePending(data,`gear:${item.instanceId}`))actions.append(makeButton('Mark new item viewed',()=>{markNoticeViewed(panel,data,`gear:${item.instanceId}`);redraw();},'secondary-button'));
    const body={characterId:c.id,itemInstanceId:item.instanceId};
    if(mode==='blacksmith'){
      const offer=item.enhancement;
      const preview=node('div',undefined,'forge-stat-preview');
      const current=node('div');current.append(node('small',`CURRENT · +${item.enhancementLevel??0}`),node('strong',equipmentBonusText(item.bonuses)));preview.append(current);
      if(offer?.available){const after={...item.bonuses};for(const [key,value] of Object.entries(offer.increment))after[key]=(after[key]??0)+value;
        const next=node('div');next.append(node('small',`AFTER SUCCESS · +${offer.nextLevel}`),node('strong',equipmentBonusText(after)),node('span',`▲ ${equipmentBonusText(offer.increment)}`,'gear-gain'));preview.append(next);
      }
      detail.append(preview);
      if(offer?.available){
        const terms=node('div',undefined,'forge-terms');terms.append(node('span','Success chance'),node('strong',`${Math.round(offer.successChance*100)}%`),node('span','Cost per attempt'),node('strong',`${offer.goldCost} Gold`));detail.append(terms);
        const enhance=makeButton(`Enhance to +${offer.nextLevel}`,()=>postEquipment('/api/equipment/enhance',{...body,requestId:requestId()},panel),'forge-action');enhance.disabled=activeEncounter||c.gold<offer.goldCost;
        if(c.gold<offer.goldCost)detail.append(node('p',`Need ${offer.goldCost-c.gold} more Gold.`,'combat-notice'));
        actions.append(enhance);detail.append(node('p','Failure spends Gold but keeps your item and current level.','muted'));
      }else detail.append(node('p','Maximum enhancement reached.','gold'));
      if(item.starAscension&&equipment.starMaterials?.forgingAvailable){
        const star=item.starAscension,materials=equipment.starMaterials;
        const forge=node('section',undefined,'forge-socket');forge.append(node('h5','Equipment Star Ascension'));
        forge.append(node('p',`Demon Shards available: ${materials.available} · ${star.rank}/${star.maxRank} stars`,'gold'));
        forge.append(node('p','Separate from enhancements and gemstone stars. Equipment stars stay on this item, including during enhancement transfer.','muted'));
        if(star.available){forge.append(node('p',`Next star: ${equipmentBonusText(star.increment)} · ${star.shardCost} Demon Shards · Guaranteed success`));
          const button=makeButton(`Ascend to ${star.nextRank}★`,()=>{if(confirm(`Spend ${star.shardCost} Demon Shards to permanently ascend ${item.name} to ${star.nextRank}★?`))return postEquipment('/api/equipment/star-ascend',{...body,expectedStarRank:star.rank,requestId:requestId()},panel);},'forge-action');
          button.disabled=activeEncounter||materials.available<star.shardCost;forge.append(button);
        }else forge.append(node('p','Maximum equipment stars reached.','gold'));
        detail.append(forge);
      }
      if(item.socket){
        const {unlocked,gem,gemId,stars,minEnhancement,compatibleGemId}=item.socket;
        const socket=node('section',undefined,'forge-socket');
        socket.append(node('h5','Current Socket'));
        const socketText=unlocked?gemId?`Socketed · ${stars}★ ${gem.name} · +${gem.amount} ${gem.statLabel}`:`Empty socket · fits ${gem.name}.`:`Unlocks at enhancement +${minEnhancement}.`;
        if(unlocked)socket.append(gemLabel(compatibleGemId,socketText,'muted'));else socket.append(node('p',socketText,'muted'));
        if(unlocked){
          const owned=(equipment.gems?.items??[]).filter(x=>x.gemId===compatibleGemId&&x.quantity>0).sort((a,b)=>b.stars-a.stars);
          socket.append(node('h5','Compatible Loose Gems'));
          const type=equipment.gems?.types.find(x=>x.id===compatibleGemId);
          const submit=(id,rank)=>postEquipment('/api/equipment/socket',{...body,gemId:id,stars:rank,expectedGemId:gemId,expectedStars:stars,requestId:requestId()},panel);
          if(!owned.length)socket.append(node('p','No compatible loose gems in inventory.','muted'));
          for(const entry of owned){
            if(gemId&&entry.stars===stars){socket.append(gemLabel(entry.gemId,`${entry.stars}★ ${gem.name} · ×${entry.quantity} loose (same rank as socket)`,'muted'));continue;}
            const button=makeButton(`${gemId?'Replace with':'Insert'} ${entry.stars}★ ${gem.name} · +${type.bonusesByRank[entry.stars-1]} ${type.stat} (×${entry.quantity})`,()=>{
              if(confirm(`${gemId?'Replace the current gem and return it to inventory?':'Socket this earned gem?'}`))return submit(entry.gemId,entry.stars);
            },'secondary-button');button.disabled=activeEncounter;socket.append(button);
          }
          if(gemId){const button=makeButton('Remove gem (return to inventory)',()=>{if(confirm('Return this gem to your inventory?'))return submit(null,null);},'secondary-button');button.disabled=activeEncounter;socket.append(button);}
        }
        detail.append(socket);
      }
      if(equipment.blacksmith?.transferAvailable)detail.append(renderEnhancementTransfer(panel,data,item,activeEncounter));
    }else{
      detail.append(node('p',equipmentBonusText(item.bonuses),'equipment-bonus'),equipmentComparison(item,equipment.equipped));
      if(item.socket?.gemId)detail.append(gemLabel(item.socket.gemId,`Gem · ${item.socket.stars}★ ${item.socket.gem.name}`,'gold'));
      if(mode==='store'){
        detail.append(node('p',item.description,'muted'));
        const button=makeButton(item.owned?'Already owned':`Buy · ${item.price} Gold`,()=>postEquipment('/api/equipment/buy',{characterId:c.id,itemId:item.id,requestId:requestId()},panel));button.disabled=item.owned||activeEncounter||c.gold<item.price;actions.append(button);
      }else if(mode==='buyback'){
        const repurchase=makeButton(`Repurchase · ${item.repurchasePrice} Gold`,()=>postEquipment('/api/equipment/repurchase',{characterId:c.id,buybackId:item.buybackId,requestId:requestId()},panel));repurchase.disabled=activeEncounter||c.gold<item.repurchasePrice;actions.append(repurchase);
      }else{
        const current=equipment.equipped.find(x=>x.slot===item.slot)?.item;
        const upgradeWarning=!item.equipped&&(current?.enhancementLevel>item.enhancementLevel||(current?.ascensionStars??0)>(item.ascensionStars??0));
        if(upgradeWarning)detail.append(node('p',`Comparison includes enhancements, sockets and equipment stars. ${current.name} keeps its upgrades when replaced. Only enhancement ranks can be transferred at Blacksmith.`, 'combat-notice'));
        const equip=makeButton(item.equipped?'Unequip':'Equip',()=>{if(item.equipped)return postEquipment('/api/equipment/unequip',{characterId:c.id,slot:item.slot,requestId:requestId()},panel);if(upgradeWarning&&!confirm(`Equip ${item.name}? ${current.name} keeps its enhancements and equipment stars; they do not carry over automatically.`))return;return postEquipment('/api/equipment/equip',{...body,requestId:requestId()},panel);});equip.disabled=activeEncounter;
        const sell=makeButton(item.equipped?'Unequip to sell':`Sell · ${item.salePrice} Gold`,()=>{if(!item.equipped&&confirm(`Sell ${item.name} for ${item.salePrice} Gold? Buyback costs ${item.repurchasePrice} Gold.`))postEquipment('/api/equipment/sell',{...body,requestId:requestId()},panel);},'secondary-button');sell.disabled=item.equipped||activeEncounter;
        const enhance=makeButton('Visit Blacksmith',()=>{state.destination='blacksmith';state.feedback=null;state.views.blacksmith={slot:'all',sort:'newest',hideEquipped:false,page:Math.floor(equipment.inventory.findIndex(x=>x.instanceId===item.instanceId)/size),selected:item.instanceId};redraw();requestAnimationFrame(()=>jumpToPanelTarget(panel,panel.querySelector(".camp-tab-view")));},'secondary-button');
        actions.append(equip,sell,enhance);
      }
    }
    detail.append(actions);layout.append(detail);
  }
  section.append(layout);return section;
}
function showCombatRefreshError(panel,error){
  if(!panel.isConnected)return;
  panel.dataset.refreshFailed='true';
  cancelCombatRecovery(panel);
  const card=panel.closest('.hero-card')??panel;
  for(const control of card.querySelectorAll('button,input,select'))control.disabled=true;
  panel.querySelector('.combat-refresh-error')?.remove();
  const notice=node('div',undefined,'combat-refresh-error combat-notice');notice.setAttribute('role','alert');
  notice.append(node('strong','Game state could not be refreshed.'),node('p','Displayed Gold, equipment and combat state may be out of date. Actions are paused until the server confirms your save.'),node('small',String(error?.message??'Connection interrupted.')));
  const retry=makeButton('Retry server refresh',()=>loadCombatPanel(panel),'secondary-button');notice.append(retry);panel.prepend(notice);
  console.error('Combat refresh failed:',error);
}
async function loadCombatPanel(panel){
  if(!panel.isConnected)return false;
  const characterId=panel.dataset.characterId;
  const hasExistingView=panel.children.length>0;
  if(!hasExistingView)panel.append(node('p','Preparing the encounter…','muted'));
  try{
    const response=await fetch(`/api/combat?characterId=${encodeURIComponent(characterId)}`,{signal:AbortSignal.timeout(10000)});
    if(response.status===401){gateHeading.hidden=false;statusLine.hidden=false;form.hidden=false;$('signed-in').hidden=true;clearRoster();return false;}
    if(!response.ok)throw new Error(`Combat service HTTP ${response.status}`);
    const data=await response.json();
    if(!panel.isConnected||data.character.id!==activeCharacterId)return false;
    activeHeroSummary=data.character;
    const selectedOption=$('character-switch').selectedOptions[0];
    if(selectedOption?.value===data.character.id)selectedOption.textContent=`${data.character.displayName??data.character.name} · Lv ${data.character.level} ${data.character.className}`;
    $('character-switch').dataset.ascensionAura=data.character.advancedClassId?earnedAuraId(data.character)??'':'';
    updateCharacterProfile(panel,data.character);
    renderCombatPanel(panel,data);
    delete panel.dataset.refreshFailed;
    return true;
  }catch(error){showCombatRefreshError(panel,error);return false;}
}
// Only explicit map navigation scrolls; passive data refresh does not.
async function revealMapDestination(panel,selector,fallbackSelector=null,focusTarget=false){
 if(!await loadCombatPanel(panel))return;
 requestAnimationFrame(()=>{const target=panel.querySelector(selector)??(fallbackSelector?panel.querySelector(fallbackSelector):null);if(!target?.isConnected)return;target.classList.add('map-destination-reveal');if(focusTarget){if(!target.matches('button,a,input,select,textarea,[tabindex]'))target.setAttribute('tabindex','-1');target.focus({preventScroll:true});}jumpToPanelTarget(panel,target,window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'instant':'smooth');});
}
// The map, selected area board and Trial Tower all occupy the same adventure viewport.
const mapStatusLabels=Object.freeze({available:'Available',locked:'Locked',active:'In battle',cleared:'Cleared'});
const selectedAreas=new Map();

// Collector art is independent of the battle sprite map. Keep the live labels
// and standard portrait visible unless the complete illustrated card loads.
const collectorTowerCards=Object.freeze({
  tower_eternal_warden:'/art/card-tower_eternal_warden-collector.webp',
  tower_nightmare_seraph:'/art/card-tower_nightmare_seraph-collector.webp',
  tower_worldbreaker:'/art/card-tower_worldbreaker-collector.webp',
  tower_oblivion_reaper:'/art/card-tower_oblivion_reaper-collector.webp',
  tower_eternal_monarch:'/art/card-tower_eternal_monarch-collector.webp',

  tower_astral_sentinel:'/art/card-tower_astral_sentinel-collector.webp',
  tower_starfall_huntress:'/art/card-tower_starfall_huntress-collector.webp',
  tower_celestial_devourer:'/art/card-tower_celestial_devourer-collector.webp',
  tower_eclipsed_archon:'/art/card-tower_eclipsed_archon-collector.webp',
  tower_astral_sovereign:'/art/card-tower_astral_sovereign-collector.webp',

  tower_emberbound_vanguard:'/art/card-tower_emberbound_vanguard-collector.webp',
  tower_soulfire_witch:'/art/card-tower_soulfire_witch-collector.webp',
  tower_onyx_behemoth:'/art/card-tower_onyx_behemoth-collector.webp',
  tower_eclipse_knight:'/art/card-tower_eclipse_knight-collector.webp',
  tower_cinder_king:'/art/card-tower_cinder_king-collector.webp',

  tower_ashen_justiciar:'/art/card-tower_ashen_justiciar-collector.webp',
  tower_abyssal_harbinger:'/art/card-tower_abyssal_harbinger-collector.webp',
  tower_rune_devourer:'/art/card-tower_rune_devourer-collector.webp',
  tower_obsidian_judicator:'/art/card-tower_obsidian_judicator-collector.webp',
  tower_sundered_regent:'/art/card-tower_sundered_regent-collector.webp',

  tower_frostbound_sentinel:'/art/card-tower_frostbound_sentinel-collector.webp',
  tower_riftclaw_beast:'/art/card-tower_riftclaw_beast-collector.webp',
  tower_glacial_confessor:'/art/card-tower_glacial_confessor-collector.webp',
  tower_voidforged_knight:'/art/card-tower_voidforged_knight-collector.webp',
  tower_frozen_dreadlord:'/art/card-tower_frozen_dreadlord-collector.webp',

  tower_voidfang_stalker:'/art/card-tower_voidfang_stalker-collector.webp',
  tower_soulbound_duelist:'/art/card-tower_soulbound_duelist-collector.webp',
  tower_ashen_warlock:'/art/card-tower_ashen_warlock-collector.webp',
  tower_graveglass_juggernaut:'/art/card-tower_graveglass_juggernaut-collector.webp',
  tower_ascendant_warden:'/art/card-tower_ascendant_warden-collector.webp',
  tower_ashbound_acolyte:'/art/card-tower_ashbound_acolyte-collector.webp',
  tower_rift_hound:'/art/card-tower_rift_hound-collector.webp',
  tower_ironroot_sentinel:'/art/card-tower_ironroot_sentinel-collector.webp',
  tower_ember_hexer:'/art/card-tower_ember_hexer-collector.webp',
  tower_gilded_executioner:'/art/card-tower_gilded_executioner-collector.webp',
  tower_hollow_sentry:'/art/card-tower_hollow_sentry-collector.webp',
  tower_veil_weaver:'/art/card-tower_veil_weaver-collector.webp',
  tower_ossuary_hound:'/art/card-tower_ossuary_hound-collector.webp',
  tower_rune_carver:'/art/card-tower_rune_carver-collector.webp',
  tower_hollow_inquisitor:'/art/card-tower_hollow_inquisitor-collector.webp',
  tower_cinder_seraph:'/art/card-tower_cinder_seraph-collector.webp',
  tower_mirror_wraith:'/art/card-tower_mirror_wraith-collector.webp',
  tower_obsidian_guard:'/art/card-tower_obsidian_guard-collector.webp',
  tower_rift_oracle:'/art/card-tower_rift_oracle-collector.webp',
  tower_sanctum_reaver:'/art/card-tower_sanctum_reaver-collector.webp',
  tower_ashen_manticore:'/art/card-tower_ashen_manticore-collector.webp',
  tower_dusk_paladin:'/art/card-tower_dusk_paladin-collector.webp',
  tower_void_archon:'/art/card-tower_void_archon-collector.webp',
  tower_thronekeeper:'/art/card-tower_thronekeeper-collector.webp',
  tower_hollow_sovereign:'/art/card-tower_hollow_sovereign-collector.webp',
});
const collectorIntroCards=Object.freeze({
  ash_wolf:'/art/card-ash_wolf-collector.webp',
  mire_slime:'/art/card-mire_slime-collector.webp',
  hollow_bandit:'/art/card-hollow_bandit-collector.webp',
  thorn_stalker:'/art/card-thorn_stalker-collector.webp',
  grave_warden:'/art/card-grave_warden-collector.webp',
});
const collectorTreelineCards=Object.freeze({
  cinderback_boar:'/art/card-cinderback_boar-collector.webp',
  emberwing_harrier:'/art/card-emberwing_harrier-collector.webp',
  blackbark_husk:'/art/card-blackbark_husk-collector.webp',
  briarhorn_stag:'/art/card-briarhorn_stag-collector.webp',
  dreadmaw_bear:'/art/card-dreadmaw_bear-collector.webp',
});
const collectorDrownedCards=Object.freeze({
  fen_leech:'/art/card-fen_leech-collector.webp',
  rotspore_crawler:'/art/card-rotspore_crawler-collector.webp',
  drowned_revenant:'/art/card-drowned_revenant-collector.webp',
  bogscale_basilisk:'/art/card-bogscale_basilisk-collector.webp',
  mirehide_behemoth:'/art/card-mirehide_behemoth-collector.webp',
});
const collectorRuinsCards=Object.freeze({
  ruin_skulker:'/art/card-ruin_skulker-collector.webp',
  ironbound_marauder:'/art/card-ironbound_marauder-collector.webp',
  ashen_crossbowman:'/art/card-ashen_crossbowman-collector.webp',
  hexbound_sentry:'/art/card-hexbound_sentry-collector.webp',
  ruinblade_captain:'/art/card-ruinblade_captain-collector.webp',
});
const collectorBriarsCards=Object.freeze({
  needlewing_moth:'/art/card-needlewing_moth-collector.webp',
  bramble_gnasher:'/art/card-bramble_gnasher-collector.webp',
  vinebound_horror:'/art/card-vinebound_horror-collector.webp',
  thornback_mantis:'/art/card-thornback_mantis-collector.webp',
  briarheart_colossus:'/art/card-briarheart_colossus-collector.webp',
});
const collectorBarrowCards=Object.freeze({
  barrow_wraith:'/art/card-barrow_wraith-collector.webp',
  crypt_scarab:'/art/card-crypt_scarab-collector.webp',
  bonebound_archer:'/art/card-bonebound_archer-collector.webp',
  sepulcher_knight:'/art/card-sepulcher_knight-collector.webp',
  pale_castellan:'/art/card-pale_castellan-collector.webp',
});
const collectorFrostveilCards=Object.freeze({
  frostveil_prowler:'/art/card-frostveil_prowler-collector.webp',
  rimebound_raider:'/art/card-rimebound_raider-collector.webp',
  glasswing_drake:'/art/card-glasswing_drake-collector.webp',
  winterforged_sentinel:'/art/card-winterforged_sentinel-collector.webp',
  frostgate_regent:'/art/card-frostgate_regent-collector.webp',
});
const collectorGlacierCards=Object.freeze({
  glacier_fang:'/art/card-glacier_fang-collector.webp',
  shardwing_harrier:'/art/card-shardwing_harrier-collector.webp',
  rimeclad_giant:'/art/card-rimeclad_giant-collector.webp',
  crevasse_wraith:'/art/card-crevasse_wraith-collector.webp',
  glacier_tyrant:'/art/card-glacier_tyrant-collector.webp',
});
const collectorCitadelCards=Object.freeze({
  citadel_snowguard:'/art/card-citadel_snowguard-collector.webp',
  frozen_spellweaver:'/art/card-frozen_spellweaver-collector.webp',
  ironfrost_colossus:'/art/card-ironfrost_colossus-collector.webp',
  pale_royal_duelist:'/art/card-pale_royal_duelist-collector.webp',
  winter_crown:'/art/card-winter_crown-collector.webp',
});
const collectorFissureCards=Object.freeze({
  fissure_hellhound:'/art/card-fissure_hellhound-collector.webp',
  slagborn_raider:'/art/card-slagborn_raider-collector.webp',
  magma_basilisk:'/art/card-magma_basilisk-collector.webp',
  cinderveil_sorcerer:'/art/card-cinderveil_sorcerer-collector.webp',
  fissure_overlord:'/art/card-fissure_overlord-collector.webp',
});
const collectorDescentCards=Object.freeze({obsidian_stalker:'/art/card-obsidian_stalker-collector.webp',riftbound_executioner:'/art/card-riftbound_executioner-collector.webp',voidglass_matriarch:'/art/card-voidglass_matriarch-collector.webp',hollowflame_oracle:'/art/card-hollowflame_oracle-collector.webp',obsidian_archon:'/art/card-obsidian_archon-collector.webp'});
const collectorGateCards=Object.freeze({abyssal_gatehound:'/art/card-abyssal_gatehound-collector.webp',riftseal_knight:'/art/card-riftseal_knight-collector.webp',abyssal_hexweaver:'/art/card-abyssal_hexweaver-collector.webp',gatebound_behemoth:'/art/card-gatebound_behemoth-collector.webp',abyssal_gatekeeper:'/art/card-abyssal_gatekeeper-collector.webp'});
const collectorDemonCards=Object.freeze({demon_ashmaw:'/art/card-demon_ashmaw-collector.webp',demon_soulreaver:'/art/card-demon_soulreaver-collector.webp',demon_bloodweaver:'/art/card-demon_bloodweaver-collector.webp',demon_iron_tyrant:'/art/card-demon_iron_tyrant-collector.webp',demon_trial_sovereign:'/art/card-demon_trial_sovereign-collector.webp'});
function monsterPortrait(art,name,banner,scene,role='standard',collectorId=null){
  const portrait=node('span',undefined,`monster-portrait monster-role-${role}`);
  portrait.setAttribute('data-card-scene',scene);
  portrait.append(node('span',banner,'monster-banner'),art,node('strong',name,'monster-nameplate'));
  const catalog=scene==='trial-tower'?collectorTowerCards:scene==='introduction'?collectorIntroCards:scene==='blackened_treeline'?collectorTreelineCards:scene==='drowned_hollow'?collectorDrownedCards:scene==='fallen_ruins'?collectorRuinsCards:scene==='briars_and_bone'?collectorBriarsCards:scene==='forgotten_barrow'?collectorBarrowCards:scene==='frostveil_pass'?collectorFrostveilCards:scene==='glacial_basin'?collectorGlacierCards:scene==='winter_citadel'?collectorCitadelCards:scene==='ashen_fissures'?collectorFissureCards:scene==='obsidian_descent'?collectorDescentCards:scene==='abyssal_gate'?collectorGateCards:scene==='demon_trials'?collectorDemonCards:null;
  const path=catalog&&Object.hasOwn(catalog,collectorId)?catalog[collectorId]:null;
  if(path){
    const cardArt=image(path,'','collector-card-art');
    cardArt.setAttribute('aria-hidden','true');
    const ready=()=>portrait.setAttribute('data-collector-ready','true');
    cardArt.addEventListener('load',ready,{once:true});
    cardArt.addEventListener('error',()=>portrait.setAttribute('data-collector-ready','false'),{once:true});
    portrait.append(cardArt);
    if(cardArt.complete&&cardArt.naturalWidth>0)ready();
  }
  return portrait;
}
function renderExpandedAreaBoard(panel,data,area){
  const c=data.character,e=data.encounter,x=data.expanded;
  const frontierArea=area.region==='frontier';
  const section=node('section',undefined,'area-adventure-board');
  const top=node('div',undefined,'area-board-top');
  top.append(makeButton(frontierArea?(area.id==='frostveil_pass'&&area.status==='cleared'?'Continue into the Frostveil Marches →':'← The Frostveil Marches'):'← Back to World Map',()=>{
    if(frontierArea&&area.id==='frostveil_pass'&&area.status==='cleared')selectedAreas.delete(c.id);
    worldMapModes.set(c.id,frontierArea?'beyond':'map');loadCombatPanel(panel);
  },'secondary-button'));
  top.append(node('span',`AREA ${String(area.mapMarker).padStart(2,'0')} · ${area.status.toUpperCase()}`,'kicker'));
  section.append(top,node('h3',area.name),node('p',`${area.completed} / 5 unique enemies defeated · One challenge at a time`,'muted'));
  const environment=node('div',undefined,'area-board-environment');
  environment.append(image(frontierArea&&!['frostveil_pass','glacial_basin','winter_citadel','ashen_fissures','obsidian_descent','abyssal_gate','demon_trials'].includes(area.id)?`/art/area-${area.id}-placeholder.svg`:`/art/area-${area.id}-premium.webp`,`${area.name} battlefield environment`,'area-board-art',`/art/area-${area.id}-placeholder.svg`));
  section.append(environment);
  if(area.trialMaterials){const notice=node('p',undefined,'combat-notice demon-shard-notice');notice.append(image('/art/material-demon_shard.webp','','demon-shard-icon'),node('span',`Demon Shards earned: ${area.trialMaterials.earned} · Available: ${area.trialMaterials.available} · Spent: ${area.trialMaterials.spent}. Visit Blacksmith for equipment star ascension.`));section.append(notice);}
  if(area.status==='locked'){
    section.append(node('p',area.lockReason??'This region is locked. Complete the preceding region’s guardian to travel here.','combat-notice'));
    return section;
  }
  if(e?.status==='victory'&&e.areaId===area.id){
    const result=node('div',undefined,'area-last-result');
    result.append(node('strong',`${e.enemy.name} defeated`),node('span',`+${e.xpReward} XP · +${e.goldReward} Gold`));
    const shards=e.lastEvents?.find(line=>line.startsWith('Demon Trials reward:'));if(shards)result.append(node('span',shards,'gold'));
    const earned=e.lastEvents?.find(line=>line.startsWith('Frontier cache secured:'));const drop=area.enemies.find(m=>m.id===e.enemy.id)?.reward;if(earned&&drop)result.append(towerRewardPreview(drop,true));
    section.append(result);
  }else if(e?.status==='defeat'&&e.areaId===area.id&&c.stats.health>0){
    section.append(node('p','You have recovered. Choose your next challenge when ready.','combat-notice'));
  }
  const rosterHeading=node('div',undefined,'area-roster-heading');
  rosterHeading.append(node('h4','The creatures of this region'),node('span','Defeat them in order · Guardian last','muted'));
  section.append(rosterHeading);
  const roster=node('div',undefined,'expanded-roster area-sequential-roster');
  for(const [index,m] of area.enemies.entries()){
    const isGuardian=m.role==='guardian';
    const priorLocked=m.status==='locked'&&area.enemies.slice(0,index).some(enemy=>enemy.status!=='cleared');
    const label=m.status==='cleared'?'Defeated':m.status==='available'?'Next challenge':m.status==='active'?'In battle':isGuardian?'Guardian locked':'Locked';
    const b=makeButton('',()=>postCombat('/api/combat/start',{characterId:c.id,areaId:area.id,enemyId:m.id,requestId:requestId()},panel),`route-node monster-card route-${m.status} ${isGuardian?'guardian-node':''}`);
    b.append(monsterPortrait(image(enemyCardArtPath(m.id),`${m.name} creature artwork`,'expanded-enemy-art',battleEnemyFallbacks[m.id]),m.name,`${String(index+1).padStart(2,'0')} · ${isGuardian?'GUARDIAN':'ENCOUNTER'}`,area.id,isGuardian?'boss':'standard',m.id),
      node('span',label,'route-node-status monster-state'),
      node('span',`Enemy Lv ${m.level} · ${m.shardReward&&m.status==='cleared'?0:m.xpReward} XP · ${m.shardReward&&m.status==='cleared'?m.replayGoldReward:m.goldReward} Gold`,'route-enemy'));
    if(m.shardReward)b.append(node('span',`${m.status==='cleared'?m.shardReward.repeat:m.shardReward.first} Demon Shards · ${m.status==='cleared'?'Replay':'First clear'}`,'gold'));
    if(m.reward)b.append(towerRewardPreview(m.reward,m.status==='cleared'));
    if(m.placeholderArt)b.append(node('small','TEMPORARY ART · PREMIUM ARTWORK PENDING','placeholder-art-label'));
    if(m.status==='locked')b.append(node('small',isGuardian?'Defeat the first four creatures first.':'Defeat the previous creature to unlock this one.','locked-reason'));
    if(m.status==='cleared')b.append(node('small',m.shardReward?'Replay for Demon Shards and Gold. No additional XP.':'Replay for XP and Gold. Replays do not advance progression.','muted'));
    b.disabled=!x.enabled||e?.status==='active'||c.stats.health<=0||!['available','cleared'].includes(m.status);
    b.setAttribute('aria-label',`${m.name}, ${label}${priorLocked?', previous encounters required':''}${m.status==='cleared'?', replay':''}`);
    roster.append(b);
  }
  section.append(roster);
  return section;
}
function towerPageState(previous,nextFloor,total){
  const pages=Math.max(1,Math.ceil(total/10));
  const currentFloor=nextFloor??total;
  const defaultPage=Math.max(0,Math.min(pages-1,Math.floor((currentFloor-1)/10)));
  const page=!previous||previous.nextFloor!==nextFloor&&Math.floor(((previous.nextFloor??total)-1)/10)!==defaultPage?defaultPage:Math.max(0,Math.min(pages-1,previous.page));
  return {page,pages,nextFloor,defaultPage};
}
function renderTowerBoard(panel,data){
  const c=data.character,e=data.encounter,t=data.tower;
  const section=node('section',undefined,'tower-board');
  const top=node('div',undefined,'area-board-top');
  top.append(makeButton('← Back to World Map',()=>{
    worldMapModes.set(c.id,'map');loadCombatPanel(panel);
  },'secondary-button'));
  top.append(node('span','OPTIONAL BONUS ADVENTURE','kicker'));
  section.append(top,node('h3','The Tower of the Forsaken'),
    node('p','Climb for tougher trials and exclusive equipment. The main campaign continues independently. XP is earned on the first victory of each floor only.','muted'));
  if(!t?.eligible){
    section.append(node('div',undefined,'tower-locked-notice'));
    section.lastChild.append(node('strong','The Tower remains sealed'),
      node('span','Clear the first three expanded Ashen Wilds areas to unlock the lower ascents.'));
    return section;
  }
  section.append(node('div',undefined,'tower-progress-summary'));
  section.lastChild.append(node('strong',`Highest floor cleared: ${t.highestCleared} / ${t.total}`),
    node('span',t.nextFloor?`Next trial: Floor ${t.nextFloor}`:'All currently available Tower floors are complete.'));
  if(e?.status==='victory'&&e.towerFloor){
    const result=node('div',undefined,'area-last-result');
    const earned=e.lastEvents?.find(line=>line.startsWith('Tower cache secured: '));
    const reward=rewardFromTower(data,e.towerFloor);
    result.append(node('strong',`Floor ${e.towerFloor} cleared · ${e.enemy.name}`),
      node('span',`+${e.xpReward} XP · +${e.goldReward} Gold`));
    if(reward&&earned)result.append(towerRewardPreview(reward,true));
    if(earned)result.append(node('small',earned,'tower-reward-label'));
    section.append(result);
  }
  const pageState=towerPageState(towerPageStates.get(c.id),t.nextFloor,t.total);
  towerPageStates.set(c.id,pageState);
  const first=pageState.page*10+1,last=Math.min(t.total,first+9);
  const pageNav=()=>{
    const nav=node('nav',undefined,'tower-pagination');nav.setAttribute('aria-label','Trial Tower pages');
    const change=page=>{
      towerPageStates.set(c.id,{...pageState,page});
      const next=renderTowerBoard(panel,data);section.replaceWith(next);
      requestAnimationFrame(()=>jumpToPanelTarget(panel,next));
    };
    const previous=makeButton('‹ Previous',()=>change(pageState.page-1),'secondary-button');previous.disabled=pageState.page===0;
    const next=makeButton('Next ›',()=>change(pageState.page+1),'secondary-button');next.disabled=pageState.page===pageState.pages-1;
    const center=node('div',undefined,'tower-page-info');center.append(node('strong',`Floors ${first}–${last}`),node('small',`Page ${pageState.page+1} of ${pageState.pages}`));
    nav.append(previous,center,next);return nav;
  };
  section.append(pageNav());
  if(pageState.page!==pageState.defaultPage){
    const current=makeButton(`Go to current trial · Floor ${t.nextFloor??t.total}`,()=>{
      towerPageStates.set(c.id,{...pageState,page:pageState.defaultPage});const next=renderTowerBoard(panel,data);section.replaceWith(next);requestAnimationFrame(()=>jumpToPanelTarget(panel,next));
    },'secondary-button tower-current-page');section.append(current);
  }
  for(const chapter of t.chapters){
    if(chapter.last<first||chapter.first>last)continue;
    const heading=node('div',undefined,'tower-chapter-heading');
    heading.append(node('h4',`CHAPTER ${String(chapter.id).padStart(2,'0')} · ${chapter.name}`),node('span',`${chapter.completed} / ${chapter.total} cleared`,'muted'));
    section.append(heading);
    const floors=node('div',undefined,'tower-floor-grid');
    for(const floor of t.floors.filter(f=>f.floor>=chapter.first&&f.floor<=chapter.last).filter(f=>f.floor>=first&&f.floor<=last)){
    const label=floor.status==='cleared'?'Cleared':floor.status==='available'?'Next trial':floor.status==='active'?'In progress':'Locked';
    const card=makeButton('',()=>postCombat('/api/combat/start',{characterId:c.id,towerFloor:floor.floor,requestId:requestId()},panel),`tower-floor-card monster-card tower-floor-${floor.status} ${floor.role==='boss'?'tower-boss':''}`);
    card.append(monsterPortrait(image(enemyCardArtPath(floor.id),`${floor.name} Trial Tower creature artwork`,'expanded-enemy-art',battleEnemyFallbacks[floor.id]),floor.name,`FLOOR ${String(floor.floor).padStart(2,'0')} · ${floor.role.toUpperCase()}`,'trial-tower',floor.role,floor.id),
      node('small',label+(Object.hasOwn(collectorTowerCards,floor.id)?` · ${floor.role.toUpperCase()}`:''),'tower-floor-state monster-state'),node('span',`Level ${floor.level} · ${floor.status==='cleared'?0:floor.xp} XP · ${floor.gold} Gold`,'route-enemy'));
    card.setAttribute('aria-label',`Floor ${floor.floor}, ${floor.name}, level ${floor.level}, ${label}${floor.status==='cleared'?', replay for Gold only':''}`);
    if(!Object.hasOwn(collectorTowerCards,floor.id))card.append(node('small','Temporary artwork','muted'));
    if(floor.reward)card.append(towerRewardPreview(floor.reward,floor.status==='cleared'));
    if(floor.status==='cleared')card.append(node('small','Replay for Gold only. First-clear XP and milestone gear cannot be earned again.','muted'));
    card.disabled=e?.status==='active'||c.stats.health<=0||!['available','cleared'].includes(floor.status);
    floors.append(card);
    }
    section.append(floors);
  }
  section.append(pageNav(),node('p',t.note,'muted'));
  return section;
}
function renderFrontier(panel,data){
 const c=data.character,f=data.expanded.beyond,section=node('section',undefined,'world-map-panel world-map-viewport frontier-region frontier-overworld');
 section.append(makeButton('← The Ashen Wilds',()=>{worldMapModes.set(c.id,'map');loadCombatPanel(panel);},'secondary-button'),node('p','REGION 02 · BEYOND THE WILDS','kicker'),node('h3',f.name),node('p','Cross Frostveil Pass and explore the northern realm. Select a landmark to travel or inspect its requirements.','muted'));
 if(!f.eligible)section.append(node('p','Secure all five Ashen Wilds areas first.','combat-notice'));
 const steps=Array.isArray(f.route)?f.route:f.areas.map(a=>({...a,kind:'territory',live:true}));
 const byId=new Map(f.areas.map(a=>[a.id,a]));
 const activeStep=steps.find(n=>n.id===selectedAreas.get(c.id))??steps.find(n=>n.live&&n.status==='available')??steps.find(n=>n.live&&n.status==='cleared')??steps[0];
 const map=node('div',undefined,'travel-map frontier-overworld-map');map.setAttribute('aria-label','The Frostveil Marches world map');
 map.append(image('/art/frostveil-marches-travel-map.webp','Illustrated northern realm from the Frostveil gate to the Region 03 passage','travel-map-art','/art/frostveil-marches-travel-map.svg'),image('/art/frostveil-marches-route.svg?v=095map62','','frontier-route-art'));
 const statusOf=step=>step.kind==='exit'?(step.discovered?'discovered':'locked'):step.id==='class_advancement'?(step.quest?.advancement?'cleared':step.quest?.bossDefeated||step.quest?.accepted||step.quest?.canAccept?'available':'locked'):(step.live?(byId.get(step.id)?.status??'locked'):'planned');
 const labelOf=step=>step.kind==='exit'?(step.discovered?'Passage discovered · Future region':'Locked · Clear Abyssal Gate'):step.id==='class_advancement'?(step.quest?.advancement?'Class advanced':step.quest?.bossDefeated?'Relic earned':step.quest?.accepted?'Quest accepted':step.quest?.canAccept?'Quest available':'Locked'):(step.live?(mapStatusLabels[statusOf(step)]??'Locked'):'Uncharted');
 const positions={frostveil_pass:['Frostveil Pass','1'],glacial_basin:['Shattered Glacier','2'],winter_citadel:['Winter Citadel','3'],class_advancement:['Cavern of Ascension','✦'],ashen_fissures:['Ashen Fissures','4'],obsidian_descent:['Obsidian Descent','5'],abyssal_gate:['Abyssal Gate','6'],demon_trials:['Demon Trials','♜'],region03_exit:['Beyond the Marches','➜']};
 const directory=node('div',undefined,'frontier-landmark-directory');directory.setAttribute('role','group');directory.setAttribute('aria-label','Map destinations');
 directory.append(node('h4','Destinations','frontier-directory-title'));
 const select=(step,event)=>{selectedAreas.set(c.id,step.id);const a=byId.get(step.id);const enters=a&&a.status!=='locked';worldMapModes.set(c.id,enters?'area':'beyond');return revealMapDestination(panel,enters?'.area-adventure-board':step.id==='class_advancement'&&step.quest?.midpointMet&&step.quest?.levelMet?'.ascension-primary-action':'.frontier-selected-detail','.frontier-selected-detail',event?.detail===0);};
 for(const step of steps){const [short,num]=positions[step.id]??[step.name,'◆'],status=statusOf(step),a=byId.get(step.id);
  const b=makeButton('',event=>select(step,event),`map-marker frontier-landmark frontier-landmark-${step.id} map-${status}${step.optional?' frontier-landmark-optional':''}`);
  const progress=(step.optional?'Optional · ':'')+(a?`${a.completed}/${a.total} · ${labelOf(step)}`:labelOf(step));
  b.append(node('span',num,'map-marker-icon'),node('span',short,'map-marker-number'),node('span',progress,'frontier-marker-progress'));
  b.setAttribute('aria-label',`${step.name} · ${labelOf(step)}${a?` · ${a.completed}/${a.total} defeated`:''}${step.optional?' · Optional side branch':''}`);b.setAttribute('data-frontier-id',step.id);b.setAttribute('aria-pressed',String(activeStep?.id===step.id));b.title=step.name;map.append(b);
  const entry=makeButton('',event=>select(step,event),`frontier-directory-entry map-${status}${step.optional?' frontier-landmark-optional':''}`);entry.setAttribute('data-frontier-directory-id',step.id);entry.setAttribute('aria-label',`${step.name} · ${progress}`);entry.setAttribute('aria-pressed',String(activeStep?.id===step.id));
  const entryText=node('span',undefined,'frontier-directory-copy');entryText.append(node('strong',short),node('small',progress));entry.append(node('span',num,'frontier-directory-icon'),entryText);directory.append(entry);
 }
 section.append(map,node('p','Gold route = main territories · Purple route = optional side quests · Silver route = future passage. Green pins = cleared · Gold pins = available · Grey pins = locked · Purple pin = available side quest · Silver pin = discovered passage. Region 03 is not yet open to travel.','travel-map-legend'),directory);
 if(activeStep){const step=activeStep,a=byId.get(step.id),detail=node('section',undefined,'frontier-selected-detail');detail.setAttribute('aria-label','Selected map destination');
  detail.append(node('p',step.id==='demon_trials'?'OPTIONAL · EQUIPMENT STAR TRIALS':step.optional?'OPTIONAL SIDE QUEST':step.kind==='exit'?'REGION 03 · FUTURE PASSAGE':'MAP DESTINATION','kicker'),node('h4',step.name),node('p',labelOf(step),'gold'));
  detail.append(makeButton('↑ Back to map',()=>jumpToPanelTarget(panel,panel.querySelector('.frontier-overworld-map'),window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'),'secondary-button'));
  if(a){if(a.id==='demon_trials')detail.append(node('p','Optional side quest: earn Demon Shards for equipment star ascension. Not required for the main campaign or Region 03. Gold alone cannot unlock stars.','muted'));detail.append(image(`/art/area-${a.id}-premium.webp`,`${a.name} environment artwork`,'frontier-landscape',`/art/area-${a.id}-placeholder.svg`),node('p',`${a.completed}/${a.total} defeated · ${mapStatusLabels[a.status]}`,'muted'));
   const enter=makeButton(a.status==='locked'?'Locked':`Enter ${a.name}`,()=>select(step),'secondary-button');enter.disabled=a.status==='locked';detail.append(enter);if(a.status==='locked')detail.append(node('p',a.lockReason??'Defeat the guardian of the preceding territory.','muted'));
  }else if(step.kind==='exit'){
   detail.append(node('p',step.discovered?'The Abyssal Gatekeeper has fallen. A passage beyond the Marches has been discovered.':'Clear Abyssal Gate to discover the passage.','muted'),node('p','Region 03 is not yet available. You can return to every unlocked territory and replay Demon Trials for Demon Shards. Class advancement and equipment stars are not required to discover this passage. Demon Trials are optional.','muted'));
   const unavailable=makeButton('Region 03 · Not yet available',()=>{},'secondary-button');unavailable.disabled=true;detail.append(unavailable);
  }else if(step.id!=='class_advancement'){detail.append(node('p',step.id==='demon_trials'?'Earn the materials needed for equipment star ascension. Gold alone cannot unlock stars.':'The road ahead is uncharted. Travel is not yet available.','muted'));}
  if(step.id==='class_advancement'){detail.append(image('/art/area-ascension-cave-premium.webp','Cavern of Ascension crystal sanctuary','frontier-landscape','/art/area-ascension-cave-placeholder.svg'),node('p','Optional side branch · Never required for the main route or Demon Trials.','muted'),node('p',`Level ${step.minLevel} · Class-change quest · Boss victory · Class-change item`,'muted'),node('p',step.midpointMet?(step.levelMet?'Shattered Glacier is cleared. Your optional class-change trial is available.':'Reach level 50 before the class-change quest.'):'Clear Shattered Glacier to discover the cave.','muted'));
     if(step.quest?.midpointMet&&step.quest?.levelMet){
      const quest=node('section',undefined,'ascension-quest');quest.append(node('p','OPTIONAL ADVANCEMENT QUEST','kicker'),node('h4',step.quest.name),node('p','Beyond the frozen threshold lies an ancient trial. Defeat its guardian and recover a relic attuned to your class.','muted'),node('p',step.quest.advancement?`Ascension complete · ${step.quest.advancement.name}`:step.quest.bossDefeated?`Relic secured: ${step.quest.relic.name}.`:step.quest.accepted?'Quest accepted · Challenge the Guardian in three escalating phases.':'Accept the trial to unlock the Guardian encounter.','muted'));
      if(!step.quest.accepted){const accept=makeButton('Accept class-change quest',()=>postCombat('/api/combat/ascension-accept',{characterId:c.id,requestId:requestId()},panel),'secondary-button');accept.classList.add('ascension-primary-action');accept.disabled=!step.quest.canAccept;quest.append(accept);}
      if(step.quest.accepted&&!step.quest.bossDefeated){const boss=step.quest.boss;quest.append(image('/art/mob-ascension_guardian-portrait-v2.webp','Ascension Guardian portrait','ascension-guardian-preview','/art/mob-ascension_guardian-portrait.webp'),node('p',`${boss.name} · Level ${boss.level} · ${boss.health} Health`,'muted'));const fight=makeButton('Enter inner cavern · Challenge Guardian',()=>postCombat('/api/combat/start',{characterId:c.id,areaId:'class_advancement',enemyId:'ascension_guardian',requestId:requestId()},panel),'secondary-button');fight.classList.add('ascension-primary-action');fight.disabled=!step.quest.bossAvailable||c.stats.health<=0;quest.append(fight);}
      if(step.quest.target){const target=step.quest.target;quest.append(node('h4',step.quest.advancement?`Advanced class · ${target.name}`:`Become a ${target.name}`),node('p',Object.entries(target.bonuses).map(([stat,value])=>`+${value} ${stat.charAt(0).toUpperCase()+stat.slice(1)}`).join(' · '),'gold'));}
      if(step.quest.target?.id&&step.quest.target?.baseClassId){const t=step.quest.target;quest.append(node('p',step.quest.advancement?'Your earned ascension aura':'Preview · Aura earned on promotion','kicker'),ascensionPortrait({classId:t.baseClassId,className:t.name,advancedClassId:t.id},true));}
      if(step.quest.relic&&!step.quest.advancement){const promote=makeButton(`Consume ${step.quest.relic.name} · Advance`,()=>{if(!window.confirm(`Permanently advance to ${step.quest.target.name}? Your ${step.quest.relic.name} will be consumed. Existing skills, gear and progression are retained.`))return;return postCombat('/api/combat/ascension-complete',{characterId:c.id,requestId:requestId(),relicId:step.quest.relic.id,confirm:true},panel);},'secondary-button');promote.classList.add('ascension-primary-action');promote.disabled=!step.quest.advancementAvailable;quest.append(promote);}
      detail.append(quest);
     }
    }
  section.append(detail);
 }
 return section;
}
function renderWorldMap(panel,data){
  const x=data.expanded,c=data.character;
  const mode=worldMapModes.get(c.id)??'map';
  if(mode==='area'){
    const area=[...x.areas,...(x.beyond?.areas??[])].find(a=>a.id===selectedAreas.get(c.id));
    if(area)return renderExpandedAreaBoard(panel,data,area);
  }
  if(mode==='intro-replay'){const section=node('section');section.append(makeButton('← The Ashen Wilds',()=>{worldMapModes.set(c.id,'map');loadCombatPanel(panel);},'secondary-button'),renderRoute(panel,data));return section;}
  if(mode==='tower')return renderTowerBoard(panel,data);
  if(mode==='beyond')return renderFrontier(panel,data);
  const section=node('section',undefined,'world-map-panel world-map-viewport');
  const header=node('div',undefined,'world-map-header');
  header.append(node('div',undefined,'world-map-title'));
  header.firstChild.append(node('p','REGION 01 · EXPLORE','kicker'),node('h3','The Ashen Wilds'),
    node('p',`${x.completed} / ${x.total} regions secured · 25 unique encounters`,'muted'));
  section.append(header);
  if(data.route.completed===data.route.total)section.append(makeButton('Revisit the Introduction',()=>{worldMapModes.set(c.id,'intro-replay');loadCombatPanel(panel);},'secondary-button intro-replay-link'));
  const map=node('div',undefined,'travel-map');map.setAttribute('aria-label','The Ashen Wilds world map');
  const mapArt=image('/art/ashen-wilds-travel-map-premium.webp','Illustrated map of the Ashen Wilds','travel-map-art','/art/ashen-wilds-travel-map.svg');
  map.classList.add('premium-map');mapArt.addEventListener('error',()=>map.classList.remove('premium-map'),{once:true});map.append(mapArt);
  for(const a of x.areas){
    const b=makeButton('',()=>{
      selectedAreas.set(c.id,a.id);worldMapModes.set(c.id,'area');revealMapDestination(panel,'.area-adventure-board');
    },`map-marker map-marker-${a.mapMarker} map-${a.status}`);
    b.append(node('span',a.status==='cleared'?'✓':a.status==='locked'?'◆':String(a.mapMarker),'map-marker-icon'),
      node('span',`${a.completed}/5`,'map-marker-number'));
    b.setAttribute('aria-label',`${a.name}, ${a.completed} of 5 defeated, ${mapStatusLabels[a.status]}`);
    b.title=a.name;map.append(b);
  }
  const tower=makeButton('',()=>{
    worldMapModes.set(c.id,'tower');revealMapDestination(panel,'.tower-board');
  },`map-marker map-marker-tower ${x.tower.eligible?'map-discovered':'map-locked'}`);
  tower.append(node('span','♜','map-marker-icon'),node('span','TOWER','map-marker-number'));
  tower.setAttribute('aria-label',`Optional Trial Tower, ${x.tower.eligible?'unlocked':'locked until three regions are cleared'}`);
  tower.title='The Tower of the Forsaken · Optional bonus adventure';map.append(tower);
  const travelNorth=()=>{const pass=x.beyond?.areas?.find(a=>a.id==='frostveil_pass');if(pass?.status==='available'){selectedAreas.set(c.id,pass.id);worldMapModes.set(c.id,'area');}else{selectedAreas.delete(c.id);worldMapModes.set(c.id,'beyond');}loadCombatPanel(panel);};
  const beyondMarker=makeButton('➜',travelNorth,'map-future-marker frontier-map-marker');beyondMarker.setAttribute('aria-label','Beyond the Wilds: The Frostveil Marches');beyondMarker.title='Beyond the Wilds · Region 02';map.append(beyondMarker);
  section.append(map,node('p','Select a region to view its five sequential encounters. Green = cleared · Gold = next challenge · Grey = locked. The Tower is optional.','travel-map-legend'));
  const beyond=node('div',undefined,'frontier-travel');beyond.append(node('strong','Beyond the Wilds · The Frostveil Marches'),node('p',x.beyond?.eligible?'The northern road is open.':`Requires all five Ashen Wilds areas cleared.`,'muted'),makeButton(x.beyond?.areas?.find(a=>a.id==='frostveil_pass')?.status==='available'?'Cross Frostveil Pass →':'View Region 02 →',travelNorth,'secondary-button'));section.append(beyond);
  const nextArea=x.areas.find(a=>a.status==='available'||a.status==='active');
  if(nextArea){const nextEnemy=nextArea.enemies.find(m=>m.status==='available'||m.status==='active');if(nextEnemy){const preview=node('div',undefined,'map-next-encounter');const copy=node('div');copy.append(node('p','NEXT ENCOUNTER · '+nextArea.name.toUpperCase(),'kicker'),node('strong',nextEnemy.name),node('p',`Level ${nextEnemy.level} · ${nextEnemy.xpReward} XP · ${nextEnemy.goldReward} Gold`,'muted'));preview.append(image(enemyCardArtPath(nextEnemy.id),nextEnemy.name,'map-next-art',battleEnemyFallbacks[nextEnemy.id]),copy,makeButton('Enter Area',()=>{selectedAreas.set(c.id,nextArea.id);worldMapModes.set(c.id,'area');loadCombatPanel(panel);},'map-next-action'));section.append(preview);}}
  else if(x.tower.eligible){const preview=node('div',undefined,'map-next-encounter');const copy=node('div');copy.append(node('strong','The Ashen Wilds are secured'),node('p','Continue with optional Trial Tower challenges or replay cleared encounters.','muted'));preview.append(copy,makeButton('Trial Tower',()=>{worldMapModes.set(c.id,'tower');loadCombatPanel(panel);},'map-next-action'));section.append(preview);}
  return section;
}
function renderRoute(panel,data){
  const r=data.route,c=data.character,e=data.encounter;
  const section=node('section',undefined,'route-panel');
  const title=node('div',undefined,'route-title');
  title.append(node('p','INTRODUCTORY ADVENTURE','kicker'),node('h4',r.area),node('p',r.completed===r.total?'Introduction complete · The expanded Ashen Wilds await.':`${r.completed} / ${r.total} locations cleared · Follow the path to the Forgotten Barrow.`,'muted'));
  section.append(title);
  const route=node('div',undefined,'route-nodes');
  for(const n of r.nodes){
    const enemy=data.enemies.find(x=>x.id===n.enemyId);
    const b=makeButton('',()=>postCombat('/api/combat/start',{characterId:c.id,routeNode:n.id,requestId:requestId()},panel),`route-node monster-card route-${n.status}`);
    const introArt=enemyCardArtPath(n.enemyId);
    b.append(monsterPortrait(image(introArt,`${enemy?.name??n.enemyId} original creature artwork`,'intro-route-art',battleEnemyFallbacks[n.enemyId]),enemy?.name??n.enemyId,`ENCOUNTER ${String(n.id).padStart(2,'0')}`,'introduction','standard',n.enemyId),
      node('span',n.status==='cleared'?'Cleared':n.status==='active'?'In battle':n.status==='available'?'Available':'Locked','route-node-status monster-state'),
      node('strong',n.title),node('span',enemy?`Enemy Lv ${enemy.level}`:'Enemy level unavailable','route-enemy'));
    b.disabled=e?.status==='active'||c.stats.health<=0||!['cleared','available'].includes(n.status);
    b.setAttribute('aria-label',`${n.title}, ${enemy?.name??n.enemyId}, ${n.status}${n.status==='cleared'?', replay':''}`);
    route.append(b);
  }
  section.append(route);return section;
}
function renderCampServices(panel,data){
  const c=data.character,e=data.encounter;
  if(c.stats.health<=0){
    const service=node('section',undefined,'camp-service');
    const copy=node('div',undefined,'camp-service-copy');
    copy.append(node('p','ASHEN CAMP SERVICES','kicker'),node('strong','Emergency Recovery'),
      node('span','Your adventurer has fallen. Return with half Health and Mana at no Gold cost.'));
    service.append(copy,makeButton('✚ Emergency Recovery · Free (50% HP / MP)',()=>postCombat('/api/combat/recover',{characterId:c.id,requestId:requestId()},panel),'secondary-button'));
    return service;
  }
  if(e?.status==='active'){
    const note=node('p','Finish or flee your active encounter before using camp recovery services.','combat-notice');
    return note;
  }
  const missingHealth=c.stats.health<c.stats.maxHealth;
  const missingMana=c.stats.mana<c.stats.maxMana;
  if(!(missingHealth||missingMana)||!data.restore?.available)return null;
  const service=node('section',undefined,'camp-service');
  const copy=node('div',undefined,'camp-service-copy');
  copy.append(node('p','ASHEN CAMP SERVICES','kicker'),node('strong','Rest & Recover'),
    node('span','Recovery is partial. Each service restores up to 35% of maximum resource and costs Gold.'));
  const actions=node('div',undefined,'camp-service-actions');
  for(const resource of ['health','mana']){
    const option=data.restore[resource];
    if(!option||option.amount<=0)continue;
    const label=resource==='health'?'Health':'Mana';
    const button=makeButton(`✚ Restore ${label} · +${option.amount} · ${option.goldCost} Gold`,()=>{
      postCombat('/api/combat/restore',{characterId:c.id,resource,requestId:requestId()},panel);
    });
    if(!option.canAfford){
      button.disabled=true;
      button.title=`You have ${c.gold} Gold · Need ${option.goldCost-c.gold} more`;
    }
    actions.append(button);
  }
  if(actions.children.length===1)actions.classList.add('single');
  service.append(copy,actions);return service;
}
function renderRepeatableHunts(panel,data,difficulty='normal'){
  const c=data.character,e=data.encounter;
  const section=node('section',undefined,'hunts-panel');
  section.append(node('p','ASHEN CAMP · CONTRACT BOARD','kicker'),node('h3','Hunt Contracts'),
    node('p','Take optional bounties from regions you have reached. These fights can be repeated for XP and Gold, but they never clear map encounters or advance the campaign. Illustrated encounter numbers identify the original regional portrait, not bounty progress.','muted'));
  const scaled=(data.hunts??[]).some(h=>h.tiers?.length);
  if(scaled){const options=node('div',undefined,'hunt-difficulty-options');for(const tier of ['normal','hard','elite']){const b=makeButton(tier[0].toUpperCase()+tier.slice(1),()=>section.replaceWith(renderRepeatableHunts(panel,data,tier)),'secondary-button');b.setAttribute('aria-pressed',String(difficulty===tier));options.append(b);}section.append(node('p','Choose a difficulty. Enemies and rewards scale with your level; a bounty never advances the campaign.','muted'),options);}
  if(scaled){
    const contracts=(data.hunts??[]).map(base=>{const tier=base.tiers?.find(t=>t.id===difficulty);return tier?{...base,...tier,id:base.id}:base;});
    const layout=node('div',undefined,'hunt-master-detail'),list=node('div',undefined,'hunt-selector'),detail=node('article',undefined,'hunt-selected-detail');
    const choices=[];
    function select(contract){
      for(const [id,b] of choices)b.setAttribute('aria-pressed',String(id===contract.id));
      detail.replaceChildren();
      const locked=contract.status==='locked',active=e?.status==='active',fallen=c.stats.health<=0;
      const art=monsterPortrait(image(enemyCardArtPath(contract.enemyId),`${contract.name} bounty artwork`,'enemy-card-art enemy-card-art-'+contract.enemyId,battleEnemyFallbacks[contract.enemyId]),contract.name,`BOUNTY · LV ${contract.level}`,contract.areaId??'introduction','standard',contract.enemyId);
      const text=node('div',undefined,'hunt-selected-copy');text.append(node('p',`${difficulty.toUpperCase()} · LEVEL ${contract.level}`,'kicker'),node('h3',contract.name),node('h4',contract.title),node('p',contract.regionName,'muted'),node('p',contract.brief),node('p',`${contract.xpReward} XP · ${contract.goldReward} Gold`,'hunt-reward-line'),node('p',locked?`Reach ${contract.regionName} to unlock this hunt.`:active?'Finish or flee your active encounter first.':fallen?'Recover before starting a hunt.':'Repeatable · Does not advance the campaign.','muted'));
      const start=makeButton('Start Hunt',()=>postCombat('/api/combat/start',{characterId:c.id,huntId:contract.id,huntDifficulty:difficulty,requestId:requestId()},panel),'primary-button hunt-start');start.disabled=locked||active||fallen;text.append(start);const frame=node('div',undefined,'monster-card hunt-preview-frame');frame.append(art);detail.append(frame,text);
    }
    for(const contract of contracts){const b=makeButton('',()=>select(contract),'hunt-select-button');b.append(node('strong',contract.name),node('small',`${contract.title} · Lv ${contract.level}`),node('small',contract.status==='locked'?'Region locked':`${contract.xpReward} XP · ${contract.goldReward} Gold`));b.setAttribute('aria-label',`${contract.name}, ${contract.title}, level ${contract.level}`);choices.push([contract.id,b]);list.append(b);}
    layout.append(list,detail);section.append(layout);if(contracts.length)select(contracts.find(x=>x.status!=='locked')??contracts[0]);else detail.append(node('p','No contracts available yet.','muted'));return section;
  }
  const foes=node('div',undefined,`enemy-list hunt-contract-list${scaled?' hunt-scroll-list':''}`);
  for(const base of (data.hunts??[])){
    const tier=base.tiers?.find(t=>t.id===difficulty),contract=tier?{...base,...tier,id:base.id}:base;
    const locked=contract.status==='locked';
    const label=locked?'LOCKED · REGION NOT REACHED':contract.status==='active'?'IN BATTLE':'AVAILABLE · REPEATABLE';
    const b=makeButton('',()=>postCombat('/api/combat/start',{characterId:c.id,huntId:contract.id,...(scaled?{huntDifficulty:difficulty}:{}),requestId:requestId()},panel),`enemy-card hunt-contract-card monster-card ${locked?'hunt-locked':''}`);
    b.append(node('span',`BOUNTY · LV ${contract.level}`,'hunt-bounty-heading'),monsterPortrait(image(enemyCardArtPath(contract.enemyId),`${contract.name} bounty artwork`,'enemy-card-art enemy-card-art-'+contract.enemyId,battleEnemyFallbacks[contract.enemyId]),contract.name,`BOUNTY · LV ${contract.level}`,contract.areaId??'introduction','standard',contract.enemyId),node('span',label,'hunt-contract-status monster-state'));
    const copy=node('span');copy.append(node('strong',contract.title),
      node('small',`${contract.regionName} · Level ${contract.level} · ${contract.xpReward} XP · ${contract.goldReward} Gold`),
      node('small',contract.brief));
    b.append(copy);
    if(locked)b.append(node('small',`Reach ${contract.regionName} on the World Map to unlock this contract.`,'locked-reason'));
    else b.append(node('small','Bounty victories do not count toward the five map encounters.','muted'));
    b.disabled=locked||e?.status==='active'||c.stats.health<=0;
    b.setAttribute('aria-label',`${contract.title}, ${contract.name}, level ${contract.level}, ${label}`);
    foes.append(b);
  }
  if(e?.status==='active')section.append(node('p','Finish or flee your active encounter before accepting another contract.','combat-notice'));
  section.append(foes);return section;
}
function potionArt(item){return image(`/art/potion-${item.id}.svg`,item.name,'potion-art');}
function renderPotionShop(panel,data){
  const section=node('section',undefined,'potion-shop');
  section.append(node('p','Each potion restores up to 25% of your maximum resource. Drinking one uses a turn; enemies can retaliate. Two potions total per encounter.','muted'));
  if(!data.potions){section.append(node('p','Potion stock is unavailable. Refresh to retry.','combat-notice'));return section;}
  const grid=node('div',undefined,'potion-shop-grid');
  for(const item of data.potions.items){
    const card=node('article',undefined,`potion-shop-card potion-${item.id}`);
    card.append(potionArt(item),node('h4',item.name),node('p',`Restores up to ${item.restoreAmount} ${item.id==='health'?'HP':'MP'}`),node('p',`Owned: ${item.quantity} / ${data.potions.stockLimit}`,'muted'));
    const actions=node('div',undefined,'potion-buy-actions');
    for(const quantity of [1,5]){
      const price=quantity*item.goldCost;
      const b=makeButton(`Buy ${quantity} · ${price} Gold`,()=>postCombat('/api/combat/potion-buy',{characterId:data.character.id,potionId:item.id,quantity,requestId:requestId()},panel),'secondary-button');
      b.disabled=data.encounter?.status==='active'||data.character.gold<price||item.quantity+quantity>data.potions.stockLimit;
      actions.append(b);
    }
    card.append(actions);grid.append(card);
  }
  section.append(grid);return section;
}
function renderCombatPotions(panel,data){
  const section=node('section',undefined,'combat-potions');const c=data.character,e=data.encounter,p=data.potions;
  section.setAttribute('aria-label','Combat potions');
  if(!p){section.append(node('p','Potion stock unavailable. Refresh after restarting the updated server.','combat-notice'));return section;}
  section.append(node('p',`Combat potions · ${p.remaining} of ${p.limit} uses remaining`,'muted'));
  const row=node('div',undefined,'combat-potion-buttons');
  for(const item of p.items){
    const b=makeButton('',()=>postCombat('/api/combat/action',{characterId:c.id,encounterId:e.id,expectedTurn:e.turn,action:'potion',potionId:item.id,requestId:requestId()},panel),'secondary-button combat-potion');
    const missing=item.id==='health'?c.stats.maxHealth-c.stats.health:c.stats.maxMana-c.stats.mana;
    b.append(potionArt(item),node('span',`${item.name} ×${item.quantity} · +${Math.min(Math.max(0,missing),item.restoreAmount)} ${item.id==='health'?'HP':'MP'}`));
    const reason=p.remaining<=0?'Battle limit reached':item.quantity<=0?'Out of stock — buy at Ashen Camp':missing<=0?'Resource already full':'Uses a turn · enemy may retaliate';
    b.disabled=p.remaining<=0||item.quantity<=0||missing<=0;b.title=reason;b.append(node('small',reason,'potion-use-reason'));row.append(b);
  }
  section.append(row);return section;
}
function renderGemstoneVault(panel,data){
  const v=data.vault,wrap=node('section',undefined,'vault-daily');
  if(!v){wrap.append(node('p','Vault status unavailable. Refresh the game.','muted'));return wrap;}
  wrap.append(image('/art/area-gemstone-vault-premium.webp','A crystal cavern with a central stone arena','vault-hero-art'),node('p','DAILY DUNGEON · GEM REWARDS','kicker'),node('p','Earn rewards from up to two successful clears per character per UTC day, shared across all difficulties. Defeat or fleeing does not spend a clear.','muted'),node('p',`UTC reset: ${v.resetAt.replace('T',' ').slice(0,16)} UTC · ${v.used??(v.claimed?2:0)}/2 reward clears used · ${v.remaining??(v.claimed?0:2)} remaining`,'muted'));
  if(!v.eligible)wrap.append(node('p','Finish the introductory route to discover the Vault.','muted'));
  for(const clear of v.clears??(v.clear?[v.clear]:[]))for(const g of clear.gems)wrap.append(gemLabel(g.gemId,`Earned today: ${g.quantity} × ${g.stars}★ ${g.name}`,'muted'));
  const grid=node('div',undefined,'vault-tiers');
  for(const tier of v.tiers){const card=node('article',undefined,'vault-tier');card.append(node('h4',tier.label));const portrait=vaultPortrait(tier);if(portrait)card.append(portrait);card.append(node('strong',tier.name),node('p',`Enemy Lv ${tier.level} · ${tier.health} HP`,'muted'),node('p',`${tier.dropRanks.map(s=>s+'★').join(' + ')} · Random gem families`,'muted'),node('p',`${tier.xp} XP · ${tier.gold} Gold`,'muted'));
    const b=makeButton(v.claimed?'Daily limit reached':`Challenge ${tier.label}`,()=>postCombat('/api/combat/start',{characterId:data.character.id,areaId:'gemstone_vault',enemyId:tier.id,requestId:requestId()},panel),'secondary-button');b.disabled=!tier.available||data.character.stats.health<=0;card.append(b);grid.append(card);}
  wrap.append(grid,node('p','Socket or fuse earned gems at the Blacksmith.','muted'),makeButton('Refresh daily status',()=>loadCombatPanel(panel),'secondary-button'));return wrap;
}
function renderDailyMail(panel,data){
 const mail=data.mail,wrap=node('section',undefined,'daily-mail');if(!mail){wrap.append(node('p','Mail unavailable. Refresh the game.','muted'));return wrap;}
 wrap.append(node('p','ASHEN CAMP · DAILY DELIVERY','kicker'),node('h4','A gift for your journey'),node('p','One Health Potion and one Mana Potion, free every UTC day. Claim before the next reset; unclaimed daily gifts do not accumulate.','muted'),node('p',`Expires / renews: ${mail.resetAt.replace('T',' ').slice(0,16)} UTC`,'muted'),node('p','1 × Health Potion · 1 × Mana Potion','gold'));
 const claim=makeButton(mail.claimed?'Claimed today':'Claim daily gift',()=>postCombat('/api/combat/mail-claim',{characterId:data.character.id,day:mail.day,requestId:requestId()},panel),'secondary-button');claim.disabled=mail.claimed||!mail.canClaim;wrap.append(claim);if(!mail.claimed&&!mail.canClaim)wrap.append(node('p','Make room for both potions (maximum 99 each).','muted'));wrap.append(makeButton('Refresh mailbox',()=>loadCombatPanel(panel),'secondary-button'));return wrap;
}
function renderCampTab(panel,data){
  const c=data.character,state=campState(c.id);
  const section=node('section',undefined,'camp-tab-view');
  const redraw=()=>{const next=renderCampTab(panel,data);section.replaceWith(next);};
  const go=id=>{state.destination=id;state.feedback=null;const next=renderCampTab(panel,data);section.replaceWith(next);requestAnimationFrame(()=>jumpToPanelTarget(panel,next));};
  const destinations=[['store','General Store','Buy equipment',14,46],['rest','Rest & Recover','Restore HP / MP',48,48],['hunts','Contract Board','Repeatable hunts',91,39],['blacksmith','Blacksmith','Enhance equipment',66,76],['pack','Inventory','Manage your gear',85,90],['buyback','Camp Buyback','Repurchase sold gear',23,75],['vault','Gemstone Vault','Daily gem rewards',73,35],['potions','Potion Shop','Health & Mana',33,38],['mail','Mailbox',data.mail?.unread?'Daily gift available':'Daily mail',90,66]];
  if(state.destination==='home'){
    section.append(node('p','ASHEN CAMP · PREPARE FOR THE ROAD','kicker'),node('h3','Choose your destination'));
    if(state.feedback){const notice=node('p',state.feedback.text,`blacksmith-result ${state.feedback.kind}`);notice.setAttribute('role','status');section.append(notice);}
    const map=node('div',undefined,'camp-visual-map');const art=image('/art/ashen-camp-expanded.webp','Illustrated Ashen Camp with a mailbox, forge, crystal cave and merchant stalls','camp-map-art');art.loading='eager';map.append(art);
    for(const [id,label,description,x,y] of destinations){const b=makeButton('',()=>go(id),'camp-map-marker');b.style.setProperty('--marker-x',`${x}%`);b.style.setProperty('--marker-y',`${y}%`);b.append(node('strong',label),node('small',description));b.setAttribute('aria-label',`${label}: ${description}`);if(id==='pack')noticeDot(b,data,'gear');if(id==='mail'&&data.mail?.unread){b.dataset.newUnread='true';b.setAttribute('aria-description','Unclaimed daily mail');}map.append(b);}
    const quick=node('div',undefined,'camp-potion-shortcut');
    const stock=data.potions?.items?.map(item=>`${item.id==='health'?'HP':'MP'} ×${item.quantity}`).join(' · ')??'Stock unavailable';
    const shortcut=makeButton('Potion Shop',()=>go('potions'),'potion-shop-shortcut');
    const copy=node('div');copy.append(node('strong','Health & Mana Potions'),node('small',`${stock} · Buy before battle`,'muted'));
    quick.append(copy,shortcut);section.append(quick,map);const links=node('nav',undefined,'camp-map-links');links.setAttribute('aria-label','Camp destinations');
    for(const [id,label] of destinations){const b=makeButton(label,()=>go(id),'secondary-button');if(id==='pack')noticeDot(b,data,'gear');if(id==='mail'&&data.mail?.unread){b.dataset.newUnread='true';b.setAttribute('aria-description','Unclaimed daily mail');}links.append(b);}const alternatives=node('details',undefined,'camp-accessible-links');alternatives.append(node('summary','All camp destinations'),links);section.append(alternatives);return section;
  }
  const top=node('div',undefined,'camp-screen-top');top.append(makeButton('← Back to Ashen Camp',()=>go('home'),'secondary-button'),resourcePill('gold',`${c.gold} Gold`));section.append(top);
  const title=node('h3',campLabels[state.destination]);title.dataset.campDestination=state.destination;section.append(title);
  if(state.feedback){const notice=node('p',state.feedback.text,`blacksmith-result ${state.feedback.kind}`);notice.setAttribute('role','status');section.append(notice);}
  if(['store','buyback'].includes(state.destination)){const tabs=node('nav',undefined,'merchant-tabs');for(const [id,label] of [['store','Purchase'],['buyback','Buyback']]){const b=makeButton(label,()=>go(id),'secondary-button');b.setAttribute('aria-pressed',String(state.destination===id));tabs.append(b);}section.append(tabs);}
  if(state.destination==='rest'){
    const services=renderCampServices(panel,data);section.append(services??node('p',c.stats.health>=c.stats.maxHealth&&c.stats.mana>=c.stats.maxMana?'Health and Mana are fully restored.':'Recovery services are not currently available.','muted'));
    section.append(makeButton('Buy Health & Mana Potions',()=>go('potions'),'secondary-button'));
  }else if(state.destination==='hunts')section.append(renderRepeatableHunts(panel,data));
  else if(state.destination==='potions')section.append(renderPotionShop(panel,data));
  else if(state.destination==='vault')section.append(renderGemstoneVault(panel,data));
  else if(state.destination==='mail')section.append(renderDailyMail(panel,data));
  else section.append(renderCampHub(panel,data,state.destination,redraw));
  return section;
}
function titleBonusText(bonuses={}){
  const labels={strength:'Strength',dexterity:'Dexterity',weaponPower:'Weapon Power',defense:'Defense'};
  return Object.entries(bonuses).map(([key,value])=>`+${value} ${labels[key]??key}`).join(' · ')||'No stat bonus';
}
// The original local emblem art is included verbatim so a missing image request
// cannot produce empty honor slots. Per-instance IDs isolate SVG paint servers.
const honorEmblemSource=Object.freeze({"explorer":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 114 114\"><defs><linearGradient id=\"metal\" x2=\".8\" y2=\"1\"><stop stop-color=\"#fff0be\"/><stop offset=\".27\" stop-color=\"#b78b48\"/><stop offset=\".5\" stop-color=\"#f3d394\"/><stop offset=\".8\" stop-color=\"#80552a\"/><stop offset=\"1\" stop-color=\"#d9b46d\"/></linearGradient><radialGradient id=\"enamel\" cx=\".4\" cy=\".27\" r=\".85\"><stop stop-color=\"#47866d\"/><stop offset=\"1\" stop-color=\"#10171e\"/></radialGradient></defs><path d=\"M57 3 L67 13 L94 15 L99 41 L111 57 L99 73 L94 99 L67 101 L57 111 L47 101 L20 99 L15 73 L3 57 L15 41 L20 15 L47 13Z\" fill=\"#171b22\" stroke=\"#8e6638\" stroke-width=\"2\"/><circle cx=\"57\" cy=\"57\" r=\"46\" fill=\"url(#metal)\" stroke=\"#f0cb89\" stroke-width=\"1.3\"/><circle cx=\"57\" cy=\"57\" r=\"40\" fill=\"url(#enamel)\" stroke=\"#31241b\" stroke-width=\"2\"/><circle cx=\"57\" cy=\"57\" r=\"36\" fill=\"none\" stroke=\"#f2ce8760\" stroke-width=\".8\" stroke-dasharray=\"1 4\"/><g fill=\"#d8b16c\" opacity=\".82\"><path d=\"M19 34 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M22 45 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M25 56 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M28 67 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M31 78 q-11 -10 -7 -17 q9 3 7 17Z\"/><g transform=\"translate(114 0) scale(-1 1)\"><path d=\"M19 34 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M22 45 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M25 56 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M28 67 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M31 78 q-11 -10 -7 -17 q9 3 7 17Z\"/></g></g><path d=\"M57 27 L66 48 L88 57 L66 66 L57 87 L48 66 L26 57 L48 48 Z M57 38 L61 57 L57 76 L53 57 Z\" fill=\"url(#metal)\" fill-rule=\"evenodd\" stroke=\"#291c1a\" stroke-width=\"1.1\" stroke-linejoin=\"round\"/><g fill=\"#f4dba2\" stroke=\"#624021\" stroke-width=\".8\"><path d=\"M57 5l5 6-5 6-5-6Z M57 97l5 6-5 6-5-6Z M5 57l6-5 6 5-6 5Z M97 57l6-5 6 5-6 5Z\"/></g></svg>","first_blood":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 114 114\"><defs><linearGradient id=\"metal\" x2=\".8\" y2=\"1\"><stop stop-color=\"#fff0be\"/><stop offset=\".27\" stop-color=\"#b78b48\"/><stop offset=\".5\" stop-color=\"#f3d394\"/><stop offset=\".8\" stop-color=\"#80552a\"/><stop offset=\"1\" stop-color=\"#d9b46d\"/></linearGradient><radialGradient id=\"enamel\" cx=\".4\" cy=\".27\" r=\".85\"><stop stop-color=\"#a95040\"/><stop offset=\"1\" stop-color=\"#10171e\"/></radialGradient></defs><path d=\"M57 3 L67 13 L94 15 L99 41 L111 57 L99 73 L94 99 L67 101 L57 111 L47 101 L20 99 L15 73 L3 57 L15 41 L20 15 L47 13Z\" fill=\"#171b22\" stroke=\"#8e6638\" stroke-width=\"2\"/><circle cx=\"57\" cy=\"57\" r=\"46\" fill=\"url(#metal)\" stroke=\"#f0cb89\" stroke-width=\"1.3\"/><circle cx=\"57\" cy=\"57\" r=\"40\" fill=\"url(#enamel)\" stroke=\"#31241b\" stroke-width=\"2\"/><circle cx=\"57\" cy=\"57\" r=\"36\" fill=\"none\" stroke=\"#f2ce8760\" stroke-width=\".8\" stroke-dasharray=\"1 4\"/><g fill=\"#d8b16c\" opacity=\".82\"><path d=\"M19 34 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M22 45 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M25 56 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M28 67 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M31 78 q-11 -10 -7 -17 q9 3 7 17Z\"/><g transform=\"translate(114 0) scale(-1 1)\"><path d=\"M19 34 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M22 45 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M25 56 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M28 67 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M31 78 q-11 -10 -7 -17 q9 3 7 17Z\"/></g></g><path d=\"M38 78 L69 29 L77 26 L75 38 L46 84 Z M34 67 L54 80 L50 85 L30 72 Z M41 83 L35 91 L29 86 L35 78 Z\" fill=\"url(#metal)\" fill-rule=\"evenodd\" stroke=\"#291c1a\" stroke-width=\"1.1\" stroke-linejoin=\"round\"/><g fill=\"#f4dba2\" stroke=\"#624021\" stroke-width=\".8\"><path d=\"M57 5l5 6-5 6-5-6Z M57 97l5 6-5 6-5-6Z M5 57l6-5 6 5-6 5Z M97 57l6-5 6 5-6 5Z\"/></g></svg>","level_10":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 114 114\"><defs><linearGradient id=\"metal\" x2=\".8\" y2=\"1\"><stop stop-color=\"#fff0be\"/><stop offset=\".27\" stop-color=\"#b78b48\"/><stop offset=\".5\" stop-color=\"#f3d394\"/><stop offset=\".8\" stop-color=\"#80552a\"/><stop offset=\"1\" stop-color=\"#d9b46d\"/></linearGradient><radialGradient id=\"enamel\" cx=\".4\" cy=\".27\" r=\".85\"><stop stop-color=\"#b66d36\"/><stop offset=\"1\" stop-color=\"#10171e\"/></radialGradient></defs><path d=\"M57 3 L67 13 L94 15 L99 41 L111 57 L99 73 L94 99 L67 101 L57 111 L47 101 L20 99 L15 73 L3 57 L15 41 L20 15 L47 13Z\" fill=\"#171b22\" stroke=\"#8e6638\" stroke-width=\"2\"/><circle cx=\"57\" cy=\"57\" r=\"46\" fill=\"url(#metal)\" stroke=\"#f0cb89\" stroke-width=\"1.3\"/><circle cx=\"57\" cy=\"57\" r=\"40\" fill=\"url(#enamel)\" stroke=\"#31241b\" stroke-width=\"2\"/><circle cx=\"57\" cy=\"57\" r=\"36\" fill=\"none\" stroke=\"#f2ce8760\" stroke-width=\".8\" stroke-dasharray=\"1 4\"/><g fill=\"#d8b16c\" opacity=\".82\"><path d=\"M19 34 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M22 45 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M25 56 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M28 67 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M31 78 q-11 -10 -7 -17 q9 3 7 17Z\"/><g transform=\"translate(114 0) scale(-1 1)\"><path d=\"M19 34 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M22 45 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M25 56 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M28 67 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M31 78 q-11 -10 -7 -17 q9 3 7 17Z\"/></g></g><path d=\"M57 27 Q75 43 64 56 Q77 51 79 66 Q78 86 57 87 Q35 86 35 66 Q35 54 47 44 Q44 57 51 60 Q60 49 57 27 Z M57 63 Q45 77 57 82 Q70 77 57 63 Z\" fill=\"url(#metal)\" fill-rule=\"evenodd\" stroke=\"#291c1a\" stroke-width=\"1.1\" stroke-linejoin=\"round\"/><g fill=\"#f4dba2\" stroke=\"#624021\" stroke-width=\".8\"><path d=\"M57 5l5 6-5 6-5-6Z M57 97l5 6-5 6-5-6Z M5 57l6-5 6 5-6 5Z M97 57l6-5 6 5-6 5Z\"/></g></svg>","level_30":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 114 114\"><defs><linearGradient id=\"metal\" x2=\".8\" y2=\"1\"><stop stop-color=\"#fff0be\"/><stop offset=\".27\" stop-color=\"#b78b48\"/><stop offset=\".5\" stop-color=\"#f3d394\"/><stop offset=\".8\" stop-color=\"#80552a\"/><stop offset=\"1\" stop-color=\"#d9b46d\"/></linearGradient><radialGradient id=\"enamel\" cx=\".4\" cy=\".27\" r=\".85\"><stop stop-color=\"#8e648f\"/><stop offset=\"1\" stop-color=\"#10171e\"/></radialGradient></defs><path d=\"M57 3 L67 13 L94 15 L99 41 L111 57 L99 73 L94 99 L67 101 L57 111 L47 101 L20 99 L15 73 L3 57 L15 41 L20 15 L47 13Z\" fill=\"#171b22\" stroke=\"#8e6638\" stroke-width=\"2\"/><circle cx=\"57\" cy=\"57\" r=\"46\" fill=\"url(#metal)\" stroke=\"#f0cb89\" stroke-width=\"1.3\"/><circle cx=\"57\" cy=\"57\" r=\"40\" fill=\"url(#enamel)\" stroke=\"#31241b\" stroke-width=\"2\"/><circle cx=\"57\" cy=\"57\" r=\"36\" fill=\"none\" stroke=\"#f2ce8760\" stroke-width=\".8\" stroke-dasharray=\"1 4\"/><g fill=\"#d8b16c\" opacity=\".82\"><path d=\"M19 34 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M22 45 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M25 56 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M28 67 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M31 78 q-11 -10 -7 -17 q9 3 7 17Z\"/><g transform=\"translate(114 0) scale(-1 1)\"><path d=\"M19 34 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M22 45 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M25 56 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M28 67 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M31 78 q-11 -10 -7 -17 q9 3 7 17Z\"/></g></g><path d=\"M57 28 L78 38 L76 66 Q71 80 57 88 Q43 80 38 66 L36 38 Z M57 38 L62 52 L76 53 L65 62 L68 76 L57 68 L46 76 L49 62 L38 53 L52 52 Z\" fill=\"url(#metal)\" fill-rule=\"evenodd\" stroke=\"#291c1a\" stroke-width=\"1.1\" stroke-linejoin=\"round\"/><g fill=\"#f4dba2\" stroke=\"#624021\" stroke-width=\".8\"><path d=\"M57 5l5 6-5 6-5-6Z M57 97l5 6-5 6-5-6Z M5 57l6-5 6 5-6 5Z M97 57l6-5 6 5-6 5Z\"/></g></svg>","level_50":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 114 114\"><defs><linearGradient id=\"metal\" x2=\".8\" y2=\"1\"><stop stop-color=\"#fff0be\"/><stop offset=\".27\" stop-color=\"#b78b48\"/><stop offset=\".5\" stop-color=\"#f3d394\"/><stop offset=\".8\" stop-color=\"#80552a\"/><stop offset=\"1\" stop-color=\"#d9b46d\"/></linearGradient><radialGradient id=\"enamel\" cx=\".4\" cy=\".27\" r=\".85\"><stop stop-color=\"#c59a4b\"/><stop offset=\"1\" stop-color=\"#10171e\"/></radialGradient></defs><path d=\"M57 3 L67 13 L94 15 L99 41 L111 57 L99 73 L94 99 L67 101 L57 111 L47 101 L20 99 L15 73 L3 57 L15 41 L20 15 L47 13Z\" fill=\"#171b22\" stroke=\"#8e6638\" stroke-width=\"2\"/><circle cx=\"57\" cy=\"57\" r=\"46\" fill=\"url(#metal)\" stroke=\"#f0cb89\" stroke-width=\"1.3\"/><circle cx=\"57\" cy=\"57\" r=\"40\" fill=\"url(#enamel)\" stroke=\"#31241b\" stroke-width=\"2\"/><circle cx=\"57\" cy=\"57\" r=\"36\" fill=\"none\" stroke=\"#f2ce8760\" stroke-width=\".8\" stroke-dasharray=\"1 4\"/><g fill=\"#d8b16c\" opacity=\".82\"><path d=\"M19 34 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M22 45 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M25 56 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M28 67 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M31 78 q-11 -10 -7 -17 q9 3 7 17Z\"/><g transform=\"translate(114 0) scale(-1 1)\"><path d=\"M19 34 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M22 45 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M25 56 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M28 67 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M31 78 q-11 -10 -7 -17 q9 3 7 17Z\"/></g></g><path d=\"M57 25 L62 43 L76 34 L73 50 L90 50 L76 62 L85 77 L67 73 L57 91 L47 73 L29 77 L38 62 L24 50 L41 50 L38 34 L52 43 Z M57 44 L61 54 L71 57 L61 61 L57 71 L53 61 L43 57 L53 54 Z\" fill=\"url(#metal)\" fill-rule=\"evenodd\" stroke=\"#291c1a\" stroke-width=\"1.1\" stroke-linejoin=\"round\"/><g fill=\"#f4dba2\" stroke=\"#624021\" stroke-width=\".8\"><path d=\"M57 5l5 6-5 6-5-6Z M57 97l5 6-5 6-5-6Z M5 57l6-5 6 5-6 5Z M97 57l6-5 6 5-6 5Z\"/></g></svg>","tower_10":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 114 114\"><defs><linearGradient id=\"metal\" x2=\".8\" y2=\"1\"><stop stop-color=\"#fff0be\"/><stop offset=\".27\" stop-color=\"#b78b48\"/><stop offset=\".5\" stop-color=\"#f3d394\"/><stop offset=\".8\" stop-color=\"#80552a\"/><stop offset=\"1\" stop-color=\"#d9b46d\"/></linearGradient><radialGradient id=\"enamel\" cx=\".4\" cy=\".27\" r=\".85\"><stop stop-color=\"#49778d\"/><stop offset=\"1\" stop-color=\"#10171e\"/></radialGradient></defs><path d=\"M57 3 L67 13 L94 15 L99 41 L111 57 L99 73 L94 99 L67 101 L57 111 L47 101 L20 99 L15 73 L3 57 L15 41 L20 15 L47 13Z\" fill=\"#171b22\" stroke=\"#8e6638\" stroke-width=\"2\"/><circle cx=\"57\" cy=\"57\" r=\"46\" fill=\"url(#metal)\" stroke=\"#f0cb89\" stroke-width=\"1.3\"/><circle cx=\"57\" cy=\"57\" r=\"40\" fill=\"url(#enamel)\" stroke=\"#31241b\" stroke-width=\"2\"/><circle cx=\"57\" cy=\"57\" r=\"36\" fill=\"none\" stroke=\"#f2ce8760\" stroke-width=\".8\" stroke-dasharray=\"1 4\"/><g fill=\"#d8b16c\" opacity=\".82\"><path d=\"M19 34 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M22 45 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M25 56 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M28 67 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M31 78 q-11 -10 -7 -17 q9 3 7 17Z\"/><g transform=\"translate(114 0) scale(-1 1)\"><path d=\"M19 34 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M22 45 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M25 56 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M28 67 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M31 78 q-11 -10 -7 -17 q9 3 7 17Z\"/></g></g><path d=\"M35 33 H45 V42 H51 V33 H63 V42 H69 V33 H79 V50 L73 56 V80 H83 V86 H31 V80 H41 V56 L35 50 Z M52 62 V80 H62 V62 Z\" fill=\"url(#metal)\" fill-rule=\"evenodd\" stroke=\"#291c1a\" stroke-width=\"1.1\" stroke-linejoin=\"round\"/><g fill=\"#f4dba2\" stroke=\"#624021\" stroke-width=\".8\"><path d=\"M57 5l5 6-5 6-5-6Z M57 97l5 6-5 6-5-6Z M5 57l6-5 6 5-6 5Z M97 57l6-5 6 5-6 5Z\"/></g></svg>","tower_25":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 114 114\"><defs><linearGradient id=\"metal\" x2=\".8\" y2=\"1\"><stop stop-color=\"#fff0be\"/><stop offset=\".27\" stop-color=\"#b78b48\"/><stop offset=\".5\" stop-color=\"#f3d394\"/><stop offset=\".8\" stop-color=\"#80552a\"/><stop offset=\"1\" stop-color=\"#d9b46d\"/></linearGradient><radialGradient id=\"enamel\" cx=\".4\" cy=\".27\" r=\".85\"><stop stop-color=\"#8462a2\"/><stop offset=\"1\" stop-color=\"#10171e\"/></radialGradient></defs><path d=\"M57 3 L67 13 L94 15 L99 41 L111 57 L99 73 L94 99 L67 101 L57 111 L47 101 L20 99 L15 73 L3 57 L15 41 L20 15 L47 13Z\" fill=\"#171b22\" stroke=\"#8e6638\" stroke-width=\"2\"/><circle cx=\"57\" cy=\"57\" r=\"46\" fill=\"url(#metal)\" stroke=\"#f0cb89\" stroke-width=\"1.3\"/><circle cx=\"57\" cy=\"57\" r=\"40\" fill=\"url(#enamel)\" stroke=\"#31241b\" stroke-width=\"2\"/><circle cx=\"57\" cy=\"57\" r=\"36\" fill=\"none\" stroke=\"#f2ce8760\" stroke-width=\".8\" stroke-dasharray=\"1 4\"/><g fill=\"#d8b16c\" opacity=\".82\"><path d=\"M19 34 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M22 45 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M25 56 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M28 67 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M31 78 q-11 -10 -7 -17 q9 3 7 17Z\"/><g transform=\"translate(114 0) scale(-1 1)\"><path d=\"M19 34 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M22 45 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M25 56 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M28 67 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M31 78 q-11 -10 -7 -17 q9 3 7 17Z\"/></g></g><path d=\"M34 40 L47 50 L57 30 L67 50 L80 40 L76 69 H38 Z M38 73 H76 V79 H38 Z M47 82 H67 V88 H47 Z M57 50 L63 59 L57 66 L51 59 Z\" fill=\"url(#metal)\" fill-rule=\"evenodd\" stroke=\"#291c1a\" stroke-width=\"1.1\" stroke-linejoin=\"round\"/><g fill=\"#f4dba2\" stroke=\"#624021\" stroke-width=\".8\"><path d=\"M57 5l5 6-5 6-5-6Z M57 97l5 6-5 6-5-6Z M5 57l6-5 6 5-6 5Z M97 57l6-5 6 5-6 5Z\"/></g></svg>","veteran":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 114 114\"><defs><linearGradient id=\"metal\" x2=\".8\" y2=\"1\"><stop stop-color=\"#fff0be\"/><stop offset=\".27\" stop-color=\"#b78b48\"/><stop offset=\".5\" stop-color=\"#f3d394\"/><stop offset=\".8\" stop-color=\"#80552a\"/><stop offset=\"1\" stop-color=\"#d9b46d\"/></linearGradient><radialGradient id=\"enamel\" cx=\".4\" cy=\".27\" r=\".85\"><stop stop-color=\"#af7538\"/><stop offset=\"1\" stop-color=\"#10171e\"/></radialGradient></defs><path d=\"M57 3 L67 13 L94 15 L99 41 L111 57 L99 73 L94 99 L67 101 L57 111 L47 101 L20 99 L15 73 L3 57 L15 41 L20 15 L47 13Z\" fill=\"#171b22\" stroke=\"#8e6638\" stroke-width=\"2\"/><circle cx=\"57\" cy=\"57\" r=\"46\" fill=\"url(#metal)\" stroke=\"#f0cb89\" stroke-width=\"1.3\"/><circle cx=\"57\" cy=\"57\" r=\"40\" fill=\"url(#enamel)\" stroke=\"#31241b\" stroke-width=\"2\"/><circle cx=\"57\" cy=\"57\" r=\"36\" fill=\"none\" stroke=\"#f2ce8760\" stroke-width=\".8\" stroke-dasharray=\"1 4\"/><g fill=\"#d8b16c\" opacity=\".82\"><path d=\"M19 34 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M22 45 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M25 56 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M28 67 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M31 78 q-11 -10 -7 -17 q9 3 7 17Z\"/><g transform=\"translate(114 0) scale(-1 1)\"><path d=\"M19 34 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M22 45 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M25 56 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M28 67 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M31 78 q-11 -10 -7 -17 q9 3 7 17Z\"/></g></g><path d=\"M31 45 L42 56 L57 38 L72 56 L83 45 L76 79 L38 79 Z M39 84 H75 V89 H39 Z M57 27 L62 34 L57 41 L52 34 Z\" fill=\"url(#metal)\" fill-rule=\"evenodd\" stroke=\"#291c1a\" stroke-width=\"1.1\" stroke-linejoin=\"round\"/><g fill=\"#f4dba2\" stroke=\"#624021\" stroke-width=\".8\"><path d=\"M57 5l5 6-5 6-5-6Z M57 97l5 6-5 6-5-6Z M5 57l6-5 6 5-6 5Z M97 57l6-5 6 5-6 5Z\"/></g></svg>","tower_30":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 114 114\"><defs><linearGradient id=\"metal\" x2=\".8\" y2=\"1\"><stop stop-color=\"#fff0be\"/><stop offset=\".27\" stop-color=\"#b78b48\"/><stop offset=\".5\" stop-color=\"#f3d394\"/><stop offset=\".8\" stop-color=\"#80552a\"/><stop offset=\"1\" stop-color=\"#d9b46d\"/></linearGradient><radialGradient id=\"enamel\" cx=\".4\" cy=\".27\" r=\".85\"><stop stop-color=\"#568eab\"/><stop offset=\"1\" stop-color=\"#10171e\"/></radialGradient></defs><path d=\"M57 3 L67 13 L94 15 L99 41 L111 57 L99 73 L94 99 L67 101 L57 111 L47 101 L20 99 L15 73 L3 57 L15 41 L20 15 L47 13Z\" fill=\"#171b22\" stroke=\"#8e6638\" stroke-width=\"2\"/><circle cx=\"57\" cy=\"57\" r=\"46\" fill=\"url(#metal)\" stroke=\"#f0cb89\" stroke-width=\"1.3\"/><circle cx=\"57\" cy=\"57\" r=\"40\" fill=\"url(#enamel)\" stroke=\"#31241b\" stroke-width=\"2\"/><circle cx=\"57\" cy=\"57\" r=\"36\" fill=\"none\" stroke=\"#f2ce8760\" stroke-width=\".8\" stroke-dasharray=\"1 4\"/><g fill=\"#d8b16c\" opacity=\".82\"><path d=\"M19 34 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M22 45 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M25 56 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M28 67 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M31 78 q-11 -10 -7 -17 q9 3 7 17Z\"/><g transform=\"translate(114 0) scale(-1 1)\"><path d=\"M19 34 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M22 45 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M25 56 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M28 67 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M31 78 q-11 -10 -7 -17 q9 3 7 17Z\"/></g></g><path d=\"M57 25 L62 47 L83 35 L70 54 L89 57 L70 61 L82 80 L62 69 L57 90 L52 69 L32 80 L44 61 L25 57 L44 54 L31 35 L52 47 Z\" fill=\"url(#metal)\" fill-rule=\"evenodd\" stroke=\"#291c1a\" stroke-width=\"1.1\" stroke-linejoin=\"round\"/><g fill=\"#f4dba2\" stroke=\"#624021\" stroke-width=\".8\"><path d=\"M57 5l5 6-5 6-5-6Z M57 97l5 6-5 6-5-6Z M5 57l6-5 6 5-6 5Z M97 57l6-5 6 5-6 5Z\"/></g></svg>","tower_35":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 114 114\"><defs><linearGradient id=\"metal\" x2=\".8\" y2=\"1\"><stop stop-color=\"#fff0be\"/><stop offset=\".27\" stop-color=\"#b78b48\"/><stop offset=\".5\" stop-color=\"#f3d394\"/><stop offset=\".8\" stop-color=\"#80552a\"/><stop offset=\"1\" stop-color=\"#d9b46d\"/></linearGradient><radialGradient id=\"enamel\" cx=\".4\" cy=\".27\" r=\".85\"><stop stop-color=\"#8272b1\"/><stop offset=\"1\" stop-color=\"#10171e\"/></radialGradient></defs><path d=\"M57 3 L67 13 L94 15 L99 41 L111 57 L99 73 L94 99 L67 101 L57 111 L47 101 L20 99 L15 73 L3 57 L15 41 L20 15 L47 13Z\" fill=\"#171b22\" stroke=\"#8e6638\" stroke-width=\"2\"/><circle cx=\"57\" cy=\"57\" r=\"46\" fill=\"url(#metal)\" stroke=\"#f0cb89\" stroke-width=\"1.3\"/><circle cx=\"57\" cy=\"57\" r=\"40\" fill=\"url(#enamel)\" stroke=\"#31241b\" stroke-width=\"2\"/><circle cx=\"57\" cy=\"57\" r=\"36\" fill=\"none\" stroke=\"#f2ce8760\" stroke-width=\".8\" stroke-dasharray=\"1 4\"/><g fill=\"#d8b16c\" opacity=\".82\"><path d=\"M19 34 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M22 45 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M25 56 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M28 67 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M31 78 q-11 -10 -7 -17 q9 3 7 17Z\"/><g transform=\"translate(114 0) scale(-1 1)\"><path d=\"M19 34 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M22 45 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M25 56 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M28 67 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M31 78 q-11 -10 -7 -17 q9 3 7 17Z\"/></g></g><path d=\"M34 33 H45 V42 H51 V29 H63 V42 H69 V33 H80 V52 L72 61 V79 H82 V86 H32 V79 H42 V61 L34 52 Z M51 61 H63 V79 H51 Z\" fill=\"url(#metal)\" fill-rule=\"evenodd\" stroke=\"#291c1a\" stroke-width=\"1.1\" stroke-linejoin=\"round\"/><g fill=\"#f4dba2\" stroke=\"#624021\" stroke-width=\".8\"><path d=\"M57 5l5 6-5 6-5-6Z M57 97l5 6-5 6-5-6Z M5 57l6-5 6 5-6 5Z M97 57l6-5 6 5-6 5Z\"/></g></svg>","tower_40":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 114 114\"><defs><linearGradient id=\"metal\" x2=\".8\" y2=\"1\"><stop stop-color=\"#fff0be\"/><stop offset=\".27\" stop-color=\"#b78b48\"/><stop offset=\".5\" stop-color=\"#f3d394\"/><stop offset=\".8\" stop-color=\"#80552a\"/><stop offset=\"1\" stop-color=\"#d9b46d\"/></linearGradient><radialGradient id=\"enamel\" cx=\".4\" cy=\".27\" r=\".85\"><stop stop-color=\"#ba5634\"/><stop offset=\"1\" stop-color=\"#10171e\"/></radialGradient></defs><path d=\"M57 3 L67 13 L94 15 L99 41 L111 57 L99 73 L94 99 L67 101 L57 111 L47 101 L20 99 L15 73 L3 57 L15 41 L20 15 L47 13Z\" fill=\"#171b22\" stroke=\"#8e6638\" stroke-width=\"2\"/><circle cx=\"57\" cy=\"57\" r=\"46\" fill=\"url(#metal)\" stroke=\"#f0cb89\" stroke-width=\"1.3\"/><circle cx=\"57\" cy=\"57\" r=\"40\" fill=\"url(#enamel)\" stroke=\"#31241b\" stroke-width=\"2\"/><circle cx=\"57\" cy=\"57\" r=\"36\" fill=\"none\" stroke=\"#f2ce8760\" stroke-width=\".8\" stroke-dasharray=\"1 4\"/><g fill=\"#d8b16c\" opacity=\".82\"><path d=\"M19 34 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M22 45 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M25 56 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M28 67 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M31 78 q-11 -10 -7 -17 q9 3 7 17Z\"/><g transform=\"translate(114 0) scale(-1 1)\"><path d=\"M19 34 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M22 45 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M25 56 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M28 67 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M31 78 q-11 -10 -7 -17 q9 3 7 17Z\"/></g></g><path d=\"M57 24 Q73 39 63 51 Q77 44 79 64 Q79 85 57 88 Q35 85 35 64 Q35 53 44 43 Q43 55 50 60 Q59 43 57 24 Z M57 64 Q45 77 57 82 Q69 77 57 64 Z\" fill=\"url(#metal)\" fill-rule=\"evenodd\" stroke=\"#291c1a\" stroke-width=\"1.1\" stroke-linejoin=\"round\"/><g fill=\"#f4dba2\" stroke=\"#624021\" stroke-width=\".8\"><path d=\"M57 5l5 6-5 6-5-6Z M57 97l5 6-5 6-5-6Z M5 57l6-5 6 5-6 5Z M97 57l6-5 6 5-6 5Z\"/></g></svg>","tower_45":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 114 114\"><defs><linearGradient id=\"metal\" x2=\".8\" y2=\"1\"><stop stop-color=\"#fff0be\"/><stop offset=\".27\" stop-color=\"#b78b48\"/><stop offset=\".5\" stop-color=\"#f3d394\"/><stop offset=\".8\" stop-color=\"#80552a\"/><stop offset=\"1\" stop-color=\"#d9b46d\"/></linearGradient><radialGradient id=\"enamel\" cx=\".4\" cy=\".27\" r=\".85\"><stop stop-color=\"#505cb3\"/><stop offset=\"1\" stop-color=\"#10171e\"/></radialGradient></defs><path d=\"M57 3 L67 13 L94 15 L99 41 L111 57 L99 73 L94 99 L67 101 L57 111 L47 101 L20 99 L15 73 L3 57 L15 41 L20 15 L47 13Z\" fill=\"#171b22\" stroke=\"#8e6638\" stroke-width=\"2\"/><circle cx=\"57\" cy=\"57\" r=\"46\" fill=\"url(#metal)\" stroke=\"#f0cb89\" stroke-width=\"1.3\"/><circle cx=\"57\" cy=\"57\" r=\"40\" fill=\"url(#enamel)\" stroke=\"#31241b\" stroke-width=\"2\"/><circle cx=\"57\" cy=\"57\" r=\"36\" fill=\"none\" stroke=\"#f2ce8760\" stroke-width=\".8\" stroke-dasharray=\"1 4\"/><g fill=\"#d8b16c\" opacity=\".82\"><path d=\"M19 34 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M22 45 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M25 56 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M28 67 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M31 78 q-11 -10 -7 -17 q9 3 7 17Z\"/><g transform=\"translate(114 0) scale(-1 1)\"><path d=\"M19 34 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M22 45 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M25 56 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M28 67 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M31 78 q-11 -10 -7 -17 q9 3 7 17Z\"/></g></g><path d=\"M57 24 L66 46 L90 57 L66 68 L57 90 L48 68 L24 57 L48 46 Z M57 40 L62 52 L74 57 L62 62 L57 74 L52 62 L40 57 L52 52 Z\" fill=\"url(#metal)\" fill-rule=\"evenodd\" stroke=\"#291c1a\" stroke-width=\"1.1\" stroke-linejoin=\"round\"/><g fill=\"#f4dba2\" stroke=\"#624021\" stroke-width=\".8\"><path d=\"M57 5l5 6-5 6-5-6Z M57 97l5 6-5 6-5-6Z M5 57l6-5 6 5-6 5Z M97 57l6-5 6 5-6 5Z\"/></g></svg>","tower_50":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 114 114\"><defs><linearGradient id=\"metal\" x2=\".8\" y2=\"1\"><stop stop-color=\"#fff0be\"/><stop offset=\".27\" stop-color=\"#b78b48\"/><stop offset=\".5\" stop-color=\"#f3d394\"/><stop offset=\".8\" stop-color=\"#80552a\"/><stop offset=\"1\" stop-color=\"#d9b46d\"/></linearGradient><radialGradient id=\"enamel\" cx=\".4\" cy=\".27\" r=\".85\"><stop stop-color=\"#a77b35\"/><stop offset=\"1\" stop-color=\"#10171e\"/></radialGradient></defs><path d=\"M57 3 L67 13 L94 15 L99 41 L111 57 L99 73 L94 99 L67 101 L57 111 L47 101 L20 99 L15 73 L3 57 L15 41 L20 15 L47 13Z\" fill=\"#171b22\" stroke=\"#8e6638\" stroke-width=\"2\"/><circle cx=\"57\" cy=\"57\" r=\"46\" fill=\"url(#metal)\" stroke=\"#f0cb89\" stroke-width=\"1.3\"/><circle cx=\"57\" cy=\"57\" r=\"40\" fill=\"url(#enamel)\" stroke=\"#31241b\" stroke-width=\"2\"/><circle cx=\"57\" cy=\"57\" r=\"36\" fill=\"none\" stroke=\"#f2ce8760\" stroke-width=\".8\" stroke-dasharray=\"1 4\"/><g fill=\"#d8b16c\" opacity=\".82\"><path d=\"M19 34 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M22 45 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M25 56 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M28 67 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M31 78 q-11 -10 -7 -17 q9 3 7 17Z\"/><g transform=\"translate(114 0) scale(-1 1)\"><path d=\"M19 34 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M22 45 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M25 56 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M28 67 q-11 -10 -7 -17 q9 3 7 17Z\"/><path d=\"M31 78 q-11 -10 -7 -17 q9 3 7 17Z\"/></g></g><path d=\"M29 40 L43 51 L57 26 L71 51 L85 40 L78 74 H36 Z M36 79 H78 V86 H36 Z M57 48 L64 59 L57 69 L50 59 Z\" fill=\"url(#metal)\" fill-rule=\"evenodd\" stroke=\"#291c1a\" stroke-width=\"1.1\" stroke-linejoin=\"round\"/><g fill=\"#f4dba2\" stroke=\"#624021\" stroke-width=\".8\"><path d=\"M57 5l5 6-5 6-5-6Z M57 97l5 6-5 6-5-6Z M5 57l6-5 6 5-6 5Z M97 57l6-5 6 5-6 5Z\"/></g></svg>"});
let honorEmblemSerial=0;
function honorEmblem(id){
  const markup=honorEmblemSource[Object.hasOwn(honorEmblemSource,id)?id:'first_blood'];
  const prefix=`honor-${++honorEmblemSerial}-`;
  const frame=node('span',undefined,'honor-emblem');frame.setAttribute('aria-hidden','true');
  // Only immutable, bundled SVG markup is inserted; no user text enters this string.
  frame.innerHTML=markup.replace(/id="([^"]+)"/g,(_,key)=>`id="${prefix}${key}"`).replace(/url\(#([^)]+)\)/g,(_,key)=>`url(#${prefix}${key})`);
  return frame;
}
// Stage 09.5e.7 — a collection of honors; details exist only in a native dialog.
function renderHallOfHonors(panel,data){
  const j=data.journal,c=data.character,items=j.achievements,earned=items.filter(a=>a.unlocked),equipped=earned.find(a=>a.id===j.equippedTitleId);
  const wrap=node('section',undefined,'hall-of-honors');
  function emblem(a){return honorEmblem(a.id);}
  const heading=node('div',undefined,'honor-heading');heading.append(node('p','ADVENTURER JOURNAL · ACHIEVEMENTS','kicker'),node('h3','Hall of Honors'),node('p',`${earned.length} of ${items.length} titles earned · Only your equipped title grants its bonus.`,'muted'));wrap.append(heading);
  const detail=node('dialog',undefined,'honor-dialog');detail.setAttribute('aria-label','Title details');
  const cards=new Map();
  function showTitle(a){
    markNoticeViewed(panel,data,`title:${a.id}`);if(cards.has(a.id))noticeDot(cards.get(a.id),data,`title:${a.id}`);
    const active=a.id===equipped?.id,status=active?'Equipped':a.unlocked?'Earned':'Locked';
    detail.replaceChildren();detail.setAttribute('aria-label',a.title+' details');
    const close=makeButton('×',()=>detail.close(),'secondary-button honor-close');close.setAttribute('aria-label','Close title details');
    const identity=node('div',undefined,`honor-dialog-identity${a.unlocked?'':' honor-locked'}`);identity.append(emblem(a),node('p',`${a.name} · ${status}`,'kicker'),node('h4',a.title));
    detail.append(close,identity,node('p',titleBonusText(a.bonuses),'title-bonus-text'),node('p',a.description,'muted'));
    if(!a.unlocked)detail.append(meter('Progress',a.progress,a.target,'health-meter'));
    const action=makeButton(active?'Remove title':a.unlocked?'Equip title':'Locked',()=>{if(!a.unlocked)return;detail.close();return postCombat('/api/combat/title-select',{characterId:c.id,titleId:active?null:a.id,requestId:requestId()},panel);},'secondary-button honor-action');action.disabled=!a.unlocked;detail.append(action);if(!detail.open)detail.showModal();
  }
  const spotlight=node('div',undefined,'honor-spotlight');
  if(equipped){const b=makeButton('',()=>showTitle(equipped),'honor-featured');b.setAttribute('aria-label',`${equipped.title}, equipped title details`);b.append(emblem(equipped),node('small','CURRENTLY EQUIPPED','kicker'),node('strong',equipped.title),node('span',titleBonusText(equipped.bonuses),'title-bonus-text'));spotlight.append(b);}
  else spotlight.append(node('p','NO TITLE EQUIPPED','kicker'),node('p','Select an earned honor to display its title and activate its bonus.','muted'));
  wrap.append(spotlight);
  const nav=node('nav',undefined,'honor-filters'),grid=node('div',undefined,'honor-gallery');nav.setAttribute('aria-label','Filter titles');grid.setAttribute('aria-label','Title collection');const filters=new Map();
  function filter(key){for(const [id,b] of filters)b.setAttribute('aria-pressed',String(id===key));grid.replaceChildren();const visible=items.filter(a=>key==='all'||(key==='earned'?a.unlocked:!a.unlocked));for(const a of visible)grid.append(cards.get(a.id));if(!visible.length)grid.append(node('p',key==='earned'?'No earned titles yet.':'No locked titles.','muted'));}
  for(const [key,label] of [['all',`All · ${items.length}`],['earned',`Earned · ${earned.length}`],['locked',`Locked · ${items.length-earned.length}`]]){const b=makeButton(label,()=>filter(key),'honor-filter');filters.set(key,b);nav.append(b);}
  for(const a of items){const active=a.id===equipped?.id,status=active?'Equipped':a.unlocked?'Earned':'Locked';const b=makeButton('',()=>showTitle(a),`honor-token ${active?'honor-equipped':a.unlocked?'honor-earned':'honor-locked'}`);b.setAttribute('aria-label',`${a.title}, ${status.toLowerCase()}`);b.append(emblem(a),node('strong',a.title),node('small',status,'honor-state'));noticeDot(b,data,`title:${a.id}`);cards.set(a.id,b);}
  wrap.append(nav,grid,node('p','Select an honor to inspect its achievement, bonus and progress.','honor-hint muted'),detail);filter('all');return wrap;
}
function renderJournal(panel,data){
  const wrap=node('section',undefined,'hero-journal');const id=data.character.id;
  wrap.append(node('p','ADVENTURER JOURNAL','kicker'));
  const nav=node('nav',undefined,'journal-section-nav');nav.setAttribute('aria-label','Journal sections');
  const body=node('div',undefined,'journal-section-body');const buttons=new Map();
  function show(section){journalSections.set(id,section);for(const [key,b] of buttons){b.setAttribute('aria-pressed',String(key===section));b.classList.toggle('is-active',key===section);noticeDot(b,data,key);}body.replaceChildren(renderJournalSection(panel,data,section));}
  for(const [key,label] of [['quests','Daily quests'],['weekly','Weekly quests'],['titles','Achievements & titles'],['history','Mastery & history'],...(data.journal?.relics?[['relics','Relics']]:[]),...(data.journal?.companions?[['companions','Companions']]:[])]){const b=makeButton(label,()=>show(key),'secondary-button journal-section-button');buttons.set(key,b);nav.append(b);}
  wrap.append(nav,body);show(journalSections.get(id)??(noticePending(data,'titles')?'titles':'quests'));return wrap;
}
function renderQuestLedger(panel,data,weekly=false){
  const j=data.journal,c=data.character,ledger=node('section',undefined,'quest-ledger');
  const quests=weekly?j.weeklyQuests:j.quests,period=weekly?j.weekStart:j.day;
  const heading=node('div',undefined,'quest-ledger-heading'),copy=node('div');
  copy.append(node('p',weekly?'ADVENTURER JOURNAL · WEEKLY CONTRACTS':'ADVENTURER JOURNAL · DAILY CONTRACTS','kicker'),node('h3',weekly?'Weekly Chronicle':"Adventurer’s Quest Ledger"),node('p',`${quests.filter(q=>q.claimed).length} of ${quests.length} rewards claimed`,'muted'));
  const reset=node('div',undefined,'quest-reset-copy'),countdown=node('small',undefined,'quest-countdown');
  const refresh=makeButton('↻',()=>loadCombatPanel(panel),'quest-refresh');refresh.setAttribute('aria-label','Refresh journal');refresh.title='Refresh journal';
  reset.append(node('small',weekly?'MONDAY RESET · 00:00 UTC':'DAILY RESET · 00:00 UTC','kicker'),countdown,refresh);heading.append(copy,reset);ledger.append(heading);
  if(weekly&&j.weeklyTrack==='legacy'&&j.weekStart==='2026-12-07')ledger.append(node('p','New weekly contracts and larger rewards begin Monday, December 14 (00:00 UTC). Existing contracts and claims remain unchanged this week.','quest-ledger-hint muted'));
  if(weekly&&j.weeklyTrack&&j.weeklyTrack!=='legacy')ledger.append(node('p',j.weeklyTrack==='veteran'?'Veteran Chronicle · Five contracts and a completion reward.':'Starter Chronicle · No locked-content objectives. Veteran contracts begin the Monday after Trial Tower access is earned.','quest-ledger-hint muted'));
  const resetAt=weekly?Date.parse(j.weekEnd+'T00:00:00Z'):Date.parse(j.day+'T00:00:00Z')+86400000;
  function updateClock(){const minutes=Math.max(0,Math.ceil((resetAt-Date.now())/60000));countdown.textContent=minutes?(weekly?`${Math.floor(minutes/1440)}d ${Math.floor(minutes/60)%24}h ${minutes%60}m remaining`:`${Math.floor(minutes/60)}h ${minutes%60}m remaining`):`New ${weekly?'week':'day'} · refresh journal`;}
  updateClock();if(typeof setInterval==='function'){const timer=setInterval(()=>{if(!ledger.isConnected){clearInterval(timer);return;}updateClock();},30000);}
  const entries=node('div',undefined,'quest-ledger-list');
  for(const q of quests){
    const ready=!q.claimed&&q.progress>=q.target,entry=node('article',undefined,`quest-ledger-entry${q.bonus?' quest-completion':''}${q.claimed?' quest-claimed':ready?' quest-ready':''}`);
    const emblemId=q.emblem??q.id.replace(/^weekly_/,'');
    const emblem=image(`/art/quest-${['victories','variety','regional','hunts','tower'].includes(emblemId)?emblemId:'victories'}.svg`,'','quest-emblem');
    const description=node('div',undefined,'quest-ledger-copy');description.append(node('strong',q.name));if(q.rotating)description.append(node('small',weekly?' · Weekly rotation':' · Daily rotation','quest-rotation-label'));description.append(node('p',q.description,'muted'));
    const progress=node('div',undefined,'quest-ledger-progress');progress.setAttribute('role','progressbar');progress.setAttribute('aria-label',q.name+' progress');progress.setAttribute('aria-valuemin','0');progress.setAttribute('aria-valuemax',String(q.target));progress.setAttribute('aria-valuenow',String(q.progress));
    const track=node('div',undefined,'quest-progress-track'),fill=node('span',undefined,'quest-progress-fill');fill.style.width=`${Math.min(100,Math.max(0,q.target?q.progress/q.target*100:0))}%`;track.append(fill);progress.append(track,node('small',`${q.progress} / ${q.target}`));description.append(progress);
    const reward=node('div',undefined,'quest-ledger-reward');reward.append(node('strong',`✦ ${q.gold} Gold`,'quest-reward-gold'));
    if(q.bonus){reward.append(node('small',`${q.potions} HP + ${q.potions} MP potions`,'muted'));if(q.gemStars)reward.append(node('small',`1 random ${q.gemStars}★ gem`,'muted'));}
    if(q.claimed)reward.append(node('span','✓ Claimed','quest-claim-seal'));
    else if(ready){const b=makeButton('Claim reward',()=>postCombat('/api/combat/quest-claim',{characterId:c.id,questId:q.id,day:period,requestId:requestId()},panel),'quest-claim-button');b.dataset.newUnread='true';b.setAttribute('aria-description','Reward ready to claim');reward.append(b);}
    else reward.append(node('small','In progress','muted'));
    entry.append(emblem,description,reward);entries.append(entry);
  }
  ledger.append(entries,node('p',weekly?'Weekly contracts track victories from Monday UTC. Your track stays fixed until the next Monday reset. Unclaimed rewards expire at reset.':'Daily contracts update as you adventure. Regional, hunt and Tower contracts are optional until their content is unlocked. Unclaimed rewards expire at the UTC reset.','quest-ledger-hint muted'));return ledger;
}
function renderJournalCollection(panel,data,companion=false){
  const {journal}=data;
  const items=companion?journal.companions:journal.relics;
  const equippedId=companion?journal.equippedCompanionId:journal.equippedRelicId;
  const section=node('section',undefined,'journal-collection');
  const gallery=node('div',undefined,'collection-gallery');
  section.append(node('h3',companion?'Companions':'Relics'),gallery);
  for(const item of items){
    const active=item.id===equippedId;
    const card=node('article',undefined,`collection-piece${active?' is-selected':''}${item.unlocked?'':' is-locked'}`);
    const portrait=node('div',undefined,'collection-portrait');
    const prefix=companion?'companion':'relic';
    const caption=node('div',undefined,'collection-caption');
    const status=active?(companion?'Traveling with you':'Equipped'):!item.unlocked?'Locked':null;
    if(status)caption.append(node('small',status,'collection-status'));
    caption.append(node('h4',item.name));
    portrait.append(image(`/art/${prefix}-${item.id}.webp`,'','collection-art'),caption);
    const bonus=companion?item.perk:Object.entries(item.bonuses).map(([stat,amount])=>`+${amount} ${stat==='weaponPower'?'Weapon Power':'Defense'}`).join(' · ');
    const copy=node('div',undefined,'collection-info');
    copy.append(node('p',bonus,'collection-perk'));
    if(!item.unlocked)copy.append(node('p',item.description,'muted'),node('small',`${item.progress} / ${item.target}`,'collection-progress-text'));
    if(companion&&item.unlocked&&item.bond){
      const {rank,wins,next}=item.bond;
      const bond=node('div',undefined,'collection-bond');
      bond.append(node('strong',`Bond ${romanRank(rank)}`),node('small',next===null?'Maximum':`${wins} / ${next} wins`));
      copy.append(bond);
      if(next!==null){
        const progress=node('progress',undefined,'collection-progress');
        progress.max=next;
        progress.value=wins;
        progress.setAttribute('aria-label',`${item.name} bond progress toward the next rank`);
        copy.append(progress);
      }
    }
    if(item.unlocked){
      const label=companion?(active?'Dismiss':'Bring along'):(active?'Unequip':'Equip');
      const action=makeButton(label,()=>postCombat(companion?'/api/combat/companion-select':'/api/combat/relic-select',{
        characterId:data.character.id,[companion?'companionId':'relicId']:active?null:item.id,requestId:requestId()
      },panel),'collection-action');
      action.disabled=data.encounter?.status==='active';
      action.setAttribute('aria-label',`${label} ${item.name}`);
      copy.append(action);
    }
    card.append(portrait,copy);
    gallery.append(card);
  }
  return section;
}
function renderJournalSection(panel,data,sectionId){
  const wrap=node('section',undefined,'hero-journal'),j=data.journal,c=data.character;
  if(!j){wrap.append(node('p','Journal unavailable. Refresh to retry.','combat-notice'));return wrap;}
  if(sectionId==='quests'||sectionId==='weekly')return renderQuestLedger(panel,data,sectionId==='weekly');
  if(sectionId==='history'&&data.ability?.rank){
    for(const a of [data.ability,data.secondaryAbility,data.offensiveAbility,data.advancedAbility].filter(a=>a?.rank&&a.unlocked!==false)){const mastery=node('div',undefined,'journal-entry'),copy=node('div');
    copy.append(node('p','CLASS MASTERY','kicker'),node('strong',`${a.name} · Rank ${romanRank(a.rank)}/${romanRank(a.maxRank)}`),node('p',`${a.manaCost} MP per cast · +${a.powerBonusPercent}% ability base power`,'muted'),node('p',a.nextRankLevel?`Next mastery rank at level ${a.nextRankLevel}. Ranks unlock automatically; Mana cost changes only at a new rank.`:'Maximum mastery rank reached. Mana cost is fixed before discounts.','muted'));
    if(a.manaDiscount)copy.append(node('p',`Skill discount: ${a.manaDiscount} MP saved per cast (base ${a.baseManaCost} MP).`,'muted'));
    mastery.append(copy);wrap.append(mastery);}
  }
  if(sectionId==='titles')return renderHallOfHonors(panel,data);
  if(sectionId==='relics'&&j.relics)return renderJournalCollection(panel,data);
  if(sectionId==='companions'&&j.companions)return renderJournalCollection(panel,data,true);
  if(data.milestones){
    const history=node('details',undefined,'milestone-history');
    history.append(noticeDot(node('summary',`Milestone history · ${data.milestones.length} recent`),data,'history'));
    if(!data.milestones.length)history.append(node('p','New accomplishments will appear here. Earlier milestones are not reconstructed.','muted'));
    for(const event of data.milestones){
      const entry=node('div',undefined,'milestone-history-entry');
      const b=makeButton(milestoneTitle(event),()=>{markNoticeViewed(panel,data,`milestone:${event.id}`);showMilestone(event,true);},'secondary-button');noticeDot(b,data,`milestone:${event.id}`);entry.append(node('small',new Date(event.at).toLocaleString(),'muted'),b);history.append(entry);
    }
    wrap.append(history);
    const sound=makeButton(celebrationSoundEnabled()?'Celebration sound: On':'Celebration sound: Off',()=>{
      try{localStorage.setItem('ashen-celebration-sound',celebrationSoundEnabled()?'off':'on');}catch{}
      sound.textContent=celebrationSoundEnabled()?'Celebration sound: On':'Celebration sound: Off';
    },'secondary-button');wrap.append(sound);
  }
  return wrap;
}

function renderSkillTree(panel,data){
  const s=data.skills,c=data.character;
  const wrap=node('section',undefined,`skill-tree skill-theme-${c.classId??c.className.toLowerCase()}`);
  const heading=node('div',undefined,'skill-heading'),title=node('div');title.append(node('p','CLASS SPECIALIZATION','kicker'),node('h3',`Path of the ${c.className}`));heading.append(title);wrap.append(heading);
  if(!s){wrap.append(node('p','Skill tree unavailable. Refresh to retry.','combat-notice'));return wrap;}
  const inBattle=data.encounter?.status==='active';
  const reset=makeButton(`Reset skills · ${s.spent} pts`,()=>{if(!window.confirm(`Reset all ${s.spent} invested skill points for ${c.name??c.className}? All passive bonuses will be removed.`))return;if(!window.confirm('Confirm respecialization? Your points will be available to spend again.'))return;return postCombat('/api/combat/skill-reset',{characterId:c.id,expectedBuild:s.buildToken,confirmReset:true,requestId:requestId()},panel);},'secondary-button skill-reset');reset.disabled=!s.spent||inBattle;reset.title='Free during build testing. Returns all points; keeps levels, equipment and Gold.';heading.append(reset);
  const summary=node('div',undefined,'skill-summary');
  for(const [label,value] of [['Available points',s.available],['Points invested',s.spent],['Points earned',s.earned]]){const cell=node('div');cell.append(node('small',label),node('strong',String(value)));summary.append(cell);}
  wrap.append(summary,node('p',s.nextPointLevel?`Next point: level ${s.nextPointLevel}. Earn one point every five levels.`:'All current level-based points earned.','muted'));
  const canvas=node('div',undefined,'skill-canvas skill-graph'),root=node('div',undefined,'skill-root'),rootRow=node('div',undefined,'skill-root-row');
  root.append(image(profileArtPath(c.classId??c.className.toLowerCase()),'', 'skill-root-portrait'),node('strong',c.className));rootRow.append(root);
  const detail=node('dialog',undefined,'skill-popover');detail.setAttribute('aria-label','Skill details');
  // Only illustrated classes resolve local skill art; others retain their glyphs.
  const classId=c.classId??c.className.toLowerCase();
  const skillArt=id=>['assassin','warrior','mage','ranger','necromancer','paladin'].includes(classId)&&id.startsWith(classId+'_')&&/^(?:assassin|warrior|mage|ranger|necromancer|paladin)_(?:[01]_[012]|primary|tactical|offensive)$/.test(id)?`/art/skill-${id}.webp`:null;
  const abilityArt=(tactical,ability)=>ability.advancedClassId?advancedAbilityArt(ability.id):skillArt(`${classId}_${ability.id===data.offensiveAbility?.id?'offensive':tactical?'tactical':'primary'}`);
  function nodeArt(button,path,glyph){button.append(node('span',glyph,'skill-glyph'));if(path){const art=image(path,'','skill-node-art');art.addEventListener?.('error',()=>{art.hidden=true;},{once:true});button.append(art);}}
  const rankText=n=>`${n.rank?romanRank(n.rank):'0'} / ${romanRank(n.maxRank)}`;
  const reasonText=n=>({skill_max_rank:'Maximum rank',skill_level_locked:`Requires level ${n.minLevel}`,skill_prerequisite:`Requires ${n.prerequisiteName} rank III`,skill_points_empty:'No points available'})[n.reason]??'Ready to train';
  function openDetail(name,kicker,artPath){
    detail.replaceChildren();detail.setAttribute('aria-label',name+' details');
    const top=node('div',undefined,'skill-popover-heading'),copy=node('div');copy.append(node('p',kicker,'kicker'),node('h4',name));
    const close=makeButton('×',()=>detail.close(),'secondary-button skill-popover-close');close.setAttribute('aria-label','Close skill details');if(artPath)top.append(image(artPath,'','skill-detail-art'));top.append(copy,close);detail.append(top);
  }
  function show(n){
    openDetail(n.name,'PASSIVE · LEVEL '+n.minLevel,skillArt(n.id));
    detail.append(node('p',`Rank ${rankText(n)} · Current +${n.rank} ${n.statLabel}`,'gold'),node('p',n.rank<n.maxRank?`Next rank: +${n.rank+1} ${n.statLabel} total (+1 improvement)`:'Maximum rank reached.','muted'));
    if(n.effect){const e=n.effect;detail.append(node('p',`${e.label}: ${e.amount}${e.unit}${n.rank<n.maxRank?` → ${e.amount+e.perRank}${e.unit} next rank`:''}`,'gold'),node('p',e.description,'muted'));}
    if(n.prerequisite)detail.append(node('p',`Prerequisite: ${n.prerequisiteName} rank III`,'muted'));
    const b=makeButton(inBattle?'Finish combat first':n.reason?reasonText(n):'Train · 1 point',()=>{if(window.confirm(`Spend 1 skill point on ${n.name}?`)){detail.close();return postCombat('/api/combat/skill-rank',{characterId:c.id,skillId:n.id,expectedRank:n.rank,requestId:requestId()},panel);}},'secondary-button skill-train');b.disabled=!!n.reason||inBattle;detail.append(b);if(!detail.open)detail.showModal();
  }
  function showAbility(a,tactical){
    openDetail(a.name,a.advancedClassId?'ASCENDANT ACTIVE ABILITY':tactical?'TACTICAL ACTIVE ABILITY':'INNATE ACTIVE ABILITY',abilityArt(tactical,a));
    detail.append(node('p',tactical&&!a.unlocked?'Locked':`Rank ${rankText(a)}`,'gold'),node('p',a.description),node('p',`${a.manaCost} MP · ${a.cooldownTurns??(tactical?2:1)} intervening turn${(a.cooldownTurns??(tactical?2:1))===1?'':'s'} between uses`,'gold'));
    if(a.advancedClassId)detail.append(node('p','Unlocked by class advancement. No extra skill points required.','gold'));
    else if(tactical)detail.append(node('p',`Level ${a.minLevel} · ${a.prerequisiteName} ${romanRank(a.prerequisiteRank)} · Branch requirement remains in effect.`,'muted'),node('p',a.unlocked?'Available in combat.':'Unlocks automatically when both requirements are met. No extra skill point cost.','muted'));
    if(!tactical||a.unlocked)detail.append(node('p',a.nextRankLevel?`Next rank at level ${a.nextRankLevel} · ${a.nextRankManaCost??a.manaCost} MP per cast.`:'Maximum ability rank reached.','muted'),node('p','Automatically learned and ranked by character level. No skill points required.','muted'));
    if(!detail.open)detail.showModal();
  }
  function abilityNode(a,tactical){
    const locked=tactical&&!a.unlocked,card=node('div',undefined,`skill-node skill-active-node${locked?' skill-locked':' skill-trained'}`);
    const b=makeButton('',()=>showAbility(a,tactical),'skill-orb skill-active-orb');b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-label',`${a.name}, active ability, ${locked?'locked':'unlocked'}`);b.title=`${a.name} · ${a.manaCost} MP · ${locked?'Locked':'Unlocked'}`;nodeArt(b,abilityArt(tactical,a),tactical?'✧':'ϟ');
    card.append(b,node('strong',a.name,'skill-node-name'),node('small',locked?'Locked':`Rank ${rankText(a)}`,'skill-node-rank'),node('small',a.advancedClassId?'Ascendant · class-exclusive':tactical?`Level ${a.minLevel} · ${a.prerequisiteName} ${romanRank(a.prerequisiteRank)}`:'Innate · level-based','skill-node-gate'));return card;
  }
  canvas.append(rootRow,node('div',undefined,'skill-fork'));
  const branches=node('div',undefined,'skill-branches');
  for(const [bi,branch] of s.branches.entries()){
    const col=node('section',undefined,'skill-branch');col.append(node('h4',branch.name));
    for(const [i,n] of branch.nodes.entries()){
      if(i)col.append(node('div',undefined,`skill-link${branch.nodes[i-1].rank>=3?' skill-link-lit':''}`));
      const locked=n.reason==='skill_level_locked'||n.reason==='skill_prerequisite';
      const card=node('div',undefined,`skill-node${n.rank?' skill-trained':''}${locked?' skill-locked':''}`);
      const b=makeButton('',()=>show(n),'skill-orb');b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-label',`${n.name}, rank ${rankText(n)}, ${reasonText(n)}`);b.title=`${n.name} · +${n.rank} ${n.statLabel} · ${reasonText(n)}${n.effect?` · ${n.effect.label}: ${n.effect.amount}${n.effect.unit}`:''}`;
      const glyphs=bi?['⬡','✧','⛨']:['⚔','◈','✦'];nodeArt(b,skillArt(n.id),glyphs[i]);
      card.append(b,node('strong',n.name,'skill-node-name'),node('small',`Rank ${rankText(n)}`,'skill-node-rank'),node('small',locked?reasonText(n):`Level ${n.minLevel}`,'skill-node-gate'));col.append(card);
    }branches.append(col);
  }
  canvas.append(branches);wrap.append(canvas);
  if(data.ability||data.secondaryAbility||data.offensiveAbility){const techniques=node('section',undefined,'skill-techniques');techniques.append(node('h4','Core Abilities','skill-techniques-heading'));const row=node('div',undefined,`skill-technique-row${data.offensiveAbility?' skill-technique-row-expanded':''}`);if(data.ability)row.append(abilityNode(data.ability,false));if(data.secondaryAbility)row.append(abilityNode(data.secondaryAbility,true));if(data.offensiveAbility)row.append(abilityNode(data.offensiveAbility,true));if(data.advancedAbility){row.classList.add('skill-technique-row-ascendant');row.append(abilityNode(data.advancedAbility,false));}techniques.append(row);wrap.append(techniques);}
  wrap.append(node('p','Select a skill or ability for details. Reset is free during testing.','skill-legend muted'),detail);return wrap;
}
function renderAdventureTabs(panel,data){
  const c=data.character,e=data.encounter,r=data.route,x=data.expanded;
  const prologueComplete=r.completed===r.total;
  const tabs=[
    {id:'world',label:'World Map',meta:'Expanded adventure',locked:!prologueComplete},
    ...(!prologueComplete?[{id:'intro',label:'Introduction',meta:`${r.completed}/${r.total} cleared`}]:[]),
    {id:'hunts',label:'Repeatable Hunts',meta:'Optional battles'},
    {id:'camp',label:'Ashen Camp',meta:'Store & equipment'},
    {id:'journal',label:'Journal',meta:'Quests & titles'},
    {id:'skills',label:'Skills',meta:data.skills?.available?`${data.skills.available} points available`:'Specialization'}
  ];
  let active=activeGameTabs.get(c.id);
  if(!active)active=e?.towerFloor?'world':e?.areaId?'world':e?.routeNode?'intro':e?'hunts':prologueComplete?'world':'intro';
  if(active==='world'&&!prologueComplete)active='intro';
  if(active==='intro'&&prologueComplete)active='world';
  activeGameTabs.set(c.id,active);
  const section=node('section',undefined,'adventure-hub');
  section.setAttribute('aria-label','Adventure sections');
  const nav=node('div',undefined,'adventure-tabs');nav.setAttribute('role','tablist');nav.setAttribute('aria-label','Adventure navigation');
  const content=node('div',undefined,'adventure-tab-panel');content.id=`adventure-panel-${c.id}`;content.setAttribute('role','tabpanel');
  const tabButtons=new Map();
  // A real primary navigation layer; hosted features are explicitly unavailable locally.
  const primary=node('nav',undefined,'realm-primary-nav');primary.setAttribute('aria-label','Realm navigation');
  const adventureButton=makeButton('⚔ Adventure',()=>{worldMapModes.set(c.id,'map');show(prologueComplete?'world':'intro');},'realm-primary-button');
  const towerButton=makeButton('♜ Trial Tower',()=>{worldMapModes.set(c.id,'tower');show('world');},'realm-primary-button');
  const futureButton=(label)=>{const b=makeButton('',()=>{},'realm-primary-button realm-future-button');b.append(node('strong',label),node('small','Coming later'));b.disabled=true;b.title='Planned shared-server feature; not available in the local game.';return b;};
  const navigationBlocked=e?.status==='active'||(e?.status==='defeat'&&c.stats.health<=0)||!!victoryFor(data);
  adventureButton.disabled=!!navigationBlocked;towerButton.disabled=!!navigationBlocked||!prologueComplete;
  if(!prologueComplete)towerButton.title='Complete the introduction before exploring the Tower.';
  noticeDot(adventureButton,data,'adventure');primary.append(adventureButton,towerButton,futureButton('World Boss'),futureButton('Rankings'));
  function show(tabId){
    const towerSelected=tabId==='world'&&worldMapModes.get(c.id)==='tower';
    adventureButton.classList.toggle('is-active',!towerSelected);towerButton.classList.toggle('is-active',towerSelected);
    adventureButton.setAttribute('aria-pressed',String(!towerSelected));towerButton.setAttribute('aria-pressed',String(towerSelected));
    activeGameTabs.set(c.id,tabId);
    for(const [id,b] of tabButtons){
      const selected=id===tabId;b.setAttribute('aria-selected',String(selected));b.classList.toggle('is-active',selected);
    }
    const selectedButton=tabButtons.get(tabId);if(selectedButton)content.setAttribute('aria-labelledby',selectedButton.id);
    content.replaceChildren();
    if(tabId==='world'){
      content.append(renderWorldMap(panel,data));
    }else if(tabId==='intro'){
      content.append(renderRoute(panel,data));
      if(!prologueComplete)content.append(node('p','Complete all five introductory encounters to unlock the expanded Ashen Wilds map.','intro-unlock-note'));
    }else if(tabId==='hunts'){
      content.append(renderRepeatableHunts(panel,data));
    }else if(tabId==='camp'){
      content.append(renderCampTab(panel,data));
    }else if(tabId==='journal'){
      content.append(renderJournal(panel,data));
    }else if(tabId==='skills'){
      content.append(renderSkillTree(panel,data));
    }
  }
  for(const tab of tabs){
    const b=makeButton('',()=>{
      if(tab.id==='world')worldMapModes.set(c.id,'map');
      if(tab.id==='camp'){campState(c.id).destination='home';campState(c.id).feedback=null;}
      show(tab.id);
    },`adventure-tab${tab.id===active?' is-active':''}`);
    b.id=`adventure-tab-${tab.id}-${c.id}`;b.dataset.adventureTab=tab.id;b.setAttribute('role','tab');b.setAttribute('aria-controls',content.id);
    b.append(node('strong',tab.label),node('small',tab.meta));if(tab.id==='camp'||tab.id==='journal'||tab.id==='skills')noticeDot(b,data,tab.id);
    if(tab.locked){b.disabled=true;b.title='Complete The Forsaken Path to unlock the World Map.';b.setAttribute('aria-disabled','true');}
    if(navigationBlocked){b.disabled=true;b.title='Finish or acknowledge the encounter before changing sections.';}
    tabButtons.set(tab.id,b);nav.append(b);
  }
  section.append(nav);show(active);return {navigation:section,content,primary};
}

// Acknowledgement is presentation only; rewards are already committed.
function rememberVictory(heroId,result){
  if(result.encounter?.status!=='victory'||result.encounter.characterId!==heroId||!result.reward)return;
  pendingVictories.set(heroId,{encounterId:result.encounter.id,reward:result.reward,items:[result.towerReward,result.frontierReward].filter(Boolean),...(result.vaultReward?{vaultReward:result.vaultReward}:{}),...(result.ascensionReward?{ascensionReward:result.ascensionReward}:{}),milestone:result.milestone??null});
}
function victoryFor(data){
  const pending=pendingVictories.get(data.character.id);
  return pending&&data.encounter?.status==='victory'&&data.encounter.id===pending.encounterId?pending:null;
}
function acknowledgeVictory(panel,data,pending){
  if(!panel.isConnected||activeCharacterId!==data.character.id||victoryFor(data)!==pending)return;
  pendingVictories.delete(data.character.id);
  renderCombatPanel(panel,data);
  if(pending.milestone)showMilestone(pending.milestone);
}
function renderVictorySummary(panel,data,pending){
  const e=data.encounter,r=pending.reward;
  const section=node('section',undefined,'victory-summary');section.setAttribute('aria-label','Victory rewards');
  const title=node('div',undefined,'victory-heading');title.append(node('p','VICTORY · REWARDS SECURED','kicker'),node('h3',`${e.enemy.name} defeated`));
  if(e.towerFloor)title.append(node('small',`Trial Tower · Floor ${e.towerFloor}`,'muted'));
  section.append(title);
  const rewards=node('div',undefined,'victory-rewards');
  for(const [kind,amount,label] of [['xp',r.xp,'Experience earned'],['gold',r.gold,'Gold earned']]){
    const tile=node('div',undefined,'victory-reward');tile.append(resourcePill(kind,`+${amount} ${kind==='xp'?'XP':'Gold'}`),node('small',label,'muted'));rewards.append(tile);
  }
  section.append(rewards);
  if(e.towerFloor&&r.xp===0)section.append(node('p','First-clear XP already claimed. Replays award Gold only.','muted'));
  for(const item of pending.items)section.append(towerRewardPreview(item,true));
  if(pending.vaultReward)for(const g of pending.vaultReward.gems)section.append(gemLabel(g.gemId,`Vault reward: ${g.quantity} × ${g.stars}★ ${g.name}`,'victory-milestone-hint'));
  if(pending.ascensionReward)section.append(node('p',`Class-change relic secured: ${pending.ascensionReward.name}`,'victory-milestone-hint'));
  if(r.levelsGained?.length)section.append(node('p',`Level ${r.levelsGained.at(-1)} reached! Health and Mana fully restored. Your milestone celebration follows.`,'victory-milestone-hint'));
  else if(pending.milestone)section.append(node('p','A new milestone awaits!','victory-milestone-hint'));
  section.append(makeButton('Continue adventure',()=>acknowledgeVictory(panel,data,pending),'victory-continue'));
  return section;
}

function renderBattleEncounter(panel,data,beat,animate,target=panel){
  const c=data.character,e=data.encounter;
  const battleLayout=node('div',undefined,`battle-layout ${e.status==='active'?'active-battle-layout':'battle-result-layout'}${e.status==='victory'?' victory-battle-layout':''}`);
  const battlefield=node('section',undefined,'battlefield');
  const cinematic=e.areaId==='class_advancement'&&e.enemy.id==='ascension_guardian';
  if(cinematic){
    battleLayout.classList.add('ascension-cinematic');battlefield.classList.add('ascension-arena');
    battlefield.dataset.phase=String(e.bossPhase?.rank??(e.status==='victory'?3:1));
    const top=node('section',undefined,'ascension-boss-header');top.append(node('p','TRIAL OF ASCENSION','kicker'),node('h2',e.enemy.name),meter('Guardian vitality',e.enemy.health,e.enemy.maxHealth,'enemy-meter'));
    const phases=node('div',undefined,'ascension-phase-track');for(const [i,name] of ['Ancient Guardian','Awakened Fury','Ascendant Wrath'].entries()){const phase=node('span',`${['I','II','III'][i]} · ${name}`);phase.classList.toggle('is-current',e.bossPhase?.rank===i+1);phases.append(phase);}top.append(phases);
    if(e.bossPhase?.heavy)top.append(node('p',`Incoming: ${e.bossPhase.attackName}`,'ascension-heavy-warning'));
    battleLayout.append(top);
    if(e.turn===0&&e.status==='active')battlefield.append(node('div','THE GUARDIAN AWAKENS','ascension-phase-banner'));
    if(animate&&e.lastEvents?.some(line=>line.startsWith('Phase ')))battlefield.append(node('div',`PHASE ${e.bossPhase?.rank} · ${e.bossPhase?.name}`,'ascension-phase-banner'));
    if(animate&&e.lastEvents?.some(line=>line==='Runic Rupture!'||line==='Ascendant Cataclysm!'))battlefield.classList.add('ascension-heavy-impact');
  }
  battlefield.setAttribute('aria-label',e.towerFloor?`Animated Trial Tower battlefield · Floor ${e.towerFloor}`:e.areaId==='frostveil_pass'?'Animated Frostveil Pass battlefield':e.areaId==='glacial_basin'?'Animated Shattered Glacier battlefield':e.areaId==='winter_citadel'?'Animated Winter Citadel battlefield':e.areaId==='ashen_fissures'?'Animated Ashen Fissures battlefield':e.areaId==='obsidian_descent'?'Animated Obsidian Descent battlefield':e.areaId==='abyssal_gate'?'Animated Abyssal Gate battlefield':e.areaId==='demon_trials'?'Animated Demon Trials battlefield':e.areaId==='class_advancement'?'Animated Cavern of Ascension battlefield':'Animated Ashen Wilds battlefield');
  const recoveredFromDefeat=e?.status==='defeat'&&c.stats.health>0;
  const huntContract=e?.huntId?(data.hunts??[]).find(h=>h.id===e.huntId):null;
  battlefield.dataset.beat=recoveredFromDefeat?'idle':beat.type;
  battlefield.dataset.retaliation=beat.retaliation;
  battlefield.dataset.ability=beat.abilityId;
  battlefield.dataset.classId=c.classId;
  battlefield.dataset.hasEnemy='true';
  if(e.towerFloor){battlefield.dataset.scene='trial-tower';battlefield.dataset.towerFloor=String(e.towerFloor);}
  else if(e?.areaId)battlefield.dataset.areaId=e.areaId;
  else if(huntContract)battlefield.dataset.areaId=huntContract.areaId;
  if(e?.enemy.id==='grave_warden'||data.tower?.floors.some(f=>f.floor===e?.towerFloor&&['elite','boss'].includes(f.role)))battlefield.classList.add('battlefield-elite');
  addBattleAtmosphere(battlefield);
  const assassinMotion=c.classId==='assassin'
    ? (animate?beat.heroMotion:(recoveredFromDefeat?'idle':e?.status==='victory'?'victory':e?.status==='defeat'?'defeat':e?.status==='fled'?'flee':'idle'))
    : (recoveredFromDefeat?'idle':animate?beat.heroMotion:e?.status==='defeat'?'defeat':e?.status==='fled'?'flee':'idle');
  const hero=makeBattleActor('hero',c.classId,c.name,`${c.name} · Lv ${c.level}`,
    assassinMotion,beat.abilityId,e?.status??'active',animate,beat.effectId);
  if(c.advancedClassId&&applyAscensionAura(hero,c,'battle')){if(animate&&beat.hasHeroAction)hero.dataset.auraSurge='true';}
  battlefield.append(hero);
  if(e){
    const enemyLabel=e.towerFloor?`FLOOR ${e.towerFloor} · ${e.enemy.name}`:e.enemy.id==='grave_warden'?`${e.enemy.name} · ELITE`:`${e.enemy.name} · Lv ${e.enemy.level}`;
    const enemy=makeBattleActor('enemy',e.enemy.id,e.enemy.name,enemyLabel,animate?beat.enemyMotion:'idle');
    if(e.enemy.id==='grave_warden')enemy.classList.add('battle-elite');
    battlefield.append(enemy);
  }
  if(animate&&beat.banner)battlefield.append(node('div',beat.banner,'battle-action-banner'));
  if(animate&&beat.hasHeroAction&&!addAbilityEffect(battlefield,beat))addBattleEffect(battlefield,beat.abilityId==='basic'?(premiumBasicFx[c.classId]??'melee'):beat.abilityId);
  if(animate&&beat.incomingDamage)addBattleEffect(battlefield,enemyAttackFx[e?.enemy.id]??'enemy-strike');
  if(animate&&beat.outgoingDamage)addDamageNumber(battlefield,beat.outgoingDamage,'enemy',beat.critical);
  if(animate&&beat.incomingDamage)addDamageNumber(battlefield,beat.incomingDamage,'hero');
  if(e.status!=='active'&&e.status!=='victory'){
    const state=recoveredFromDefeat?'RECOVERED':e?({victory:'VICTORY',defeat:'DEFEAT',fled:'THE PATH IS OPEN'}[e.status]??'THE PATH AWAITS'):'THE PATH AWAITS';
    const title=recoveredFromDefeat?'You have recovered':e?({victory:`${e.enemy.name} · Defeated`,defeat:'Your adventurer has fallen',fled:'You escaped the encounter'}[e.status]??'Beyond the ruined archways…'):'Beyond the ruined archways…';
    const calm=node('div',undefined,'battle-calm');
    calm.append(node('p',state,'kicker'),node('h4',title));
    if(e.status==='defeat'&&c.stats.health<=0)calm.append(node('p','Use the free emergency recovery below to return with half Health and Mana.','muted'));
    else calm.append(node('p',recoveredFromDefeat?'You are ready to return to the Ashen Wilds.':'Choose your next challenge in the Ashen Wilds.','muted'));
    battlefield.append(calm);
  }
  if(e.status==='active')battleLayout.append(renderCombatPotions(panel,data));
  battleLayout.append(battlefield);
  if(e.status==='active'){
    const side=node('aside',undefined,'battle-aside');
    side.append(node('p','CURRENT ENCOUNTER','kicker'),node('h4',e.enemy.name),
      node('p',`Level ${e.enemy.level} · Turn ${e.turn+1}`,'muted'),
      meter('Enemy health',e.enemy.health,e.enemy.maxHealth,'enemy-meter'));
    if(e.bossPhase)side.append(node('p',`PHASE ${e.bossPhase.rank} · ${e.bossPhase.name}`,'elite-warning'),node('p',e.bossPhase.heavy?`Warning: ${e.bossPhase.attackName} on the next counterattack!`:'Watch for heavy strikes every fourth turn in phases II and III.','muted'));
    if(e.enemy.id==='grave_warden')side.append(node('p','An ancient barrow sentinel. Its runes are waking.','elite-warning'));
    if(e.lastEvents.length){
      const log=node('div',undefined,'combat-log');
      log.append(node('h4','Battle log'));
      for(const line of e.lastEvents)log.append(node('p',line));
      side.append(log);
    }
    battleLayout.append(side);
  }
  target.append(battleLayout);
  const pending=victoryFor(data);if(pending)target.append(renderVictorySummary(panel,data,pending));
  if(e.status==='defeat'&&c.stats.health<=0){
    const recovery=node('section',undefined,'defeat-recovery');
    const copy=node('div',undefined,'defeat-recovery-copy');
    copy.append(node('p','ASHEN CAMP · EMERGENCY RECOVERY','kicker'),node('strong','Return to the road'),node('span','Free recovery restores 50% of maximum Health and Mana. No Gold is charged.'));
    recovery.append(copy,makeButton('✚ Recover now · Free',()=>postCombat('/api/combat/recover',{characterId:c.id,requestId:requestId()},panel),'defeat-recovery-button'));
    target.append(recovery);
  }
  if(e.status==='active'){
    target.append(renderCombatHotbar(panel,data));
  }else if(e.lastEvents.length){
    const log=node('div',undefined,'combat-log result-log');
    log.append(node('h4',e.status==='victory'?'Battle won':'Last encounter'));
    for(const line of e.lastEvents)log.append(node('p',line));
    target.append(log);
  }
}
// Stage 09.5e.14 — illustrated manual controls; same postCombat path.
function combatHotbarKeysEnabled(){try{return localStorage.getItem('ashen-combat-hotkeys')==='on';}catch{return false;}}
function renderCombatHotbar(panel,data){
  const c=data.character,e=data.encounter,bar=node('section',undefined,'combat-hotbar');bar.setAttribute('aria-label','Combat ability hotbar');
  const head=node('div',undefined,'hotbar-heading');head.append(node('h4','Combat abilities'));
  const toggle=makeButton('',()=>{try{localStorage.setItem('ashen-combat-hotkeys',combatHotbarKeysEnabled()?'off':'on');}catch{}syncKeys();},'hotbar-key-toggle secondary-button');
  const help=node('p','','hotbar-key-help');
  function syncKeys(){const enabled=combatHotbarKeysEnabled();toggle.textContent=enabled?'Keys 1–3: On':'Keys 1–3: Off';toggle.setAttribute('aria-pressed',String(enabled));help.textContent=enabled?'1 Attack · 2 Primary · 3 Tactical. Hold-to-repeat disabled.':'Optional number-key shortcuts are off.';bar.dataset.hotkeys=enabled?'on':'off';}
  head.append(toggle);bar.append(head,help);syncKeys();
  const controls=node('div',undefined,`combat-controls combat-controls-expanded hotbar-slots${data.offensiveAbility?' hotbar-slots-expanded':''}${data.advancedAbility?' hotbar-slots-ascendant':''}`);
  const send=(action,abilityId)=>postCombat('/api/combat/action',{characterId:c.id,encounterId:e.id,expectedTurn:e.turn,action,...(abilityId?{abilityId}:{}),requestId:requestId()},panel);
  const artFor=kind=>['warrior','mage','ranger','assassin','necromancer','paladin'].includes(c.classId)?`/art/skill-${c.classId}_${kind}.webp`:null;
  function slot({name,key,art,glyph,cost,reason,disabled=false,cooldown=0,description='',action,abilityId,kind}){
    const wrap=node('div',undefined,'hotbar-slot-wrap');const b=makeButton('',()=>send(action,abilityId),`hotbar-slot hotbar-${kind}${cooldown?' ability-recharging':''}`);
    b.disabled=disabled;b.dataset.hotkey=key??'';b.dataset.state=disabled?(reason==='Low Mana'?'mana':cooldown?'cooldown':'locked'):'ready';
    const frame=node('span',undefined,'hotbar-icon');frame.setAttribute('aria-hidden','true');
    frame.append(art?image(art,'','hotbar-art'):node('span',glyph,'hotbar-glyph'));
    if(cooldown)frame.append(node('span',String(cooldown),'hotbar-cooldown'));
    if(key)frame.append(node('kbd',key,'hotbar-key'));
    const copy=node('span',undefined,'hotbar-copy');copy.append(node('strong',name),node('small',cost,'hotbar-cost'),node('small',reason,'hotbar-state'));
    const chance=e.hitChances?.[abilityId??action];const hitText=Number.isFinite(chance)?`${(chance*100).toFixed(1).replace(/\.0$/,'')}% hit`:'';
    if(hitText)copy.append(node('small',hitText,'hotbar-accuracy'));
    b.append(frame,copy);b.setAttribute('aria-label',`${name}. ${cost}. ${reason}. ${hitText}. ${description}`);wrap.title=b.title=`${name} · ${cost} · ${reason} · ${hitText} · ${description}`;
    wrap.append(b);controls.append(wrap);return b;
  }
  slot({name:'Attack',key:'1',glyph:['mage','necromancer'].includes(c.classId)?'✦':c.classId==='ranger'?'➶':'⚔',cost:'0 MP',reason:'Ready',description:'Basic attack. No ability cooldown.',action:'attack',kind:'basic'});
  const primary=data.ability,primaryCooldown=e.abilityCooldowns?.[primary.id]??0,primaryLow=c.stats.mana<primary.manaCost;
  slot({name:primary.name+(primary.rank?` ${romanRank(primary.rank)}`:''),key:'2',art:artFor('primary'),glyph:'✦',cost:`${primary.manaCost} MP`,reason:primaryCooldown>0?`${primaryCooldown} turn${primaryCooldown===1?'':'s'} left`:primaryLow?'Low Mana':'Ready',disabled:primaryCooldown>0||primaryLow,cooldown:primaryCooldown,description:`${primary.description??''} · Recovery: ${primary.cooldownTurns??1} intervening turn · +${primary.powerBonusPercent??0}% mastery base power${primary.nextRankLevel?` · Next rank at level ${primary.nextRankLevel}`:''}${primary.manaDiscount?` · Skill discount: ${primary.manaDiscount} MP`:''}`,action:'ability',abilityId:primary.id,kind:'primary'});
  const alternate=data.secondaryAbility;
  if(alternate){const alternateCooldown=e.abilityCooldowns?.[alternate.id]??0,alternateLow=c.stats.mana<alternate.manaCost;
    const lock=alternate.reason==='ability_level_locked'?'Requires Lv 20':`Requires ${alternate.prerequisiteName} III`;
    slot({name:alternate.name+(alternate.rank?` ${romanRank(alternate.rank)}`:''),key:'3',art:artFor('tactical'),glyph:'✧',cost:`${alternate.manaCost} MP`,reason:!alternate.unlocked?lock:alternateCooldown>0?`${alternateCooldown} turn${alternateCooldown===1?'':'s'} left`:alternateLow?'Low Mana':'Ready',disabled:!alternate.unlocked||alternateCooldown>0||alternateLow,cooldown:alternate.unlocked?alternateCooldown:0,description:`${alternate.description??''} · Level 20 · ${alternate.prerequisiteName} III${alternate.nextRankLevel?` · Next rank at Lv ${alternate.nextRankLevel}`:''} · Recovery: ${alternate.cooldownTurns??2} intervening turns`,action:'ability',abilityId:alternate.id,kind:'tactical'});
  }
  const offensive=data.offensiveAbility;
  if(offensive){
    const cooldown=e.abilityCooldowns?.[offensive.id]??0,low=c.stats.mana<offensive.manaCost;
    const lock=offensive.reason==='ability_level_locked'?`Requires Lv ${offensive.minLevel}`:`Requires ${offensive.prerequisiteName} III`;
    slot({name:offensive.name+(offensive.rank?` ${romanRank(offensive.rank)}`:''),art:artFor('offensive'),glyph:'◇',cost:`${offensive.manaCost} MP`,reason:!offensive.unlocked?lock:cooldown?`${cooldown} turn${cooldown===1?'':'s'} left`:low?'Low Mana':'Ready',
      disabled:!offensive.unlocked||!!cooldown||low,cooldown:offensive.unlocked?cooldown:0,description:`${offensive.description}${offensive.nextRankLevel?` · Next rank at Lv ${offensive.nextRankLevel}`:''} · Recovery: ${offensive.cooldownTurns} intervening turns`,action:'ability',abilityId:offensive.id,kind:'offensive'});
  }
  const ascendant=data.advancedAbility;
  if(ascendant){const cooldown=e.abilityCooldowns?.[ascendant.id]??0,low=c.stats.mana<ascendant.manaCost;
    slot({name:`${ascendant.name} ${romanRank(ascendant.rank)}`,art:advancedAbilityArt(ascendant.id),glyph:'✦',cost:`${ascendant.manaCost} MP`,reason:cooldown?`${cooldown} turn${cooldown===1?'':'s'} left`:low?'Low Mana':'Ready',disabled:!!cooldown||low,cooldown,description:`${ascendant.description} · Ascendant ability · Recovery: ${ascendant.cooldownTurns} intervening turns${ascendant.nextRankLevel?` · Next rank at Lv ${ascendant.nextRankLevel}`:''}`,action:'ability',abilityId:ascendant.id,kind:'ascendant'});
  }
  slot({name:'Flee',glyph:'↗',cost:'Escape',reason:'Leave battle',description:'Attempt to escape the current encounter.',action:'flee',kind:'flee'});bar.append(controls);return bar;
}
function handleCombatHotkey(event){
  if(event.defaultPrevented||event.repeat||event.isComposing||event.ctrlKey||event.altKey||event.metaKey||event.shiftKey||!['1','2','3'].includes(event.key)||!combatHotbarKeysEnabled()||document.visibilityState==='hidden'||document.querySelector('dialog[open]')||rosterBusy||creatingCharacter||!activeCharacterId||combatPending.has(activeCharacterId)||equipmentPending.has(activeCharacterId))return;
  if(event.target?.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"])'))return;
  const bar=document.querySelector('.combat-hotbar');if(!bar||!bar.isConnected||bar.closest('[hidden]')||!bar.getClientRects().length)return;
  const b=bar.querySelector(`[data-hotkey="${event.key}"]`);if(!b||b.disabled)return;
  event.preventDefault();b.click();
}
function renderActivityCheck(panel,data){
  const challenge=data.fairPlay?.challenge;if(!challenge)return null;
  const section=node('section',undefined,'fair-play-check');section.setAttribute('aria-label','Adventurer activity check');
  section.append(node('p','FAIR PLAY · ACTIVITY CHECK','kicker'),node('h4','Still adventuring?'),node('p','Your progress is safe. Complete this check to continue repeatable encounters.'),node('strong',challenge.prompt));
  const options=node('div',undefined,'fair-play-options');
  for(const choice of challenge.choices){const button=makeButton('◆ '+choice.label,()=>postCombat('/api/combat/activity-check',{characterId:data.character.id,challengeId:challenge.id,choiceId:choice.id,requestId:requestId()},panel),'secondary-button fair-play-gem');button.dataset.gem=choice.label.toLowerCase();options.append(button);}
  section.append(options);return section;
}
function renderCombatPanel(panel,data){
  observeNewNotices(data);
  const view=document.createDocumentFragment();
  const c=data.character,e=data.encounter;
  const previousTurn=lastRenderedTurns.get(c.id);
  const animate=!!(e&&previousTurn!==undefined&&e.turn>previousTurn);
  lastRenderedTurns.set(c.id,e?.turn??0);
  const alternate=[data.secondaryAbility,data.offensiveAbility,data.advancedAbility].find(ability=>ability&&e?.lastEvents?.some(line=>line.startsWith(ability.name+' ')));
  const usedAlternate=!!alternate;
  const beat=deriveBattleBeat(e,usedAlternate?alternate:data.ability,animate);
  if(!worldMapModes.has(c.id)&&e?.areaId&&(e.status==='active'||(e.status==='defeat'&&c.stats.health<=0))){if(e.areaId==='gemstone_vault'){activeGameTabs.set(c.id,'camp');campState(c.id).destination='vault';}else if(e.areaId==='class_advancement')worldMapModes.set(c.id,'beyond');else{selectedAreas.set(c.id,e.areaId);worldMapModes.set(c.id,'area');}}
  if(!worldMapModes.has(c.id)&&e?.towerFloor&&(e.status==='active'||(e.status==='defeat'&&c.stats.health<=0)))worldMapModes.set(c.id,'tower');
  const heading=node('div',undefined,'combat-heading');
  const inBattle=e?.status==='active'||(e?.status==='defeat'&&c.stats.health<=0)||!!victoryFor(data);
  panel.closest('.hero-card')?.classList.toggle('ascension-focus',!!(inBattle&&e?.areaId==='class_advancement'&&e?.enemy.id==='ascension_guardian'));
  const currentArea=inBattle&&e?.areaId?[...(data.expanded?.areas??[]),...(data.expanded?.beyond?.areas??[])].find(a=>a.id===e.areaId):null;
  const towerFloor=inBattle&&e?.towerFloor?data.tower?.floors.find(f=>f.floor===e.towerFloor):null;
  const activeHunt=inBattle&&e?.huntId?(data.hunts??[]).find(h=>h.id===e.huntId):null;
  heading.append(node('div',activeHunt?'HUNT CONTRACT':'THE ASHEN WILDS','kicker'),
    node('h3',inBattle&&e?.areaId==='gemstone_vault'?'Gemstone Vault':inBattle&&e?.areaId==='class_advancement'?'Cavern of Ascension':towerFloor?'The Tower of the Forsaken':activeHunt?'Hunt Contract':currentArea?.name??'The Ashen Wilds'),
    node('p',towerFloor?`OPTIONAL TRIAL · FLOOR ${String(e.towerFloor).padStart(2,'0')}`:activeHunt?`${activeHunt.title.toUpperCase()} · REPEATABLE BOUNTY`:currentArea?`AREA ${String(currentArea.mapMarker).padStart(2,'0')} · EXPANDED WILDS`:'CHOOSE YOUR ADVENTURE','muted'));
  const adventure=renderAdventureTabs(panel,data);
  view.append(adventure.primary,heading);
  const vitals=node('div',undefined,'vitals');
  vitals.append(meter('Health',c.stats.health,c.stats.maxHealth,'health-meter'),
    meter('Mana',c.stats.mana,c.stats.maxMana,'mana-meter'));
  view.append(vitals);
  const adventureShell=node('section',undefined,'adventure-shell');
  adventureShell.append(adventure.navigation);
  const activityCheck=renderActivityCheck(panel,data);if(activityCheck)adventureShell.append(activityCheck);
  const recoveryState=buildCombatRecovery(panel,data,beat,animate);if(recoveryState)adventureShell.append(recoveryState.section);
  // The selected destination and the active fight share one viewport: the map/board
  // replaces combat, and starting a challenge replaces that board with the battlefield.
  const showBattle=e?.status==='active'||(e?.status==='defeat'&&c.stats.health<=0)||!!victoryFor(data);
  if(showBattle)renderBattleEncounter(panel,data,beat,animate,adventureShell);
  else adventureShell.append(adventure.content);
  view.append(adventureShell);
  panel.replaceChildren(view);
  mountCombatRecovery(panel,recoveryState);
  renderSidebarEquipment(panel,data);
}

document.addEventListener('keydown',handleCombatHotkey);

(async()=>{
  try{
    const response=await fetch('/api/health'),result=await response.json();
    $('status').textContent=response.ok&&result.database==='ready'?'Local server and database ready.':'Local database unavailable.';
    await refresh();
  }catch{$('status').textContent='Cannot reach local server.';}
})();
