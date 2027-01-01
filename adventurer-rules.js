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
 const concentrationCheckDC=damage=>Math.min(30,Math.max(10,Math.floor(integer(damage,'damage')/2)));
 const startConcentration=(state,spellId)=>{
  if(typeof spellId!=='string'||!spellId)throw new TypeError('spell ID required');
  return {...state,concentration:{spellId}};
 };
 const endConcentration=state=>({...state,concentration:null});
 const concentrationSave=(state,damage,roll,constitutionSaveBonus)=>{
  integer(damage,'damage');
  if(!state.concentration||damage===0)return {state,required:false,success:true,dc:null};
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
  const immobile=['grappled','restrained','paralyzed','petrified','unconscious'].some(c=>set.has(c));
  return {incapacitated,canTakeActions:!incapacitated,speedZero:immobile,attackDisadvantage:['blinded','frightened','poisoned','restrained','prone'].some(c=>set.has(c)),attacksAgainstAdvantage:['blinded','paralyzed','petrified','restrained','stunned','unconscious'].some(c=>set.has(c)),attacksAgainstDisadvantage:set.has('invisible'),savingThrowStrengthDexterityAutoFail:['paralyzed','petrified','stunned','unconscious'].some(c=>set.has(c))};
 };
 const attackRollMode=(attackerConditions=[],defenderConditions=[],distanceFeet=null,context={})=>{
  const attacker=conditionEffects(attackerConditions),defender=conditionEffects(defenderConditions);
  const prone=defenderConditions.includes('prone');
  const advantage=defender.attacksAgainstAdvantage||(attackerConditions.includes('invisible')&&!context.defenderSeesInvisibleAttacker)||(prone&&distanceFeet!==null&&distanceFeet<=5)||context.advantage===true;
  const disadvantage=attackerConditions.some(c=>['blinded','poisoned','restrained','prone'].includes(c))||(attackerConditions.includes('frightened')&&context.fearSourceVisible!==false)||(attackerConditions.includes('grappled')&&context.targetIsGrappler===false)||(defender.attacksAgainstDisadvantage&&!context.attackerSeesInvisibleDefender)||(prone&&distanceFeet!==null&&distanceFeet>5)||context.disadvantage===true;
  return rollMode(advantage,disadvantage);
 };
 const movementCost=(feet,conditions=[])=>{
  integer(feet,'movement feet');
  const effects=conditionEffects(conditions);
  return effects.speedZero&&feet>0?{allowed:false,cost:null,reason:'speed-zero'}:{allowed:true,cost:feet*(conditions.includes('prone')?2:1),reason:null};
 };

 // Encounter commands are pure state transitions. Dice are supplied by the trusted
 // simulation adapter, not by a player/network command. No DOM, clock or random calls.
 const DAMAGE_TYPES=Object.freeze(['acid','bludgeoning','cold','fire','force','lightning','necrotic','piercing','poison','psychic','radiant','slashing','thunder']);
 const damageAfterDefenses=(parts,defender={})=>{
  if(!Array.isArray(parts))throw new TypeError('damage components required');
  const grouped=new Map();
  for(const part of parts){
   if(!DAMAGE_TYPES.includes(part.type))throw new RangeError('unknown damage type');
   grouped.set(part.type,(grouped.get(part.type)||0)+integer(part.amount,'damage'));
  }
  const matches=(list,type)=>Array.isArray(list)&&(list.includes(type)||list.includes('all'));
  return [...grouped].map(([type,raw])=>{
   let amount=raw;
   const immune=matches(defender.immunities,type),resistant=matches(defender.resistances,type)||(defender.conditions||[]).includes('petrified'),vulnerable=matches(defender.vulnerabilities,type);
   if(immune)amount=0;
   else {if(resistant)amount=Math.floor(amount/2);if(vulnerable)amount*=2;}
   return {type,raw,amount,immune,resistant,vulnerable};
  });
 };
 const rollDamage=(profile,rolls,critical=false)=>{
  if(!Array.isArray(profile)||!Array.isArray(rolls)||!profile.length)throw new TypeError('damage profile and dice required');
  let cursor=0;
  const parts=profile.map(part=>{
   const count=integer(part.count,'dice count')*(critical?2:1);
   const sides=integer(part.sides,'die sides',2);
   const bonus=part.bonus??0;
   if(!Number.isSafeInteger(bonus))throw new TypeError('damage bonus must be integer');
   let total=bonus;
   for(let i=0;i<count;i++){const die=integer(rolls[cursor++],'damage die',1);if(die>sides)throw new RangeError('damage die exceeds sides');total+=die;}
   return {type:part.type,amount:Math.max(0,total)};
  });
  if(cursor!==rolls.length)throw new RangeError('unexpected damage dice');
  return parts;
 };
 const sameCell=(a,b)=>a.x===b.x&&a.y===b.y;

 // Validate encounter inputs once, at the boundary between character/NPC data
 // and runtime state. The caller supplies fully resolved attack profiles.
 const createEncounter=({actors,grid})=>{
  if(!Array.isArray(actors)||!actors.length)throw new TypeError('encounter actors required');
  const width=integer(grid.width,'grid width',1),height=integer(grid.height,'grid height',1);
  const position=p=>{
   const x=integer(p.x,'grid x'),y=integer(p.y,'grid y');
   if(x>=width||y>=height)throw new RangeError('grid position out of bounds');
   return {x,y};
  };
  const blocked=(grid.blocked||[]).map(position),difficult=(grid.difficult||[]).map(position);
  const occupied=new Set(),key=p=>p.x+','+p.y;
  const order=initiativeOrder(actors.map(a=>({id:a.id,initiative:a.initiative,dexterityModifier:a.dexterityModifier}))).map(a=>a.id);
  const copy=actors.map(a=>{
   const p=position(a.position);
   if(occupied.has(key(p))||blocked.some(b=>sameCell(b,p)))throw new RangeError('occupied or blocked starting cell');
   occupied.add(key(p));
   const maxHp=integer(a.maxHp,'max HP',1),hp=integer(a.hp,'HP');
   if(hp>maxHp)throw new RangeError('HP exceeds maximum');
   const conditions=[...new Set(a.conditions||[])];
   conditionEffects(conditions);
   if(conditions.includes('exhaustion'))throw new RangeError('exhaustion levels not yet implemented');
   const defenses=field=>{
    const values=a[field]||[];
    if(!Array.isArray(values)||values.some(v=>v!=='all'&&!DAMAGE_TYPES.includes(v)))throw new RangeError('invalid damage defense');
    return [...new Set(values)];
   };
   const attackIds=new Set();
   const attacks=(a.attacks||[]).map(profile=>{
    if(typeof profile.id!=='string'||!profile.id||attackIds.has(profile.id))throw new RangeError('attack IDs must be unique nonempty strings');
    attackIds.add(profile.id);
    if(profile.kind!=='melee'||profile.reach!==5)throw new RangeError('unsupported attack profile');
    if(!Number.isSafeInteger(profile.bonus))throw new TypeError('attack bonus must be integer');
    if(!Array.isArray(profile.damage)||!profile.damage.length)throw new TypeError('damage profile required');
    const damage=profile.damage.map(d=>{
     if(!DAMAGE_TYPES.includes(d.type)||!Number.isSafeInteger(d.bonus??0))throw new RangeError('invalid damage component');
     return {type:d.type,count:integer(d.count,'dice count'),sides:integer(d.sides,'die sides',2),bonus:d.bonus??0};
    });
    return {id:profile.id,kind:profile.kind,reach:profile.reach,bonus:profile.bonus,damage};
   });
   if(a.concentration!=null&&(typeof a.concentration.spellId!=='string'||!a.concentration.spellId))throw new TypeError('invalid concentration');
   if(!Number.isSafeInteger(a.constitutionSaveBonus??0))throw new TypeError('Constitution save bonus must be integer');
   return {id:a.id,hp,maxHp,temporaryHp:integer(a.temporaryHp??0,'temporary HP'),ac:integer(a.ac,'AC'),speed:integer(a.speed,'speed'),position:p,conditions,attacks,attacksPerAction:integer(a.attacksPerAction??1,'attacks per action',1),resistances:defenses('resistances'),immunities:defenses('immunities'),vulnerabilities:defenses('vulnerabilities'),constitutionSaveBonus:a.constitutionSaveBonus??0,concentration:hp===0||conditionEffects(conditions).incapacitated||!a.concentration?null:{spellId:a.concentration.spellId}};
  });
  const first=copy.find(a=>a.id===order[0]);
  return {version:1,revision:0,round:1,index:0,order,actors:copy,grid:{width,height,blocked,difficult},turn:startTurn(conditionEffects(first.conditions).speedZero?0:first.speed)};
 };
 const encounterCommand=(state,command,dice={})=>{
  const reject=reason=>({ok:false,reason,state,events:[]});
  try{
   if(!state||!command||!Array.isArray(state.actors)||!Array.isArray(state.order)||!state.order.length)return reject('invalid-state');
   if(command.expectedRevision!==undefined&&command.expectedRevision!==(state.revision??0))return reject('stale-revision');
   const actor=state.actors.find(a=>a.id===command.actorId);
   if(!actor)return reject('unknown-actor');
   if(state.order[state.index]!==actor.id)return reject('not-active-actor');
   const turn=state.turn,conditions=actor.conditions||[],effects=conditionEffects(conditions);
   const update=(patches,nextTurn=turn,nextState=state)=>({...nextState,turn:nextTurn,actors:state.actors.map(a=>patches.has(a.id)?patches.get(a.id):a)});
   const accept=(next,event)=>{const revision=integer(state.revision??0,'revision')+1;return {ok:true,state:{...next,revision},events:[{revision,round:state.round,actorId:actor.id,...event}]};};
   if(command.type==='end-turn'){
    const next=advanceTurn(state),incoming=state.actors.find(a=>a.id===next.order[next.index]);
    if(!incoming)return reject('unknown-next-actor');
    return accept(update(new Map(),startTurn(conditionEffects(incoming.conditions||[]).speedZero?0:incoming.speed),next),{type:'turn-ended',nextActorId:incoming.id});
   }
   if(actor.hp<=0)return reject('actor-down');
   if(command.type==='move'){
    if(conditions.includes('frightened'))return reject('condition-context-required');
    const destination=command.destination;
    if(!destination||!Number.isSafeInteger(destination.x)||!Number.isSafeInteger(destination.y)||destination.x<0||destination.y<0||destination.x>=state.grid.width||destination.y>=state.grid.height)return reject('out-of-bounds');
    if(gridDistance(actor.position,destination)!==5)return reject('non-adjacent-move');
    if((state.grid.blocked||[]).some(p=>sameCell(p,destination)))return reject('blocked-cell');
    if(actor.position.x!==destination.x&&actor.position.y!==destination.y&& (state.grid.blocked||[]).some(p=>sameCell(p,{x:actor.position.x,y:destination.y})||sameCell(p,{x:destination.x,y:actor.position.y})))return reject('blocked-corner');
    if(state.actors.some(a=>a.id!==actor.id&&sameCell(a.position,destination)))return reject('occupied-cell');
    const movement=movementCost(5,conditions);
    if(!movement.allowed)return reject(movement.reason);
    const cost=movement.cost+((state.grid.difficult||[]).some(p=>sameCell(p,destination))?5:0);
    const spent=spendTurn(turn,'movement',cost);
    if(!spent.ok)return reject(spent.reason);
    return accept(update(new Map([[actor.id,{...actor,position:{x:destination.x,y:destination.y}}]]),spent.turn),{type:'moved',from:{...actor.position},to:{...destination},cost});
   }
   if(command.type==='stand'){
    if(!conditions.includes('prone'))return reject('not-prone');
    if(effects.speedZero||actor.speed===0)return reject('speed-zero');
    const cost=Math.floor(integer(actor.speed,'speed')/2),spent=spendTurn(turn,'movement',cost);
    if(!spent.ok)return reject(spent.reason);
    return accept(update(new Map([[actor.id,{...actor,conditions:setCondition(conditions,'prone',false)}]]),spent.turn),{type:'stood',cost});
   }
   if(!effects.canTakeActions)return reject('incapacitated');
   if(command.type==='dash'){
    const spent=spendTurn(turn,'action');
    if(!spent.ok)return reject(spent.reason);
    const extra=effects.speedZero?0:integer(actor.speed,'speed');
    return accept(update(new Map(),{...spent.turn,movementRemaining:spent.turn.movementRemaining+extra}),{type:'dashed',extraMovement:extra});
   }
   if(command.type!=='attack')return reject('unknown-command');
   const target=state.actors.find(a=>a.id===command.targetId);
   if(!target||target.id===actor.id)return reject('invalid-target');
   if(target.hp<=0)return reject('target-down');
   const profile=(actor.attacks||[]).find(a=>a.id===command.attackId);
   if(!profile)return reject('unknown-attack');
   // Only adjacency-based melee attacks are executable in this slice.
   // Ranged attacks require line of sight, cover and range-band rules first.
   const distance=gridDistance(actor.position,target.position);
   if(profile.kind!=='melee'||profile.reach!==5)return reject('unsupported-attack-profile');
   if(distance!==5)return reject('out-of-reach');
   // Source-dependent conditions cannot be safely guessed from a list of tags.
   if(conditions.some(c=>['frightened','grappled','charmed'].includes(c)))return reject('condition-context-required');
   let nextTurn;
   if((turn.attacksRemaining||0)>0)nextTurn={...turn,attacksRemaining:turn.attacksRemaining-1};
   else {
    const spent=spendTurn(turn,'action');
    if(!spent.ok)return reject(spent.reason);
    nextTurn={...spent.turn,attacksRemaining:integer(actor.attacksPerAction??1,'attacks per action',1)-1};
   }
   const mode=attackRollMode(conditions,target.conditions||[],distance);
   const roll=chooseD20(dice.d20,mode==='normal'?dice.d20:dice.secondD20,mode);
   const result=attack(roll,profile.bonus,target.ac);
   let damage=[],after=target,concentration=null;
   const critical=result.hit&&(result.critical||(target.conditions||[]).some(c=>c==='paralyzed'||c==='unconscious'));
   if(result.hit){
    damage=damageAfterDefenses(rollDamage(profile.damage,dice.damage,critical),target);
    const amount=damage.reduce((sum,p)=>sum+p.amount,0);
    after=applyDamage(target,amount);
    if(after.hp===0||conditionEffects(after.conditions||[]).incapacitated){if(after.concentration){after=endConcentration(after);concentration={ended:true,reason:'incapacitated-or-down'};}}
    else if(after.concentration&&amount>0){
     const save=concentrationSave(after,amount,dice.concentrationD20,after.constitutionSaveBonus??0);
     after=save.state;concentration={ended:!save.success,dc:save.dc,success:save.success};
    }
   }
   return accept(update(new Map([[target.id,after]]),nextTurn),{type:'attack-resolved',targetId:target.id,attackId:profile.id,mode,roll,total:result.total,hit:result.hit,critical,damage,hpBefore:target.hp,hpAfter:after.hp,temporaryHpBefore:target.temporaryHp,temporaryHpAfter:after.temporaryHp,concentration});
  }catch(error){if(error instanceof TypeError||error instanceof RangeError)return reject('invalid-input');throw error;}
 };
 return Object.freeze({version:1,modifier,proficiencyBonus,check,attack,savingThrow,skillCheck,applyDamage,heal,spend,initiativeOrder,startTurn,spendTurn,gridDistance,advanceTurn,CONDITIONS,setCondition,concentrationCheckDC,startConcentration,endConcentration,concentrationSave,spendSpellSlot,restoreSpellSlots,restoreHitPoints,rollMode,chooseD20,conditionEffects,attackRollMode,movementCost,DAMAGE_TYPES,damageAfterDefenses,rollDamage,createEncounter,encounterCommand});
});
