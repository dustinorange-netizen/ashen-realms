import {frontierSnapshot} from './frontier.mjs';
// Stage 07.2 internal development catalog. Numbers are provisional, not balance-approved.
const definitions = [
  {
    "id": "blackened_treeline",
    "mapMarker": 1,
    "name": "The Blackened Treeline",
    "enemies": [
      {
        "id": "cinderback_boar",
        "name": "Cinderback Boar",
        "targetLevel": 4,
        "role": "standard",
        "artBrief": "Charred boar with ember-lit tusks; charging silhouette",
        "artStatus": "premium",
        "level": 4,
        "health": 115,
        "attack": 15,
        "defense": 4,
        "evasion": 0.06,
        "xp": 106,
        "gold": 44,
        "description": "Charred boar with ember-lit tusks; charging silhouette"
      },
      {
        "id": "emberwing_harrier",
        "name": "Emberwing Harrier",
        "targetLevel": 4,
        "role": "standard",
        "artBrief": "Broad-winged raptor with scorched feathers; diving silhouette",
        "artStatus": "premium",
        "level": 4,
        "health": 121,
        "attack": 15,
        "defense": 4,
        "evasion": 0.14,
        "xp": 106,
        "gold": 44,
        "description": "Broad-winged raptor with scorched feathers; diving silhouette"
      },
      {
        "id": "blackbark_husk",
        "name": "Blackbark Husk",
        "targetLevel": 5,
        "role": "standard",
        "artBrief": "Walking tree husk with split bark and root hands",
        "artStatus": "premium",
        "level": 5,
        "health": 142,
        "attack": 17,
        "defense": 4,
        "evasion": 0.04,
        "xp": 125,
        "gold": 52,
        "description": "Walking tree husk with split bark and root hands"
      },
      {
        "id": "briarhorn_stag",
        "name": "Briarhorn Stag",
        "targetLevel": 5,
        "role": "standard",
        "artBrief": "Corrupted stag with sprawling thorn antlers",
        "artStatus": "premium",
        "level": 5,
        "health": 130,
        "attack": 17,
        "defense": 4,
        "evasion": 0.1,
        "xp": 125,
        "gold": 52,
        "description": "Corrupted stag with sprawling thorn antlers"
      },
      {
        "id": "dreadmaw_bear",
        "name": "Dreadmaw Bear",
        "targetLevel": 6,
        "role": "guardian",
        "artBrief": "Massive scarred bear with a coal-black mane",
        "artStatus": "premium",
        "level": 6,
        "health": 187,
        "attack": 22,
        "defense": 7,
        "evasion": 0.05,
        "xp": 194,
        "gold": 81,
        "description": "Massive scarred bear with a coal-black mane"
      }
    ]
  },
  {
    "id": "drowned_hollow",
    "mapMarker": 2,
    "name": "The Drowned Hollow",
    "enemies": [
      {
        "id": "fen_leech",
        "name": "Fen Leech",
        "targetLevel": 6,
        "role": "standard",
        "artBrief": "Oversized segmented leech with lamprey jaws",
        "artStatus": "premium",
        "level": 6,
        "health": 145,
        "attack": 19,
        "defense": 5,
        "evasion": 0.06,
        "xp": 144,
        "gold": 60,
        "description": "Oversized segmented leech with lamprey jaws"
      },
      {
        "id": "rotspore_crawler",
        "name": "Rotspore Crawler",
        "targetLevel": 6,
        "role": "standard",
        "artBrief": "Fungal insect with bulbous spore sacs",
        "artStatus": "premium",
        "level": 6,
        "health": 151,
        "attack": 19,
        "defense": 5,
        "evasion": 0.14,
        "xp": 144,
        "gold": 60,
        "description": "Fungal insect with bulbous spore sacs"
      },
      {
        "id": "drowned_revenant",
        "name": "Drowned Revenant",
        "targetLevel": 7,
        "role": "standard",
        "artBrief": "Waterlogged undead with torn burial cloth and dripping armor",
        "artStatus": "premium",
        "level": 7,
        "health": 172,
        "attack": 21,
        "defense": 5,
        "evasion": 0.04,
        "xp": 163,
        "gold": 68,
        "description": "Waterlogged undead with torn burial cloth and dripping armor"
      },
      {
        "id": "bogscale_basilisk",
        "name": "Bogscale Basilisk",
        "targetLevel": 7,
        "role": "standard",
        "artBrief": "Low reptilian predator with mottled scales and crest",
        "artStatus": "premium",
        "level": 7,
        "health": 160,
        "attack": 21,
        "defense": 5,
        "evasion": 0.1,
        "xp": 163,
        "gold": 68,
        "description": "Low reptilian predator with mottled scales and crest"
      },
      {
        "id": "mirehide_behemoth",
        "name": "Mirehide Behemoth",
        "targetLevel": 8,
        "role": "guardian",
        "artBrief": "Huge amphibian brute with mud-plated hide",
        "artStatus": "premium",
        "level": 8,
        "health": 225,
        "attack": 26,
        "defense": 8,
        "evasion": 0.05,
        "xp": 246,
        "gold": 103,
        "description": "Huge amphibian brute with mud-plated hide"
      }
    ]
  },
  {
    "id": "fallen_ruins",
    "mapMarker": 3,
    "name": "Scavengers in the Ruins",
    "enemies": [
      {
        "id": "ruin_skulker",
        "name": "Ruin Skulker",
        "targetLevel": 8,
        "role": "standard",
        "artBrief": "Masked scavenger with twin hooked knives",
        "artStatus": "premium",
        "level": 8,
        "health": 175,
        "attack": 23,
        "defense": 6,
        "evasion": 0.06,
        "xp": 182,
        "gold": 76,
        "description": "Masked scavenger with twin hooked knives"
      },
      {
        "id": "ironbound_marauder",
        "name": "Ironbound Marauder",
        "targetLevel": 8,
        "role": "standard",
        "artBrief": "Heavy raider carrying a two-handed iron maul",
        "artStatus": "premium",
        "level": 8,
        "health": 181,
        "attack": 23,
        "defense": 6,
        "evasion": 0.14,
        "xp": 182,
        "gold": 76,
        "description": "Heavy raider carrying a two-handed iron maul"
      },
      {
        "id": "ashen_crossbowman",
        "name": "Ashen Crossbowman",
        "targetLevel": 9,
        "role": "standard",
        "artBrief": "Armored ranged mercenary with mechanical crossbow",
        "artStatus": "premium",
        "level": 9,
        "health": 202,
        "attack": 25,
        "defense": 6,
        "evasion": 0.04,
        "xp": 201,
        "gold": 84,
        "description": "Armored ranged mercenary with mechanical crossbow"
      },
      {
        "id": "hexbound_sentry",
        "name": "Hexbound Sentry",
        "targetLevel": 9,
        "role": "standard",
        "artBrief": "Ancient rune-powered stone construct",
        "artStatus": "premium",
        "level": 9,
        "health": 190,
        "attack": 25,
        "defense": 6,
        "evasion": 0.1,
        "xp": 201,
        "gold": 84,
        "description": "Ancient rune-powered stone construct"
      },
      {
        "id": "ruinblade_captain",
        "name": "Ruinblade Captain",
        "targetLevel": 10,
        "role": "guardian",
        "artBrief": "Armored captain with broad sword and damaged shield",
        "artStatus": "premium",
        "level": 10,
        "health": 262,
        "attack": 31,
        "defense": 9,
        "evasion": 0.05,
        "xp": 297,
        "gold": 124,
        "description": "Armored captain with broad sword and damaged shield"
      }
    ]
  },
  {
    "id": "briars_and_bone",
    "mapMarker": 4,
    "name": "Briars and Bone",
    "enemies": [
      {
        "id": "needlewing_moth",
        "name": "Needlewing Moth",
        "targetLevel": 10,
        "role": "standard",
        "artBrief": "Giant predatory moth with needle-like proboscis and torn wings",
        "artStatus": "premium",
        "level": 10,
        "health": 205,
        "attack": 27,
        "defense": 7,
        "evasion": 0.06,
        "xp": 220,
        "gold": 92,
        "description": "Giant predatory moth with needle-like proboscis and torn wings"
      },
      {
        "id": "bramble_gnasher",
        "name": "Bramble Gnasher",
        "targetLevel": 10,
        "role": "standard",
        "artBrief": "Low four-legged beast with tangled thorn hide and heavy jaws",
        "artStatus": "premium",
        "level": 10,
        "health": 211,
        "attack": 27,
        "defense": 7,
        "evasion": 0.14,
        "xp": 220,
        "gold": 92,
        "description": "Low four-legged beast with tangled thorn hide and heavy jaws"
      },
      {
        "id": "vinebound_horror",
        "name": "Vinebound Horror",
        "targetLevel": 11,
        "role": "standard",
        "artBrief": "Tall vine-entangled humanoid with grasping roots",
        "artStatus": "premium",
        "level": 11,
        "health": 232,
        "attack": 29,
        "defense": 7,
        "evasion": 0.04,
        "xp": 239,
        "gold": 100,
        "description": "Tall vine-entangled humanoid with grasping roots"
      },
      {
        "id": "thornback_mantis",
        "name": "Thornback Mantis",
        "targetLevel": 11,
        "role": "standard",
        "artBrief": "Angular mantis with barbed scythe forelimbs",
        "artStatus": "premium",
        "level": 11,
        "health": 220,
        "attack": 29,
        "defense": 7,
        "evasion": 0.1,
        "xp": 239,
        "gold": 100,
        "description": "Angular mantis with barbed scythe forelimbs"
      },
      {
        "id": "briarheart_colossus",
        "name": "Briarheart Colossus",
        "targetLevel": 12,
        "role": "guardian",
        "artBrief": "Towering root-and-stone guardian with glowing heartwood",
        "artStatus": "premium",
        "level": 12,
        "health": 300,
        "attack": 36,
        "defense": 10,
        "evasion": 0.05,
        "xp": 348,
        "gold": 146,
        "description": "Towering root-and-stone guardian with glowing heartwood"
      }
    ]
  },
  {
    "id": "forgotten_barrow",
    "mapMarker": 5,
    "name": "The Forgotten Barrow",
    "enemies": [
      {
        "id": "barrow_wraith",
        "name": "Barrow Wraith",
        "targetLevel": 12,
        "role": "standard",
        "artBrief": "Tattered floating spirit with spectral hands",
        "artStatus": "premium",
        "level": 12,
        "health": 235,
        "attack": 31,
        "defense": 8,
        "evasion": 0.06,
        "xp": 258,
        "gold": 108,
        "description": "Tattered floating spirit with spectral hands"
      },
      {
        "id": "crypt_scarab",
        "name": "Crypt Scarab",
        "targetLevel": 12,
        "role": "standard",
        "artBrief": "Oversized armored beetle with ancient engraved shell",
        "artStatus": "premium",
        "level": 12,
        "health": 241,
        "attack": 31,
        "defense": 8,
        "evasion": 0.14,
        "xp": 258,
        "gold": 108,
        "description": "Oversized armored beetle with ancient engraved shell"
      },
      {
        "id": "bonebound_archer",
        "name": "Bonebound Archer",
        "targetLevel": 13,
        "role": "standard",
        "artBrief": "Undead archer with a long bone bow",
        "artStatus": "premium",
        "level": 13,
        "health": 262,
        "attack": 33,
        "defense": 8,
        "evasion": 0.04,
        "xp": 277,
        "gold": 116,
        "description": "Undead archer with a long bone bow"
      },
      {
        "id": "sepulcher_knight",
        "name": "Sepulcher Knight",
        "targetLevel": 14,
        "role": "standard",
        "artBrief": "Burial knight with rusted plate, sword and tower shield",
        "artStatus": "premium",
        "level": 14,
        "health": 265,
        "attack": 35,
        "defense": 9,
        "evasion": 0.1,
        "xp": 296,
        "gold": 124,
        "description": "Burial knight with rusted plate, sword and tower shield"
      },
      {
        "id": "pale_castellan",
        "name": "The Pale Castellan",
        "targetLevel": 15,
        "role": "guardian",
        "artBrief": "Ancient crowned undead guardian wielding a ceremonial halberd",
        "artStatus": "premium",
        "level": 15,
        "health": 356,
        "attack": 43,
        "defense": 11,
        "evasion": 0.05,
        "xp": 425,
        "gold": 178,
        "description": "Ancient crowned undead guardian wielding a ceremonial halberd"
      }
    ]
  }
];
export const expandedAreas=Object.freeze(definitions.map(a=>Object.freeze({...a,enemies:Object.freeze(a.enemies.map(Object.freeze))})));
export function createExpandedAreas(db,routeView,enabled=false){
  const wins=db.prepare("SELECT DISTINCT area_id,enemy_id FROM combat_encounters WHERE character_id=? AND status='victory' AND area_id IS NOT NULL");
  return (characterId,encounter)=>{
    const cleared=new Set(wins.all(characterId).map(r=>`${r.area_id}:${r.enemy_id}`));
    const prologue=routeView(characterId,null).completed===5;
    let unlocked=prologue;
    const areas=expandedAreas.map(a=>{
      const won=e=>cleared.has(`${a.id}:${e.id}`);
      const completed=a.enemies.filter(won).length;
      const status=!unlocked?'locked':completed===5?'cleared':'available';
      // Within an area, enemies are a deliberate sequence: only the first undefeated
      // entry is available. The guardian is last and naturally follows all four standards.
      const nextIndex=a.enemies.findIndex(enemy=>!won(enemy));
      const enemies=a.enemies.map((enemy,index)=>({id:enemy.id,name:enemy.name,description:enemy.description,level:enemy.level,role:enemy.role,maxHealth:enemy.health,xpReward:enemy.xp,goldReward:enemy.gold,
        status:!unlocked?'locked':encounter?.status==='active'&&encounter.area_id===a.id&&encounter.enemy_id===enemy.id?'active':won(enemy)?'cleared':index===nextIndex?'available':'locked',artStatus:enemy.artStatus,placeholderArt:enemy.artStatus==='placeholder'}));
      unlocked=unlocked&&completed===5;
      return {id:a.id,mapMarker:a.mapMarker,name:a.name,status,completed,total:5,enemies};
    });
    return {enabled,prologueComplete:prologue,areas,beyond:frontierSnapshot(db,characterId,areas.every(a=>a.status==='cleared'),encounter),completed:areas.filter(a=>a.status==='cleared').length,total:5,tower:{discovered:prologue,eligible:areas.slice(0,3).every(a=>a.status==='cleared'),playable:false},mainCampaignContinues:true};
  };
}
