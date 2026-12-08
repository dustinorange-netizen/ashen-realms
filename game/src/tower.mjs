import { randomUUID } from 'node:crypto';

// Seven playable Trial Tower chapters. New chapters can append floors without
// changing the independent Ashen Wilds campaign.
export const towerFloors = Object.freeze([
  {floor:1,id:'tower_ashbound_acolyte',name:'Ashbound Acolyte',description:'A flame-sworn initiate guarding the lower stair.',level:11,health:260,attack:28,defense:7,evasion:0.08,xp:210,gold:80,role:'standard'},
  {floor:2,id:'tower_rift_hound',name:'Rift Hound',description:'A lean hunter that slips between cracks in the stone.',level:12,health:285,attack:30,defense:7,evasion:0.12,xp:230,gold:90,role:'standard'},
  {floor:3,id:'tower_ironroot_sentinel',name:'Ironroot Sentinel',description:'An iron-barked guardian animated by the tower runes.',level:13,health:310,attack:32,defense:8,evasion:0.05,xp:250,gold:100,role:'standard'},
  {floor:4,id:'tower_ember_hexer',name:'Ember Hexer',description:'A spellbinder whose cinders cling to the air.',level:14,health:335,attack:34,defense:8,evasion:0.10,xp:270,gold:110,role:'standard'},
  {floor:5,id:'tower_gilded_executioner',name:'The Gilded Executioner',description:'An armored champion appointed to test worthy climbers.',level:15,health:430,attack:39,defense:11,evasion:0.05,xp:380,gold:150,role:'elite'},
  {floor:6,id:'tower_voidfang_stalker',name:'Voidfang Stalker',description:'A silent predator that hunts the stairwells between worlds.',level:16,health:390,attack:42,defense:10,evasion:0.14,xp:300,gold:120,role:'standard'},
  {floor:7,id:'tower_soulbound_duelist',name:'Soulbound Duelist',description:'A fallen challenger bound to an endless rematch.',level:17,health:420,attack:44,defense:10,evasion:0.10,xp:320,gold:130,role:'standard'},
  {floor:8,id:'tower_ashen_warlock',name:'Ashen Warlock',description:'A master of the tower’s forbidden ember rites.',level:18,health:460,attack:46,defense:11,evasion:0.08,xp:340,gold:140,role:'standard'},
  {floor:9,id:'tower_graveglass_juggernaut',name:'Graveglass Juggernaut',description:'A hulking construct sealed in black crystal and bone.',level:19,health:510,attack:49,defense:12,evasion:0.04,xp:370,gold:155,role:'standard'},
  {floor:10,id:'tower_ascendant_warden',name:'The Ascendant Warden',description:'The first chapter’s final sentinel, forged to measure a climber’s resolve.',level:20,health:680,attack:55,defense:15,evasion:0.05,xp:500,gold:220,role:'boss'},
  {"floor":11,"id":"tower_hollow_sentry","name":"Hollow Sentry","description":"A silent guardian of the sanctum entrance.","level":21,"health":560,"attack":51,"defense":13,"evasion":0.06,"xp":400,"gold":170,"role":"standard"},
  {"floor":12,"id":"tower_veil_weaver","name":"Veil Weaver","description":"A shadow priest spinning threads of forgotten magic.","level":22,"health":590,"attack":53,"defense":13,"evasion":0.1,"xp":430,"gold":180,"role":"standard"},
  {"floor":13,"id":"tower_ossuary_hound","name":"Ossuary Hound","description":"A skeletal beast that prowls the vaulted corridors.","level":23,"health":610,"attack":55,"defense":14,"evasion":0.12,"xp":460,"gold":190,"role":"standard"},
  {"floor":14,"id":"tower_rune_carver","name":"Rune Carver","description":"A corrupted artisan wielding a chisel of living stone.","level":24,"health":650,"attack":57,"defense":15,"evasion":0.07,"xp":490,"gold":200,"role":"standard"},
  {"floor":15,"id":"tower_hollow_inquisitor","name":"The Hollow Inquisitor","description":"A masked judge who guards the first sanctum cache.","level":25,"health":800,"attack":63,"defense":18,"evasion":0.06,"xp":650,"gold":280,"role":"elite"},
  {"floor":16,"id":"tower_cinder_seraph","name":"Cinder Seraph","description":"An ash-winged watcher descended from the upper vault.","level":26,"health":710,"attack":60,"defense":16,"evasion":0.1,"xp":530,"gold":220,"role":"standard"},
  {"floor":17,"id":"tower_mirror_wraith","name":"Mirror Wraith","description":"A fractured spirit reflected in the sanctum mirrors.","level":27,"health":740,"attack":62,"defense":16,"evasion":0.13,"xp":560,"gold":235,"role":"standard"},
  {"floor":18,"id":"tower_obsidian_guard","name":"Obsidian Guard","description":"A massive blackstone defender with a shattered shield.","level":28,"health":790,"attack":64,"defense":18,"evasion":0.04,"xp":590,"gold":250,"role":"standard"},
  {"floor":19,"id":"tower_rift_oracle","name":"Rift Oracle","description":"A blind seer that calls power from the unseen rift.","level":29,"health":820,"attack":66,"defense":18,"evasion":0.09,"xp":620,"gold":265,"role":"standard"},
  {"floor":20,"id":"tower_sanctum_reaver","name":"The Sanctum Reaver","description":"An elite executioner sworn to the hollow throne.","level":30,"health":1000,"attack":73,"defense":21,"evasion":0.07,"xp":810,"gold":350,"role":"elite"},
  {"floor":21,"id":"tower_ashen_manticore","name":"Ashen Manticore","description":"A winged predator bound to the sanctum by ancient chains.","level":31,"health":880,"attack":69,"defense":19,"evasion":0.12,"xp":680,"gold":290,"role":"standard"},
  {"floor":22,"id":"tower_dusk_paladin","name":"Dusk Paladin","description":"A fallen champion clad in twilight steel.","level":32,"health":930,"attack":71,"defense":20,"evasion":0.06,"xp":710,"gold":305,"role":"standard"},
  {"floor":23,"id":"tower_void_archon","name":"Void Archon","description":"An unstable celestial figure formed from rift energy.","level":33,"health":970,"attack":73,"defense":21,"evasion":0.1,"xp":740,"gold":320,"role":"standard"},
  {"floor":24,"id":"tower_thronekeeper","name":"Thronekeeper","description":"The last guardian before the hollow sovereign.","level":34,"health":1040,"attack":76,"defense":23,"evasion":0.05,"xp":780,"gold":340,"role":"elite"},
  {"floor":25,"id":"tower_hollow_sovereign","name":"The Hollow Sovereign","description":"The ancient ruler of the Hollow Sanctum, awaiting a worthy challenger.","level":35,"health":1320,"attack":82,"defense":25,"evasion":0.06,"xp":1100,"gold":480,"role":"boss"},
  {"floor":26,"id":"tower_frostbound_sentinel","name":"Frostbound Sentinel","description":"A frozen guardian of the newly opened stair.","level":36,"health":1500,"attack":92,"defense":29,"evasion":0.06,"xp":1230,"gold":510,"role":"standard"},
  {"floor":27,"id":"tower_riftclaw_beast","name":"Riftclaw Beast","description":"A crystalline predator prowling the upper vault.","level":38,"health":1700,"attack":99,"defense":32,"evasion":0.1,"xp":1360,"gold":550,"role":"standard"},
  {"floor":28,"id":"tower_glacial_confessor","name":"Glacial Confessor","description":"A spellbound priest guarding the first upper cache.","level":40,"health":1900,"attack":108,"defense":36,"evasion":0.07,"xp":1500,"gold":590,"role":"elite"},
  {"floor":29,"id":"tower_voidforged_knight","name":"Voidforged Knight","description":"A heavy knight tempered in frost and shadow.","level":42,"health":2150,"attack":118,"defense":40,"evasion":0.05,"xp":1660,"gold":640,"role":"standard"},
  {"floor":30,"id":"tower_frozen_dreadlord","name":"The Frozen Dreadlord","description":"The tyrant of the Frostbound Spire and its final trial.","level":44,"health":2600,"attack":130,"defense":45,"evasion":0.06,"xp":2200,"gold":800,"role":"boss"},
  {"floor": 31, "id": "tower_ashen_justiciar", "name": "Ashen Justiciar", "level": 50, "health": 5400, "attack": 220, "defense": 80, "evasion": 0.06, "xp": 2500, "gold": 900, "role": "standard", "description": "A formidable guardian of the upper tower, testing the power of ascended heroes."},
  {"floor": 32, "id": "tower_abyssal_harbinger", "name": "Abyssal Harbinger", "level": 52, "health": 5700, "attack": 225, "defense": 84, "evasion": 0.1, "xp": 2780, "gold": 980, "role": "standard", "description": "A formidable guardian of the upper tower, testing the power of ascended heroes."},
  {"floor": 33, "id": "tower_rune_devourer", "name": "Rune Devourer", "level": 54, "health": 6100, "attack": 231, "defense": 88, "evasion": 0.07, "xp": 3100, "gold": 1080, "role": "standard", "description": "A formidable guardian of the upper tower, testing the power of ascended heroes."},
  {"floor": 34, "id": "tower_obsidian_judicator", "name": "Obsidian Judicator", "level": 56, "health": 6500, "attack": 238, "defense": 92, "evasion": 0.05, "xp": 3450, "gold": 1190, "role": "elite", "description": "A formidable guardian of the upper tower, testing the power of ascended heroes."},
  {"floor": 35, "id": "tower_sundered_regent", "name": "The Sundered Regent", "level": 58, "health": 7200, "attack": 245, "defense": 96, "evasion": 0.07, "xp": 4300, "gold": 1500, "role": "boss", "description": "A formidable guardian of the upper tower, testing the power of ascended heroes."},
  {"floor": 36, "id": "tower_emberbound_vanguard", "name": "Emberbound Vanguard", "level": 60, "health": 7600, "attack": 250, "defense": 100, "evasion": 0.08, "xp": 4550, "gold": 1600, "role": "standard", "description": "A veteran sentinel clad in molten bronze."},
  {"floor": 37, "id": "tower_soulfire_witch", "name": "Soulfire Witch", "level": 62, "health": 8100, "attack": 256, "defense": 104, "evasion": 0.11, "xp": 4800, "gold": 1700, "role": "standard", "description": "A keeper of the fire that burns beyond death."},
  {"floor": 38, "id": "tower_onyx_behemoth", "name": "Onyx Behemoth", "level": 64, "health": 8650, "attack": 263, "defense": 108, "evasion": 0.05, "xp": 5100, "gold": 1850, "role": "elite", "description": "An immense beast armored in living volcanic glass."},
  {"floor": 39, "id": "tower_eclipse_knight", "name": "Eclipse Knight", "level": 66, "health": 9300, "attack": 271, "defense": 112, "evasion": 0.1, "xp": 5500, "gold": 2000, "role": "elite", "description": "A dark knight guarding the last ember of the sun."},
  {"floor": 40, "id": "tower_cinder_king", "name": "The Cinder King", "level": 68, "health": 10100, "attack": 280, "defense": 118, "evasion": 0.07, "xp": 6500, "gold": 2400, "role": "boss", "description": "The sovereign of the Ember Throne, clad in a mantle of living fire."},
  {"floor": 41, "id": "tower_astral_sentinel", "name": "Astral Sentinel", "level": 70, "health": 10800, "attack": 285, "defense": 121, "evasion": 0.08, "xp": 7000, "gold": 2600, "role": "standard", "description": "A living constellation bound in ancient celestial steel."},
  {"floor": 42, "id": "tower_starfall_huntress", "name": "Starfall Huntress", "level": 72, "health": 11500, "attack": 292, "defense": 125, "evasion": 0.12, "xp": 7450, "gold": 2800, "role": "standard", "description": "A fallen huntress whose arrows carry the light of dying stars."},
  {"floor": 43, "id": "tower_celestial_devourer", "name": "Celestial Devourer", "level": 74, "health": 12300, "attack": 299, "defense": 129, "evasion": 0.06, "xp": 8000, "gold": 3050, "role": "elite", "description": "A colossal beast that consumes fragments of the firmament."},
  {"floor": 44, "id": "tower_eclipsed_archon", "name": "Eclipsed Archon", "level": 76, "health": 13200, "attack": 306, "defense": 133, "evasion": 0.1, "xp": 8600, "gold": 3300, "role": "elite", "description": "A ruined celestial champion whose radiance has turned to shadow."},
  {"floor": 45, "id": "tower_astral_sovereign", "name": "The Astral Sovereign", "level": 78, "health": 14400, "attack": 315, "defense": 139, "evasion": 0.07, "xp": 10000, "gold": 4000, "role": "boss", "description": "A crowned sovereign of shattered stars, commanding the Astral Citadel."},
  {"floor": 46, "id": "tower_eternal_warden", "name": "Eternal Warden", "level": 80, "health": 15100, "attack": 320, "defense": 142, "evasion": 0.08, "xp": 10800, "gold": 4300, "role": "standard", "description": "An ageless sentinel guarding the final stair."},
  {"floor": 47, "id": "tower_nightmare_seraph", "name": "Nightmare Seraph", "level": 82, "health": 15900, "attack": 326, "defense": 145, "evasion": 0.11, "xp": 11600, "gold": 4600, "role": "standard", "description": "A fallen angel wrapped in the veil of endless night."},
  {"floor": 48, "id": "tower_worldbreaker", "name": "Worldbreaker", "level": 84, "health": 16800, "attack": 334, "defense": 149, "evasion": 0.06, "xp": 12500, "gold": 5000, "role": "elite", "description": "A colossal titan carrying the weight of shattered realms."},
  {"floor": 49, "id": "tower_oblivion_reaper", "name": "Oblivion Reaper", "level": 86, "health": 17900, "attack": 343, "defense": 153, "evasion": 0.1, "xp": 13500, "gold": 5500, "role": "elite", "description": "The final executioner before the summit."},
  {"floor": 50, "id": "tower_eternal_monarch", "name": "The Eternal Monarch", "level": 90, "health": 19200, "attack": 360, "defense": 160, "evasion": 0.08, "xp": 16000, "gold": 6500, "role": "boss", "description": "The ancient monarch at the summit of the Tower, awaiting a worthy challenger."}
].map(Object.freeze));

