const assert=require('node:assert/strict');
const test=require('node:test');
const loot=require('../adventurer-loot.js');
test('normalizes item stacks without mutating input',()=>{
 const source=[{id:'Dagger',quantity:2},{id:'dagger',quantity:3}];
 assert.deepEqual(loot.normalize(source),[{id:'dagger',quantity:5}]);
 assert.equal(source[0].quantity,2);
});
test('purchase debits gold and rejects unaffordable transactions',()=>{
 const original={gold:10,items:[]};
 const bought=loot.purchase(original,'rope',2,4);
 assert.equal(bought.ok,true);
 assert.deepEqual(bought.state,{gold:2,items:[{id:'rope',quantity:2}]});
 assert.equal(original.gold,10);
 assert.equal(loot.purchase(original,'rope',3,4).reason,'insufficient-gold');
});
test('selling only succeeds when items exist',()=>{
 const s={gold:0,items:[{id:'rope',quantity:2}]};
 assert.equal(loot.sell(s,'rope',3,1).reason,'insufficient-items');
 assert.deepEqual(loot.sell(s,'rope',2,3).state,{gold:6,items:[]});
});
test('claiming reward is idempotent and preserves other state',()=>{
 const original={gold:1,items:[],claimedRewardIds:[],xp:2700};
 const reward={id:'encounter-1',gold:12,items:[{id:'Potion of Healing',quantity:1}]};
 const once=loot.claimReward(original,reward);
 assert.equal(once.ok,true);
 assert.equal(once.state.xp,2700);
 assert.equal(once.state.gold,13);
 assert.equal(once.state.items[0].id,'potion of healing');
 assert.equal(loot.claimReward(once.state,reward).reason,'already-claimed');
 assert.equal(original.claimedRewardIds.length,0);
});
test('rejects negative and unsafe quantities and arithmetic overflow',()=>{
 assert.throws(()=>loot.purchase({gold:100,items:[]},'rope',-1,2),RangeError);
 assert.throws(()=>loot.purchase({gold:100,items:[]},'rope',Number.MAX_SAFE_INTEGER,2),RangeError);
 assert.throws(()=>loot.creditGold({gold:Number.MAX_SAFE_INTEGER,items:[]},1),RangeError);
 assert.throws(()=>loot.normalize([{id:'rope',quantity:0}]),RangeError);
});

test('healing potion restores 2d4+2 without exceeding max HP',()=>{
 const state={gold:0,items:[{id:'potion of healing',quantity:2}]};
 const actor={hp:7,maxHp:20,dead:false};
 const result=loot.drinkHealingPotion(state,actor,[3,4]);
 assert.equal(result.ok,true);
 assert.equal(result.healing,9);
 assert.equal(result.actor.hp,16);
 assert.equal(result.state.items[0].quantity,1);
 assert.equal(actor.hp,7);
});
test('healing potion cannot be wasted on full-health or dead targets',()=>{
 const state={gold:0,items:[{id:'potion of healing',quantity:1}]};
 assert.equal(loot.drinkHealingPotion(state,{hp:20,maxHp:20},[1,1]).reason,'full-hit-points');
 assert.equal(loot.drinkHealingPotion(state,{hp:0,maxHp:20,dead:true},[1,1]).reason,'target-dead');
 assert.equal(state.items[0].quantity,1);
});
test('healing potion validates dice and availability before spending',()=>{
 const actor={hp:1,maxHp:20};
 assert.throws(()=>loot.drinkHealingPotion({gold:0,items:[]},actor,[5,1]),RangeError);
 assert.equal(loot.drinkHealingPotion({gold:0,items:[]},actor,[1,1]).reason,'insufficient-items');
});
