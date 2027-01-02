/* Campaign inventory and loot transactions. Pure, immutable, dependency-free.
   Node: require('./adventurer-loot.js'); browser: window.AdventurerLoot. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.AdventurerLoot=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const amount=(v,label,min=0)=>{if(!Number.isSafeInteger(v)||v<min)throw new RangeError(label+' must be a safe integer >= '+min);return v;};
 const key=v=>{if(typeof v!=='string'||!v.trim()||v.length>120||! /^[a-zA-Z0-9][a-zA-Z0-9 _'-]*$/.test(v))throw new TypeError('invalid item identifier');return v.trim().toLowerCase();};
 const normalize=items=>{
  if(!Array.isArray(items))throw new TypeError('items must be an array');
  const out=Object.create(null);
  for(const entry of items){
   if(!entry||typeof entry!=='object')throw new TypeError('invalid item entry');
   const id=key(entry.id),qty=amount(entry.quantity,'quantity',1);
   out[id]=amount((out[id]||0)+qty,'total quantity',1);
  }
  return Object.entries(out).sort(([a],[b])=>a.localeCompare(b)).map(([id,quantity])=>({id,quantity}));
 };
 const inventory=(state)=>{
  if(!state||typeof state!=='object')throw new TypeError('inventory state required');
  return {gold:amount(state.gold,'gold'),items:normalize(state.items)};
 };
 const addItem=(state,id,quantity=1)=>{
  amount(quantity,'quantity',1);const s=inventory(state);
  return {...s,items:normalize([...s.items,{id:key(id),quantity}])};
 };
 const removeItem=(state,id,quantity=1)=>{
  amount(quantity,'quantity',1);const s=inventory(state),k=key(id),found=s.items.find(e=>e.id===k);
  if(!found||found.quantity<quantity)return {ok:false,reason:'insufficient-items',state:s};
  return {ok:true,state:{...s,items:s.items.flatMap(e=>e.id!==k?[e]:e.quantity===quantity?[]:[{id:k,quantity:e.quantity-quantity}])}};
 };
 const creditGold=(state,gold)=>{amount(gold,'gold');const s=inventory(state);return {...s,gold:amount(s.gold+gold,'total gold')};};
 const purchase=(state,id,quantity,unitPrice)=>{
  amount(quantity,'quantity',1);amount(unitPrice,'unit price');const s=inventory(state);
  const cost=amount(quantity*unitPrice,'total price');
  if(s.gold<cost)return {ok:false,reason:'insufficient-gold',state:s};
  return {ok:true,state:addItem({...s,gold:s.gold-cost},id,quantity),cost};
 };
 const sell=(state,id,quantity,unitPrice)=>{
  amount(unitPrice,'unit price');amount(quantity,'quantity',1);
  const proceeds=amount(quantity*unitPrice,'proceeds');
  const result=removeItem(state,id,quantity);
  if(!result.ok)return result;
  return {ok:true,state:creditGold(result.state,proceeds),proceeds};
 };
 // Consume a potion atomically: no item is spent if the target cannot benefit.
 const drinkHealingPotion=(state,actor,rolls)=>{
  if(!actor||!Number.isSafeInteger(actor.hp)||!Number.isSafeInteger(actor.maxHp)||actor.maxHp<1||actor.hp<0||actor.hp>actor.maxHp)throw new RangeError('invalid actor HP');
  if(actor.dead||actor.hp===actor.maxHp)return {ok:false,reason:actor.dead?'target-dead':'full-hit-points',state,actor};
  if(!Array.isArray(rolls)||rolls.length!==2||rolls.some(n=>!Number.isSafeInteger(n)||n<1||n>4))throw new RangeError('healing potion requires two d4 rolls');
  const spent=removeItem(state,'potion of healing',1);
  if(!spent.ok)return {...spent,actor};
  const healing=rolls[0]+rolls[1]+2;
  return {ok:true,state:spent.state,actor:{...actor,hp:Math.min(actor.maxHp,actor.hp+healing)},healing};
 };
 const claimReward=(state,reward)=>{
  if(!state||!Array.isArray(state.claimedRewardIds))throw new TypeError('claimedRewardIds array required');
  if(!reward||typeof reward.id!=='string'||!reward.id.trim())throw new TypeError('reward ID required');
  if(state.claimedRewardIds.includes(reward.id))return {ok:false,reason:'already-claimed',state};
  const gold=amount(reward.gold??0,'reward gold'),items=normalize(reward.items??[]);
  let next=creditGold(state,gold);
  for(const item of items)next=addItem(next,item.id,item.quantity);
  return {ok:true,state:{...state,...next,claimedRewardIds:[...state.claimedRewardIds,reward.id]}};
 };
 return Object.freeze({normalize,inventory,addItem,removeItem,creditGold,purchase,sell,claimReward,drinkHealingPotion});
});