export const towerChapters = Object.freeze([
  Object.freeze({id:1,name:"The Lower Ascents",first:1,last:10}),
  Object.freeze({id:2,name:"The Hollow Sanctum",first:11,last:25}),
  Object.freeze({id:3,name:"The Frostbound Spire",first:26,last:30}),
  Object.freeze({id:4,name:"The Ascendant Bastion",first:31,last:35}),
  Object.freeze({id:5,name:"The Ember Throne",first:36,last:40}),
  Object.freeze({id:6,name:"The Astral Citadel",first:41,last:45}),
  Object.freeze({id:7,name:"The Eternal Summit",first:46,last:50})
]);

export const towerFloorRewards = Object.freeze({
  3:Object.freeze({itemId:'tower_reward_floor_03_ashglass_edge',name:'Ashglass Edge',slot:'weapon',rarity:'uncommon',bonuses:Object.freeze({weaponPower:3,strength:1}),description:'A rune-tempered blade. +3 Weapon Power and +1 Strength.'}),
  5:Object.freeze({itemId:'tower_reward_floor_05_gilded_visor',name:'Gilded Visor',slot:'helmet',rarity:'rare',bonuses:Object.freeze({vitality:2,intelligence:1}),description:'A champion’s helm. +2 Vitality and +1 Intelligence.'}),
  7:Object.freeze({itemId:'tower_reward_floor_07_wardenplate',name:'Wardenplate',slot:'armor',rarity:'rare',bonuses:Object.freeze({defense:4,vitality:1}),description:'A tower-forged cuirass. +4 Defense and +1 Vitality.'}),
  10:Object.freeze({itemId:'tower_reward_floor_10_ascendant_striders',name:'Ascendant Striders',slot:'boots',rarity:'epic',bonuses:Object.freeze({dexterity:3,vitality:2}),description:'Relics of the upper stair. +3 Dexterity and +2 Vitality.'}),
  12:Object.freeze({itemId:"tower_reward_floor_12_veilbound_ring",name:"Veilbound Ring",slot:"ring",rarity:"rare",bonuses:Object.freeze({"dexterity":3,"vitality":1}),description:"A first-clear Hollow Sanctum reward."}),
  15:Object.freeze({itemId:"tower_reward_floor_15_inquisitor_pendant",name:"Inquisitor Pendant",slot:"necklace",rarity:"epic",bonuses:Object.freeze({"intelligence":4,"vitality":2}),description:"A first-clear Hollow Sanctum reward."}),
  17:Object.freeze({itemId:"tower_reward_floor_17_hollowforged_edge",name:"Hollowforged Edge",slot:"weapon",rarity:"epic",bonuses:Object.freeze({"weaponPower":7,"strength":2}),description:"A first-clear Hollow Sanctum reward."}),
  20:Object.freeze({itemId:"tower_reward_floor_20_sanctum_plate",name:"Sanctum Plate",slot:"armor",rarity:"legendary",bonuses:Object.freeze({"defense":8,"vitality":3}),description:"A first-clear Hollow Sanctum reward."}),
  22:Object.freeze({itemId:"tower_reward_floor_22_dusk_striders",name:"Dusk Striders",slot:"boots",rarity:"epic",bonuses:Object.freeze({"dexterity":5,"vitality":3}),description:"A first-clear Hollow Sanctum reward."}),
  25:Object.freeze({itemId:"tower_reward_floor_25_sovereign_crown",name:"Sovereign Crown",slot:"helmet",rarity:"legendary",bonuses:Object.freeze({"vitality":5,"intelligence":3,"defense":2}),description:"A first-clear Hollow Sanctum reward."}),
  28:Object.freeze({itemId:'tower_reward_floor_28_frostbound_pendant',name:'Frostbound Pendant',slot:'necklace',rarity:'epic',bonuses:Object.freeze({intelligence:6,vitality:3}),description:'A first-clear Frostbound Spire reward.'}),
  30:Object.freeze({itemId:'tower_reward_floor_30_dreadlord_signet',name:'Dreadlord Signet',slot:'ring',rarity:'epic',bonuses:Object.freeze({dexterity:6,intelligence:3,vitality:2}),description:'A first-clear Frostbound Spire reward.'}),
  35:Object.freeze({itemId:'tower_reward_floor_35_regents_bane',name:'Regent’s Bane',slot:'weapon',rarity:'legendary',bonuses:Object.freeze({weaponPower:19,strength:3}),description:'A first-clear Ascendant Bastion reward.'}),
  38:Object.freeze({itemId:'tower_reward_floor_38_emberheart_pendant',name:'Emberheart Pendant',slot:'necklace',rarity:'legendary',bonuses:Object.freeze({intelligence:8,vitality:5}),description:'A first-clear Ember Throne reward.'}),
  40:Object.freeze({itemId:'tower_reward_floor_40_cinderking_plate',name:'Cinderking Plate',slot:'armor',rarity:'legendary',bonuses:Object.freeze({defense:20,vitality:8}),description:'A first-clear Ember Throne reward.'}),
  45:Object.freeze({itemId:'tower_reward_floor_45_astral_sovereign_helm',name:'Astral Sovereign Helm',slot:'helmet',rarity:'legendary',bonuses:Object.freeze({vitality:11,intelligence:6,defense:8}),description:'A first-clear Astral Citadel reward.'}),
  48:Object.freeze({itemId:'tower_reward_floor_48_eternal_striders',name:'Eternal Striders',slot:'boots',rarity:'legendary',bonuses:Object.freeze({dexterity:11,vitality:6,defense:7}),description:'A first-clear Eternal Summit reward.'}),
  50:Object.freeze({itemId:'tower_reward_floor_50_monarchs_legacy',name:'Monarch’s Legacy',slot:'weapon',rarity:'legendary',bonuses:Object.freeze({weaponPower:26,strength:5,dexterity:3}),description:'A first-clear Eternal Summit milestone reward.'})
});

