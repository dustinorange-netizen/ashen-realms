import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {towerFloors,towerFloorRewards} from '../src/tower.mjs';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
test('Tower balance leaves all first 30 encounters, upper encounter metadata and equipment rewards identical to map.57',()=>{
 assert.equal(hash(towerFloors.slice(0,30)),'24d6379d07a03a4f86c44d8a48756a70a0094b425b18bab10fb476385d13320b');
 assert.equal(hash(towerFloors.slice(30).map(({health,attack,defense,...rest})=>rest)),'367670f6f71b15e1aa40a6dfb76f525189f04187f7eb8c8f2a27653888e6026e');
 assert.equal(hash(towerFloorRewards),'79b5548cdb571bd82113a63b8836cca4f70778abb6a96ca57e59c0e58c48d9fe');
});
test('Every upper Tower floor increases health, attack and defense; summit is an endgame challenge',()=>{
 assert.equal(towerFloors.length,50);
 for(let i=30;i<50;i++)for(const stat of ['health','attack','defense'])assert.ok(towerFloors[i][stat]>towerFloors[i-1][stat],`${i+1} ${stat}`);
 assert.deepEqual(['health','attack','defense'].map(k=>towerFloors[49][k]),[19200,360,160]);
});
