/* Adventurer rules kernel v0.1. Pure calculations; callers supply dice and state.
   Browser: window.AdventurerRules; Node: require('./adventurer-rules.js').
   Never treat exported character snapshots as mutable gameplay state. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.AdventurerRules=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const integer=(value,name,min=0)=>{if(!Number.isSafeInteger(value)||value<min)throw new RangeError(name+' must be an integer >= '+min);return value;};
 const modifier=score=>Math.floor((integer(score,'ability score',1)-10)/2);
 const proficiencyBonus=level=>2+Math.floor((integer(level,'level',1)-1)/4);
 const check=(roll,bonus,dc)=>{integer(roll,'d20 roll',1);if(roll>20)throw new RangeError('d20 roll must be <= 20');if(!Number.isFinite(bonus)||!Number.isFinite(dc))throw new TypeError('bonus and DC must be finite');return {total:roll+bonus,success:roll+bonus>=dc};};
 const attack=(roll,bonus,ac)=>{const result=check(roll,bonus,ac);return {...result,hit:roll===20||roll!==1&&result.success,critical:roll===20};};
 const savingThrow=(roll,bonus,dc)=>check(roll,bonus,dc);
 const skillCheck=(roll,abilityModifier,proficiency,training=0,dc=0)=>{integer(training,'training');if(training>2)throw new RangeError('training must be 0, 1 or 2');return check(roll,abilityModifier+proficiency*training,dc);};
 const applyDamage=(state,damage)=>{integer(damage,'damage');integer(state.hp,'hp');integer(state.maxHp,'maxHp');integer(state.temporaryHp,'temporaryHp');if(state.hp>state.maxHp)throw new RangeError('hp exceeds maximum');const absorbed=Math.min(state.temporaryHp,damage);return {...state,temporaryHp:state.temporaryHp-absorbed,hp:Math.max(0,state.hp-(damage-absorbed)),damageAbsorbed:absorbed};};
 const heal=(state,amount)=>{integer(amount,'healing');integer(state.hp,'hp');integer(state.maxHp,'maxHp');if(state.hp>state.maxHp)throw new RangeError('hp exceeds maximum');return {...state,hp:Math.min(state.maxHp,state.hp+amount)};};
 const spend=(resources,key,amount=1)=>{integer(amount,'amount',1);if(!Object.hasOwn(resources,key))return {ok:false,reason:'unknown-resource',resources};const current=integer(resources[key],'resource');if(current<amount)return {ok:false,reason:'insufficient-resource',resources};return {ok:true,resources:{...resources,[key]:current-amount}};};
 return Object.freeze({version:1,modifier,proficiencyBonus,check,attack,savingThrow,skillCheck,applyDamage,heal,spend});
});