export function hasTowerVictory(db,characterId,floor){
  return Boolean(db.prepare("SELECT 1 FROM combat_encounters WHERE character_id=? AND tower_floor=? AND status='victory' LIMIT 1").get(characterId,floor));
}

export function towerSnapshot(db,characterId,expanded,encounter=null){
  const wins=db.prepare("SELECT DISTINCT tower_floor FROM combat_encounters WHERE character_id=? AND status='victory' AND tower_floor IS NOT NULL").all(characterId);
  const cleared=new Set(wins.map(x=>x.tower_floor));
  const nextFloor=towerFloors.find(x=>!cleared.has(x.floor))?.floor??null;
  const floors=towerFloors.map(f=>{
    const reward=towerFloorRewards[f.floor]??null;
    const active=encounter?.status==='active'&&encounter.tower_floor===f.floor;
    const status=!expanded.tower.eligible?'locked':active?'active':cleared.has(f.floor)?'cleared':f.floor===nextFloor?'available':'locked';
    return {...f,xp:cleared.has(f.floor)?0:f.xp,firstClearXp:f.xp,xpClaimed:cleared.has(f.floor),status,reward:reward?{itemId:reward.itemId,name:reward.name,slot:reward.slot,rarity:reward.rarity}:null};
  });
  const chapters=towerChapters.map(ch=>({...ch,completed:floors.filter(f=>f.floor>=ch.first&&f.floor<=ch.last&&cleared.has(f.floor)).length,total:ch.last-ch.first+1}));
  const currentChapter=towerChapters.find(ch=>(nextFloor??towerFloors.length)>=ch.first&&(nextFloor??towerFloors.length)<=ch.last)??towerChapters[0];
  return {
    chapters,
    discovered:expanded.tower.discovered,
    eligible:expanded.tower.eligible,
    playable:expanded.tower.eligible,
    chapter:currentChapter.id,
    chapterName:currentChapter.name,
    completed:cleared.size,
    total:towerFloors.length,
    highestCleared:Math.max(0,...cleared),
    nextFloor:expanded.tower.eligible?nextFloor:null,
    floors,
    note:cleared.size===towerFloors.length?'All currently available Tower floors are complete. Cleared floors grant Gold only; XP and milestone gear are first-clear rewards.':'The Trial Tower is optional side content. XP and milestone gear are awarded only on first clear; replays grant Gold only.'
  };
}

export function grantTowerFloorReward(db,characterId,floor){
  const reward=towerFloorRewards[floor];
  if(!reward)return null;
  // The current encounter is still active inside the victory transaction.
  // Historical victories permanently consume the first-clear entitlement,
  // even if the original item was later sold or placed in Camp Buyback.
  const previouslyCleared=hasTowerVictory(db,characterId,floor);
  if(previouslyCleared)return null;
  const existing=db.prepare('SELECT 1 FROM character_items WHERE character_id=? AND item_id=?').get(characterId,reward.itemId);
  if(existing)return null;
  db.prepare(`INSERT INTO character_items(id,character_id,item_id,item_name,slot,rarity,source,bonuses_json)
    VALUES (?,?,?,?,?,?,?,?)`).run(randomUUID(),characterId,reward.itemId,reward.name,reward.slot,reward.rarity,'trial_tower',JSON.stringify(reward.bonuses));
  return reward;
}
