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
 const initiativeOrder=entries=>{
  if(!Array.isArray(entries))throw new TypeError('initiative entries must be an array');
  const ids=new Set();
  return entries.map((entry,index)=>{
   if(typeof entry.id!=='string'||!entry.id||ids.has(entry.id))throw new RangeError('initiative IDs must be unique nonempty strings');
   ids.add(entry.id);
   if(!Number.isFinite(entry.initiative)||!Number.isFinite(entry.dexterityModifier))throw new TypeError('initiative and dexterity modifier must be finite');
   return {...entry,orderIndex:index};
  }).sort((a,b)=>b.initiative-a.initiative||b.dexterityModifier-a.dexterityModifier||a.orderIndex-b.orderIndex);
 };
 const startTurn=(speed=30)=>({actionAvailable:true,bonusActionAvailable:true,reactionAvailable:true,movementRemaining:integer(speed,'speed'),movementSpent:0});
 const spendTurn=(turn,kind,cost=1)=>{
  const fields={action:'actionAvailable',bonusAction:'bonusActionAvailable',reaction:'reactionAvailable'};
  if(Object.hasOwn(fields,kind)){
   if(cost!==1)throw new RangeError('action costs must equal 1');
   const field=fields[kind];
   return turn[field]?{ok:true,turn:{...turn,[field]:false}}:{ok:false,reason:'already-spent',turn};
  }
  if(kind==='movement'){
   integer(cost,'movement cost');
   if(cost>turn.movementRemaining)return {ok:false,reason:'insufficient-movement',turn};
   return {ok:true,turn:{...turn,movementRemaining:turn.movementRemaining-cost,movementSpent:turn.movementSpent+cost}};
  }
  return {ok:false,reason:'unknown-turn-resource',turn};
 };
 const gridDistance=(a,b,diagonal='five-feet')=>{
  for(const p of [a,b]){integer(p.x,'grid x');integer(p.y,'grid y');}
  const dx=Math.abs(a.x-b.x),dy=Math.abs(a.y-b.y);
  if(diagonal==='five-feet')return 5*Math.max(dx,dy);
  if(diagonal==='no-diagonal')return 5*(dx+dy);
  throw new RangeError('unsupported grid distance rule');
 };
 const advanceTurn=(state)=>{
  if(!Array.isArray(state.order)||state.order.length===0)throw new RangeError('initiative order required');
  const index=integer(state.index,'turn index');
  if(index>=state.order.length)throw new RangeError('turn index out of bounds');
  const next=(index+1)%state.order.length;
  return {...state,index:next,round:integer(state.round,'round',1)+(next===0?1:0)};
 };
 const CONDITIONS=Object.freeze(['blinded','charmed','deafened','exhaustion','frightened','grappled','incapacitated','invisible','paralyzed','petrified','poisoned','prone','restrained','stunned','unconscious']);
 const setCondition=(conditions,name,active=true)=>{
  if(!CONDITIONS.includes(name))throw new RangeError('unknown condition');
  if(name==='exhaustion')throw new RangeError('use exhaustion level tracking separately');
  if(!Array.isArray(conditions)||conditions.some(c=>!CONDITIONS.includes(c)||c==='exhaustion'))throw new TypeError('invalid conditions');
  return [...new Set(active?[...conditions,name]:conditions.filter(c=>c!==name))];
 };
 const concentrationCheckDC=damage=>Math.max(10,Math.floor(integer(damage,'damage')/2));
 const startConcentration=(state,spellId)=>{
  if(typeof spellId!=='string'||!spellId)throw new TypeError('spell ID required');
  return {...state,concentration:{spellId}};
 };
 const endConcentration=state=>({...state,concentration:null});
 const concentrationSave=(state,damage,roll,constitutionSaveBonus)=>{
  if(!state.concentration)return {state,required:false,success:true,dc:null};
  const dc=concentrationCheckDC(damage),result=savingThrow(roll,constitutionSaveBonus,dc);
  return {state:result.success?state:endConcentration(state),required:true,success:result.success,dc};
 };
 const spendSpellSlot=(slots,level)=>{
  integer(level,'spell level',1);
  if(level>9)throw new RangeError('spell level must be 1 through 9');
  if(!Array.isArray(slots)||slots.length<level)throw new TypeError('spell slot array must include level');
  const current=integer(slots[level-1],'remaining spell slots');
  if(current===0)return {ok:false,reason:'insufficient-spell-slots',slots};
  const next=slots.slice();next[level-1]=current-1;
  return {ok:true,slots:next};
 };
 const restoreSpellSlots=(remaining,maximum)=>{
  if(!Array.isArray(remaining)||!Array.isArray(maximum)||remaining.length!==maximum.length)throw new TypeError('slot arrays must have matching lengths');
  return maximum.map((max,i)=>{integer(max,'maximum spell slots');integer(remaining[i],'remaining spell slots');if(remaining[i]>max)throw new RangeError('remaining slots exceed maximum');return max;});
 };
 const restoreHitPoints=(state)=>heal(state,state.maxHp);
 const rollMode=(advantage=false,disadvantage=false)=>advantage===disadvantage?'normal':advantage?'advantage':'disadvantage';
 const chooseD20=(first,second,mode='normal')=>{
  for(const [i,v] of [first,second].entries()){integer(v,'d20 roll '+i,1);if(v>20)throw new RangeError('d20 must be <= 20');}
  if(mode==='advantage')return Math.max(first,second);
  if(mode==='disadvantage')return Math.min(first,second);
  if(mode==='normal')return first;
  throw new RangeError('invalid roll mode');
 };
 const conditionEffects=conditions=>{
  if(!Array.isArray(conditions))throw new TypeError('conditions must be an array');
  const set=new Set(conditions);
  if([...set].some(c=>!CONDITIONS.includes(c)))throw new RangeError('unknown condition');
  const incapacitated=['incapacitated','paralyzed','petrified','stunned','unconscious'].some(c=>set.has(c));
  const immobile=['grappled','restrained','paralyzed','petrified','stunned','unconscious'].some(c=>set.has(c));
  return {incapacitated,canTakeActions:!incapacitated,speedZero:immobile,attackDisadvantage:['blinded','frightened','poisoned','restrained','prone'].some(c=>set.has(c)),attacksAgainstAdvantage:['blinded','paralyzed','petrified','restrained','stunned','unconscious'].some(c=>set.has(c)),attacksAgainstDisadvantage:set.has('invisible'),savingThrowStrengthDexterityAutoFail:['paralyzed','stunned','unconscious'].some(c=>set.has(c))};
 };
 const attackRollMode=(attackerConditions=[],defenderConditions=[],distanceFeet=null)=>{
  const attacker=conditionEffects(attackerConditions),defender=conditionEffects(defenderConditions);
  const prone=defenderConditions.includes('prone');
  const advantage=defender.attacksAgainstAdvantage||(prone&&distanceFeet!==null&&distanceFeet<=5);
  const disadvantage=attacker.attackDisadvantage||defender.attacksAgainstDisadvantage||(prone&&distanceFeet!==null&&distanceFeet>5);
  return rollMode(advantage,disadvantage);
 };
 const movementCost=(feet,conditions=[])=>{
  integer(feet,'movement feet');
  const effects=conditionEffects(conditions);
  return effects.speedZero&&feet>0?{allowed:false,cost:null,reason:'speed-zero'}:{allowed:true,cost:feet,reason:null};
 };
 return Object.freeze({version:1,modifier,proficiencyBonus,check,attack,savingThrow,skillCheck,applyDamage,heal,spend,initiativeOrder,startTurn,spendTurn,gridDistance,advanceTurn,CONDITIONS,setCondition,concentrationCheckDC,startConcentration,endConcentration,concentrationSave,spendSpellSlot,restoreSpellSlots,restoreHitPoints,rollMode,chooseD20,conditionEffects,attackRollMode,movementCost});
});
