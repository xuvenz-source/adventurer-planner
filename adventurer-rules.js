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
 // Temporary HP never stacks or heals; retain the larger existing pool.
 const grantTemporaryHitPoints=(state,amount)=>{
  integer(amount,'temporary hit points');
  integer(state.temporaryHp,'existing temporary hit points');
  return {...state,temporaryHp:Math.max(state.temporaryHp,amount)};
 };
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
   const immune=matches(defender.immunities,type),resistant=matches(defender.resistances,type)||(!!defender.rage&&!defender.dead&&defender.hp!==0&&!conditionEffects(defender.conditions||[]).incapacitated&&['bludgeoning','piercing','slashing'].includes(type))||(defender.conditions||[]).includes('petrified'),vulnerable=matches(defender.vulnerabilities,type);
   if(immune)amount=0;
   else {if(resistant)amount=Math.floor(amount/2);if(vulnerable)amount*=2;}
   return {type,raw,amount,immune,resistant,vulnerable};
  });
 };
 const rollDamage=(profile,rolls,critical=false,minimumDie=1)=>{
  if(!Array.isArray(profile)||!Array.isArray(rolls)||!profile.length)throw new TypeError('damage profile and dice required');
  let cursor=0;
  const parts=profile.map(part=>{
   const count=integer(part.count,'dice count')*(critical?2:1);
   const sides=integer(part.sides,'die sides',2);
   const bonus=part.bonus??0;
   if(!Number.isSafeInteger(bonus))throw new TypeError('damage bonus must be integer');
   let total=bonus;
   for(let i=0;i<count;i++){const die=integer(rolls[cursor++],'damage die',1);if(die>sides)throw new RangeError('damage die exceeds sides');total+=Math.min(sides,Math.max(minimumDie,die));}
   return {type:part.type,amount:Math.max(0,total)};
  });
  if(cursor!==rolls.length)throw new RangeError('unexpected damage dice');
  return parts;
 };
 // Campaign configuration is part of encounter state, never an attack-command flag.
 const normalizeEncounterRules=(rules={})=>{
  const requested=rules.criticalMode??'standard',criticalScope=rules.criticalScope??'all';
  // Migrate previously exported prototype modes to the single-die rule.
  const criticalMode=['exploding-double','exploding-single'].includes(requested)?'exploding':requested;
  if(!['standard','exploding'].includes(criticalMode)||!['all','player','party'].includes(criticalScope))throw new RangeError('invalid critical-hit rules');
  return {criticalMode,criticalScope};
 };
 const criticalModeFor=(state,actor)=>{
  const rules=normalizeEncounterRules(state.rules??{});
  return rules.criticalScope==='all'||rules.criticalScope==='party'&&actor.team==='party'||rules.criticalScope==='player'&&actor.id==='adventurer'?rules.criticalMode:'standard';
 };
 // Each typed damage component collapses to one die with the same maximum.
 // Fixed-only components retain their bonus without creating a die.
 const normalizeExplodingProfile=profile=>profile.map(p=>{
  const count=integer(p.count,'dice count'),sides=integer(p.sides,'die sides',2);
  return {...p,count:count?1:0,sides:count?integer(count*sides,'normalized die sides',2):sides};
 });
 // Every natural maximum is followed by another die of the same size, including
 // repeated maxima. The flat bonus is added once; extra dice retain damage type.
 // A generous input bound rejects malformed/unbounded packets, not valid chains.
 const rollExplodingDamage=(profile,rolls,explosions=[],minimumDie=1)=>{
  if(!Array.isArray(profile)||!profile.length||!Array.isArray(rolls)||!Array.isArray(explosions)||explosions.length>1000)throw new TypeError('invalid exploding dice packet');
  let baseIndex=0,extraIndex=0;
  const parts=normalizeExplodingProfile(profile).map(part=>{
   const count=part.count,sides=part.sides,bonus=part.bonus??0;
   if(!Number.isSafeInteger(bonus))throw new TypeError('damage bonus must be integer');
   let total=bonus;
   const checked=value=>{const n=integer(value,' damage die',1);if(n>sides)throw new RangeError('damage die exceeds sides');return n;};
   for(let i=0;i<count;i++){
    let value=checked(rolls[baseIndex++]);total+=Math.min(sides,Math.max(minimumDie,value));
    while(value===sides){value=checked(explosions[extraIndex++]);total+=Math.min(sides,Math.max(minimumDie,value));}
   }
   return {type:part.type,amount:Math.max(0,total)};
  });
  if(baseIndex!==rolls.length||extraIndex!==explosions.length)throw new RangeError('unexpected exploding damage dice');
  return {parts,explosionCount:extraIndex};
 };
 const sameCell=(a,b)=>a.x===b.x&&a.y===b.y;


 // Prototype grid abstraction: center-to-center supercover, with conservative
 // corner blocking. Map authors assign cover cells explicitly; bodies grant half cover.
 const traceCells=(a,b)=>{
  for(const p of [a,b]){integer(p.x,'grid x');integer(p.y,'grid y');}
  const dx=b.x-a.x,dy=b.y-a.y,nx=Math.abs(dx),ny=Math.abs(dy);
  const sx=Math.sign(dx),sy=Math.sign(dy),cells=[];
  let x=a.x,y=a.y,ix=0,iy=0;
  while(ix<nx||iy<ny){
   const lhs=(1+2*ix)*ny,rhs=(1+2*iy)*nx;
   if(lhs===rhs){cells.push({x:x+sx,y},{x,y:y+sy});x+=sx;y+=sy;ix++;iy++;}
   else if(lhs<rhs){x+=sx;ix++;}
   else {y+=sy;iy++;}
   cells.push({x,y});
  }
  return cells.filter(p=>!sameCell(p,a)&&!sameCell(p,b));
 };
 const targetCover=(grid,actors,attacker,target)=>{
  const cells=traceCells(attacker.position,target.position);
  if(cells.some(p=>(grid.blocked||[]).some(q=>sameCell(p,q))))return {kind:'total',acBonus:null};
  let bonus=0;
  for(const p of cells){
   for(const q of grid.cover||[])if(sameCell(p,q))bonus=Math.max(bonus,q.kind==='three-quarters'?5:2);
   if(actors.some(a=>a.id!==attacker.id&&a.id!==target.id&&!a.dead&&sameCell(a.position,p)))bonus=Math.max(bonus,2);
  }
  return {kind:bonus===5?'three-quarters':bonus===2?'half':'none',acBonus:bonus};
 };
 const attackRange=(profile,distance)=>{
  if(profile.kind==='melee')return distance<=profile.reach&&distance>0?'normal':'out';
  if(profile.kind==='ranged')return distance<=profile.normalRange&&distance>0?'normal':distance<=profile.longRange&&distance>0?'long':'out';
  throw new RangeError('unsupported attack profile');
 };
 const needsDeathSave=a=>a.hp===0&&a.deathSaveEnabled===true&&!a.dead&&!a.stable;
 const markDead=a=>({...a,dead:true,stable:false,dodging:false,concentration:null});
 const recoverCombatant=(a,amount)=>{
  if(a.dead)throw new RangeError('dead combatant cannot be healed');
  const next=heal(a,amount);
  if(next.hp===0||a.hp>0)return next;
  return {...next,stable:false,deathSuccesses:0,deathFailures:0,unconsciousFromZero:false,conditions:a.unconsciousFromZero?setCondition(a.conditions||[],'unconscious',false):a.conditions||[]};
 };
 const combatDamage=(a,amount,critical=false)=>{
  if(a.dead)throw new RangeError('dead combatant cannot take combat damage');
  const next=applyDamage(a,amount);
  if(amount===0||next.hp>0||next.damageAbsorbed===amount)return next;
  const remainder=Math.max(0,amount-next.damageAbsorbed-a.hp);
  if(a.deathSaveEnabled!==true||remainder>=a.maxHp||(a.hp===0&&amount>=a.maxHp))return markDead(next);
  const conditions=a.conditions||[];
  const down={...next,stable:false,dodging:false,concentration:null,unconsciousFromZero:a.unconsciousFromZero===true||!conditions.includes('unconscious'),conditions:setCondition(setCondition(conditions,'unconscious'),'prone')};
  if(a.hp>0)return {...down,deathSuccesses:0,deathFailures:0};
  const failures=Math.min(3,(a.deathFailures||0)+(critical?2:1));
  return failures===3?markDead({...down,deathFailures:failures}):{...down,deathFailures:failures};
 };
 const stabilizeCombatant=a=>{
  if(!needsDeathSave(a))throw new RangeError('combatant does not need stabilization');
  return {...a,stable:true,deathSuccesses:0,deathFailures:0};
 };
 const deathSave=(a,roll)=>{
  if(!needsDeathSave(a))throw new RangeError('death save not required');
  check(roll,0,10);
  if(roll===20)return recoverCombatant(a,1);
  if(roll>=10){
   const successes=(a.deathSuccesses||0)+1;
   return successes>=3?stabilizeCombatant(a):{...a,deathSuccesses:successes};
  }
  const failures=Math.min(3,(a.deathFailures||0)+(roll===1?2:1));
  return failures===3?markDead({...a,deathFailures:failures}):{...a,deathFailures:failures};
 };
 const isDodging=(a,state=null)=>a.dodging===true&&a.hp>0&&!a.dead&&(state?effectiveSpeed(state,a):a.speed)>0&&!conditionEffects(a.conditions||[]).incapacitated&&!conditionEffects(a.conditions||[]).speedZero;
 const combatSavingThrow=(a,ability,bonus,dc,dice,context={})=>{
  if(!['str','dex','con','int','wis','cha'].includes(ability))throw new RangeError('invalid save ability');
  const conditions=a.conditions||[],effects=conditionEffects(conditions);
  if((ability==='str'||ability==='dex')&&effects.savingThrowStrengthDexterityAutoFail)return {success:false,automatic:true,mode:null,roll:null,total:null};
  const mode=rollMode(context.advantage===true||(ability==='str'&&!!a.rage)||(ability==='dex'&&isDodging(a,context.state)),context.disadvantage===true||(ability==='dex'&&conditions.includes('restrained')));
  const roll=chooseD20(dice.d20,mode==='normal'?dice.d20:dice.secondD20,mode);
  return {...savingThrow(roll,bonus+(context.state?effectModifier(context.state,a,'saveBonus'):0),dc),automatic:false,mode,roll};
 };
 const combatTurn=(a,state=null)=>({...startTurn(a.hp===0||conditionEffects(a.conditions||[]).speedZero?0:state?effectiveSpeed(state,a):a.speed),deathSaveRequired:needsDeathSave(a)});


 // The adapter supplies executable profiles, not prose. Unsupported spells must
 // not be exposed as executable until their targeting and effect rules exist.
 const ABILITIES=['str','dex','con','int','wis','cha'];

 // 2D grid, cell-centre inclusion; directional templates use eight facings
 // (cube uses four cardinal facings). Map walls conservatively clip propagation.
 const normalizeArea=a=>{
  if(!['sphere','cylinder','emanation','cone','line','cube'].includes(a.shape)||!['caster','point'].includes(a.origin))throw new RangeError('invalid area');
  if(a.shape==='emanation'&&a.origin!=='caster')throw new RangeError('emanation requires caster origin');
  const size=integer(a.size,'area size',5),width=a.shape==='line'?integer(a.width??5,'line width',5):null;
  if(a.includeOrigin!==undefined&&typeof a.includeOrigin!=='boolean')throw new TypeError('invalid origin inclusion');
  return {shape:a.shape,origin:a.origin,size,width,includeOrigin:a.includeOrigin??['sphere','cylinder','emanation'].includes(a.shape)};
 };
 const areaContains=(area,origin,point,direction)=>{
  const x=5*(point.x-origin.x),y=5*(point.y-origin.y);
  if(x===0&&y===0)return area.includeOrigin;
  if(['sphere','cylinder','emanation'].includes(area.shape))return x*x+y*y<=area.size*area.size;
  const dx=direction?.x,dy=direction?.y;
  if(![-1,0,1].includes(dx)||![-1,0,1].includes(dy)||dx===0&&dy===0||area.shape==='cube'&&dx!==0&&dy!==0)throw new RangeError('invalid area direction');
  const length=Math.hypot(dx,dy),forward=(x*dx+y*dy)/length,side=Math.abs(x*dy-y*dx)/length;
  if(forward<=0||forward>area.size)return false;
  if(area.shape==='cube'){const signed=(x*dy-y*dx)/length;return signed>=-area.size/2&&signed<area.size/2;}
  return side<=(area.shape==='cone'?forward/2:area.width/2);
 };
 const matchesSpellTarget=(actor,target,spell)=>{
  const allied=(actor.team??actor.id)===(target.team??target.id);
  return spell.target==='self'?actor.id===target.id:spell.target==='ally'?allied:spell.target==='enemy'?!allied:true;
 };
 const selectAreaTargets=(state,actor,spell,command)=>{
  const area=spell.area,origin=area.origin==='caster'?actor.position:command.origin;
  if(!origin||!Number.isSafeInteger(origin.x)||!Number.isSafeInteger(origin.y)||origin.x<0||origin.y<0||origin.x>=state.grid.width||origin.y>=state.grid.height)return {ok:false,reason:'invalid-area-origin'};
  if(area.origin==='caster'&&command.origin&&!sameCell(command.origin,actor.position))return {ok:false,reason:'invalid-area-origin'};
  if(gridDistance(actor.position,origin)>spell.range)return {ok:false,reason:'out-of-range'};
  if((state.grid.blocked||[]).some(p=>sameCell(p,origin))||targetCover(state.grid,state.actors,actor,{id:null,position:origin}).kind==='total')return {ok:false,reason:'blocked-area-origin'};
  if(['cone','line','cube'].includes(area.shape))areaContains(area,origin,{x:origin.x+1,y:origin.y},command.direction);
  const pivot={id:null,position:{...origin}};
  const targets=state.order.map(id=>state.actors.find(a=>a.id===id)).filter(a=>a&&!a.dead&&(a.hp>0||a.deathSaveEnabled===true)&&matchesSpellTarget(actor,a,spell)&&areaContains(area,origin,a.position,command.direction)&&targetCover(state.grid,state.actors,pivot,a).kind!=='total');
  return {ok:true,origin:{...origin},targets};
 };
 const MANAGED_CONDITIONS=['blinded','charmed','frightened','deafened','incapacitated','invisible','paralyzed','poisoned','restrained','stunned'];
 const reconcileSpellConditions=(actors,effects)=>actors.map(a=>{
  const wanted=[...new Set(effects.filter(e=>e.kind==='condition'&&e.targetId===a.id).map(e=>e.condition))],owned=a.spellConditionAdded||[];
  const base=(a.conditions||[]).filter(c=>!owned.includes(c)),added=wanted.filter(c=>!base.includes(c));
  const conditions=[...new Set([...base,...wanted])];
  if(!wanted.length&&!owned.length)return a;
  const rules=conditionEffects(conditions);
  return {...a,conditions,spellConditionAdded:added,dodging:rules.incapacitated||rules.speedZero?false:a.dodging,concentration:rules.incapacitated?null:a.concentration};
 });
 // Source-dependent conditions require a linked, owned effect, not just
 // an unexplained imported condition tag. Keep overlapping sources separate.
 const conditionSources=(state,actor,condition)=>{
  if(!(actor.conditions||[]).includes(condition))return [];
  if(!actor.spellConditionAdded?.includes(condition))return null;
  const links=(state.activeEffects||[]).filter(e=>e.kind==='condition'&&e.condition===condition&&e.targetId===actor.id);
  if(!links.length)return null;
  const sources=links.map(e=>state.actors.find(a=>a.id===e.casterId));
  return sources.some(a=>!a)?null:[...new Map(sources.map(a=>[a.id,a])).values()];
 };
 const obscured=(state,actor)=>(state.grid.obscured||[]).some(p=>sameCell(p,actor.position));
 const geometricallyVisible=(state,observer,subject)=>observer.id===subject.id||!(observer.conditions||[]).includes('blinded')&&!obscured(state,subject)&&targetCover(state.grid,state.actors,observer,subject).kind!=='total';
 const canSee=(state,observer,subject)=>observer.id===subject.id||!(subject.conditions||[]).includes('invisible')&&geometricallyVisible(state,observer,subject);
 const hiddenLink=(state,actor)=>(state.activeEffects||[]).find(e=>e.hide===true&&e.targetId===actor.id);
 const hostile=(a,b)=>a.id!==b.id&&(a.team??a.id)!==(b.team??b.id);
 const observers=(state,actor)=>state.actors.filter(a=>hostile(a,actor)&&a.hp>0&&!a.dead&&!conditionEffects(a.conditions||[]).incapacitated);
 const nonHideInvisible=(state,a)=>a.conditions?.includes('invisible')&&(!a.spellConditionAdded?.includes('invisible')||(state.activeEffects||[]).some(e=>e.kind==='condition'&&e.condition==='invisible'&&e.targetId===a.id&&!e.hide));
 // Prototype hearing model: unblocked sound propagation is not modeled;
 // nearby observers can hear within a configurable encounter radius.
 const canHear=(state,observer,subject)=>!observer.conditions?.includes('deafened')&&gridDistance(observer.position,subject.position)<=(state.grid.hearingRange??30);
 const mayDetect=(state,observer,subject)=>canHear(state,observer,subject)||!nonHideInvisible(state,subject)&&geometricallyVisible(state,observer,subject);
 const hideAllowed=(state,actor)=>{
  const enemies=observers(state,actor),cover=obscured(state,actor)||enemies.some(a=>['three-quarters','total'].includes(targetCover(state.grid,state.actors,a,actor).kind));
  return cover&&!enemies.some(a=>!nonHideInvisible(state,actor)&&geometricallyVisible(state,a,actor));
 };
 const removeHidden=(state,ids,reason)=>{
  const ended=(state.activeEffects||[]).filter(e=>e.hide&&ids.has(e.targetId));
  if(!ended.length)return {state,events:[]};
  const activeEffects=state.activeEffects.filter(e=>!ended.includes(e));
  return {state:{...state,activeEffects,actors:reconcileSpellConditions(state.actors,activeEffects)},events:ended.map(e=>({type:'hidden-ended',actorId:e.targetId,reason}))};
 };
 const passiveDetection=state=>{
  const discoveries=new Map();
  for(const h of (state.activeEffects||[]).filter(e=>e.hide)){
   const subject=state.actors.find(a=>a.id===h.targetId);if(!subject||subject.hp<=0||subject.dead||conditionEffects(subject.conditions||[]).incapacitated){discoveries.set(h.targetId,{reason:'incapacitated'});continue;}
   for(const observer of observers(state,subject)){
    const visible=!nonHideInvisible(state,subject)&&geometricallyVisible(state,observer,subject);
    const penalty=observer.conditions?.includes('poisoned')||fearVisible(state,observer)!==false?5:0;
    if(visible||mayDetect(state,observer,subject)&&observer.passivePerception-penalty>=h.dc){discoveries.set(subject.id,{reason:visible?'exposed':'passive-perception',observerId:observer.id});break;}
   }
  }
  const removed=removeHidden(state,new Set(discoveries.keys()),'detected');
  return {state:removed.state,events:removed.events.map(e=>({...e,...discoveries.get(e.actorId)}))};
 };
 // Minimal per-observer position projection for a future campaign UI.
 // Do not expose the authoritative effect list, Stealth DC, pending dice,
 // or the position/identifier of an undiscovered hostile.
 const perceptionView=(state,viewerId)=>{
  const viewer=state.actors.find(a=>a.id===viewerId);
  if(!viewer)throw new RangeError('unknown viewer');
  return {viewerId,actors:state.actors.filter(a=>!hostile(viewer,a)||!hiddenLink(state,a)).map(a=>({actorId:a.id,position:{...a.position},visible:canSee(state,viewer,a),targetable:!a.dead&&targetCover(state.grid,state.actors,viewer,a).kind!=='total',...(!hostile(viewer,a)?{hidden:!!hiddenLink(state,a)}:{})}))};
 };
 const fearVisible=(state,actor)=>{
  const sources=conditionSources(state,actor,'frightened');
  return sources===null?null:sources.some(source=>canSee(state,actor,source));
 };
 const fearMove=(state,actor,destination)=>{
  const sources=conditionSources(state,actor,'frightened');
  if(sources===null)return 'condition-context-required';
  return sources.some(source=>gridDistance(destination,source.position)<gridDistance(actor.position,source.position))?'cannot-approach-fear-source':null;
 };
 const charmTarget=(state,actor,target)=>{
  const sources=conditionSources(state,actor,'charmed');
  return sources===null?'condition-context-required':sources.some(source=>source.id===target.id)?'cannot-harm-charmer':null;
 };
 // Break only pre-existing temporary invisibility links. A self-cast
 // must not immediately cancel the newly created effect.
 const breakInvisibility=(next,priorEffects,offenders)=>{
  const ended=(next.activeEffects||[]).filter(e=>e.breakOnOffense&&e.kind==='condition'&&e.condition==='invisible'&&priorEffects.includes(e)&&offenders.has(e.targetId));
  if(!ended.length)return {state:next,events:[]};
  const activeEffects=next.activeEffects.filter(e=>!ended.includes(e));
  const actors=reconcileSpellConditions(next.actors.map(a=>a.concentration&&ended.some(e=>e.casterId===a.id&&e.spellId===a.concentration.spellId&&e.concentration)&&!activeEffects.some(e=>e.casterId===a.id&&e.spellId===a.concentration.spellId&&e.concentration)?endConcentration(a):a),activeEffects);
  return {state:{...next,activeEffects,actors},events:ended.map(e=>({type:'spell-effect-ended',actorId:e.casterId,targetId:e.targetId,spellId:e.spellId,reason:'offensive-action'}))};
 };
 const normalizeSpell=p=>{
  if(typeof p.id!=='string'||!p.id)throw new TypeError('spell ID required');
  const level=integer(p.level,'spell level');if(level>9)throw new RangeError('invalid spell level');
  if(!['action','bonusAction'].includes(p.action))throw new RangeError('unsupported casting time');
  if(!['attack','save','damage','heal','ac-buff','condition','ongoing-damage','modifier','forced-move','zone'].includes(p.kind))throw new RangeError('unsupported spell resolution');
  if(!['self','ally','enemy','any'].includes(p.target))throw new RangeError('invalid spell target');
  const range=integer(p.range,'spell range');
  if(p.target==='self'&&range!==0)throw new RangeError('self range must be zero');
  if(p.requiresSight!==undefined&&typeof p.requiresSight!=='boolean')throw new TypeError('invalid sight requirement');
  if(p.concentration!==undefined&&typeof p.concentration!=='boolean')throw new TypeError('invalid concentration flag');
  if(p.componentsReady!==undefined&&typeof p.componentsReady!=='boolean')throw new TypeError('invalid component availability');
  if(p.concentration&&!['ac-buff','condition','ongoing-damage','modifier','zone'].includes(p.kind))throw new RangeError('unsupported concentration effect');
  const dicePart=d=>{
   if(!Number.isSafeInteger(d.bonus??0))throw new TypeError('invalid spell bonus');
   return {count:integer(d.count,'dice count'),sides:integer(d.sides,'die sides',2),bonus:d.bonus??0,upcastDice:integer(d.upcastDice??0,'upcast dice')};
  };
  const area=p.area==null?null:normalizeArea(p.area),maxTargets=integer(p.maxTargets??1,'maximum targets',1),upcastTargets=integer(p.upcastTargets??0,'upcast targets');
  if(area&&(p.kind==='attack'||p.target==='self'||maxTargets!==1||upcastTargets!==0||p.requiresSight===true))throw new RangeError('unsupported area profile');
  let resolution={};
  if(['attack','save','damage','ongoing-damage','zone'].includes(p.kind)){
   if(!Array.isArray(p.damage)||!p.damage.length)throw new TypeError('spell damage required');
   resolution.damage=p.damage.map(d=>{if(!DAMAGE_TYPES.includes(d.type))throw new RangeError('invalid damage type');return {...dicePart(d),type:d.type};});
  }
  if(p.kind==='attack'){
   if(!['melee','ranged'].includes(p.attackKind)||!Number.isSafeInteger(p.attackBonus)||range<5)throw new RangeError('invalid spell attack');
   resolution={...resolution,attackKind:p.attackKind,attackBonus:p.attackBonus};
  }
  if(p.kind==='save'){
   if(!ABILITIES.includes(p.ability)||!['none','half'].includes(p.onSuccess))throw new RangeError('invalid spell save');
   resolution={...resolution,ability:p.ability,dc:integer(p.dc,'spell DC',1),onSuccess:p.onSuccess};
  }
  if(p.kind==='heal')resolution.healing=dicePart(p.healing);
  if(p.kind==='ac-buff')resolution={acBonus:integer(p.acBonus,'AC bonus',1),durationRounds:integer(p.durationRounds,'duration rounds',1)};
  if(p.kind==='condition'){
   if(!MANAGED_CONDITIONS.includes(p.condition))throw new RangeError('unsupported spell condition');
   if(p.ability!=null&&!ABILITIES.includes(p.ability))throw new RangeError('invalid condition save');
   if(p.repeatSave!==undefined&&typeof p.repeatSave!=='boolean'||p.repeatSave&&p.ability==null)throw new RangeError('invalid repeat save');
   if(p.breakOnOffense!=null&&(typeof p.breakOnOffense!=='boolean'||p.breakOnOffense&&p.condition!=='invisible'))throw new RangeError('invalid offense-break condition');
   resolution={condition:p.condition,durationRounds:integer(p.durationRounds,'duration rounds',1),ability:p.ability??null,dc:p.ability==null?null:integer(p.dc,'spell DC',1),repeatSave:p.repeatSave===true,breakOnOffense:p.breakOnOffense===true};
  }
  if(p.kind==='ongoing-damage')resolution.durationRounds=integer(p.durationRounds,'duration rounds',1);
  if(p.kind==='modifier'){
   const modifiers={};for(const key of ['speedDelta','attackBonus','saveBonus']){const value=p.modifiers?.[key]??0;if(!Number.isSafeInteger(value))throw new TypeError('invalid modifier');modifiers[key]=value;}
   if(!Object.values(modifiers).some(Boolean))throw new RangeError('empty modifier');
   resolution={modifiers,durationRounds:integer(p.durationRounds,'duration rounds',1)};
  }
  if(p.kind==='forced-move'){
   if(!['push','pull'].includes(p.direction)||p.ability!=null&&!ABILITIES.includes(p.ability))throw new RangeError('invalid forced movement');
   const distance=integer(p.distance,'forced distance',5);if(distance%5!==0)throw new RangeError('forced distance must use grid steps');
   resolution={direction:p.direction,distance,ability:p.ability??null,dc:p.ability==null?null:integer(p.dc,'spell DC',1)};
  }
  if(p.kind==='zone'){
   if(!area||area.origin!=='point'||!['sphere','cylinder','cube','line','cone'].includes(area.shape))throw new RangeError('fixed area zone required');
   if(!Array.isArray(p.triggers)||!p.triggers.length||p.triggers.some(t=>!['start','enter','end'].includes(t)))throw new RangeError('invalid zone triggers');
   if(p.ability!=null&&(!ABILITIES.includes(p.ability)||!['none','half'].includes(p.onSuccess)))throw new RangeError('invalid zone save');
   resolution={...resolution,triggers:[...new Set(p.triggers)],durationRounds:integer(p.durationRounds,'duration rounds',1),ability:p.ability??null,dc:p.ability==null?null:integer(p.dc,'spell DC',1),onSuccess:p.ability==null?null:p.onSuccess};
  }
  if(p.injuredDieSides!=null&&(p.kind!=='save'||level!==0||area||maxTargets!==1||upcastTargets!==0||resolution.damage.length!==1||p.injuredDieSides!==12||resolution.damage[0].sides!==8||resolution.damage[0].type!=='necrotic'))throw new RangeError('unsupported conditional die');
  if(p.hitRider!=null&&(p.kind!=='attack'||!['ray-of-frost','guiding-bolt','ray-of-sickness','shocking-grasp'].includes(p.hitRider)))throw new RangeError('unsupported hit rider');
  if((p.creatureSaveDisadvantage!=null||p.creatureAutoFail!=null||p.ignoreSaveCover)&&p.kind!=='save')throw new RangeError('unsupported special saving throw');
  if(p.creatureSaveDisadvantage!=null&&p.creatureSaveDisadvantage!=='construct'||p.creatureAutoFail!=null&&p.creatureAutoFail!=='plant')throw new RangeError('unsupported special creature type');
  if(p.requiredCreatureType!=null&&p.requiredCreatureType!=='humanoid')throw new RangeError('unsupported creature restriction');
  if(p.effectKey!=null&&(typeof p.effectKey!=='string'||!p.effectKey))throw new RangeError('invalid effect key');
  return {id:p.id,effectKey:p.effectKey??p.id,requiredCreatureType:p.requiredCreatureType??null,level,action:p.action,kind:p.kind,target:p.target,range,verbal:p.verbal!==false,injuredDieSides:p.injuredDieSides??null,hitRider:p.hitRider??null,ignoreSaveCover:p.ignoreSaveCover===true,creatureSaveDisadvantage:p.creatureSaveDisadvantage??null,creatureAutoFail:p.creatureAutoFail??null,requiresSight:p.requiresSight===true,componentsReady:p.componentsReady!==false,concentration:p.concentration===true,area,maxTargets,upcastTargets,...resolution};
 };
 const effectiveAC=(state,a)=>{
  const bonuses=new Map();
  for(const e of state.activeEffects||[])if(e.targetId===a.id&&e.kind==='ac-buff'){const key=e.effectKey??e.spellId;bonuses.set(key,Math.max(bonuses.get(key)||0,e.acBonus));}
  return a.ac+[...bonuses.values()].reduce((sum,n)=>sum+n,0);
 };

 // Same spell's numerical modifier is applied once; independent spell effects
 // combine. Ties retain the first effect in deterministic encounter order.
 const effectModifier=(state,a,key)=>{
  const values=new Map();for(const e of state.activeEffects||[]){if(e.targetId!==a.id||e.kind!=='modifier')continue;const n=e.modifiers[key]??0,effectKey=e.effectKey??e.spellId;if(!values.has(effectKey)||Math.abs(n)>Math.abs(values.get(effectKey)))values.set(effectKey,n);}
  return [...values.values()].reduce((sum,n)=>sum+n,0);
 };
 const effectiveSpeed=(state,a)=>a.hp===0||conditionEffects(a.conditions||[]).speedZero?0:Math.floor(Math.max(0,a.speed+effectModifier(state,a,'speedDelta'))*((state.activeEffects||[]).some(e=>e.kind==='stunning-strike-slow'&&e.targetId===a.id)?0.5:1));
 const conSaveBonus=(state,a)=>(a.constitutionSaveBonus??0)+effectModifier(state,a,'saveBonus');
 const forcedMove=(state,target,origin,direction,distance)=>{
  let position={...target.position},moved=0,path=[];
  const sign=direction==='push'?1:-1,dx=Math.sign(position.x-origin.x)*sign,dy=Math.sign(position.y-origin.y)*sign;
  if(dx===0&&dy===0)return {position,moved,path};
  for(let i=0;i<distance/5;i++){
   const next={x:position.x+dx,y:position.y+dy};
   if(next.x<0||next.y<0||next.x>=state.grid.width||next.y>=state.grid.height||(state.grid.blocked||[]).some(p=>sameCell(p,next))||state.actors.some(a=>a.id!==target.id&&sameCell(a.position,next)))break;
   if(dx&&dy&&(state.grid.blocked||[]).some(p=>sameCell(p,{x:position.x,y:next.y})||sameCell(p,{x:next.x,y:position.y})))break;
   if(direction==='pull'&&gridDistance(next,origin)>=gridDistance(position,origin))break;
   position=next;moved+=5;path.push({...next});
  }
  return {position,moved,path};
 };
 const zoneContains=(state,z,a,point=a.position)=>{
  const source=state.actors.find(x=>x.id===z.casterId);
  if(!source||a.dead||!matchesSpellTarget(source,a,z)||!areaContains(z.area,z.origin,point,z.direction))return false;
  return targetCover(state.grid,state.actors,{id:null,position:z.origin},{...a,position:point}).kind!=='total';
 };
 const zoneCandidates=(state,trigger,a,from=null,point=a.position)=>{
  const key=state.round+':'+state.index;
  const candidates=[];
  for(const z of state.activeEffects||[]){
   if(z.kind!=='zone'||!z.triggers.includes(trigger)||!zoneContains(state,z,a,point)||(trigger==='enter'&&from&&zoneContains(state,z,a,from)))continue;
   if((z.triggered||[]).some(t=>t.key===key&&t.targetId===a.id))continue;
   candidates.push({zoneId:z.zoneId,targetId:a.id,trigger,key,position:{...point}});
  }
  return candidates;
 };
 const hasEvasion=(actor,ability,onSuccess)=>actor.evasion===true&&ability==='dex'&&onSuccess==='half'&&!conditionEffects(actor.conditions||[]).incapacitated;
 const zoneDamage=(state,z,a,dice,point=a.position)=>{
  const cover=targetCover(state.grid,state.actors,{id:null,position:z.origin},{...a,position:point});
  let save=null,parts=[];
  if(z.ability)save=combatSavingThrow(a,z.ability,(a.savingThrowBonuses?.[z.ability]??0)+(z.ability==='dex'?cover.acBonus:0),z.dc,dice.save||{},{state});
  const evasion=hasEvasion(a,z.ability,z.onSuccess);
  if(!save?.success||z.onSuccess==='half'&&!evasion){
   parts=rollDamage(z.damage,dice.damage);
   if(save?.success||evasion){const grouped=new Map();for(const p of parts)grouped.set(p.type,(grouped.get(p.type)||0)+p.amount);parts=[...grouped].map(([type,amount])=>({type,amount:Math.floor(amount/2)}));}
  }
  const damage=damageAfterDefenses(parts,a),amount=damage.reduce((sum,p)=>sum+p.amount,0);
  let after=combatDamage(a,amount);if(after.concentration&&amount>0)after=concentrationSave(after,amount,dice.concentrationD20,conSaveBonus(state,after)).state;
  return {after,damage,save};
 };
 const cleanupEffects=state=>{
  const effects=state.activeEffects||[],expired=[];
  state={...state,actors:reconcileSpellConditions(state.actors,effects)};
  const active=effects.filter(e=>{
   const source=state.actors.find(a=>a.id===e.casterId),target=state.actors.find(a=>a.id===e.targetId);
   const durationEnded=e.expiresPhase!=='end'&&state.round>=e.expiresRound&&state.order[state.index]===e.casterId;
   const concentrationEnded=e.concentration&&(!source||source.hp<=0||source.dead||conditionEffects(source.conditions||[]).incapacitated||source.concentration?.spellId!==e.spellId);
   const grappleEnded=e.grapple&&(!source||source.dead||source.hp<=0||conditionEffects(source.conditions||[]).incapacitated||!target||target.dead||gridDistance(source.position,target.position)>5);
   if(durationEnded||concentrationEnded||grappleEnded||e.kind!=='zone'&&(!target||target.dead)){expired.push({...e,reason:durationEnded?'duration-ended':concentrationEnded?'concentration-ended':grappleEnded?'grapple-ended':'target-unavailable'});return false;}
   return true;
  });
  if(!expired.length)return {state,expired};
  // Expiring the final linked effect also clears its matching concentration.
  const actors=state.actors.map(a=>a.concentration&&expired.some(e=>e.casterId===a.id&&e.concentration&&e.spellId===a.concentration.spellId)&&!active.some(e=>e.casterId===a.id&&e.concentration&&e.spellId===a.concentration.spellId)?endConcentration(a):a);
  return {state:{...state,actors:reconcileSpellConditions(actors,active),activeEffects:active},expired};
 };
 const scaledDice=(p,extra)=>({...p,count:p.count+p.upcastDice*extra});
 const resolveSpell=(state,actor,target,spell,castLevel,dice,origin=null,defense=null)=>{
  const extra=castLevel-spell.level;
  const cover=targetCover(state.grid,state.actors,origin?{id:null,position:origin}:actor,target);
  if(cover.kind==='total')return {ok:false,reason:'total-cover'};
  if(spell.requiresSight&&actor.id!==target.id&&!canSee(state,actor,target))return {ok:false,reason:'target-not-visible'};
  if(spell.requiredCreatureType&&target.creatureType!==spell.requiredCreatureType)return {ok:false,reason:'invalid-creature-type'};
  const targetAllied=(actor.team??actor.id)===(target.team??target.id);
  if(spell.target==='self'&&target.id!==actor.id||spell.target==='ally'&&!targetAllied||spell.target==='enemy'&&targetAllied)return {ok:false,reason:'invalid-spell-target'};
  if(!origin&&gridDistance(actor.position,target.position)>spell.range)return {ok:false,reason:'out-of-range'};
  if(target.dead||target.hp===0&&target.deathSaveEnabled!==true)return {ok:false,reason:'target-down'};
  if(spell.kind==='attack'){
   const profile={id:spell.id,kind:spell.attackKind,bonus:spell.attackBonus,reach:spell.range,normalRange:spell.range,longRange:spell.range,damage:spell.damage.map(p=>scaledDice(p,extra))};
   const result=resolveCombatAttack(state,actor,target,profile,dice,{},defense);
   if(!result.ok)return result;
   let activeEffects=result.activeEffects;
   if(result.event.hit&&result.after.hp>0&&!result.after.dead&&spell.hitRider){
    const base={casterId:actor.id,targetId:target.id,spellId:'spell:'+spell.hitRider,concentration:false,expiresRound:nextSourceRound(state,actor.id)};
    activeEffects=activeEffects.filter(e=>!(e.spellId===base.spellId&&e.casterId===actor.id&&e.targetId===target.id));
    if(spell.hitRider==='shocking-grasp')activeEffects.push({...base,kind:'no-opportunity-attack',expiresRound:nextSourceRound(state,target.id),casterId:target.id});
    if(spell.hitRider==='ray-of-frost')activeEffects.push({...base,kind:'modifier',modifiers:{speedDelta:-10}});
    if(spell.hitRider==='guiding-bolt')activeEffects.push({...base,kind:'next-attack-advantage',expiresPhase:'end'});
    if(spell.hitRider==='ray-of-sickness'&&!target.conditionImmunities.includes('poisoned'))activeEffects.push({...base,kind:'condition',condition:'poisoned',expiresPhase:'end'});
   }
   return {...result,activeEffects,event:{...result.event,type:'spell-attack-resolved',hitRider:result.event.hit?spell.hitRider:null}};
  }
  let after=target,event={type:'spell-resolved',targetId:target.id,kind:spell.kind};
  if(spell.kind==='heal'){
   const amount=rollDamage([{...scaledDice(spell.healing,extra),type:'healing'}],dice.healing)[0].amount;
   after=recoverCombatant(target,amount);
   event={...event,healing:after.hp-target.hp,hpBefore:target.hp,hpAfter:after.hp};
  }else if(spell.kind==='ac-buff'||spell.kind==='ongoing-damage'||spell.kind==='modifier'){
   if(target.hp===0&&spell.kind==='ac-buff')return {ok:false,reason:'target-down'};
  }else if(spell.kind==='forced-move'){
   const save=spell.ability?combatSavingThrow(target,spell.ability,(target.savingThrowBonuses?.[spell.ability]??0)+(spell.ability==='dex'?cover.acBonus:0),spell.dc,dice.save||{},{state}):null;
   const movement=save?.success?{position:target.position,moved:0,path:[]}:forcedMove(state,target,origin??actor.position,spell.direction,spell.distance);
   after={...target,position:movement.position};event={...event,save,from:{...target.position},to:{...movement.position},distance:movement.moved,path:movement.path};
  }else if(spell.kind==='condition'){
   const immune=(target.conditionImmunities||[]).includes(spell.condition);
   const save=immune||!spell.ability?null:combatSavingThrow(target,spell.ability,(target.savingThrowBonuses?.[spell.ability]??0)+(spell.ability==='dex'?cover.acBonus:0),spell.dc,dice.save||{},{state});
   event={...event,condition:spell.condition,immune,save,applied:!immune&&!save?.success};
  }else {
   let save=null;
   if(spell.kind==='save'){
    const bonus=(target.savingThrowBonuses?.[spell.ability]??(spell.ability==='con'?target.constitutionSaveBonus??0:0))+(spell.ability==='dex'&&!spell.ignoreSaveCover?cover.acBonus:0);
    save=spell.creatureAutoFail!=null&&target.creatureType===spell.creatureAutoFail?{success:false,automatic:true,mode:null,roll:null,total:null}:combatSavingThrow(target,spell.ability,bonus,spell.dc,dice.save||{},{state,disadvantage:spell.creatureSaveDisadvantage!=null&&target.creatureType===spell.creatureSaveDisadvantage});
   }
   let parts=[];
   const evasion=hasEvasion(target,spell.ability,spell.onSuccess);
   if(!save?.success||spell.onSuccess==='half'&&!evasion){
    parts=rollDamage(spell.damage.map(p=>scaledDice(spell.injuredDieSides&&target.hp<target.maxHp?{...p,sides:spell.injuredDieSides}:p,extra)),dice.damage);
    if(save?.success||evasion){
     const grouped=new Map();for(const p of parts)grouped.set(p.type,(grouped.get(p.type)||0)+p.amount);
     parts=[...grouped].map(([type,amount])=>({type,amount:Math.floor(amount/2)}));
    }
   }
   const damage=damageAfterDefenses(parts,target),amount=damage.reduce((sum,p)=>sum+p.amount,0);
   after=combatDamage(target,amount);
   let concentration=null;
   if(target.concentration&&(!after.concentration||after.hp===0)){after=endConcentration(after);concentration={ended:true,reason:'incapacitated-or-down'};}
   else if(after.concentration&&amount>0){const result=concentrationSave(after,amount,dice.concentrationD20,conSaveBonus(state,after));after=result.state;concentration={ended:!result.success,dc:result.dc,success:result.success};}
   event={...event,save,evasion,damage,hpBefore:target.hp,hpAfter:after.hp,concentration,dead:after.dead===true};
  }
  return {ok:true,after,event};
 };

 // Validate encounter inputs once, at the boundary between character/NPC data
 // and runtime state. The caller supplies fully resolved attack profiles.

 const MASTERIES=['cleave','graze','nick','push','sap','slow','topple','vex'];
 const SIZE_ORDER=['tiny','small','medium','large','huge','gargantuan'];
 const nextSourceRound=(state,id)=>state.round+(state.order.indexOf(id)<=state.index?1:0);
 const normalizeResources=input=>{
  const out={};for(const [id,r] of Object.entries(input||{})){
   if(!id||['__proto__','constructor','prototype'].includes(id))throw new RangeError('invalid resource ID');
   const max=integer(r.max,'maximum uses'),remaining=integer(r.remaining??max,'remaining uses');
   if(remaining>max)throw new RangeError('resource exceeds maximum');
   const shortRest=r.shortRest==='all'?'all':integer(r.shortRest??0,'short-rest recovery');
   const longRest=r.longRest==='all'?'all':integer(r.longRest??0,'long-rest recovery');
   out[id]={max,remaining,shortRest,longRest};
  }return out;
 };
 const recoverClassResources=(resources,rest)=>{
  if(!['shortRest','longRest'].includes(rest))throw new RangeError('invalid rest');
  return Object.fromEntries(Object.entries(normalizeResources(resources)).map(([id,r])=>[id,{...r,remaining:r[rest]==='all'?r.max:Math.min(r.max,r.remaining+r[rest])}]));
 };
 const spendClassResource=(a,id)=>{
  const r=Object.hasOwn(a.classResources||{},id)?a.classResources[id]:null;
  return !r||r.remaining<1?null:{...a,classResources:{...a.classResources,[id]:{...r,remaining:r.remaining-1}}};
 };
 const spendCombatAction=(turn,kind,magic=false)=>{
  if(kind==='action'&&!turn.actionAvailable&&turn.surgeActionAvailable&&!magic)return {ok:true,turn:{...turn,surgeActionAvailable:false}};
  return spendTurn(turn,kind);
 };
 const lightDamage=(profile,style=false)=>profile.damage.map((p,i)=>i===0&&!style?{...p,bonus:p.bonus-Math.max(0,profile.abilityModifier??0)}:{...p});
 const masteryEffect=(state,actor,target,kind,extra={})=>({casterId:actor.id,targetId:target.id,spellId:'mastery:'+kind,kind:'mastery-'+kind,mastery:true,concentration:false,expiresRound:nextSourceRound(state,actor.id),...extra});
 // Factual weapon properties mirrored from the planner's catalogue.
 const IMPORT_WEAPONS=Object.freeze({"Battleaxe":[true,"martial","topple",["V"]],"Blowgun":[false,"martial","vex",["A","LD"]],"Club":[true,"simple","slow",["L"]],"Dagger":[true,"simple","nick",["F","L","T"]],"Dart":[false,"simple","vex",["F","T"]],"Flail":[true,"martial","sap",[]],"Glaive":[true,"martial","graze",["H","R","2H"]],"Greataxe":[true,"martial","cleave",["H","2H"]],"Greatclub":[true,"simple","push",["2H"]],"Greatsword":[true,"martial","graze",["H","2H"]],"Halberd":[true,"martial","cleave",["H","R","2H"]],"Hand Crossbow":[false,"martial","vex",["A","L","LD"]],"Handaxe":[true,"simple","vex",["L","T"]],"Heavy Crossbow":[false,"martial","push",["A","H","LD","2H"]],"Javelin":[true,"simple","slow",["T"]],"Lance":[true,"martial","topple",["H","R"]],"Light Crossbow":[false,"simple","slow",["A","LD","2H"]],"Light Hammer":[true,"simple","nick",["L","T"]],"Longbow":[false,"martial","slow",["A","H","2H"]],"Longsword":[true,"martial","sap",["V"]],"Mace":[true,"simple","sap",[]],"Maul":[true,"martial","topple",["H","2H"]],"Morningstar":[true,"martial","sap",[]],"Musket":[false,"martial","slow",["A","LD","2H"]],"Pike":[true,"martial","push",["H","R","2H"]],"Pistol":[false,"martial","vex",["A","LD"]],"Quarterstaff":[true,"simple","topple",["V"]],"Rapier":[true,"martial","vex",["F"]],"Scimitar":[true,"martial","nick",["F","L"]],"Shortbow":[false,"simple","vex",["A","2H"]],"Shortsword":[true,"martial","vex",["F","L"]],"Sickle":[true,"simple","nick",["L"]],"Sling":[false,"simple","slow",["A"]],"Spear":[true,"simple","sap",["T","V"]],"Staff":[true,"simple","topple",["V"]],"Trident":[true,"martial","topple",["T","V"]],"War Pick":[true,"martial","sap",["V"]],"Warhammer":[true,"martial","push",["V"]],"Whip":[true,"martial","slow",["F","R"]],"Wooden Staff":[true,"simple","topple",["V"]]});
 const AMMO_TYPES=Object.freeze({'Longbow':'arrow','Shortbow':'arrow','Hand Crossbow':'bolt','Light Crossbow':'bolt','Heavy Crossbow':'bolt','Blowgun':'needle','Musket':'firearm bullet','Pistol':'firearm bullet','Sling':'sling bullet'});
 const AMMO_PACKS=Object.freeze({'arrow':['arrow',1],'arrows (20)':['arrow',20],'bolt':['bolt',1],'bolts (20)':['bolt',20],'needle':['needle',1],'needles (50)':['needle',50],'firearm bullet':['firearm bullet',1],'firearm bullets (10)':['firearm bullet',10],'sling bullet':['sling bullet',1],'sling bullets (20)':['sling bullet',20]});
 const normalizeInventory=input=>{
  if(input==null)return null;
  if(typeof input!=='object'||Array.isArray(input))throw new TypeError('invalid combat inventory');
  const valid=new Set([...Object.values(AMMO_TYPES),...Object.keys(IMPORT_WEAPONS).map(n=>n.toLowerCase())]);
  const result={};for(const [key,quantity] of Object.entries(input)){if(!valid.has(key))throw new RangeError('unknown combat inventory item');result[key]=integer(quantity,'item quantity');}
  return result;
 };
 const importCombatInventory=equipment=>{
  if(!equipment?.items)return null;
  const counts={};
  for(const r of [...(equipment.items.starting||[]),...(equipment.items.purchased||[])]){
   const n=String(r.name).toLowerCase(),q=integer(r.quantity,'item quantity');
   if(Object.hasOwn(AMMO_PACKS,n)){const [key,mult]=AMMO_PACKS[n];counts[key]=(counts[key]||0)+q*mult;}
   else if(Object.keys(IMPORT_WEAPONS).some(k=>k.toLowerCase()===n))counts[n]=(counts[n]||0)+q;
  }
  return normalizeInventory(counts);
 };
 const attackInventory=(actor,p)=>{
  if(actor.inventory==null)return {ok:true,consume:null};
  if(p.inventoryKey&&!(actor.inventory[p.inventoryKey]>0))return {ok:false,reason:'weapon-unavailable'};
  if(p.ammunition&&(!p.ammoKey||!(actor.inventory[p.ammoKey]>0)))return {ok:false,reason:'ammunition-unavailable'};
  return {ok:true,consume:p.ammunition?p.ammoKey:p.thrown?p.inventoryKey:null};
 };
 const expendAttackInventory=(actor,profile,check)=>{
  if(!check.consume)return actor;
  const k=check.consume,inventory={...actor.inventory,[k]:actor.inventory[k]-1};
  return {...actor,inventory,spentAmmunition:profile.ammunition?{...actor.spentAmmunition,[k]:(actor.spentAmmunition?.[k]||0)+1}:actor.spentAmmunition};
 };
 // Campaign layer may call this exactly once after combat, following a recovery action.
 const recoverSpentAmmunition=actor=>{
  if(actor.inventory==null)return actor;
  const inventory={...actor.inventory};for(const [k,q] of Object.entries(actor.spentAmmunition||{})){if(!Object.values(AMMO_TYPES).includes(k))throw new RangeError('invalid ammunition ledger');inventory[k]=(inventory[k]||0)+Math.floor(integer(q,'spent ammunition')/2);}
  return {...actor,inventory,spentAmmunition:{}};
 };
 const automaticAttackProfile=(row,index,d)=>{
  if(!row||row.extraAttack||!['melee','ranged'].includes(row.kind)||!Number.isSafeInteger(row.attackBonus)||!Array.isArray(row.notes))return null;
  const unarmed=row.name==='Unarmed Strike'&&row.hand==='Unarmed',w=Object.hasOwn(IMPORT_WEAPONS,row.name)?IMPORT_WEAPONS[row.name]:null;
  if(!unarmed&&(!w||!['Main','Off'].includes(row.hand)))return null;
  if(row.notes.some(n=>typeof n!=='string'||n.startsWith('Tavern Brawler')||n.includes('unless mounted')))return null;
  const has=p=>w?.[3].includes(p)===true;
  if(unarmed&&row.kind!=='melee'||!unarmed&&(row.kind==='melee'&&!w[0]||row.kind==='ranged'&&w[0]&&!has('T')))return null;
  const ability=row.notes.find(n=>['STR','DEX','CON','INT','WIS','CHA'].includes(n))?.toLowerCase(),abilityName=({str:'strength',dex:'dexterity',con:'constitution',int:'intelligence',wis:'wisdom',cha:'charisma'})[ability],mod=d.abilities?.[abilityName]?.modifier;
  if(!Number.isSafeInteger(mod))return null;
  // Accept only the planner's exact numeric display grammar, never rules prose.
  const m=/^(?:(\d+)d(\d+)([+-]\d+)?|(\d+)([+-]\d+)?) (acid|bludgeoning|cold|fire|force|lightning|necrotic|piercing|poison|psychic|radiant|slashing|thunder)$/i.exec(row.damage??'');
  if(!m)return null;
  const count=m[1]?Number(m[1]):0,sides=m[2]?Number(m[2]):2,bonus=m[1]?Number(m[3]??0):Number(m[4])+Number(m[5]??0),type=m[6].toLowerCase();
  if(!Number.isSafeInteger(count)||count>20||!Number.isSafeInteger(sides)||sides<2||sides>20||!Number.isSafeInteger(bonus))return null;
  const range=/^(\d+)(?:\/(\d+))? ft\.?$/.exec(row.range??'');if(!range)return null;
  const first=Number(range[1]),last=range[2]?Number(range[2]):null;
  if(first<5||row.kind==='melee'&&(last!==null||first!==(has('R')?10:5))||row.kind==='ranged'&&(last===null||last<first))return null;
  const mastery=row.mastery?String(row.mastery).toLowerCase():null;
  if(mastery&&mastery!==w?.[2]||mastery==='cleave'&&row.kind!=='melee')return null;
  const heavy=has('H')&&(d.abilities?.[w[0]?'strength':'dexterity']?.score??0)<13;
  const feats=new Set((d.feats||[]).map(f=>f.name));
  const loading=has('LD')&&!(row.name.includes('Crossbow')&&feats.has('Crossbow Expert'));
  const gwf=row.kind==='melee'&&(has('2H')||has('V')&&row.mode==='Two hands')&&row.notes.some(n=>n.startsWith('Great Weapon Fighting ·'));
  return {id:'planner-attack-'+index,weaponId:unarmed?'unarmed':row.hand+':'+row.name,kind:row.kind,...(row.kind==='melee'?{reach:first}:{normalRange:first,longRange:last}),bonus:row.attackBonus,damage:[{type,count,sides,bonus}],ability,abilityModifier:mod,mastery,unarmed,weaponAttack:!unarmed,light:has('L'),finesse:has('F'),rangedWeapon:!!w&&!w[0],monkWeapon:unarmed||!!w&&w[0]&&(w[1]==='simple'||has('L')),heavyDisadvantage:heavy,loading,greatWeaponFighting:gwf,ammunition:has('A'),ammoKey:AMMO_TYPES[row.name]??null,inventoryKey:has('T')?row.name.toLowerCase():null,thrown:row.kind==='ranged'&&has('T')};
 };
 // Limited executable spell catalogue; numerical scaling comes from verified export metadata.
 const IMPORT_SPELLS=Object.freeze({
  'Toll the Dead':{level:0,kind:'save',ability:'wis',type:'necrotic',range:60,onSuccess:'none',requiresSight:true,injuredDieSides:12},
  'Mass Healing Word':{level:3,kind:'heal',range:60,action:'bonusAction',requiresSight:true,maxTargets:6},
  'Fire Bolt':{level:0,kind:'attack',attackKind:'ranged',type:'fire',range:120},
  'Shocking Grasp':{level:0,kind:'attack',attackKind:'melee',type:'lightning',range:5,hitRider:'shocking-grasp'},
  'Shield of Faith':{level:1,kind:'ac-buff',range:60,action:'bonusAction',concentration:true,durationRounds:100,acBonus:2,durationUnit:'minute',durationAmount:10},
  'Longstrider':{level:1,kind:'modifier',range:5,durationRounds:600,modifiers:{speedDelta:10},upcastTargets:1,durationUnit:'hour',durationAmount:1},
  'Invisibility':{level:2,kind:'condition',range:5,concentration:true,durationRounds:600,condition:'invisible',breakOnOffense:true,upcastTargets:1,durationUnit:'hour',durationAmount:1},
  'Greater Invisibility':{level:4,kind:'condition',range:5,concentration:true,durationRounds:10,condition:'invisible',durationUnit:'minute',durationAmount:1},
  'Hold Person':{level:2,kind:'condition',range:60,concentration:true,durationRounds:10,condition:'paralyzed',ability:'wis',repeatSave:true,requiresSight:true,requiredCreatureType:'humanoid',upcastTargets:1,durationUnit:'minute',durationAmount:1},
  'Hold Monster':{level:5,kind:'condition',range:90,concentration:true,durationRounds:10,condition:'paralyzed',ability:'wis',repeatSave:true,requiresSight:true,upcastTargets:1,durationUnit:'minute',durationAmount:1},
  'Poison Spray':{level:0,kind:'attack',attackKind:'ranged',type:'poison',range:30},
  'Acid Splash':{level:0,kind:'save',ability:'dex',type:'acid',range:60,onSuccess:'none',area:{shape:'sphere',origin:'point',size:5}},
  'Thunderclap':{level:0,kind:'save',ability:'con',type:'thunder',range:0,onSuccess:'none',area:{shape:'emanation',origin:'caster',size:5,includeOrigin:false}},
  'Sacred Flame':{level:0,kind:'save',ability:'dex',type:'radiant',range:60,onSuccess:'none',requiresSight:true,ignoreSaveCover:true},
  'Ray of Frost':{level:0,kind:'attack',attackKind:'ranged',type:'cold',range:60,hitRider:'ray-of-frost'},
  'Guiding Bolt':{level:1,kind:'attack',attackKind:'ranged',type:'radiant',range:120,hitRider:'guiding-bolt'},
  'Ray of Sickness':{level:1,kind:'attack',attackKind:'ranged',type:'poison',range:60,hitRider:'ray-of-sickness'},
  'Shatter':{level:2,kind:'save',ability:'con',type:'thunder',range:60,onSuccess:'half',area:{shape:'sphere',origin:'point',size:10},creatureSaveDisadvantage:'construct'},
  'Blight':{level:4,kind:'save',ability:'con',type:'necrotic',range:30,onSuccess:'half',requiresSight:true,creatureAutoFail:'plant'},
  'Inflict Wounds':{level:1,kind:'save',ability:'con',type:'necrotic',range:5,onSuccess:'half'},
  'Fireball':{level:3,kind:'save',ability:'dex',type:'fire',range:150,onSuccess:'half',area:{shape:'sphere',origin:'point',size:20}},
  'Lightning Bolt':{level:3,kind:'save',ability:'dex',type:'lightning',range:0,onSuccess:'half',area:{shape:'line',origin:'caster',size:100,width:5}},
  'Burning Hands':{level:1,kind:'save',ability:'dex',type:'fire',range:0,onSuccess:'half',area:{shape:'cone',origin:'caster',size:15}},
  'Cone of Cold':{level:5,kind:'save',ability:'con',type:'cold',range:0,onSuccess:'half',area:{shape:'cone',origin:'caster',size:60}},
  'Cure Wounds':{level:1,kind:'heal',range:5},
  'Healing Word':{level:1,kind:'heal',range:60,action:'bonusAction',requiresSight:true}
 });
 const automaticSpellProfile=(entry,index,characterLevel,options={})=>{
  const p=Object.hasOwn(IMPORT_SPELLS,entry?.name)?IMPORT_SPELLS[entry.name]:null,m=entry?.mechanics;
  if(!p||entry.level!==p.level||!['eligible-selection','granted'].includes(entry.availability)||!m||m.concentration!==(p.concentration===true)||entry.modifiers?.length)return null;
  if(!(entry.castingMethods||[]).some(x=>x.mode===(p.level===0?'cantrip':'spell-slot')&&!x.condition))return null;
  if(!Array.isArray(entry.castingTime)||entry.castingTime.length!==1||entry.castingTime[0].number!==1||entry.castingTime[0].unit!==(p.action==='bonusAction'?'bonus':'action'))return null;
  const range=m.rangeProfile;
  if(p.area?.origin==='caster'){if(range?.shape!==p.area.shape||range.areaExtent?.unit!=='feet'||range.areaExtent.amount!==p.area.size)return null;}
  else if(range?.kind!=='point'||!(range.distance?.unit==='touch'&&p.range===5||range.distance?.unit==='feet'&&range.distance.amount===p.range))return null;
  const components=m.componentProfile;if(!components||components.materialCostCopper||components.materialConsumed)return null;
  const basic={id:'planner-spell-'+index,verbal:components.verbal===true,effectKey:'spell:'+entry.name.toLowerCase(),level:p.level,kind:p.kind,action:p.action??'action',target:'any',range:p.range,requiresSight:p.requiresSight===true,concentration:p.concentration===true,componentsReady:!components.material||(options.materialComponentsReady||[]).includes(index)};
  if(['ac-buff','modifier','condition'].includes(p.kind)){
   const duration=m.durationProfile;if(!Array.isArray(duration)||duration.length!==1||duration[0].kind!=='timed'||duration[0].unit!==p.durationUnit||duration[0].amount!==p.durationAmount)return null;
   const buff={...basic,durationRounds:p.durationRounds,upcastTargets:p.upcastTargets??0};
   if(p.kind==='ac-buff')return {...buff,acBonus:p.acBonus};
   if(p.kind==='modifier')return {...buff,modifiers:{...p.modifiers}};
   if(!m.conditionTags?.includes(p.condition))return null;
   if(p.ability&&(m.savingThrow?.abilities?.[0]!=='wisdom'||!Number.isSafeInteger(entry.casting?.saveDC)))return null;
   if(!p.ability&&m.savingThrow?.abilities?.length)return null;
   return {...buff,condition:p.condition,ability:p.ability??null,dc:p.ability?entry.casting.saveDC:null,repeatSave:p.repeatSave===true,breakOnOffense:p.breakOnOffense,requiredCreatureType:p.requiredCreatureType??null};
  }
  if(m.numericalStatus!=='verified-base-formula')return null;
  const scaling=m.scaling,dice=p.kind==='heal'?m.healing?.dice:m.damage?.dice;
  if(!dice||!Number.isSafeInteger(dice.count)||dice.count<1||!Number.isSafeInteger(dice.sides)||dice.sides<2)return null;
  let count=dice.count,upcastDice=0;
  if(p.level===0){if(scaling?.kind!=='character-level'||scaling.appliesTo||scaling.diceSides!==dice.sides||!Array.isArray(scaling.steps))return null;const step=scaling.steps.filter(x=>x.level<=characterLevel).sort((a,b)=>b.level-a.level)[0];if(!step||!Number.isSafeInteger(step.count))return null;count=step.count;}
  else {if(scaling?.kind!=='spell-slot-level'||scaling.baseSlotLevel!==p.level||scaling.diceSides!==dice.sides||!Number.isSafeInteger(scaling.additionalDicePerLevel)||scaling.additionalDicePerLevel<0||scaling.appliesTo&&scaling.appliesTo!=='healing')return null;upcastDice=scaling.additionalDicePerLevel;}
  const common={...basic,level:p.level,kind:p.kind,action:p.action??'action',target:'any',range:p.range,requiresSight:p.requiresSight===true,maxTargets:p.maxTargets??1,injuredDieSides:p.injuredDieSides??null,hitRider:p.hitRider??null,ignoreSaveCover:p.ignoreSaveCover===true,creatureSaveDisadvantage:p.creatureSaveDisadvantage??null,creatureAutoFail:p.creatureAutoFail??null,componentsReady:!components.material||(options.materialComponentsReady||[]).includes(index),...(p.area?{area:{...p.area}}:{})};
  if(p.kind==='heal'){if(m.healing.bonus?.kind!=='spellcasting-ability-modifier'||!Number.isSafeInteger(entry.casting?.abilityModifier))return null;return {...common,healing:{count,sides:dice.sides,bonus:entry.casting.abilityModifier,upcastDice}};}
  if(m.damage.types?.length!==1||m.damage.types[0]!==p.type||m.damage.scope||m.damage.components||m.damage.explodingDice)return null;
  if(p.injuredDieSides){const conditional=m.damage.conditionalDice;if(!Array.isArray(conditional)||conditional.length!==1||conditional[0].condition!=='target-missing-hit-points'||conditional[0].dice?.count!==1||conditional[0].dice?.sides!==p.injuredDieSides||dice.sides!==8)return null;}
  else if(m.damage.conditionalDice)return null;
  const damage=[{type:p.type,count,sides:dice.sides,bonus:m.damage.bonus??0,upcastDice}];
  if(p.kind==='attack'){if(m.attackType?.length!==1||m.attackType[0]!== (p.attackKind==='ranged'?'R':'M')||!Number.isSafeInteger(entry.casting?.spellAttackBonus))return null;return {...common,attackKind:p.attackKind,attackBonus:entry.casting.spellAttackBonus,damage};}
  const fullAbility=({dex:'dexterity',con:'constitution',wis:'wisdom'})[p.ability];
  if(m.savingThrow?.abilities?.length!==1||m.savingThrow.abilities[0]!==fullAbility||m.savingThrow.onSuccess!==p.onSuccess||!Number.isSafeInteger(entry.casting?.saveDC))return null;
  return {...common,ability:p.ability,dc:entry.casting.saveDC,onSuccess:p.onSuccess,damage};
 };
 // Import a planner snapshot, never its descriptive rules text. Executable attack
 // and spell profiles must be supplied by the trusted rules catalogue.

 // 2024 character advancement thresholds. Campaign XP is added to the
 // minimum XP for the selected starting level; level changes are explicit.
 const XP_THRESHOLDS=Object.freeze([0,300,900,2700,6500,14000,23000,34000,48000,64000,85000,100000,120000,140000,165000,195000,225000,265000,305000,355000]);
 const xpThreshold=level=>{integer(level,'level',1);if(level>20)throw new RangeError('level exceeds 20');return XP_THRESHOLDS[level-1];};
 const levelForXP=xp=>{integer(xp,'experience points');let level=1;while(level<20&&xp>=XP_THRESHOLDS[level])level++;return level;};
 const sortedJSON=value=>JSON.stringify(value??null,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
 const normalizeProgression=p=>{
  if(p==null)return null;
  const level=integer(p.level,'character level',1),startingLevel=integer(p.startingLevel??level,'starting level',1),startingXp=integer(p.startingXp??xpThreshold(startingLevel),'starting XP');
  if(level>20||startingLevel>level||startingXp!==xpThreshold(startingLevel)||!['planner','demo'].includes(p.source)||!p.classLevels||Array.isArray(p.classLevels)||typeof p.classLevels!=='object')throw new RangeError('invalid character advancement history');
  const classLevels=Object.fromEntries(Object.entries(p.classLevels).filter(([,n])=>n!==0));
  if(Object.values(classLevels).some(n=>!Number.isSafeInteger(n)||n<1)||Object.values(classLevels).reduce((a,b)=>a+b,0)!==level)throw new RangeError('invalid character class levels');
  classHitDice(classLevels);
  if(p.source==='planner'&&(!p.identity||typeof p.identity.name!=='string'||typeof p.identity.origin!=='string'||typeof p.identity.equipment!=='string'||p.identity.origin.length>4096||p.identity.equipment.length>4096))throw new RangeError('invalid Planner advancement identity');
  const history=p.history??null;if(history!==null&&(!Array.isArray(history)||history.length!==level||history.some(row=>!row||typeof row.classId!=='string'||!Object.hasOwn(classLevels,row.classId)||row.subclass!==null&&typeof row.subclass!=='string')||Object.entries(classLevels).some(([id,n])=>history.filter(row=>row.classId===id).length!==n)))throw new RangeError('invalid class history');
  const abilityScores=p.abilityScores??null;
  if(abilityScores!==null&&(!abilityScores||Object.keys(abilityScores).length!==6||['str','dex','con','int','wis','cha'].some(key=>!Number.isSafeInteger(abilityScores[key])||abilityScores[key]<1||abilityScores[key]>30)))throw new RangeError('invalid advancement ability scores');
  return {level,startingLevel,startingXp,classLevels,source:p.source,...(abilityScores?{abilityScores:{...abilityScores}}:{}),...(history?{history:history.map(row=>({classId:row.classId,subclass:row.subclass}))}:{}),...(p.source==='planner'?{identity:{name:p.identity.name,origin:p.identity.origin,equipment:p.identity.equipment}}:{})};
 };
 const importCharacter=(snapshot,options={})=>{
  if(snapshot?.format!=='AdventurerPlanner2024'||snapshot.schemaVersion!==2)throw new RangeError('unsupported character export');
  const d=snapshot.derived;
  if(!d||d.consistency?.passed!==true||!d.completeness?.hasClass||!d.completeness?.hasSpecies||!d.completeness?.hasBackground)throw new RangeError('incomplete or inconsistent character export');
  if(d.completeness.hasUnresolvedWarnings&&!options.allowWarnings)throw new RangeError('unresolved character warnings');
  const names={str:'strength',dex:'dexterity',con:'constitution',int:'intelligence',wis:'wisdom',cha:'charisma'},mods={},saves={},scores={};
  for(const [key,name] of Object.entries(names)){
   const value=d.abilities?.[name];if(!value||!Number.isSafeInteger(value.score)||!Number.isSafeInteger(value.modifier)||modifier(value.score)!==value.modifier||!Number.isSafeInteger(value.savingThrow))throw new RangeError('invalid exported ability');
   mods[key]=value.modifier;saves[key]=value.savingThrow;scores[key]=value.score;
  }
  const level=integer(d.identity?.level,'character level',1);
  if(level>20||!d.classLevels||Object.values(d.classLevels).some(n=>!Number.isSafeInteger(n)||n<0)||Object.values(d.classLevels).reduce((a,b)=>a+b,0)!==level||d.proficiencyBonus!==proficiencyBonus(level))throw new RangeError('invalid character progression');
  const sizeKey=String(d.identity.size??'').toLowerCase(),size=({t:'tiny',s:'small',m:'medium',l:'large',h:'huge',g:'gargantuan'})[sizeKey]??sizeKey;
  if(!SIZE_ORDER.includes(size))throw new RangeError('invalid exported size');
  const recovery=r=>{if(r?.mode==='all')return 'all';if(r?.mode==='none')return 0;if(r?.mode==='one')return 1;throw new RangeError('unsupported resource recovery');};
  const classResources={},classAbilities=[],unsupportedFeatures=[],unsupportedAttacks=[],unsupportedSpells=[];
  for(const pool of d.resources||[]){
   if(typeof pool.id!=='string'||!pool.id||['__proto__','constructor','prototype'].includes(pool.id)||Object.hasOwn(classResources,pool.id))throw new RangeError('invalid resource pool');
   classResources[pool.id]={max:pool.maximum,remaining:pool.remaining??pool.maximum,shortRest:recovery(pool.recovery?.shortRest),longRest:recovery(pool.recovery?.longRest)};
  }
  const features=new Set((d.features||[]).map(f=>f.classId+':'+String(f.name).toLowerCase().replace(/’/g,"'")));
  const has=(c,n)=>features.has(c+':'+n);
  const add=(id,kind,fields={})=>classAbilities.push({id,kind,...fields});
  const pool=(c,n)=>(d.resources||[]).find(p=>p.classId===c&&String(p.name).toLowerCase().replace(/’/g,"'")===n)?.id;
  const withPool=(c,n,kind,extra={})=>{const resourceId=pool(c,n);if(resourceId)add(kind,kind,{resourceId,...extra});else unsupportedFeatures.push(c+':'+n+' (missing resource pool)');};
  if(has('fighter','second wind'))withPool('fighter','second wind','second-wind',{fighterLevel:d.classLevels.fighter});
  if(has('fighter','action surge'))withPool('fighter','action surge','action-surge');
  if(has('barbarian','rage'))withPool('barbarian','rage','rage',{damageBonus:d.classLevels.barbarian>=16?4:d.classLevels.barbarian>=9?3:2});
  if(has('barbarian','reckless attack'))add('reckless-attack','reckless-attack');
  if(has('rogue','cunning action'))add('cunning-action','cunning-action');
  if(has('monk','martial arts'))add('martial-arts','martial-arts');
  if(has('monk',"monk's focus"))for(const kind of ['patient-defense','step-of-wind','flurry-of-blows'])withPool('monk',"monk's focus",kind,kind==='flurry-of-blows'?{attacks:d.classLevels.monk>=10?3:2}:{});
  if(has('monk','stunning strike')){const resourceId=pool('monk',"monk's focus");if(resourceId)add('stunning-strike','stunning-strike',{resourceId,dc:8+d.proficiencyBonus+mods.wis});else unsupportedFeatures.push('monk:stunning strike (missing Focus pool)');}
  const spellEntries=d.spellcasting?.spellEntries||[];
  const shieldSpell=spellEntries.some(e=>e.name==='Shield'&&e.level===1&&['eligible-selection','granted'].includes(e.availability)&&(e.castingMethods||[]).some(m=>m.mode==='spell-slot'&&!m.condition));
  if(has('paladin',"paladin's smite")||has('paladin','paladin smite')){
   const resourceId='paladin:divine-smite-free';
   if(Object.hasOwn(classResources,resourceId))throw new RangeError('duplicate smite resource');
   classResources[resourceId]={max:1,remaining:1,shortRest:0,longRest:'all'};add('divine-smite','divine-smite',{resourceId});
  }else if(spellEntries.some(e=>e.name==='Divine Smite'&&['eligible-selection','granted'].includes(e.availability)))add('divine-smite','divine-smite');
  const rows=d.attacks||[],bindings=options.attackProfiles??rows.flatMap((row,rowIndex)=>{const profile=automaticAttackProfile(row,rowIndex,d);return profile?[{rowIndex,profile}]:[];}),seenRows=new Set();
  const attacks=bindings.map(binding=>{
   const i=integer(binding.rowIndex,'attack row index'),row=rows[i],p=binding.profile;
   if(!row||seenRows.has(i)||!p||row.kind!==p.kind||!Number.isSafeInteger(row.attackBonus)||p.bonus!==undefined&&p.bonus!==row.attackBonus)throw new RangeError('invalid attack binding');
   seenRows.add(i);
   if(p.mastery!=null&&p.mastery!==String(row.mastery??'').toLowerCase())throw new RangeError('attack mastery mismatch');
   return {...p,damage:p.damage?.map(d=>({...d})),bonus:row.attackBonus};
  });
  const alternativeAttackRows=[];rows.forEach((r,i)=>{if(seenRows.has(i))return;if(r.extraAttack&&r.mode?.startsWith('Light extra attack')&&attacks.some(p=>p.light&&p.weaponId===r.hand+':'+r.name&&p.kind===r.kind)){alternativeAttackRows.push(i);return;}unsupportedAttacks.push({rowIndex:i,name:r.name,kind:r.kind,mode:r.mode});});
  const spellBindings=options.spellProfiles??spellEntries.flatMap((entry,entryIndex)=>{const profile=automaticSpellProfile(entry,entryIndex,level,options);return profile?[{entryIndex,profile}]:[];}),seenSpells=new Set();
  const spells=spellBindings.map(binding=>{
   const i=integer(binding.entryIndex,'spell entry index'),entry=spellEntries[i],p=binding.profile;
   if(!entry||seenSpells.has(i)||!p||!['eligible-selection','granted'].includes(entry.availability)||entry.level!==p.level||entry.name==='Divine Smite')throw new RangeError('invalid spell binding');
   // The profile must be separately prepared/eligible at runtime; a spellbook
   // entry or Mystic Arcanum is not automatically a slot-castable spell.
   if(entry.sourceType==='mystic-arcanum'||entry.availability==='spellbook-only'||!(entry.castingMethods||[]).some(m=>m.mode===(p.level===0?'cantrip':'spell-slot')&&!m.condition))throw new RangeError('unsupported casting method');
   const casting=entry.casting||{},profile={...p};
   if(p.kind==='attack'){if(!Number.isSafeInteger(casting.spellAttackBonus)||p.attackBonus!==undefined&&p.attackBonus!==casting.spellAttackBonus)throw new RangeError('spell attack bonus mismatch');profile.attackBonus=casting.spellAttackBonus;}
   if(p.ability!=null){if(!Number.isSafeInteger(casting.saveDC)||p.dc!==undefined&&p.dc!==casting.saveDC)throw new RangeError('spell save DC mismatch');profile.dc=casting.saveDC;}
   seenSpells.add(i);return normalizeSpell(profile);
  });
  spellEntries.forEach((e,i)=>{if(!seenSpells.has(i)&&!(e.name==='Divine Smite'&&classAbilities.some(a=>a.kind==='divine-smite'))&&!(e.name==='Shield'&&shieldSpell))unsupportedSpells.push({entryIndex:i,name:e.name,source:e.source,availability:e.availability});});
  const standard=d.spellcasting?.slotPools?.standard||[],spellSlots=Array(9).fill(0),spellSlotMaximums=Array(9).fill(0),seenLevels=new Set();
  for(const p of standard){const n=integer(p.spellLevel,'slot level',1),max=integer(p.maximum,'slot maximum'),remaining=integer(p.remaining??max,'slots remaining');if(n>9||seenLevels.has(n)||remaining>max)throw new RangeError('invalid slot pool');seenLevels.add(n);spellSlots[n-1]=remaining;spellSlotMaximums[n-1]=max;}
  const pact=d.spellcasting?.slotPools?.pact;let pactSlots=null,pactSlotMaximum=0;
  if(pact){const level=integer(pact.spellLevel,'pact level',1),maximum=integer(pact.maximum,'pact maximum'),remaining=integer(pact.remaining??maximum,'pact remaining');if(level>5||remaining>maximum)throw new RangeError('invalid pact pool');pactSlots={level,remaining};pactSlotMaximum=maximum;}
  const c=d.combat,maxHp=integer(c.maxHitPoints,'maximum HP',1),resistances=(d.defenses?.resistances||[]).map(v=>String(v).toLowerCase());
  const supportedFeatures=new Set(['fighter:second wind','fighter:action surge','barbarian:rage','barbarian:reckless attack','rogue:cunning action','rogue:sneak attack','rogue:uncanny dodge','rogue:evasion','monk:evasion','monk:martial arts','monk:stunning strike',"monk:monk's focus","paladin:paladin's smite",'paladin:paladin smite']);
  for(const f of features)if(!supportedFeatures.has(f))unsupportedFeatures.push(f);
  const inventory=options.inventory===undefined?importCombatInventory(d.equipment):normalizeInventory(options.inventory);
  const progression=normalizeProgression({level,classLevels:d.classLevels,source:'planner',abilityScores:scores,history:Array.isArray(d.progression)&&d.progression.length===level?d.progression.map(row=>({classId:row.classId,subclass:row.subclass??null})):null,identity:{name:String(d.identity.name??''),origin:sortedJSON({species:d.identity.species??snapshot.species??null,background:d.identity.background??snapshot.background??null,variant:d.identity.lineage??d.identity.variant??snapshot.variant??null}),equipment:sortedJSON(d.equipment?.equipped??{})}});
  const actor={id:options.id,progression,inventory,uncannyDodge:has('rogue','uncanny dodge'),shieldSpell,shieldComponentsReady:options.shieldComponentsReady!==false,evasion:has('rogue','evasion')||has('monk','evasion'),team:options.team??'party',position:options.position?{...options.position}:null,initiative:options.initiative,dexterityModifier:mods.dex,name:d.identity.name,size,creatureType:options.creatureType??'humanoid',proficiencyBonus:d.proficiencyBonus,abilityModifiers:mods,savingThrowBonuses:saves,medicineBonus:d.skills?.medicine?.modifier??0,stealthBonus:d.skills?.stealth?.modifier??mods.dex,perceptionBonus:d.skills?.perception?.modifier??mods.wis,stealthDisadvantage:['Padded Armor','Padded','Scale Mail','Half Plate','Ring Mail','Chain Mail','Splint Armor','Splint','Plate Armor','Plate'].includes(d.equipment?.equipped?.armor),athleticsBonus:d.skills?.athletics?.modifier??mods.str,acrobaticsBonus:d.skills?.acrobatics?.modifier??mods.dex,deathSaveEnabled:true,hp:maxHp,maxHp,ac:c.armorClass,speed:c.speed,attacksPerAction:c.attacksPerAction,resistances,attacks,spells,spellSlots,spellSlotMaximums,pactSlots,pactSlotMaximum,hitDice:classHitDice(d.classLevels),classResources,classAbilities,sneakAttackDice:has('rogue','sneak attack')?Math.ceil(d.classLevels.rogue/2):0,twoWeaponFighting:options.twoWeaponFighting??rows.some(r=>r.extraAttack&&r.notes?.includes('Two-Weapon Fighting')),heavyArmor:options.heavyArmor??['Ring Mail','Chain Mail','Splint Armor','Plate Armor'].includes(d.equipment?.equipped?.armor),freeHands:options.freeHands??(typeof d.equipment?.equipped?.main==='string'&&typeof d.equipment?.equipped?.offhand==='string'?Number(!d.equipment.equipped.main)+Number(!d.equipment.equipped.offhand&&!IMPORT_WEAPONS[d.equipment.equipped.main]?.[3].includes('2H')):0)};
  // Reuse the encounter validator so malformed snapshots fail before gameplay.
  if(!options.position||!Number.isSafeInteger(options.position.x)||!Number.isSafeInteger(options.position.y)||!Number.isSafeInteger(options.initiative))throw new RangeError('encounter placement and initiative required');
  createEncounter({actors:[actor],grid:{width:options.position.x+1,height:options.position.y+1}});
  return {actor,coverage:{unsupportedAttacks,alternativeAttackRows,inventoryLimitedAttacks:attacks.filter(p=>p.ammunition||p.thrown).map(p=>p.id),inventoryUnavailableAttacks:attacks.filter(p=>!attackInventory(actor,p).ok).map(p=>p.id),blockedComponentSpells:spells.filter(p=>!p.componentsReady).map(p=>p.id),unsupportedSpells,unsupportedFeatures,conditionalDefenses:d.defenses?.conditional?.length??0,conditionImmunities:d.defenses?.immunities?.length??0,defenseAdvantages:d.defenses?.advantages?.length??0}};
 };
 const CLASS_HIT_DICE=Object.freeze({barbarian:12,bard:8,cleric:8,druid:8,fighter:10,monk:8,paladin:10,ranger:10,rogue:8,sorcerer:6,warlock:8,wizard:6});
 const normalizeHitDice=pools=>{
  if(!Array.isArray(pools))throw new TypeError('invalid hit dice');
  const seen=new Set();return pools.map(p=>{
   const sides=integer(p.sides,'hit die size',2),max=integer(p.max,'maximum hit dice'),remaining=integer(p.remaining??max,'remaining hit dice');
   if(![6,8,10,12].includes(sides)||seen.has(sides)||remaining>max)throw new RangeError('invalid hit dice pool');seen.add(sides);return {sides,max,remaining};
  }).sort((a,b)=>a.sides-b.sides);
 };
 const classHitDice=levels=>{
  const pools={};for(const [id,n] of Object.entries(levels)){if(n===0)continue;const sides=CLASS_HIT_DICE[id];if(!sides)throw new RangeError('unsupported class hit die');pools[sides]=(pools[sides]||0)+integer(n,'class level',1);}
  return normalizeHitDice(Object.entries(pools).map(([sides,max])=>({sides:Number(sides),max})));
 };

 const readCampaignDefinition=input=>{
  const raw=typeof input==='string'?input:JSON.stringify(input);
  if(typeof raw!=='string'||raw.length>250000)throw new RangeError('Campaign definition exceeds size limit');
  const d=JSON.parse(raw,(k,v)=>{if(['__proto__','constructor','prototype'].includes(k))throw new RangeError('Unsafe campaign definition key');return v;});
  const valid=(ok,label)=>{if(!ok)throw new RangeError('Invalid campaign definition: '+label);};
  const id=v=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(v);
  const str=(v,max)=>typeof v==='string'&&v.trim().length>0&&v.length<=max;
  const bounded=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
  valid(d?.format==='AdventurerCampaignDefinition'&&d.version===1&&id(d.id)&&str(d.title,120),'format, ID or title');
  valid(Array.isArray(d.scenes)&&d.scenes.length>=1&&d.scenes.length<=12,'scene count');
  const seen=new Set();
  for(const s of d.scenes){
   valid(id(s?.id)&&!seen.has(s.id)&&str(s.title,120)&&str(s.intro,2000)&&str(s.victory,2000),'scene identity or narrative');seen.add(s.id);
   valid(bounded(s.travelMinutes??0,0,14400)&&bounded(s.reward?.xpPerCharacter,0,100000)&&bounded(s.reward?.goldPieces,0,100000),'travel or reward');
   valid(bounded(s.grid?.width,1,32)&&bounded(s.grid?.height,1,32),'map dimensions');
   valid(s.placements&&typeof s.placements==='object'&&!Array.isArray(s.placements)&&Object.hasOwn(s.placements,'adventurer'),'party placements');
   const party=Object.entries(s.placements);valid(party.length<=16&&party.every(([key,p])=>id(key)&&p&&Number.isSafeInteger(p.initiative)),'party placement IDs');
   valid(Array.isArray(s.enemies)&&s.enemies.length>=1&&s.enemies.length<=24,'enemy count');
   const ids=new Set(party.map(([key])=>key));
   for(const e of s.enemies){
    valid(id(e?.id)&&!ids.has(e.id)&&e.team==='enemy'&&str(e.name,100)&&e.hp===e.maxHp&&bounded(e.hp,1,1000)&&bounded(e.speed,0,120)&&['aggressor','defender','skirmisher','support'].includes(e.role)&&Array.isArray(e.attacks)&&e.attacks.length<=12&&Array.isArray(e.spells??[])&&(e.spells??[]).length<=30,'enemy profile');ids.add(e.id);
    valid(e.attacks.every(a=>Array.isArray(a.damage)&&a.damage.every(p=>bounded(p.count,0,100)&&bounded(p.sides,2,1000))),'enemy damage');
   }
   const dummy=party.map(([key,p])=>({id:key,team:'party',name:key,position:p.position,initiative:p.initiative,dexterityModifier:0,hp:1,maxHp:1,ac:10,speed:30}));
   createEncounter({actors:[...dummy,...s.enemies],grid:s.grid});
  }
  return d;
 };
 const normalizeStory=story=>{
  const definition=readCampaignDefinition(story.definition),sceneIndex=integer(story.sceneIndex,'story scene index'),finished=story.finished===true,rewardClaimed=story.rewardClaimed??finished;
  if(sceneIndex>=definition.scenes.length||typeof story.finished!=='boolean'||!Array.isArray(story.ledger)||typeof rewardClaimed!=='boolean'||story.ledger.length!==sceneIndex+(rewardClaimed?1:0)||finished&&(!rewardClaimed||sceneIndex!==definition.scenes.length-1))throw new RangeError('Invalid story progress');
  const ledger=story.ledger.map((e,i)=>{
   const scene=definition.scenes[i],reward=scene.reward;
   if(e?.sceneId!==scene.id||e.xpPerCharacter!==reward.xpPerCharacter||e.goldPieces!==reward.goldPieces||!Array.isArray(e.recipientIds)||new Set(e.recipientIds).size!==e.recipientIds.length||e.recipientIds.some(id=>typeof id!=='string'||!Object.hasOwn(scene.placements,id)))throw new RangeError('Invalid story reward ledger');
   return {sceneId:e.sceneId,xpPerCharacter:e.xpPerCharacter,goldPieces:e.goldPieces,recipientIds:[...e.recipientIds]};
  });
  return {definition,sceneIndex,finished,rewardClaimed,ledger};
 };
 const normalizeCampaign=campaign=>{
  const elapsedSeconds=integer(campaign?.elapsedSeconds??integer(campaign?.elapsedMinutes??0,'campaign elapsed minutes')*60,'campaign elapsed seconds'),elapsedMinutes=Math.floor(elapsedSeconds/60);
  const lastLongRestEndSecond=campaign?.lastLongRestEndSecond===null?null:campaign?.lastLongRestEndSecond===undefined?(campaign?.lastLongRestEnd==null?null:integer(campaign.lastLongRestEnd,'last long rest end')*60):integer(campaign.lastLongRestEndSecond,'last long rest end seconds');
  const lastLongRestEnd=lastLongRestEndSecond===null?null:Math.floor(lastLongRestEndSecond/60);
  const combatSettled=campaign?.combatSettled??(campaign?.story?.finished===true);
  if(typeof combatSettled!=='boolean'||lastLongRestEndSecond!==null&&lastLongRestEndSecond>elapsedSeconds||campaign?.elapsedSeconds!==undefined&&campaign?.elapsedMinutes!==undefined&&campaign.elapsedMinutes!==elapsedMinutes||campaign?.lastLongRestEndSecond!==undefined&&campaign?.lastLongRestEnd!==undefined&&campaign.lastLongRestEnd!==lastLongRestEnd)throw new RangeError('invalid campaign time');
  const fallen=campaign?.fallen??[];if(!Array.isArray(fallen)||fallen.some(a=>typeof a?.id!=='string'||typeof a.name!=='string'))throw new TypeError('invalid fallen roster');
  return {encounterNumber:integer(campaign?.encounterNumber??1,'encounter number',1),elapsedMinutes,elapsedSeconds,lastLongRestEnd,lastLongRestEndSecond,combatSettled,fallen:fallen.map(a=>({id:a.id,name:a.name})),...(campaign?.story?{story:normalizeStory(campaign.story)}:{})};
 };
 const createEncounter=({actors,grid,rules={},campaign={}})=>{
  const encounterRules=normalizeEncounterRules(rules),campaignState=normalizeCampaign(campaign);
  if(!Array.isArray(actors)||!actors.length)throw new TypeError('encounter actors required');
  const width=integer(grid.width,'grid width',1),height=integer(grid.height,'grid height',1);
  const position=p=>{
   const x=integer(p.x,'grid x'),y=integer(p.y,'grid y');
   if(x>=width||y>=height)throw new RangeError('grid position out of bounds');
   return {x,y};
  };
  const blocked=(grid.blocked||[]).map(position),difficult=(grid.difficult||[]).map(position),obscured=(grid.obscured||[]).map(position),hearingRange=integer(grid.hearingRange??30,'hearing range');
  const cover=(grid.cover||[]).map(p=>{if(!['half','three-quarters'].includes(p.kind))throw new RangeError('invalid cover kind');return {...position(p),kind:p.kind};});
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
    let range;
    if(profile.kind==='melee')range={reach:integer(profile.reach,'reach',5)};
    else if(profile.kind==='ranged'){const normalRange=integer(profile.normalRange,'normal range',5),longRange=integer(profile.longRange??normalRange,'long range',normalRange);range={normalRange,longRange};}
    else throw new RangeError('unsupported attack profile');
    if(!Number.isSafeInteger(profile.bonus))throw new TypeError('attack bonus must be integer');
    if(!Array.isArray(profile.damage)||!profile.damage.length)throw new TypeError('damage profile required');
    const damage=profile.damage.map(d=>{
     if(!DAMAGE_TYPES.includes(d.type)||!Number.isSafeInteger(d.bonus??0))throw new RangeError('invalid damage component');
     return {type:d.type,count:integer(d.count,'dice count'),sides:integer(d.sides,'die sides',2),bonus:d.bonus??0};
    });
    if(profile.opportunityEligible!==undefined&&typeof profile.opportunityEligible!=='boolean')throw new TypeError('invalid opportunity eligibility');
    const mastery=profile.mastery??null;if(mastery!==null&&!MASTERIES.includes(mastery))throw new RangeError('unknown mastery');
    if(profile.abilityModifier!==undefined&&!Number.isSafeInteger(profile.abilityModifier))throw new TypeError('invalid attack ability modifier');
    if(['graze','topple','cleave','nick'].includes(mastery)&&!Number.isSafeInteger(profile.abilityModifier))throw new TypeError('mastery requires attack ability modifier');
    if(mastery==='cleave'&&profile.kind!=='melee')throw new RangeError('unsupported mastery attack kind');
    if(profile.light!==undefined&&typeof profile.light!=='boolean')throw new TypeError('invalid Light flag');
    if(profile.light&&!Number.isSafeInteger(profile.abilityModifier))throw new TypeError('Light profile requires ability modifier');
    if(mastery==='nick'&&!profile.light)throw new RangeError('Nick requires Light profile');
    if(profile.weaponId!=null&&(typeof profile.weaponId!=='string'||!profile.weaponId))throw new TypeError('invalid weapon ID');
    if(profile.ability!=null&&!ABILITIES.includes(profile.ability))throw new RangeError('invalid attack ability');
    return {id:profile.id,kind:profile.kind,ability:profile.ability??null,unarmed:profile.unarmed===true,monkWeapon:profile.monkWeapon===true,weaponAttack:profile.weaponAttack!==false,heavyDisadvantage:profile.heavyDisadvantage===true,loading:profile.loading===true,greatWeaponFighting:profile.greatWeaponFighting===true&&profile.kind==='melee',ammunition:profile.ammunition===true,ammoKey:profile.ammoKey??null,inventoryKey:profile.inventoryKey??null,thrown:profile.thrown===true,...range,opportunityEligible:profile.kind==='melee'&&profile.opportunityEligible!==false,bonus:profile.bonus,damage,mastery,abilityModifier:profile.abilityModifier??0,light:profile.light===true,finesse:profile.finesse===true,rangedWeapon:profile.rangedWeapon===true,weaponId:profile.weaponId??profile.id};
   });
   if(a.concentration!=null&&(typeof a.concentration.spellId!=='string'||!a.concentration.spellId))throw new TypeError('invalid concentration');
   if(!Number.isSafeInteger(a.constitutionSaveBonus??0))throw new TypeError('Constitution save bonus must be integer');
   if(a.team!==undefined&&(typeof a.team!=='string'||!a.team))throw new TypeError('invalid team');
   if(!Number.isSafeInteger(a.medicineBonus??0))throw new TypeError('Medicine bonus must be integer');
   if(a.deathSaveEnabled!==undefined&&typeof a.deathSaveEnabled!=='boolean')throw new TypeError('invalid death save flag');
   const spellIds=new Set(),spells=(a.spells||[]).map(p=>{const normalized=normalizeSpell(p);if(spellIds.has(normalized.id))throw new RangeError('duplicate spell ID');spellIds.add(normalized.id);return normalized;});
   const spellSlots=(a.spellSlots||[]).map(n=>integer(n,'spell slot count'));if(spellSlots.length>9)throw new RangeError('invalid spell slots');
   const spellSlotMaximums=(a.spellSlotMaximums??spellSlots).map(n=>integer(n,'spell slot maximum'));restoreSpellSlots(spellSlots,spellSlotMaximums);
   const hitDice=normalizeHitDice(a.hitDice??[]);
   const pactSlots=a.pactSlots==null?null:{level:integer(a.pactSlots.level,'pact slot level',1),remaining:integer(a.pactSlots.remaining,'pact slots remaining')};
   const pactSlotMaximum=integer(a.pactSlotMaximum??pactSlots?.remaining??0,'pact maximum');if(pactSlots&&(pactSlots.level>5||pactSlots.remaining>pactSlotMaximum)||!pactSlots&&pactSlotMaximum)throw new RangeError('invalid pact slot pool');
   const savingThrowBonuses={};for(const ability of ABILITIES){const bonus=a.savingThrowBonuses?.[ability]??(ability==='con'?a.constitutionSaveBonus??0:0);if(!Number.isSafeInteger(bonus))throw new TypeError('invalid saving throw bonus');savingThrowBonuses[ability]=bonus;}
   const conditionImmunities=[...new Set(a.conditionImmunities||[])];if(conditionImmunities.some(c=>!CONDITIONS.includes(c)))throw new RangeError('invalid condition immunity');
   const size=a.size??'medium';if(!SIZE_ORDER.includes(size))throw new RangeError('invalid combatant size');
   const proficiencyBonusValue=integer(a.proficiencyBonus??2,'proficiency bonus',1);
   const classResources=normalizeResources(a.classResources),abilityIds=new Set();const classAbilities=(a.classAbilities||[]).map(p=>{
    const kinds=['second-wind','action-surge','cunning-action','rage','reckless-attack','patient-defense','step-of-wind','flurry-of-blows','martial-arts','divine-smite','stunning-strike'];
    const requiresResource=['second-wind','action-surge','rage','patient-defense','step-of-wind','flurry-of-blows','stunning-strike'].includes(p.kind);
    if(typeof p.id!=='string'||!p.id||abilityIds.has(p.id)||!kinds.includes(p.kind)||(requiresResource||p.resourceId!=null)&&!Object.hasOwn(classResources,p.resourceId))throw new RangeError('invalid class ability');abilityIds.add(p.id);
    const attacks=p.kind==='flurry-of-blows'?integer(p.attacks??2,'flurry attacks',2):null;if(attacks>3)throw new RangeError('invalid flurry count');
    return {id:p.id,kind:p.kind,resourceId:p.resourceId??null,...(p.kind==='second-wind'?{fighterLevel:integer(p.fighterLevel,'fighter level',1)}:p.kind==='rage'?{damageBonus:integer(p.damageBonus,'rage damage',1)}:p.kind==='flurry-of-blows'?{attacks}:p.kind==='stunning-strike'?{dc:integer(p.dc,'Focus save DC',1)}:{})};
   });
   const abilityModifiers={};for(const key of ABILITIES){const v=a.abilityModifiers?.[key]??0;if(!Number.isSafeInteger(v))throw new RangeError('invalid ability modifier');abilityModifiers[key]=v;}
   const freeHands=integer(a.freeHands??0,'free hands');if(freeHands>2)throw new RangeError('unsupported free hand count');
   const athleticsBonus=a.athleticsBonus??abilityModifiers.str,acrobaticsBonus=a.acrobaticsBonus??abilityModifiers.dex;if(!Number.isSafeInteger(athleticsBonus)||!Number.isSafeInteger(acrobaticsBonus))throw new RangeError('invalid escape skill bonus');
   const inventory=normalizeInventory(a.inventory);
   for(const p of attacks){if(p.ammoKey!=null&&!Object.values(AMMO_TYPES).includes(p.ammoKey)||p.inventoryKey!=null&&!Object.keys(IMPORT_WEAPONS).some(n=>n.toLowerCase()===p.inventoryKey)||inventory!=null&&p.thrown&&!p.inventoryKey)throw new RangeError('invalid attack inventory binding');}
   const stealthBonus=a.stealthBonus??abilityModifiers.dex,perceptionBonus=a.perceptionBonus??abilityModifiers.wis,passivePerception=a.passivePerception??10+perceptionBonus;
   if(![stealthBonus,perceptionBonus,passivePerception].every(Number.isSafeInteger))throw new RangeError('invalid detection statistics');
   const progression=normalizeProgression(a.progression);if(progression&&proficiencyBonus(progression.level)!==proficiencyBonusValue)throw new RangeError('character proficiency does not match level');
   const runtime={id:a.id,...(progression?{progression}:{}),dexterityModifier:a.dexterityModifier,stealthBonus,perceptionBonus,passivePerception,stealthDisadvantage:a.stealthDisadvantage===true,inventory,uncannyDodge:a.uncannyDodge===true,shieldSpell:a.shieldSpell===true,shieldComponentsReady:a.shieldComponentsReady!==false,evasion:a.evasion===true,spentAmmunition:{},name:a.name??a.id,size,abilityModifiers,freeHands,athleticsBonus,acrobaticsBonus,proficiencyBonus:proficiencyBonusValue,classResources,classAbilities,stunningStrikeTurn:null,rage:null,reckless:false,heavyArmor:a.heavyArmor===true,creatureType:a.creatureType??null,sneakAttackDice:integer(a.sneakAttackDice??0,'Sneak Attack dice'),sneakAttackTurn:null,twoWeaponFighting:a.twoWeaponFighting===true,spells,spellSlots,spellSlotMaximums,pactSlots,pactSlotMaximum,hitDice,savingThrowBonuses,conditionImmunities,spellConditionAdded:[],reactionAvailable:true,dodging:false,team:a.team??a.id,medicineBonus:a.medicineBonus??0,deathSaveEnabled:a.deathSaveEnabled===true,dead:false,stable:false,deathSuccesses:0,deathFailures:0,unconsciousFromZero:false,hp,maxHp,temporaryHp:integer(a.temporaryHp??0,'temporary HP'),ac:integer(a.ac,'AC'),speed:integer(a.speed,'speed'),position:p,conditions,attacks,attacksPerAction:integer(a.attacksPerAction??1,'attacks per action',1),resistances:defenses('resistances'),immunities:defenses('immunities'),vulnerabilities:defenses('vulnerabilities'),constitutionSaveBonus:savingThrowBonuses.con,concentration:hp===0||conditionEffects(conditions).incapacitated||!a.concentration?null:{spellId:a.concentration.spellId}};
   if(hp===0){if(!runtime.deathSaveEnabled)return markDead(runtime);return {...runtime,unconsciousFromZero:!conditions.includes('unconscious'),conditions:setCondition(setCondition(conditions,'unconscious'),'prone')};}
   return runtime;
  });
  const first=copy.find(a=>a.id===order[0]);
  return {version:1,revision:0,round:1,index:0,order,actors:copy,rules:encounterRules,campaign:campaignState,recovery:{ammoRecovered:false,shortRestOpen:false,participants:[],shortRests:0,longRests:0},grid:{width,height,blocked,difficult,cover,obscured,hearingRange},activeEffects:[],turn:combatTurn(first)};
 };
 // The recovery layer uses encounter state, not the original character snapshot.
 const encounterOutcome=state=>{
  if(!state||state.pendingDefense||state.pendingMovement||state.pendingZoneTriggers?.length)return null;
  const party=state.actors.filter(a=>a.team==='party'),enemies=state.actors.filter(a=>a.team==='enemy');
  if(!party.length||!enemies.length)return null;
  const hostileDown=enemies.every(a=>a.dead||a.hp<=0),partyOut=party.every(a=>a.dead||a.hp<=0&&(!a.deathSaveEnabled||a.stable));
  return hostileDown&&partyOut?'draw':hostileDown?'victory':partyOut?'defeat':null;
 };

 // Six seconds per combat round; a victory accounts for its final partial round
 // once. During combat the clock is derived from the round counter, not turns.
 const campaignTime=state=>{
  const c=state.campaign??{},base=c.elapsedSeconds??(c.elapsedMinutes??0)*60;
  return (c.combatSettled??(c.story?.finished===true))?base:base+6*Math.max(0,state.round-1+(encounterOutcome(state)?1:0));
 };
 const addCampaignSeconds=(campaign,seconds)=>{
  const elapsedSeconds=integer(campaign.elapsedSeconds+integer(seconds,'elapsed seconds'),'campaign elapsed seconds');
  return {...campaign,elapsedSeconds,elapsedMinutes:Math.floor(elapsedSeconds/60)};
 };
 const longRestWaitSeconds=state=>{
  const c=state.campaign??{},last=c.lastLongRestEndSecond??(c.lastLongRestEnd==null?null:c.lastLongRestEnd*60);
  return last===null?0:Math.max(0,57600-(campaignTime(state)-last));
 };
 // Only supported, non-hostile party-to-party spell buffs can travel with the
 // party. Zones, grapples, hiding, weapon riders and hostile effects are local.
 const travellingSpellEffect=(state,e)=>{
  const source=state.actors.find(a=>a.id===e.casterId),target=state.actors.find(a=>a.id===e.targetId);
  const spell=source?.spells?.find(p=>p.id===e.spellId&&p.kind===e.kind);
  if(!source||!target||source.team!=='party'||target.team!=='party'||source.dead||target.dead||!spell||!(spell.durationRounds>1)||!['ally','self','any'].includes(spell.target))return false;
  if(e.concentration&&(!source.concentration||source.concentration.spellId!==e.spellId||source.hp<=0||conditionEffects(source.conditions||[]).incapacitated))return false;
  if(e.kind==='ac-buff')return true;
  if(e.kind==='modifier')return Object.values(e.modifiers||{}).every(n=>n>=0)&&Object.values(e.modifiers||{}).some(n=>n>0);
  return e.kind==='condition'&&e.condition==='invisible'&&!e.hide&&!e.repeatSave;
 };
 const effectRemainingSeconds=(state,e)=>{
  if(!Number.isSafeInteger(e.expiresRound)&&!Number.isSafeInteger(e.expiresAtSecond))return null;
  const base=state.campaign?.elapsedSeconds??(state.campaign?.elapsedMinutes??0)*60;
  const expiry=e.expiresAtSecond??(base+(e.expiresRound-1)*6);
  return Math.max(0,expiry-campaignTime(state));
 };
 const clearUnlinkedConcentration=(actors,effects)=>actors.map(a=>a.concentration&&!effects.some(e=>e.casterId===a.id&&e.concentration&&e.spellId===a.concentration.spellId)?endConcentration(a):a);
 const expireDowntimeEffects=(state,campaign,actors=state.actors,breakConcentration=false)=>{
  const candidate={...state,campaign,actors};
  const effects=(state.activeEffects||[]).filter(e=>!(breakConcentration&&e.concentration)&&travellingSpellEffect(candidate,e)&&e.expiresAtSecond>campaign.elapsedSeconds);
  const expired=(state.activeEffects||[]).filter(e=>!effects.includes(e));
  return {actors:reconcileSpellConditions(clearUnlinkedConcentration(actors,effects),effects),activeEffects:effects,expired};
 };
 const settleCombatClock=state=>{
  const base=normalizeCampaign(state.campaign);
  if(base.combatSettled)return {...state,campaign:base};
  const elapsed=campaignTime(state),campaign={...addCampaignSeconds(base,elapsed-base.elapsedSeconds),combatSettled:true};
  const effects=(state.activeEffects||[]).map(e=>({...e,expiresAtSecond:e.expiresAtSecond??(Number.isSafeInteger(e.expiresRound)?base.elapsedSeconds+(e.expiresRound-1)*6:null)}));
  const prepared={...state,campaign,activeEffects:effects};
  const result=expireDowntimeEffects(prepared,campaign);
  return {...prepared,actors:result.actors,activeEffects:result.activeEffects};
 };
 const recoveryCommand=(state,command,dice={})=>{
  const reject=reason=>({ok:false,reason,state,events:[]});
  try{
   if(command.expectedRevision!==undefined&&command.expectedRevision!==state.revision)return reject('stale-revision');
   if(state.campaign?.story?.finished)return reject('campaign-completed');
   if(encounterOutcome(state)!=='victory')return reject('recovery-requires-victory');
   const settled=settleCombatClock(state);let campaign=settled.campaign,recovery={...state.recovery},actors=settled.actors,events=[];
   const party=actors.filter(a=>a.team==='party'),unstable=party.some(needsDeathSave);
   const target=party.find(a=>a.id===command.actorId);
   const update=a=>{actors=actors.map(x=>x.id===a.id?a:x);};
   const time=minutes=>{campaign=addCampaignSeconds(campaign,minutes*60);};
   const recharge=(a,rest)=>{
    const result={...a,classResources:recoverClassResources(a.classResources,rest),pactSlots:a.pactSlots?{...a.pactSlots,remaining:a.pactSlotMaximum??a.pactSlots.remaining}:null};
    if(rest==='longRest')return {...recoverCombatant(result,result.maxHp),temporaryHp:0,spellSlots:restoreSpellSlots(a.spellSlots,a.spellSlotMaximums??a.spellSlots),hitDice:normalizeHitDice(a.hitDice??[]).map(p=>({...p,remaining:p.max})),concentration:null};
    return result;
   };
   if(command.type==='resolve-death-save'){
    if(recovery.shortRestOpen||!target||!needsDeathSave(target))return reject('death-save-not-required');
    const next=deathSave(target,dice.d20);update(next);campaign=addCampaignSeconds(campaign,6);events.push({type:'death-save',actorId:target.id,roll:dice.d20,hpAfter:next.hp,stable:next.stable,dead:next.dead,successes:next.deathSuccesses,failures:next.deathFailures});
   }else if(command.type==='recover-stable'){
    if(unstable||recovery.shortRestOpen||!target||target.dead||!target.stable||target.hp!==0)return reject('stable-recovery-unavailable');
    const hours=integer(dice.d4,'recovery hours',1);if(hours>4)return reject('invalid-input');time(hours*60);update(recoverCombatant(target,1));events.push({type:'stable-recovered',actorId:target.id,hours,healing:1});
   }else if(command.type==='recover-ammunition'){
    if(unstable||recovery.shortRestOpen||recovery.ammoRecovered)return reject('ammunition-recovery-unavailable');
    for(const a of party.filter(a=>!a.dead&&a.hp>0)){const next=recoverSpentAmmunition(a);update(next);const recovered=Object.fromEntries(Object.entries(a.spentAmmunition||{}).map(([k,n])=>[k,Math.floor(n/2)]));events.push({type:'ammunition-recovered',actorId:a.id,recovered});}
    recovery.ammoRecovered=true;time(1);
   }else if(command.type==='begin-short-rest'){
    if(unstable||recovery.shortRestOpen)return reject('short-rest-unavailable');
    recovery.participants=party.filter(a=>!a.dead&&a.hp>0).map(a=>a.id);if(!recovery.participants.length)return reject('no-rest-participants');
    recovery.shortRestOpen=true;events.push({type:'short-rest-started'});
   }else if(command.type==='spend-hit-die'){
    if(!recovery.shortRestOpen||!target||!recovery.participants.includes(target.id)||target.dead||target.hp<=0||target.hp>=target.maxHp)return reject('hit-die-unavailable');
    const pool=(target.hitDice||[]).find(p=>p.sides===command.sides);if(!pool||pool.remaining<1)return reject('hit-die-unavailable');
    const roll=integer(dice.roll,'hit die roll',1);if(roll>pool.sides)return reject('invalid-input');
    const bonus=target.abilityModifiers?.con??0,healed=recoverCombatant(target,Math.max(1,roll+bonus));update({...healed,hitDice:target.hitDice.map(p=>p.sides===pool.sides?{...p,remaining:p.remaining-1}:p)});
    events.push({type:'hit-die-spent',actorId:target.id,sides:pool.sides,roll,bonus,healing:healed.hp-target.hp});
   }else if(command.type==='finish-short-rest'){
    if(!recovery.shortRestOpen)return reject('short-rest-not-started');for(const a of party.filter(a=>recovery.participants.includes(a.id)&&!a.dead&&a.hp>0))update(recharge(a,'shortRest'));
    recovery={...recovery,shortRestOpen:false,participants:[],shortRests:recovery.shortRests+1};time(60);events.push({type:'short-rest-finished'});
   }else if(command.type==='wait'){
    if(unstable||recovery.shortRestOpen||party.some(a=>!a.dead&&a.hp===0))return reject('wait-unavailable');
    const minutes=integer(command.minutes,'wait minutes',1);if(minutes>960)return reject('invalid-input');time(minutes);events.push({type:'campaign-waited',minutes});
   }else if(command.type==='long-rest'){
    if(unstable||recovery.shortRestOpen||longRestWaitSeconds(settled)>0)return reject('long-rest-unavailable');
    if(!party.some(a=>!a.dead&&a.hp>0))return reject('no-rest-participants');
    for(const a of party.filter(a=>!a.dead&&a.hp>0)){const next=recharge(a,'longRest');update(next);events.push({type:'long-rest-recovered',actorId:a.id,healing:next.hp-a.hp});}
    time(480);campaign={...campaign,lastLongRestEnd:campaign.elapsedMinutes,lastLongRestEndSecond:campaign.elapsedSeconds};recovery.longRests+=1;events.push({type:'long-rest-finished'});
   }else return reject('unknown-recovery-command');
   const timed=expireDowntimeEffects(settled,campaign,actors,command.type==='long-rest');
   for(const e of timed.expired)events.push({type:'spell-effect-ended',actorId:e.casterId,targetId:e.targetId,spellId:e.spellId,reason:'downtime-ended'});
   const revision=state.revision+1;return {ok:true,state:{...settled,actors:timed.actors,activeEffects:timed.activeEffects,recovery,campaign,revision},events:events.map(e=>({...e,revision,round:state.round}))};
  }catch(error){if(error instanceof TypeError||error instanceof RangeError)return reject('invalid-input');throw error;}
 };
 // Build a fresh encounter from the existing surviving party. No reimport,
 // resurrection, resource refill or experience award occurs at this boundary.
 const carryEncounter=(previous,{actors:enemies,grid,placements={},travelMinutes=0})=>{
  if(encounterOutcome(previous)!=='victory'||previous.recovery?.shortRestOpen)throw new RangeError('encounter not ready to continue');
  const party=previous.actors.filter(a=>a.team==='party');
  if(party.some(needsDeathSave))throw new RangeError('resolve death saves first');
  if(!party.some(a=>a.id==='adventurer'&&!a.dead&&a.hp>0))throw new RangeError('Adventurer must be conscious to continue');
  if(!Array.isArray(enemies)||!enemies.length||enemies.some(a=>a.team!=='enemy'))throw new RangeError('new enemy roster required');
  const settled=settleCombatClock(previous),travelTime=addCampaignSeconds(settled.campaign,integer(travelMinutes,'travel minutes')*60);
  const timed=expireDowntimeEffects(settled,travelTime);
  const campaign={...travelTime,encounterNumber:travelTime.encounterNumber+1,combatSettled:false};
  for(const a of party.filter(a=>a.dead))if(!campaign.fallen.some(f=>f.id===a.id))campaign.fallen.push({id:a.id,name:a.name??a.id});
  const survivors=timed.actors.filter(a=>a.team==='party'&&!a.dead).map(a=>({...a,position:placements[a.id]?.position??a.position,initiative:placements[a.id]?.initiative??(previous.order.length-previous.order.indexOf(a.id)),conditions:(a.conditions||[]).filter(c=>!a.spellConditionAdded?.includes(c)&&c!=='grappled'&&!(c==='prone'&&a.hp>0))}));
  const next=createEncounter({actors:[...survivors,...enemies],grid,rules:previous.rules,campaign});
  const effects=timed.activeEffects.map(e=>({...e,createdRound:0,createdIndex:-1,expiresRound:1+Math.ceil((e.expiresAtSecond-campaign.elapsedSeconds)/6)}));
  const actors=reconcileSpellConditions(next.actors.map(a=>{const old=survivors.find(x=>x.id===a.id);return old&&old.hp===0?{...a,stable:old.stable,deathSuccesses:old.deathSuccesses,deathFailures:old.deathFailures,unconsciousFromZero:old.unconsciousFromZero}:a;}),effects);
  const state={...next,actors,activeEffects:effects};
  return {...state,turn:combatTurn(actors.find(a=>a.id===next.order[next.index]),state)};
 };


 const continueEncounter=(previous,definition)=>{if(previous.campaign?.story)throw new RangeError('Use story progression for a story campaign');return carryEncounter(previous,definition);};
 // A story campaign is opt-in; standalone sandboxes may still repeat training.
 const storyPartyPlacement=(party,scene)=>party.map(a=>{
  const p=scene.placements[a.id];if(!p)throw new RangeError('No placement for '+a.id);
  return {...a,position:p.position,initiative:p.initiative};
 });
 const startStoryCampaign=({definition,party,rules={}})=>{
  const d=readCampaignDefinition(definition),scene=d.scenes[0];
  if(!Array.isArray(party)||!party.length||party.some(a=>a.team!=='party'||a.dead||a.hp<=0)||!party.some(a=>a.id==='adventurer'))throw new RangeError('A conscious starting party is required');
  for(const stage of d.scenes)storyPartyPlacement(party,stage);
  return createEncounter({actors:[...storyPartyPlacement(party,scene),...scene.enemies],grid:scene.grid,rules,campaign:{elapsedMinutes:scene.travelMinutes??0,story:{definition:d,sceneIndex:0,finished:false,rewardClaimed:false,ledger:[]}}});
 };
 const storyProgress=state=>{
  const story=state?.campaign?.story;if(!story)return null;
  const scene=story.definition.scenes[story.sceneIndex],xpByActor={};let goldPieces=0;
  for(const entry of story.ledger){goldPieces+=entry.goldPieces;for(const id of entry.recipientIds)xpByActor[id]=(xpByActor[id]||0)+entry.xpPerCharacter;}
  return {title:story.definition.title,scene,index:story.sceneIndex,total:story.definition.scenes.length,finished:story.finished,rewardClaimed:story.rewardClaimed??story.finished,xpByActor,goldPieces};
 };

 const characterProgress= (state,actorId='adventurer')=>{
  const a=state?.actors?.find(x=>x.id===actorId),p=a?.progression;if(!p||a.team!=='party')return null;
  const earnedXP=storyProgress(state)?.xpByActor[actorId]??0,totalXP=p.startingXp+earnedXP,eligibleLevel=levelForXP(totalXP),nextThreshold=p.level<20?xpThreshold(p.level+1):null;
  return {level:p.level,startingLevel:p.startingLevel,startingXP:p.startingXp,earnedXP,totalXP,eligibleLevel,nextThreshold,xpToNext:nextThreshold===null?null:Math.max(0,nextThreshold-totalXP),eligible:eligibleLevel>p.level&&!a.dead,source:p.source};
 };
 const assertStoryDowntime=state=>{
  if(encounterOutcome(state)!=='victory'||state.recovery?.shortRestOpen)throw new RangeError('Encounter not ready to advance');
  const party=state.actors.filter(a=>a.team==='party');
  if(party.some(needsDeathSave)||!party.some(a=>a.id==='adventurer'&&!a.dead&&a.hp>0))throw new RangeError('Resolve death saves and recover the Adventurer before advancing');
  return party;
 };
 const claimStoryReward=(state,expectedRevision=state.revision)=>{
  if(expectedRevision!==state.revision)throw new RangeError('Stale campaign revision');
  const party=assertStoryDowntime(state),settled=settleCombatClock(state),campaign=settled.campaign,story=campaign.story;
  if(!story||story.finished||story.rewardClaimed)throw new RangeError('No unclaimed story reward');
  const scene=story.definition.scenes[story.sceneIndex],reward={sceneId:scene.id,xpPerCharacter:scene.reward.xpPerCharacter,goldPieces:scene.reward.goldPieces,recipientIds:party.filter(a=>!a.dead).map(a=>a.id)},revision=state.revision+1;
  return {state:{...settled,revision,campaign:{...campaign,story:{...story,rewardClaimed:true,ledger:[...story.ledger,reward]}}},events:[{type:'story-reward',...reward,round:state.round,revision}]};
 };
 const advanceStoryCampaign=(state,expectedRevision=state.revision)=>{
  if(expectedRevision!==state.revision)throw new RangeError('Stale campaign revision');
  const party=assertStoryDowntime(state),initial=normalizeCampaign(state.campaign).story;
  if(!initial||initial.finished)throw new RangeError('No unfinished story campaign');
  const claimed=initial.rewardClaimed?{state:settleCombatClock(state),events:[]}:claimStoryReward(state,expectedRevision);
  const settled=claimed.state,campaign=settled.campaign,story=campaign.story;
  const finished=story.sceneIndex===story.definition.scenes.length-1,nextStory={...story,sceneIndex:finished?story.sceneIndex:story.sceneIndex+1,finished,rewardClaimed:finished};
  if(finished){
   const fallen=[...campaign.fallen];for(const a of party.filter(a=>a.dead))if(!fallen.some(f=>f.id===a.id))fallen.push({id:a.id,name:a.name});
   const next={...settled,revision:settled.revision+1,campaign:{...campaign,fallen,story:nextStory}};
   return {state:next,events:[...claimed.events,{type:'campaign-completed',round:state.round,revision:next.revision}]};
  }
  const nextScene=story.definition.scenes[nextStory.sceneIndex];
  storyPartyPlacement(party.filter(a=>!a.dead),nextScene);
  const next=carryEncounter({...settled,campaign:{...campaign,story:nextStory}}, {actors:nextScene.enemies,grid:nextScene.grid,placements:nextScene.placements,travelMinutes:nextScene.travelMinutes??0});
  return {state:next,events:[...claimed.events,{type:'story-scene-started',sceneId:nextScene.id,round:next.round,revision:next.revision}]};
 };
 // Reuse Planner's validated character export for the new level. A campaign
 // actor's spent resources are preserved; this is not a resupply or rest.
 const MULTICLASS_REQUIREMENTS=Object.freeze({
  barbarian:[['str']],bard:[['cha']],cleric:[['wis']],druid:[['wis']],fighter:[['str','dex']],monk:[['dex'],['wis']],paladin:[['str'],['cha']],ranger:[['dex'],['wis']],rogue:[['dex']],sorcerer:[['cha']],warlock:[['cha']],wizard:[['int']]
 });
 // Alternative abilities within one group are OR; separate groups are AND.
 // Legacy saves may have modifiers but no scores. A +1 modifier cannot
 // distinguish 12 from 13, so a matching previous Planner snapshot is needed.
 const classAdvancementOptions=(state,{actorId='adventurer',previousSnapshot=null}={})=>{
  const actor=state?.actors?.find(a=>a.id===actorId),p=actor?.progression;
  if(!p||p.source!=='planner'||p.level>=20)return [];
  let scores=p.abilityScores??null;
  if(!scores&&previousSnapshot){
   const prior=importCharacter(previousSnapshot,{id:actorId,team:'party',position:actor.position,initiative:0,inventory:actor.inventory}).actor.progression;
   if(prior.level!==p.level||sortedJSON(prior.identity)!==sortedJSON(p.identity)||sortedJSON(prior.classLevels)!==sortedJSON(p.classLevels)||sortedJSON(prior.history??null)!==sortedJSON(p.history??null)||Object.entries(prior.abilityScores).some(([id,score])=>modifier(score)!==actor.abilityModifiers[id]))throw new RangeError('Previous Planner snapshot does not match campaign advancement data');
   scores=prior.abilityScores;
  }
  const meets=id=>scores?scores[id]>=13:actor.abilityModifiers?.[id]>=2?true:actor.abilityModifiers?.[id]<=0?false:null;
  return Object.entries(MULTICLASS_REQUIREMENTS).map(([classId,groups])=>{
   const currentLevel=p.classLevels[classId]??0,multiclass=currentLevel===0;
   const requirements=multiclass?[...new Set([...Object.keys(p.classLevels),classId])].flatMap(id=>MULTICLASS_REQUIREMENTS[id]):[];
   const results=requirements.map(group=>group.map(meets)).map(values=>values.includes(true)?true:values.every(v=>v===false)?false:null);
   const status=results.includes(false)?'ineligible':results.includes(null)?'unverified':'eligible';
   return {classId,currentLevel,nextLevel:currentLevel+1,multiclass,status,requirements:requirements.map(group=>[...group])};
  });
 };
 // Milestones describe required advancement decisions, not executable feature grants.
 const SUBCLASS_MILESTONES=Object.freeze({barbarian:[3,6,10,14],bard:[3,6,14],cleric:[3,6,17],druid:[3,6,10,14],fighter:[3,7,10,15,18],monk:[3,6,11,17],paladin:[3,7,15,20],ranger:[3,7,11,15],rogue:[3,9,13,17],sorcerer:[3,6,14,18],warlock:[3,6,10,14],wizard:[3,6,10,14]});
 const classAdvancementDetails=(state,classId,{actorId='adventurer',previousSnapshot=null}={})=>{
  const option=classAdvancementOptions(state,{actorId,previousSnapshot}).find(o=>o.classId===classId);
  if(!option)throw new RangeError('Unknown advancement class');
  const actor=state.actors.find(a=>a.id===actorId),level=option.nextLevel,hitDie=CLASS_HIT_DICE[classId],con=actor.abilityModifiers.con;
  const selectedSubclass=[...(actor.progression.history??[])].reverse().find(row=>row.classId===classId&&row.subclass)?.subclass??null;
  const featMilestone=level===19?'epic-boon':[4,8,12,16].includes(level)||classId==='fighter'&&[6,14].includes(level)||classId==='rogue'&&level===10?'feat-or-asi':null;
  return {...option,characterLevel:actor.progression.level+1,hitDie,averageHitPoints:Math.max(1,hitDie/2+1+con),minimumHitPoints:Math.max(1,1+con),maximumHitPoints:Math.max(1,hitDie+con),subclassMilestone:level===3?'choose':SUBCLASS_MILESTONES[classId].includes(level)?'features':null,selectedSubclass,featMilestone};
 };
 const levelUpFromPlanner=(state,{actorId='adventurer',snapshot,expectedRevision=state.revision,selectedClass=null,previousSnapshot=null})=>{
  if(expectedRevision!==state.revision)throw new RangeError('Stale campaign revision');
  assertStoryDowntime(state);
  const old=state.actors.find(a=>a.id===actorId),progress=characterProgress(state,actorId);
  if(!old||old.hp<=0||old.dead||!progress?.eligible||progress.source!=='planner')throw new RangeError('Character is not eligible for a Planner level-up');
  const imported=importCharacter(snapshot,{id:old.id,team:'party',position:old.position,initiative:state.order.length-state.order.indexOf(old.id),inventory:old.inventory});
  const p=old.progression,q=imported.actor.progression;
  if(q.level!==p.level+1||q.level>progress.eligibleLevel)throw new RangeError('Import exactly the next eligible character level');
  if(sortedJSON(p.identity)!==sortedJSON(q.identity))throw new RangeError('Character origin, name or equipped items changed');
  if(Object.keys(p.classLevels).some(id=>(q.classLevels[id]??0)<p.classLevels[id]))throw new RangeError('Existing class levels cannot be removed');
  const advancedClass=Object.keys(q.classLevels).find(id=>q.classLevels[id]===(p.classLevels[id]??0)+1);
  if(!advancedClass||selectedClass!==null&&selectedClass!==advancedClass)throw new RangeError('Export does not advance the selected class');
  const option=classAdvancementOptions(state,{actorId,previousSnapshot}).find(row=>row.classId===advancedClass);
  if(option?.status!=='eligible')throw new RangeError(option?.status==='unverified'?'Multiclass prerequisites cannot be verified from the previous character scores':'Multiclass ability score prerequisites are not met');
  if(p.history&&(!q.history||p.history.some((row,i)=>row.classId!==q.history[i].classId||row.subclass!==null&&row.subclass!==q.history[i].subclass)))throw new RangeError('Existing class and subclass history cannot be changed');
  if(option.nextLevel===3&&q.history&&!q.history.at(-1)?.subclass)throw new RangeError('Choose a subclass at class level 3 before advancing');
  if(imported.actor.maxHp<old.maxHp)throw new RangeError('Maximum HP cannot decrease on this advancement');
  const settled=settleCombatClock(state),current=settled.actors.find(a=>a.id===actorId);
  if(settled.activeEffects.some(e=>e.casterId===actorId&&!imported.actor.spells.some(sp=>sp.id===e.spellId&&sp.effectKey===(e.effectKey??e.spellId))))throw new RangeError('Wait for active spells whose profiles changed to expire before advancing');
  const fresh=createEncounter({actors:[imported.actor],grid:state.grid}).actors[0];
  const remaining=(oldMax=0,oldRemaining=0,newMax=0)=>Math.max(0,newMax-Math.max(0,oldMax-oldRemaining));
  const hitDice=fresh.hitDice.map(pool=>{const prior=current.hitDice.find(x=>x.sides===pool.sides);return {...pool,remaining:remaining(prior?.max,prior?.remaining,pool.max)};});
  const spellSlots=fresh.spellSlotMaximums.map((max,i)=>remaining(current.spellSlotMaximums[i],current.spellSlots[i],max));
  const pactSlots=fresh.pactSlots?{...fresh.pactSlots,remaining:remaining(current.pactSlotMaximum,current.pactSlots?.remaining,fresh.pactSlotMaximum)}:null;
  const classResources=Object.fromEntries(Object.entries(fresh.classResources).map(([id,resource])=>{const prior=current.classResources[id];return [id,{...resource,remaining:remaining(prior?.max,prior?.remaining,resource.max)}];}));
  const nextActor={...fresh,progression:{...q,startingLevel:p.startingLevel,startingXp:p.startingXp},hp:current.hp,temporaryHp:current.temporaryHp,inventory:current.inventory,spentAmmunition:current.spentAmmunition,conditions:current.conditions,spellConditionAdded:current.spellConditionAdded,concentration:current.concentration,reactionAvailable:current.reactionAvailable,hitDice,spellSlots,pactSlots,classResources};
  const revision=state.revision+1,next={...settled,revision,actors:settled.actors.map(a=>a.id===actorId?nextActor:a)};
  return {state:next,coverage:imported.coverage,advancement:{classId:advancedClass,fromClassLevel:option.currentLevel,toClassLevel:option.nextLevel,multiclass:option.multiclass},events:[{type:'character-level-up',actorId,fromLevel:p.level,toLevel:q.level,classId:advancedClass,classLevel:option.nextLevel,multiclass:option.multiclass,totalXP:progress.totalXP,round:state.round,revision}]};
 };
 // Campaign checkpoints are portable JSON snapshots of resolved simulation state.
 // Outstanding reactions are deliberately excluded: a checkpoint is never an
 // incomplete transaction, and the UI keeps the last resolved checkpoint.
 const campaignCheckpointReady=s=>!!s&&!s.pendingDefense&&!s.pendingMovement&&!s.pendingZoneTriggers?.length;
 const CAMPAIGN_SAVE_LIMIT=2000000,CAMPAIGN_HISTORY_LIMIT=1000;
 const plainObject=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const validateCampaignCheckpoint=s=>{
  const require=(ok,label)=>{if(!ok)throw new RangeError('Invalid campaign save: '+label);};
  const num=(n,lo=0,hi=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=lo&&n<=hi;
  const bool=n=>typeof n==='boolean';
  require(plainObject(s)&&s.version===1&&campaignCheckpointReady(s),'state version or unresolved reaction');
  require(num(s.revision)&&num(s.round,1)&&Array.isArray(s.actors)&&s.actors.length>0&&s.actors.length<=128,'encounter state');
  require(plainObject(s.grid)&&num(s.grid.width,1,64)&&num(s.grid.height,1,64),'grid');
  const pos=p=>plainObject(p)&&num(p.x,0,s.grid.width-1)&&num(p.y,0,s.grid.height-1);
  for(const key of ['blocked','difficult','obscured','cover'])require(Array.isArray(s.grid[key])&&s.grid[key].every(pos),'grid '+key);
  require(s.grid.cover.every(p=>['half','three-quarters'].includes(p.kind))&&num(s.grid.hearingRange),'grid features');
  const ids=new Set(s.actors.map(a=>a?.id)),actor=id=>s.actors.find(a=>a.id===id);
  require(ids.size===s.actors.length&&[...ids].every(id=>typeof id==='string'&&id.length>0&&id.length<=128),'actor IDs');
  require(actor('adventurer')?.team==='party'&&s.actors.some(a=>a.team==='enemy'),'party and enemy roster');
  require(Array.isArray(s.order)&&s.order.length===ids.size&&new Set(s.order).size===ids.size&&s.order.every(id=>ids.has(id))&&num(s.index,0,s.order.length-1),'initiative');
  const cells=new Set();
  for(const a of s.actors){
   require(['party','enemy'].includes(a.team)&&typeof a.name==='string'&&pos(a.position)&&!s.grid.blocked.some(p=>sameCell(p,a.position)),'actor identity or position');
   require(num(a.maxHp,1)&&num(a.hp,0,a.maxHp)&&num(a.temporaryHp)&&[a.dead,a.stable,a.deathSaveEnabled,a.reactionAvailable,a.dodging,a.unconsciousFromZero].every(bool),'actor health');
   require(!a.dead||a.hp===0,'dead actor HP');require(!a.stable||a.hp===0&&!a.dead,'stable actor HP');
   require(num(a.deathSuccesses,0,3)&&num(a.deathFailures,0,3),'death saves');
   if(a.hp>0&&!a.dead){const key=a.position.x+','+a.position.y;require(!cells.has(key),'occupied cell');cells.add(key);}
   require(Array.isArray(a.conditions)&&Array.isArray(a.spellConditionAdded)&&a.spellConditionAdded.every(c=>a.conditions.includes(c)),'conditions');
   require(Array.isArray(a.attacks)&&Array.isArray(a.spells)&&Array.isArray(a.hitDice)&&Array.isArray(a.spellSlots)&&Array.isArray(a.spellSlotMaximums)&&num(a.pactSlotMaximum)&&plainObject(a.classResources)&&Array.isArray(a.classAbilities),'actor resources');
   require(plainObject(a.spentAmmunition)&&Object.entries(a.spentAmmunition).every(([k,n])=>Object.values(AMMO_TYPES).includes(k)&&num(n)),'spent ammunition');
   if(a.rage!=null)require(plainObject(a.rage)&&num(a.rage.damageBonus,1)&&num(a.rage.expiresRound,1),'rage');
  }
  // Reuse the authoritative actor/profile validation without rebuilding dynamic
  // state; temporary unique cells also allow fallen tokens to share a cell.
  createEncounter({actors:s.actors.map((a,i)=>({...a,position:{x:0,y:i},initiative:s.order.length-s.order.indexOf(a.id)})),grid:{width:1,height:s.actors.length},rules:s.rules,campaign:s.campaign});
  require(plainObject(s.campaign)&&plainObject(s.recovery),'campaign recovery metadata');normalizeCampaign(s.campaign);if(s.campaign.combatSettled===true)require(!!encounterOutcome(s),'settled clock outside finished combat');if(s.campaign.story)require(s.campaign.story.sceneIndex===s.campaign.encounterNumber-1&&(!(s.campaign.story.finished||s.campaign.story.rewardClaimed)||encounterOutcome(s)==='victory'),'story encounter progress');
  for(const a of s.actors)if(a.progression){const progress=characterProgress(s,a.id);require(progress&&progress.eligibleLevel>=progress.level,'character XP progression');}
  const rules=normalizeEncounterRules(s.rules);require(plainObject(s.rules)&&rules.criticalMode===s.rules.criticalMode&&rules.criticalScope===s.rules.criticalScope,'critical rules');
  const rec=s.recovery;require(bool(rec.ammoRecovered)&&bool(rec.shortRestOpen)&&num(rec.shortRests)&&num(rec.longRests)&&Array.isArray(rec.participants)&&new Set(rec.participants).size===rec.participants.length&&rec.participants.every(id=>actor(id)?.team==='party')&&(rec.shortRestOpen?rec.participants.length>0:rec.participants.length===0),'rest state');
  require(!rec.shortRestOpen||encounterOutcome(s)==='victory','rest outside victory');
  const turn=s.turn;require(plainObject(turn)&&['actionAvailable','bonusActionAvailable','reactionAvailable','deathSaveRequired'].every(k=>bool(turn[k]))&&['movementRemaining','movementSpent'].every(k=>num(turn[k])),'turn economy');
  for(const k of ['attacksRemaining','diagonalSteps','dashCount','unarmedBonusRemaining'])if(turn[k]!=null)require(num(turn[k]),'turn '+k);
  for(const k of ['actionSurgeUsed','surgeActionAvailable','attackRollMade','cleaveUsed','disengaged','endEffectsResolved','lightUsed','spellSlotSpent','startEffectsResolved','zoneEndResolved'])if(turn[k]!=null)require(bool(turn[k]),'turn '+k);
  if(turn.lightWeapons!=null)require(Array.isArray(turn.lightWeapons)&&turn.lightWeapons.every(v=>typeof v==='string'),'light weapons');
  require(Array.isArray(s.activeEffects)&&s.activeEffects.length<=512,'effects');
  const kinds=['ac-buff','condition','modifier','ongoing-damage','zone','mastery-sap','mastery-vex','stunning-strike-slow','next-attack-advantage','no-opportunity-attack'];
  for(const e of s.activeEffects){
   require(plainObject(e)&&kinds.includes(e.kind)&&ids.has(e.casterId)&&(e.kind==='zone'||ids.has(e.targetId))&&typeof e.spellId==='string','effect reference');
   if(e.expiresRound!=null)require(num(e.expiresRound,1),'effect duration');if(e.expiresAtSecond!=null)require(num(e.expiresAtSecond),'effect deadline');
   if(e.kind==='condition')require(CONDITIONS.includes(e.condition)&&e.condition!=='exhaustion','effect condition');
   if(e.kind==='ac-buff')require(num(e.acBonus,1),'effect AC');
   if(e.kind==='modifier')require(plainObject(e.modifiers)&&Object.values(e.modifiers).every(Number.isSafeInteger),'effect modifiers');
   if(e.kind==='ongoing-damage'||e.kind==='zone')require(Array.isArray(e.damage)&&e.damage.length>0&&e.damage.every(d=>DAMAGE_TYPES.includes(d.type)&&num(d.count)&&num(d.sides,2)&&Number.isSafeInteger(d.bonus??0)),'effect damage');
   if(e.kind==='zone'){require(pos(e.origin)&&typeof e.zoneId==='string'&&Array.isArray(e.triggers)&&Array.isArray(e.triggered),'zone');normalizeArea({...e.area,origin:e.area?.origin??'point'});}
  }
  return s;
 };
 const readCampaignSave=input=>{
  const raw=typeof input==='string'?input:JSON.stringify(input);
  if(typeof raw!=='string'||raw.length>CAMPAIGN_SAVE_LIMIT)throw new RangeError('Campaign save exceeds the size limit');
  const data=JSON.parse(raw,(key,value)=>{if(['__proto__','constructor','prototype'].includes(key))throw new RangeError('Unsafe campaign save key');return value;});
  if(data?.format!=='AdventurerCampaign'||data.version!==1)throw new RangeError('Unsupported campaign save format or version');
  validateCampaignCheckpoint(data.state);
  if(data.clockSeconds!==undefined&&data.clockSeconds!==campaignTime(data.state))throw new RangeError('Invalid campaign clock');
  if(!Array.isArray(data.events)||data.events.length>CAMPAIGN_HISTORY_LIMIT||data.events.some(e=>!plainObject(e)||typeof e.type!=='string'))throw new RangeError('Invalid campaign journal');
  if(!Array.isArray(data.npcRoles)||data.npcRoles.length>128||data.npcRoles.some(p=>!Array.isArray(p)||p.length!==2||typeof p[0]!=='string'||!['support','defender','skirmisher','aggressor'].includes(p[1]))||new Set(data.npcRoles.map(p=>p[0])).size!==data.npcRoles.length)throw new RangeError('Invalid campaign NPC roles');
  return data;
 };
 const createCampaignSave=(state,events=[],npcRoles=[])=>readCampaignSave({format:'AdventurerCampaign',version:1,state,clockSeconds:campaignTime(state),events:events.slice(-CAMPAIGN_HISTORY_LIMIT),npcRoles});
 // Defenses are selected by the defending actor, never by the attacking command.
 const defenseChoices=(state,attacker,target,event)=>{
  if(!event.hit||!target.reactionAvailable||target.hp<=0||target.dead||conditionEffects(target.conditions||[]).incapacitated)return [];
  const choices=[];
  if(target.uncannyDodge&&!target.conditions?.includes('blinded')&&!attacker.conditions?.includes('invisible'))choices.push('uncanny-dodge');
  if(target.shieldSpell&&!target.rage&&target.shieldComponentsReady&&!(state.order[state.index]===target.id&&state.turn.spellSlotSpent)&&(target.spellSlots.some(n=>n>0)||target.pactSlots?.remaining>0))choices.push('shield');
  return choices;
 };
 // Round the halved whole attack once, preserving typed damage for later defenses.
 const halveAttackParts=parts=>{
  const groups=new Map();for(const p of parts)groups.set(p.type,(groups.get(p.type)||0)+p.amount);
  const result=[...groups].map(([type,amount])=>({type,amount:Math.floor(amount/2),odd:amount%2}));
  let remainder=Math.floor([...groups.values()].reduce((n,v)=>n+v,0)/2)-result.reduce((n,p)=>n+p.amount,0);
  for(const p of result)if(p.odd&&remainder>0){p.amount++;remainder--;}
  return result.map(({type,amount})=>({type,amount}));
 };
 const resolveCombatAttack=(state,actor,target,profile,dice,options={},defense=null)=>{
   const conditions=actor.conditions||[];
   if(hostile(actor,target)&&hiddenLink(state,target))return {ok:false,reason:'target-hidden'};
   const distance=gridDistance(actor.position,target.position),range=attackRange(profile,distance);
   if(range==='out')return {ok:false,reason:profile.kind==='melee'?'out-of-reach':'out-of-range'};
   const cover=targetCover(state.grid,state.actors,actor,target);
   if(cover.kind==='total')return {ok:false,reason:'total-cover'};
   const threatened=profile.kind==='ranged'&&state.actors.some(a=>a.id!==actor.id&&a.hp>0&&!a.dead&&(a.team??a.id)!==(actor.team??actor.id)&&gridDistance(a.position,actor.position)===5&&!conditionEffects(a.conditions||[]).incapacitated&&!(a.conditions||[]).includes('blinded')&&!conditions.includes('invisible')&&targetCover(state.grid,state.actors,a,actor).kind!=='total');
   // Source-dependent conditions cannot be safely guessed from a list of tags.
   const grapplers=(state.activeEffects||[]).filter(e=>e.grapple&&e.targetId===actor.id);
   const fear=fearVisible(state,actor),charm=charmTarget(state,actor,target);
   if(fear===null||conditions.includes('grappled')&&(!grapplers.length||!actor.spellConditionAdded?.includes('grappled')))return {ok:false,reason:'condition-context-required'};
   if(charm)return {ok:false,reason:charm};
   let activeEffects=state.activeEffects||[];
   const sap=activeEffects.some(e=>e.kind==='mastery-sap'&&e.targetId===actor.id),vex=activeEffects.some(e=>e.kind==='mastery-vex'&&e.casterId===actor.id&&e.targetId===target.id);
   const stunAdv=activeEffects.some(e=>e.targetId===target.id&&(e.kind==='next-attack-advantage'||e.kind==='stunning-strike-slow'&&e.advantagePending));
   const mode=attackRollMode(conditions,target.conditions||[],distance,{fearSourceVisible:fear,advantage:!geometricallyVisible(state,target,actor)||stunAdv||vex||target.reckless===true||actor.reckless===true&&profile.ability==='str',disadvantage:!geometricallyVisible(state,actor,target)||grapplers.some(e=>e.casterId!==target.id)||profile.heavyDisadvantage===true||sap||range==='long'||threatened||(isDodging(target,state)&&!(target.conditions||[]).includes('blinded')&&!conditions.includes('invisible'))});
   activeEffects=activeEffects.filter(e=>!(e.kind==='next-attack-advantage'&&e.targetId===target.id)&&!(e.kind==='mastery-sap'&&e.targetId===actor.id)&&!(e.kind==='mastery-vex'&&e.casterId===actor.id&&e.targetId===target.id)).map(e=>e.kind==='stunning-strike-slow'&&e.targetId===target.id&&e.advantagePending?{...e,advantagePending:false}:e);
   const roll=chooseD20(dice.d20,mode==='normal'?dice.d20:dice.secondD20,mode);
   const result=attack(roll,profile.bonus+effectModifier(state,actor,'attackBonus'),effectiveAC(state,target)+cover.acBonus);
   let damage=[],after=target,concentration=null;
   const critical=result.hit&&(result.critical||(distance<=5&&(target.conditions||[]).some(c=>c==='paralyzed'||c==='unconscious')));
   const mastery=options.useMastery===false?null:profile.mastery,masteryEvents=[],extraEvents=[];
   let sneakAttackUsed=false,smiteUsed=false,stunningStrikeResource=null,explosionCount=0;
   const explodingDice=[];
   const criticalMode=critical?criticalModeFor(state,actor):'standard';
   const attackDamage=(parts,normal,double,normalized,explosions,min=1)=>{
    if(criticalMode==='standard')return rollDamage(parts,critical&&double!==undefined?double:normal,critical,min);
    const result=rollExplodingDamage(parts,normalized,explosions??[],min);explosionCount+=result.explosionCount;
    explodingDice.push(...normalizeExplodingProfile(parts).filter(p=>p.count).map(p=>({type:p.type,sides:p.sides})));
    return result.parts;
   };
   if(result.hit||mastery==='graze'&&profile.abilityModifier>0){
    const parts=result.hit?attackDamage(profile.damage,dice.damage,dice.criticalDamage,dice.normalizedDamage,dice.damageExplosions,profile.greatWeaponFighting?3:1):[{type:profile.damage[0].type,amount:profile.abilityModifier}];
    if(result.hit&&options.sneakAttack===true){
     const key=state.round+':'+state.index;
     const nearbyAlly=state.actors.some(a=>a.id!==actor.id&&a.id!==target.id&&a.hp>0&&!a.dead&&(a.team??a.id)===(actor.team??actor.id)&&(a.team??a.id)!==(target.team??target.id)&&gridDistance(a.position,target.position)===5&&!conditionEffects(a.conditions||[]).incapacitated);
     if(!actor.sneakAttackDice||actor.sneakAttackTurn===key||!(profile.finesse||profile.rangedWeapon&&profile.kind==='ranged')||mode==='disadvantage'||mode!=='advantage'&&!nearbyAlly)return {ok:false,reason:'sneak-attack-unavailable'};
     parts.push(...attackDamage([{type:profile.damage[0].type,count:actor.sneakAttackDice,sides:6,bonus:0}],dice.sneakDamage,dice.sneakDamageCritical,dice.sneakNormalizedDamage,dice.sneakExplosions));
     sneakAttackUsed=true;
    }
    if(result.hit&&actor.rage&&profile.ability==='str'&&(profile.weaponAttack||profile.unarmed))parts.push({type:profile.damage[0].type,amount:actor.rage.damageBonus});
    if(result.hit&&options.smiteProfile){const p=options.smiteProfile;parts.push(...attackDamage([{type:'radiant',count:1+p.level+(['fiend','undead'].includes(target.creatureType)?1:0),sides:8,bonus:0}],dice.smiteDamage,dice.smiteDamageCritical,dice.smiteNormalizedDamage,dice.smiteExplosions));smiteUsed=true;}
    damage=damageAfterDefenses(defense==='uncanny-dodge'&&result.hit?halveAttackParts(parts):parts,target);
    const amount=damage.reduce((sum,p)=>sum+p.amount,0);
    after=combatDamage(target,amount,critical);
    if(after.hp===0||conditionEffects(after.conditions||[]).incapacitated){if(target.concentration){after=endConcentration(after);concentration={ended:true,reason:'incapacitated-or-down'};}}
    else if(after.concentration&&amount>0){
     const save=concentrationSave(after,amount,dice.concentrationD20,conSaveBonus(state,after));
     after=save.state;concentration={ended:!save.success,dc:save.dc,success:save.success};
    }
   }
   const dealt=damage.reduce((sum,p)=>sum+p.amount,0);
   if(mastery==='graze'&&!result.hit&&dealt>0)masteryEvents.push({kind:'graze',damage:dealt});
   if(result.hit&&after.hp>0&&!after.dead){
    if(mastery==='push'){
     const feet=options.pushFeet??10;if(![0,5,10].includes(feet))return {ok:false,reason:'invalid-push-distance'};
     if(feet&&SIZE_ORDER.indexOf(target.size??'medium')<=SIZE_ORDER.indexOf('large')){
      const movement=forcedMove(state,after,actor.position,'push',feet);
      if(movement.moved){after={...after,position:movement.position};masteryEvents.push({kind:'push',distance:movement.moved});extraEvents.push({type:'forced-moved',actorId:target.id,from:{...target.position},to:{...movement.position},distance:movement.moved,path:movement.path});}
     }
    }
    if(mastery==='topple'&&!(after.conditionImmunities||[]).includes('prone')){
     const save=combatSavingThrow(after,'con',after.constitutionSaveBonus??0,8+profile.abilityModifier+(actor.proficiencyBonus??2),dice.masterySave||{},{state});
     if(!save.success)after={...after,conditions:setCondition(after.conditions||[],'prone')};
     masteryEvents.push({kind:'topple',save});
    }
    if(mastery==='sap'||mastery==='slow'&&dealt>0||mastery==='vex'&&dealt>0){
     const effect=mastery==='slow'?masteryEffect(state,actor,target,'slow',{kind:'modifier',modifiers:{speedDelta:-10,attackBonus:0,saveBonus:0}}):masteryEffect(state,actor,target,mastery,mastery==='vex'?{expiresPhase:'end'}:{});
     activeEffects=activeEffects.filter(e=>!(e.casterId===actor.id&&e.targetId===target.id&&e.spellId===effect.spellId));
     activeEffects=[...activeEffects,effect];masteryEvents.push({kind:mastery});
    }
   }
   if(result.hit&&options.stunningStrike===true&&after.hp>0&&!after.dead){
    const ability=(actor.classAbilities||[]).find(a=>a.kind==='stunning-strike'),key=state.round+':'+state.index;
    if(!ability||actor.stunningStrikeTurn===key||!(profile.unarmed||profile.monkWeapon)||!actor.classResources[ability.resourceId]?.remaining)return {ok:false,reason:'stunning-strike-unavailable'};
    const save=combatSavingThrow(after,'con',after.savingThrowBonuses.con,ability.dc,dice.stunningSave||{},{state});
    const base={casterId:actor.id,targetId:target.id,spellId:'class:stunning-strike',classEffect:true,concentration:false,expiresRound:nextSourceRound(state,actor.id)};
    activeEffects=activeEffects.filter(e=>!(e.spellId===base.spellId&&e.casterId===actor.id&&e.targetId===target.id));
    if(save.success)activeEffects=[...activeEffects,{...base,kind:'stunning-strike-slow',advantagePending:true}];
    else if(!after.conditionImmunities.includes('stunned'))activeEffects=[...activeEffects,{...base,kind:'condition',condition:'stunned'}];
    stunningStrikeResource=ability.resourceId;
    extraEvents.push({type:'stunning-strike-resolved',actorId:actor.id,targetId:target.id,save,applied:save.success?'slow':after.conditionImmunities.includes('stunned')?'immune':'stunned'});
   }
   return {ok:true,after,activeEffects,extraEvents,sneakAttackUsed,smiteUsed,stunningStrikeResource,event:{type:'attack-resolved',targetId:target.id,attackId:profile.id,mode,range,cover,threatened,roll,total:result.total,hit:result.hit,critical,...(criticalMode!=='standard'?{criticalRule:criticalMode,explosionCount,explodingDice}:{}),mastery:masteryEvents,sneakAttack:sneakAttackUsed,divineSmite:smiteUsed,damage,hpBefore:target.hp,hpAfter:after.hp,temporaryHpBefore:target.temporaryHp,temporaryHpAfter:after.temporaryHp,dead:after.dead===true,stable:after.stable===true,deathFailures:after.deathFailures??0,concentration}};
 };

 // A voluntary grid step can open an ordered reaction window before movement.
 // One eligible responder at a time; passing does not spend their reaction.
 const opportunityCandidates=(state,mover,destination,draggedId=null)=>{
  if(state.turn.disengaged||mover.conditions?.includes('invisible')||obscured(state,mover))return [];
  return state.order.flatMap(id=>{
   const a=state.actors.find(x=>x.id===id);
   if(!a||a.id===mover.id||a.id===draggedId||a.hp<=0||a.dead||(state.activeEffects||[]).some(e=>e.kind==='no-opportunity-attack'&&e.targetId===a.id)||a.reactionAvailable===false||(a.team??a.id)===(mover.team??mover.id))return [];
   const conditions=a.conditions||[];
   if(conditionEffects(conditions).incapacitated||conditions.includes('blinded')||fearVisible(state,a)===null||charmTarget(state,a,mover)||conditions.includes('grappled')&&!a.spellConditionAdded?.includes('grappled'))return [];
   if(targetCover(state.grid,state.actors,a,mover).kind==='total')return [];
   const before=gridDistance(a.position,mover.position),after=gridDistance(a.position,destination);
   const attackIds=(a.attacks||[]).filter(p=>attackInventory(a,p).ok&&p.kind==='melee'&&p.opportunityEligible!==false&&before<=p.reach&&after>p.reach).map(p=>p.id);
   return attackIds.length?[{actorId:a.id,attackIds}]:[];
  });
 };
 // A dragged creature moves involuntarily; only the grappler can provoke.
 const dragStep=(state,mover,destination,drag)=>{
  const links=(state.activeEffects||[]).filter(e=>e.grapple&&e.casterId===mover.id);
  const target=drag==null?null:state.actors.find(a=>a.id===drag.targetId),point=drag?.destination;
  if(drag!=null){
   if(!target||target.dead||!links.some(e=>e.targetId===target.id)||gridDistance(mover.position,target.position)!==5)return {ok:false,reason:'unknown-grapple'};
   if(conditionEffects(mover.conditions||[]).incapacitated)return {ok:false,reason:'incapacitated'};
   if(!point||!Number.isSafeInteger(point.x)||!Number.isSafeInteger(point.y)||point.x<0||point.y<0||point.x>=state.grid.width||point.y>=state.grid.height)return {ok:false,reason:'invalid-drag-destination'};
   if(gridDistance(target.position,point)!==5||gridDistance(destination,point)!==5)return {ok:false,reason:'invalid-drag-distance'};
   if((state.grid.blocked||[]).some(p=>sameCell(p,point)))return {ok:false,reason:'blocked-drag-cell'};
   if(target.position.x!==point.x&&target.position.y!==point.y&&(state.grid.blocked||[]).some(p=>sameCell(p,{x:target.position.x,y:point.y})||sameCell(p,{x:point.x,y:target.position.y})))return {ok:false,reason:'blocked-drag-corner'};
   if(state.actors.some(a=>a.id!==mover.id&&a.id!==target.id&&sameCell(a.position,point)))return {ok:false,reason:'occupied-drag-cell'};
  }
  if(links.some(e=>e.targetId!==target?.id&&gridDistance(destination,state.actors.find(a=>a.id===e.targetId).position)>5))return {ok:false,reason:'release-grapple-or-drag-required'};
  const extra=target&&target.size!=='tiny'&&SIZE_ORDER.indexOf(mover.size)-SIZE_ORDER.indexOf(target.size)<2?5:0;
  return {ok:true,target,extra,point};
 };
 const encounterCommand=(state,command,dice={})=>runEncounterCommand(state,command,dice,null);
 const runEncounterCommand=(state,command,dice={},continuation=null)=>{
  const reject=reason=>({ok:false,reason,state,events:[]});
  try{
   if(!state||!command||!Array.isArray(state.actors)||!Array.isArray(state.order)||!state.order.length)return reject('invalid-state');
   if(command.expectedRevision!==undefined&&command.expectedRevision!==(state.revision??0))return reject('stale-revision');
   const actor=state.actors.find(a=>a.id===command.actorId);
   if(!actor)return reject('unknown-actor');
   if(state.pendingDefense){
    const pending=state.pendingDefense;
    if(actor.id!==pending.targetId||command.type!=='defense-reaction')return reject('defense-reaction-pending');
    if(command.choice!=='pass'&&!pending.choices.includes(command.choice))return reject('invalid-defense-reaction');
    let nextActor=actor,nextTurn=state.turn,activeEffects=state.activeEffects||[];
    if(command.choice!=='pass'){
     if(!actor.reactionAvailable||actor.hp<=0||actor.dead||conditionEffects(actor.conditions||[]).incapacitated)return reject('reaction-unavailable');
     nextActor={...actor,reactionAvailable:false};
     if(command.choice==='shield'){
      if(!actor.shieldSpell||actor.rage||!actor.shieldComponentsReady)return reject('shield-unavailable');
      const ownTurn=state.order[state.index]===actor.id;
      if(ownTurn&&state.turn.spellSlotSpent)return reject('spell-slot-already-spent-this-turn');
      const source=command.slotSource??'standard';
      if(source==='standard'){
       const level=command.slotLevel??1;if(!Number.isSafeInteger(level)||level<1||level>9)return reject('invalid-slot-level');
       if(!actor.spellSlots[level-1])return reject('insufficient-spell-slots');
       const slots=[...actor.spellSlots];slots[level-1]--;nextActor.spellSlots=slots;
      }else if(source==='pact'){
       if(!actor.pactSlots?.remaining)return reject('insufficient-spell-slots');
       if(command.slotLevel!==undefined&&command.slotLevel!==actor.pactSlots.level)return reject('invalid-slot-level');
       nextActor.pactSlots={...actor.pactSlots,remaining:actor.pactSlots.remaining-1};
      }else return reject('invalid-slot-source');
      if(ownTurn)nextTurn={...nextTurn,spellSlotSpent:true};
      activeEffects=[...activeEffects.filter(e=>!(e.spellId==='defense:shield'&&e.targetId===actor.id)),{kind:'ac-buff',spellId:'defense:shield',casterId:actor.id,targetId:actor.id,acBonus:5,concentration:false,expiresRound:nextSourceRound(state,actor.id)}];
     }
    }
    const resumed={...state,pendingDefense:null,turn:nextTurn,activeEffects,actors:state.actors.map(a=>a.id===actor.id?nextActor:a)};
    const replay=runEncounterCommand(resumed,pending.command,pending.dice,{choice:command.choice,targetId:actor.id});
    if(!replay.ok)return reject(replay.reason);
    const veil=command.choice==='shield'?breakInvisibility(replay.state,state.activeEffects||[],new Set([actor.id])):{state:replay.state,events:[]};
    const unhidden=removeHidden(veil.state,command.choice==='shield'?new Set([actor.id]):new Set(),'revealing-action');
    const broken={state:unhidden.state,events:[...veil.events,...unhidden.events]};
    return {...replay,state:broken.state,events:[{type:'defense-reaction-resolved',actorId:actor.id,choice:command.choice,revision:replay.state.revision,round:state.round},...replay.events,...broken.events.map(e=>({...e,revision:replay.state.revision,round:state.round}))]};
   }
   if(command.type==='defense-reaction')return reject('no-defense-reaction');
   if(!state.pendingMovement&&!state.pendingZoneTriggers?.length&&state.order[state.index]!==actor.id)return reject('not-active-actor');
   const openDefense=(attacker,target,event)=>{
    if(continuation)return null;
    const choices=defenseChoices(state,attacker,target,event);if(!choices.length)return null;
    // Store only serializable trusted simulation inputs and replay exactly once.
    const saved=JSON.parse(JSON.stringify(command));delete saved.expectedRevision;
    const revision=integer(state.revision??0,'revision')+1;
    const pendingState={...state,revision,pendingDefense:{targetId:target.id,attackerId:attacker.id,choices,command:saved,dice:JSON.parse(JSON.stringify(dice))}};
    // Preflight each defense against the same dice. A reduced lethal hit may
    // introduce a concentration/save roll absent from the original preview.
    // Reject before opening the window if the trusted dice packet is incomplete.
    for(const choice of choices){
     const slotIndex=target.spellSlots?.findIndex(n=>n>0)??-1;
     const fields=choice==='shield'?(slotIndex>=0?{slotLevel:slotIndex+1}:{slotSource:'pact'}):{};
     const trial=runEncounterCommand(pendingState,{actorId:target.id,type:'defense-reaction',choice,...fields});
     if(!trial.ok)return reject('defense-input-required');
    }
    return {ok:true,state:pendingState,events:[{type:'defense-reaction-opened',actorId:target.id,attackerId:attacker.id,choices:[...choices],revision,round:state.round}]};
   };
   const turn=state.turn,conditions=actor.conditions||[],effects=conditionEffects(conditions);
   const update=(patches,nextTurn=turn,nextState=state)=>({...nextState,turn:nextTurn,actors:state.actors.map(a=>patches.has(a.id)?patches.get(a.id):a)});
   const accept=(next,event)=>{
    const emitted=Array.isArray(event)?event:[event],offenders=new Set();
    if(['attack','cleave-attack','light-attack','bonus-unarmed-attack','opportunity-attack','cast-spell'].includes(command.type))offenders.add(actor.id);
    for(const e of emitted)if(['ongoing-spell-damage','zone-damage'].includes(e.type)&&e.damage?.some(p=>p.amount>0))offenders.add(e.casterId);
    const broken=breakInvisibility(next,state.activeEffects||[],offenders);
    const noisy=['attack','cleave-attack','light-attack','bonus-unarmed-attack','opportunity-attack','make-noise'].includes(command.type)||command.type==='cast-spell'&&(actor.spells||[]).find(p=>p.id===command.spellId)?.verbal!==false;
    const unhidden=removeHidden(broken.state,noisy?new Set([actor.id]):new Set(),'revealing-action');
    const detected=passiveDetection(unhidden.state);
    const revision=integer(state.revision??0,'revision')+1,cleaned=cleanupEffects(detected.state),changed=next.index!==state.index||next.round!==state.round;
    let n=cleaned.state,events=[...emitted,...broken.events,...unhidden.events,...detected.events,...cleaned.expired.map(e=>({type:e.grapple?'grapple-ended':e.classEffect?'class-effect-ended':e.mastery?'mastery-effect-ended':'spell-effect-ended',actorId:e.casterId,targetId:e.targetId,spellId:e.spellId,reason:e.reason}))];
    if(command.type!=='attack'&&command.type!=='cleave-attack'&&command.type!=='light-attack'&&n.turn.cleaveOffer)n={...n,turn:{...n.turn,cleaveOffer:null}};
    if(changed){const expired=(n.activeEffects||[]).filter(e=>e.expiresPhase==='end'&&e.casterId===state.order[state.index]&&state.round>=e.expiresRound);if(expired.length){const remaining=n.activeEffects.filter(e=>!expired.includes(e));n={...n,activeEffects:remaining,actors:reconcileSpellConditions(n.actors,remaining)};events.push(...expired.map(e=>({type:e.mastery?'mastery-effect-ended':'spell-effect-ended',actorId:e.casterId,targetId:e.targetId,mastery:e.kind,reason:'duration-ended'})));}}
    n={...n,actors:n.actors.map(a=>{
     let next=a;
     if(a.dodging&&effectiveSpeed(n,a)===0)next={...next,dodging:false};
     if(a.rage&&(a.dead||a.hp<=0||a.heavyArmor||conditionEffects(a.conditions||[]).incapacitated||changed&&a.id===state.order[state.index]&&(state.round>=a.rage.expiresRound||state.round>=a.rage.maxRound))){next={...next,rage:null};events.push({type:'rage-ended',actorId:a.id});}
     if(changed&&a.id===n.order[n.index]&&a.reckless)next={...next,reckless:false};
     return next;
    })};
    const active=n.actors.find(a=>a.id===n.order[n.index]);
    if(changed&&active)n={...n,turn:combatTurn(active,n),activeEffects:(n.activeEffects||[]).map(e=>e.kind==='zone'?{...e,triggered:[]}:e)};
    else if(active){
     const before=state.actors.find(a=>a.id===active.id),oldSpeed=before?effectiveSpeed(state,before):0,newSpeed=effectiveSpeed(n,active);
     if(oldSpeed!==newSpeed&&active.hp>0)n={...n,turn:{...n.turn,movementRemaining:Math.max(0,newSpeed*(1+(n.turn.dashCount||0))-n.turn.movementSpent)}};
    }
    let pending=(n.pendingZoneTriggers||[]).filter(q=>(n.activeEffects||[]).some(e=>e.kind==='zone'&&e.zoneId===q.zoneId)&&n.actors.some(a=>a.id===q.targetId&&!a.dead));
    if(changed&&active)pending.push(...zoneCandidates(n,'start',active));
    for(const e of events){if(e.type!=='moved'&&e.type!=='forced-moved')continue;const moved=n.actors.find(a=>a.id===(e.actorId??actor.id));if(moved){let from=e.from;for(const point of e.path??[moved.position]){pending.push(...zoneCandidates(n,'enter',moved,from,point));from=point;}}}
    pending=pending.filter((q,i)=>pending.findIndex(p=>p.zoneId===q.zoneId&&p.targetId===q.targetId&&p.key===q.key)===i);
    if(pending.length||n.pendingZoneTriggers)n={...n,pendingZoneTriggers:pending};
    if(pending.length&&!state.pendingZoneTriggers?.length)events.push({type:'zone-trigger-opened',targetId:pending[0].targetId,zoneId:pending[0].zoneId,trigger:pending[0].trigger});
    return {ok:true,state:{...n,revision},events:events.map(e=>({revision,round:state.round,actorId:actor.id,...e}))};
   };
   if(state.pendingZoneTriggers?.length){
    const [q,...remaining]=state.pendingZoneTriggers;
    if(command.type!=='resolve-zone-effect'||q.targetId!==actor.id)return reject('zone-trigger-pending');
    const z=(state.activeEffects||[]).find(e=>e.kind==='zone'&&e.zoneId===q.zoneId);
    if(!z)return reject('invalid-state');
    const result=zoneDamage(state,z,actor,dice,q.position);
    const activeEffects=state.activeEffects.map(e=>e===z?{...e,triggered:[...(e.triggered||[]),{key:q.key,targetId:actor.id}]}:e);
    return accept({...update(new Map([[actor.id,result.after]])),activeEffects,pendingZoneTriggers:remaining},{type:'zone-damage',casterId:z.casterId,zoneId:z.zoneId,spellId:z.spellId,trigger:q.trigger,targetId:actor.id,damage:result.damage,save:result.save,hpBefore:actor.hp,hpAfter:result.after.hp});
   }
   if(command.type==='resolve-zone-effect')return reject('no-zone-trigger');
   if(state.pendingMovement){
    const pending=state.pendingMovement,choice=pending.candidates[0];
    if(!choice||choice.actorId!==actor.id)return reject('reaction-pending');
    if(!['reaction-pass','opportunity-attack'].includes(command.type))return reject('reaction-pending');
    const mover=state.actors.find(a=>a.id===pending.moverId);
    if(!mover)return reject('invalid-state');
    let after=mover,activeEffects=state.activeEffects||[];
    const patches=new Map(),events=[];
    if(command.type==='opportunity-attack'){
     if(command.reckless===true||command.smite!=null)return reject('own-turn-ability-required');
     if(actor.reactionAvailable===false||actor.hp<=0||effects.incapacitated)return reject('reaction-unavailable');
     if(!choice.attackIds.includes(command.attackId))return reject('invalid-reaction-attack');
     const profile=(actor.attacks||[]).find(p=>p.id===command.attackId);
     if(!profile)return reject('unknown-attack');
     const stock=attackInventory(actor,profile);if(!stock.ok)return reject(stock.reason);
     const result=resolveCombatAttack(state,actor,mover,profile,dice,{...command,smiteProfile:null},continuation?.choice);
     if(!result.ok)return reject(result.reason);
     const pendingDefense=openDefense(actor,mover,result.event);if(pendingDefense)return pendingDefense;
     after=result.after;activeEffects=result.activeEffects;
     let reactor=expendAttackInventory(actor,profile,stock);if(result.stunningStrikeResource){reactor=spendClassResource(reactor,result.stunningStrikeResource);if(!reactor)return reject('insufficient-class-resource');reactor={...reactor,stunningStrikeTurn:state.round+':'+state.index};}
     patches.set(actor.id,{...reactor,reactionAvailable:false,...(result.sneakAttackUsed?{sneakAttackTurn:state.round+':'+state.index}:{})});
     patches.set(mover.id,after);
     events.push({...result.event,type:'opportunity-attack-resolved',trigger:'leaving-reach'},...result.extraEvents);
    }else events.push({type:'reaction-passed',trigger:'leaving-reach'});
    const remaining=pending.candidates.slice(1);
    if(after.hp<=0||after.dead||conditionEffects(after.conditions||[]).speedZero||!sameCell(after.position,mover.position)||(!mover.conditions?.includes('prone')&&after.conditions?.includes('prone'))){
     events.push({type:'movement-interrupted',actorId:mover.id,reason:'unable-to-move'});
     return accept({...update(patches),activeEffects,pendingMovement:null},events);
    }
    if(remaining.length){
     events.push({type:'reaction-window-advanced',nextActorId:remaining[0].actorId});
     return accept({...update(patches),activeEffects,pendingMovement:{...pending,candidates:remaining}},events);
    }
    const current=cleanupEffects({...update(patches),activeEffects}).state;
    const drag=dragStep(current,after,pending.destination,pending.drag),fear=fearMove(current,current.actors.find(a=>a.id===mover.id),pending.destination);
    if(fear||!drag.ok||current.actors.some(a=>a.id!==mover.id&&sameCell(a.position,pending.destination))){
     events.push({type:'movement-interrupted',actorId:mover.id,reason:fear||(drag.ok?'occupied-cell':drag.reason)});
     return accept({...update(patches),activeEffects,pendingMovement:null},events);
    }
    const spent=spendTurn(turn,'movement',pending.cost);
    if(!spent.ok)return reject(spent.reason);
    patches.set(mover.id,{...after,position:{...pending.destination}});
    events.push({type:'moved',actorId:mover.id,from:{...mover.position},to:{...pending.destination},cost:pending.cost});
    if(drag.target){patches.set(drag.target.id,{...drag.target,position:{...drag.point}});events.push({type:'forced-moved',actorId:drag.target.id,from:{...drag.target.position},to:{...drag.point},distance:5,reason:'grapple-drag'});}
    return accept({...update(patches,{...spent.turn,diagonalSteps:(spent.turn.diagonalSteps??0)+(pending.diagonal?1:0)}),activeEffects,pendingMovement:null},events);
   }
   const ongoingBySpell=new Map();for(const e of state.activeEffects||[]){if(e.kind!=='ongoing-damage'||e.targetId!==actor.id||(e.createdRound===state.round&&e.createdIndex===state.index))continue;const power=x=>x.damage.reduce((sum,p)=>sum+p.count*(p.sides+1)/2+p.bonus,0);if(!ongoingBySpell.has(e.spellId)||power(e)>power(ongoingBySpell.get(e.spellId)))ongoingBySpell.set(e.spellId,e);}
   const ongoing=[...ongoingBySpell.values()];
   if(ongoing.length&&!turn.startEffectsResolved&&!actor.dead){
    if(command.type!=='resolve-start-effects')return reject('start-effects-required');
    let after=actor;const events=[];
    for(const e of ongoing){
     if(after.dead)break;
     if(e.concentration&&e.casterId===actor.id&&after.concentration?.spellId!==e.spellId)continue;
     const key=e.casterId+':'+e.spellId,rolled=Object.hasOwn(dice.effects||{},key)?dice.effects[key]:{};
     const damage=damageAfterDefenses(rollDamage(e.damage,rolled.damage),after),amount=damage.reduce((sum,p)=>sum+p.amount,0);
     const before=after;
     after=combatDamage(after,amount);
     if(after.concentration&&amount>0)after=concentrationSave(after,amount,rolled.concentrationD20,conSaveBonus(state,after)).state;
     events.push({type:'ongoing-spell-damage',spellId:e.spellId,casterId:e.casterId,damage,hpBefore:before.hp,hpAfter:after.hp});
    }
    return accept(update(new Map([[actor.id,after]]),{...turn,startEffectsResolved:true}),events);
   }
   if(command.type==='resolve-start-effects')return reject('no-start-effects');
   if(turn.zoneEndResolved&&!['end-turn','resolve-end-effects'].includes(command.type))return reject('turn-ending');
   if(['end-turn','resolve-end-effects'].includes(command.type)&&!turn.zoneEndResolved&&!actor.dead&&!(turn.deathSaveRequired&&needsDeathSave(actor))){const pendingZoneTriggers=zoneCandidates(state,'end',actor);if(pendingZoneTriggers.length)return accept({...state,turn:{...turn,zoneEndResolved:true},pendingZoneTriggers},{type:'zone-end-trigger',targetId:actor.id});}
   if(command.type==='resolve-end-effects'){
    if(turn.deathSaveRequired&&needsDeathSave(actor))return reject('death-save-required');
    if(turn.endEffectsResolved||actor.dead)return reject('no-end-effects');
    const repeating=(state.activeEffects||[]).filter(e=>e.kind==='condition'&&e.targetId===actor.id&&e.repeatSave);
    if(!repeating.length)return reject('no-end-effects');
    let activeEffects=state.activeEffects,events=[];
    for(const e of repeating){
     const key=e.casterId+':'+e.spellId,rolled=Object.hasOwn(dice.effects||{},key)?dice.effects[key]:{};
     const save=combatSavingThrow(actor,e.ability,actor.savingThrowBonuses?.[e.ability]??0,e.dc,rolled,{state});
     if(save.success)activeEffects=activeEffects.filter(x=>x!==e);
     events.push({type:'condition-repeat-save',spellId:e.spellId,casterId:e.casterId,condition:e.condition,save});
    }
    const ended=repeating.filter(e=>!activeEffects.includes(e));
    const patches=new Map();for(const e of ended){const source=state.actors.find(a=>a.id===e.casterId);if(e.concentration&&source?.concentration?.spellId===e.spellId&&!activeEffects.some(x=>x.casterId===e.casterId&&x.spellId===e.spellId&&x.concentration))patches.set(source.id,endConcentration(source));}
    const next={...update(patches,{...turn,endEffectsResolved:true}),activeEffects};
    // Repeating saves are an end-turn boundary. Advance immediately so a
    // successful save cannot be used to take actions on the expiring turn.
    const advanced=advanceTurn(next),incoming=next.actors.find(a=>a.id===advanced.order[advanced.index]);
    if(!incoming)return reject('unknown-next-actor');
    const reconciled=reconcileSpellConditions(next.actors,activeEffects);
    const cleaned=cleanupEffects({...advanced,actors:reconciled});
    const fresh=cleaned.state.actors.find(a=>a.id===incoming.id);
    events.push({type:'turn-ended',nextActorId:incoming.id},...cleaned.expired.map(e=>({type:e.mastery?'mastery-effect-ended':'spell-effect-ended',actorId:e.casterId,targetId:e.targetId,spellId:e.spellId,reason:e.reason})));
    return accept({...cleaned.state,actors:cleaned.state.actors.map(a=>a.id===fresh.id?{...a,reactionAvailable:true,dodging:false}:a),turn:combatTurn(fresh)},events);
   }
   if(command.type==='death-save'){
    if(!turn.deathSaveRequired||!needsDeathSave(actor))return reject('death-save-not-required');
    const after=deathSave(actor,dice.d20);
    const nextTurn=after.hp>0?combatTurn(after):{...turn,deathSaveRequired:false};
    return accept(update(new Map([[actor.id,after]]),nextTurn),{type:'death-save',roll:dice.d20,hpAfter:after.hp,stable:after.stable,dead:after.dead,successes:after.deathSuccesses,failures:after.deathFailures});
   }
   if(command.type==='end-turn'){
    if((state.activeEffects||[]).some(e=>e.targetId===actor.id&&e.kind==='condition'&&e.repeatSave)&&!turn.endEffectsResolved&&!actor.dead)return reject('end-effects-required');
    if(turn.deathSaveRequired&&needsDeathSave(actor))return reject('death-save-required');
    const next=advanceTurn(state),incoming=state.actors.find(a=>a.id===next.order[next.index]);
    if(!incoming)return reject('unknown-next-actor');
    return accept(update(new Map([[incoming.id,{...incoming,reactionAvailable:true,dodging:false}]]),combatTurn(incoming),next),{type:'turn-ended',nextActorId:incoming.id});
   }
   if(actor.hp<=0||actor.dead)return reject('actor-down');
   if(command.type==='drink-healing-potion'){
    if(actor.team!=='party')return reject('not-party-member');
    if(actor.hp>=actor.maxHp)return reject('full-hit-points');
    if(!Array.isArray(dice.healing)||dice.healing.length!==2||dice.healing.some(n=>!Number.isSafeInteger(n)||n<1||n>4))return reject('invalid-potion-dice');
    const spent=spendTurn(turn,'bonusAction');
    if(!spent.ok)return reject(spent.reason);
    const healed=Math.min(actor.maxHp,actor.hp+dice.healing[0]+dice.healing[1]+2);
    return accept(update(new Map([[actor.id,{...actor,hp:healed}]]),spent.turn),{type:'potion-consumed',healing:healed-actor.hp,hpBefore:actor.hp,hpAfter:healed});
   }
   if(command.type==='move'){
    const destination=command.destination;
    if(!destination||!Number.isSafeInteger(destination.x)||!Number.isSafeInteger(destination.y)||destination.x<0||destination.y<0||destination.x>=state.grid.width||destination.y>=state.grid.height)return reject('out-of-bounds');
    if(gridDistance(actor.position,destination)!==5)return reject('non-adjacent-move');
    const fear=fearMove(state,actor,destination);if(fear)return reject(fear);
    if((state.grid.blocked||[]).some(p=>sameCell(p,destination)))return reject('blocked-cell');
    if(actor.position.x!==destination.x&&actor.position.y!==destination.y&& (state.grid.blocked||[]).some(p=>sameCell(p,{x:actor.position.x,y:destination.y})||sameCell(p,{x:destination.x,y:actor.position.y})))return reject('blocked-corner');
    if(state.actors.some(a=>a.id!==actor.id&&a.hp>0&&!a.dead&&sameCell(a.position,destination)))return reject('occupied-cell');
    if(effectiveSpeed(state,actor)===0)return reject('speed-zero');
    const drag=dragStep(state,actor,destination,command.drag);if(!drag.ok)return reject(drag.reason);
    const diagonal=actor.position.x!==destination.x&&actor.position.y!==destination.y;
    const diagonalCount=turn.diagonalSteps??0;
    const stepFeet=diagonal&&diagonalCount%2===1?10:5;
    const movement=movementCost(stepFeet,conditions);
    if(!movement.allowed)return reject(movement.reason);
    const cost=movement.cost+drag.extra+((state.grid.difficult||[]).some(p=>sameCell(p,destination))?stepFeet:0);
    const spent=spendTurn(turn,'movement',cost);
    if(!spent.ok)return reject(spent.reason);
    const candidates=opportunityCandidates(state,actor,destination,drag.target?.id);
    if(candidates.length){
     const pendingMovement={moverId:actor.id,destination:{x:destination.x,y:destination.y},cost,diagonal,candidates,...(drag.target?{drag:{targetId:drag.target.id,destination:{x:drag.point.x,y:drag.point.y}}}:{})};
     return accept({...state,pendingMovement},{type:'reaction-window-opened',trigger:'leaving-reach',nextActorId:candidates[0].actorId});
    }
    const patches=new Map([[actor.id,{...actor,position:{x:destination.x,y:destination.y}}]]),events=[{type:'moved',from:{...actor.position},to:{...destination},cost}];
    if(drag.target){patches.set(drag.target.id,{...drag.target,position:{x:drag.point.x,y:drag.point.y}});events.push({type:'forced-moved',actorId:drag.target.id,from:{...drag.target.position},to:{...drag.point},distance:5,reason:'grapple-drag'});}
    return accept(update(patches,{...spent.turn,diagonalSteps:diagonalCount+(diagonal?1:0)}),events);
   }
   if(command.type==='stand'){
    if(!conditions.includes('prone'))return reject('not-prone');
    if(effects.speedZero||effectiveSpeed(state,actor)===0)return reject('speed-zero');
    const cost=Math.floor(effectiveSpeed(state,actor)/2),spent=spendTurn(turn,'movement',cost);
    if(!spent.ok)return reject(spent.reason);
    return accept(update(new Map([[actor.id,{...actor,conditions:setCondition(conditions,'prone',false)}]]),spent.turn),{type:'stood',cost});
   }
   if(command.type==='end-concentration'){
    if(!actor.concentration)return reject('not-concentrating');
    return accept(update(new Map([[actor.id,endConcentration(actor)]])),{type:'concentration-ended',spellId:actor.concentration.spellId});
   }
   if(!effects.canTakeActions)return reject('incapacitated');
   if(command.type==='hide'||command.type==='use-class-ability'&&command.action==='hide'){
    const bonus=command.type==='use-class-ability';
    if(bonus&&!(actor.classAbilities||[]).some(a=>a.id===command.abilityId&&a.kind==='cunning-action'))return reject('hide-bonus-action-unavailable');
    if(hiddenLink(state,actor))return reject('already-hidden');
    if(!hideAllowed(state,actor))return reject('not-concealed');
    const fear=fearVisible(state,actor);if(fear===null)return reject('condition-context-required');
    const spent=bonus?spendTurn(turn,'bonusAction'):spendCombatAction(turn,'action');if(!spent.ok)return reject(spent.reason);
    const mode=rollMode(false,actor.stealthDisadvantage||conditions.includes('poisoned')||fear),roll=chooseD20(dice.d20,mode==='normal'?dice.d20:dice.secondD20,mode),result=check(roll,actor.stealthBonus,15);
    const activeEffects=result.success?[...(state.activeEffects||[]),{kind:'condition',condition:'invisible',hide:true,spellId:'action:hide',casterId:actor.id,targetId:actor.id,dc:result.total,concentration:false}]:state.activeEffects;
    return accept({...state,turn:spent.turn,activeEffects,actors:reconcileSpellConditions(state.actors,activeEffects)},{type:'hide-check',roll,mode,...result});
   }
   if(command.type==='search'){
    const fear=fearVisible(state,actor);if(fear===null)return reject('condition-context-required');
    const spent=spendCombatAction(turn,'action');if(!spent.ok)return reject(spent.reason);
    const mode=rollMode(false,conditions.includes('poisoned')||fear),roll=chooseD20(dice.d20,mode==='normal'?dice.d20:dice.secondD20,mode),total=roll+actor.perceptionBonus;
    const found=new Set(state.actors.filter(a=>hostile(actor,a)&&hiddenLink(state,a)&&mayDetect(state,actor,a)&&total>=hiddenLink(state,a).dc).map(a=>a.id));
    const removed=removeHidden(state,found,'search');
    return accept({...removed.state,turn:spent.turn},[{type:'search-check',roll,mode,total,foundIds:[...found]},...removed.events]);
   }
   if(command.type==='make-noise')return accept(state,{type:'noise-made'});
   if(command.type==='use-class-ability'){
    const ability=(actor.classAbilities||[]).find(a=>a.id===command.abilityId);
    if(!ability)return reject('unknown-class-ability');
    if(['cunning-action','patient-defense','step-of-wind','flurry-of-blows','martial-arts','rage'].includes(ability.kind)){
     const spent=spendTurn(turn,'bonusAction');if(!spent.ok)return reject(spent.reason);
     let after=actor,nextTurn=spent.turn,action=command.action;
     const debit=()=>spendClassResource(after,ability.resourceId);
     if(ability.kind==='rage'){
      if(actor.heavyArmor||actor.rage)return reject('rage-unavailable');
      after=debit();if(!after)return reject('insufficient-class-resource');
      after={...endConcentration(after),rage:{damageBonus:ability.damageBonus,expiresRound:state.round+1,maxRound:state.round+99}};
     }else if(ability.kind==='cunning-action'){
      if(!['dash','disengage'].includes(action))return reject('unsupported-cunning-action');
     }else if(ability.kind==='patient-defense'||ability.kind==='step-of-wind'){
      if(command.enhanced!==undefined&&typeof command.enhanced!=='boolean')return reject('invalid-input');
      action=ability.kind==='patient-defense'?'disengage':'dash';
      if(command.enhanced){after=debit();if(!after)return reject('insufficient-class-resource');nextTurn={...nextTurn,disengaged:true};if(ability.kind==='patient-defense')after={...after,dodging:effectiveSpeed(state,actor)>0};}
     }else {
      if(!(actor.attacks||[]).some(p=>p.unarmed&&p.kind==='melee'))return reject('no-unarmed-attack');
      if(ability.kind==='flurry-of-blows'){after=debit();if(!after)return reject('insufficient-class-resource');}
      nextTurn={...nextTurn,unarmedBonusRemaining:ability.kind==='flurry-of-blows'?ability.attacks:1};
     }
     if(action==='dash'&&['cunning-action','step-of-wind'].includes(ability.kind))nextTurn={...nextTurn,movementRemaining:nextTurn.movementRemaining+effectiveSpeed(state,actor),dashCount:(turn.dashCount||0)+1};
     if(action==='disengage'&&['cunning-action','patient-defense'].includes(ability.kind))nextTurn={...nextTurn,disengaged:true};
     return accept(update(new Map([[actor.id,after]]),nextTurn),{type:'class-ability-resolved',abilityId:ability.id,action:action??null});
    }
    if(!['second-wind','action-surge'].includes(ability.kind))return reject('attack-trigger-required');
    const after=spendClassResource(actor,ability.resourceId);if(!after)return reject('insufficient-class-resource');
    if(ability.kind==='second-wind'){
     const spent=spendTurn(turn,'bonusAction');if(!spent.ok)return reject(spent.reason);
     const die=integer(dice.d10,'Second Wind die',1);if(die>10)return reject('invalid-input');
     const healed=recoverCombatant(after,die+ability.fighterLevel);
     return accept(update(new Map([[actor.id,healed]]),spent.turn),{type:'class-ability-resolved',abilityId:ability.id,healing:healed.hp-actor.hp,remaining:healed.classResources[ability.resourceId].remaining});
    }
    if(turn.actionSurgeUsed)return reject('action-surge-already-used');
    return accept(update(new Map([[actor.id,after]]),{...turn,actionSurgeUsed:true,surgeActionAvailable:true}),{type:'class-ability-resolved',abilityId:ability.id,remaining:after.classResources[ability.resourceId].remaining});
   }
   if(command.type==='extend-rage'){
    if(!actor.rage)return reject('rage-unavailable');const spent=spendTurn(turn,'bonusAction');if(!spent.ok)return reject(spent.reason);
    return accept(update(new Map([[actor.id,{...actor,rage:{...actor.rage,expiresRound:Math.min(state.round+1,actor.rage.maxRound)}}]]),spent.turn),{type:'rage-extended'});
   }
   if(command.type==='cast-spell'){
    if(actor.rage)return reject('raging-cannot-cast');
    const spell=(actor.spells||[]).find(p=>p.id===command.spellId);
    if(!spell)return reject('unknown-spell');
    if(!spell.componentsReady)return reject('spell-components-unavailable');
    const spent=spendTurn(turn,spell.action);if(!spent.ok)return reject(spent.reason);
    let caster={...actor},nextTurn=spent.turn,castLevel=spell.level,slotSource=null;
    if(spell.level===0){if(command.slotLevel!==undefined&&command.slotLevel!==0||command.slotSource!=null)return reject('cantrip-does-not-use-slot');}
    else{
     if(turn.spellSlotSpent)return reject('spell-slot-already-spent-this-turn');
     slotSource=command.slotSource??'standard';
     if(slotSource==='pact'){
      if(!caster.pactSlots||caster.pactSlots.remaining===0)return reject('insufficient-spell-slots');
      castLevel=caster.pactSlots.level;
      if(command.slotLevel!==undefined&&command.slotLevel!==castLevel||castLevel<spell.level)return reject('invalid-slot-level');
      caster.pactSlots={...caster.pactSlots,remaining:caster.pactSlots.remaining-1};
     }else if(slotSource==='standard'){
      castLevel=command.slotLevel??spell.level;
      if(!Number.isSafeInteger(castLevel)||castLevel<spell.level||castLevel>9)return reject('invalid-slot-level');
      if((caster.spellSlots||[]).length<castLevel)return reject('insufficient-spell-slots');
      const slot=spendSpellSlot(caster.spellSlots,castLevel);if(!slot.ok)return reject(slot.reason);
      caster.spellSlots=slot.slots;
     }else return reject('unknown-slot-source');
     nextTurn={...nextTurn,spellSlotSpent:true};
    }
    let activeEffects=state.activeEffects||[],events=[];
    if(spell.concentration){
     if(caster.concentration)events.push({type:'concentration-ended',spellId:caster.concentration.spellId,reason:'replaced'});
     activeEffects=activeEffects.filter(e=>!(e.casterId===caster.id&&e.concentration));
     caster=startConcentration(caster,spell.id);
    }
    const working={...state,activeEffects};
    let targets,origin=null;
    if(spell.area){
     if(command.targetId!==undefined||command.targetIds!==undefined)return reject('area-targets-are-automatic');
     const selected=selectAreaTargets(working,caster,spell,command);if(!selected.ok)return reject(selected.reason);
     targets=selected.targets;origin=selected.origin;
    }else{
     const ids=command.targetIds??[command.targetId];
     if(command.targetIds!==undefined&&command.targetId!==undefined||!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length||ids.length>spell.maxTargets+spell.upcastTargets*(castLevel-spell.level))return reject('invalid-spell-targets');
     targets=ids.map(id=>state.actors.find(a=>a.id===id));
     if(targets.some(a=>!a))return reject('invalid-spell-target');
     if(targets.some(a=>hostile(actor,a)&&hiddenLink(state,a)))return reject('target-hidden');
    }
    // Healing and beneficial buffs do not violate charm. Harmful direct and
    // area effects must not include any linked charmer.
    if(!['heal','ac-buff'].includes(spell.kind)&&!(spell.kind==='condition'&&spell.condition==='invisible'&&!spell.ability)&&!(spell.kind==='modifier'&&Object.values(spell.modifiers).every(n=>n>=0))){
     const charm=conditionSources(state,actor,'charmed');
     if(charm===null)return reject('condition-context-required');
     if(targets.some(target=>charm.some(source=>source.id===target.id)))return reject('cannot-harm-charmer');
    }
    const patches=new Map([[caster.id,caster]]);
    if(spell.kind==='zone'){
     const zoneId=caster.id+':'+spell.id+':'+((state.revision??0)+1);
     activeEffects=[...activeEffects,{zoneId,casterId:caster.id,targetId:null,spellId:spell.id,kind:'zone',target:spell.target,origin,area:spell.area,direction:command.direction??null,triggers:spell.triggers,damage:spell.damage.map(p=>scaledDice(p,castLevel-spell.level)),ability:spell.ability,dc:spell.dc,onSuccess:spell.onSuccess,concentration:spell.concentration,expiresRound:state.round+spell.durationRounds,triggered:[]}];
     return accept({...update(patches,nextTurn),activeEffects},{type:'zone-created',zoneId,spellId:spell.id,origin,castLevel,slotSource});
    }
    if(spell.kind==='attack')nextTurn={...nextTurn,attackRollMade:true};
    if(spell.area)events.push({type:'spell-area-resolved',spellId:spell.id,origin,targetIds:targets.map(a=>a.id),castLevel,slotSource});
    for(const target of targets){
     const targetDice=spell.area||command.targetIds!==undefined?{...(Object.hasOwn(dice.targets||{},target.id)?dice.targets[target.id]:{}),...(spell.kind==='attack'?{}:{damage:dice.damage,healing:dice.healing})}:dice;
     const resolutionState={...working,activeEffects,...(spell.kind==='forced-move'?{actors:working.actors.map(a=>patches.get(a.id)??a)}:{})};
     const result=resolveSpell(resolutionState,caster,target.id===caster.id?caster:target,spell,castLevel,targetDice,origin,continuation?.targetId===target.id?continuation.choice:null);
     if(!result.ok)return reject(result.reason);
     if(spell.kind==='attack'&&targets.length===1){const pendingDefense=openDefense(caster,target,result.event);if(pendingDefense)return pendingDefense;}
     patches.set(target.id,result.after);if(result.activeEffects)activeEffects=result.activeEffects;
     if(spell.kind==='ac-buff'||spell.kind==='ongoing-damage'||spell.kind==='modifier'||spell.kind==='condition'&&result.event.applied){
      activeEffects=activeEffects.filter(e=>!(e.casterId===caster.id&&e.targetId===target.id&&e.spellId===spell.id));
      activeEffects=[...activeEffects,{casterId:caster.id,targetId:target.id,spellId:spell.id,effectKey:spell.effectKey,kind:spell.kind,concentration:spell.concentration,createdRound:state.round,createdIndex:state.index,expiresRound:state.round+spell.durationRounds,...(spell.kind==='ac-buff'?{acBonus:spell.acBonus}:spell.kind==='modifier'?{modifiers:spell.modifiers}:spell.kind==='condition'?{condition:spell.condition,repeatSave:spell.repeatSave,ability:spell.ability,dc:spell.dc,breakOnOffense:spell.breakOnOffense}:{damage:spell.damage.map(p=>scaledDice(p,castLevel-spell.level))})}];
     }
     events.push({...result.event,spellId:spell.id,castLevel,slotSource});
     if(spell.kind==='forced-move'&&result.event.distance>0)events.push({type:'forced-moved',actorId:target.id,from:result.event.from,to:result.event.to,distance:result.event.distance,path:result.event.path});
    }
    if(spell.concentration&&!activeEffects.some(e=>e.casterId===caster.id&&e.spellId===spell.id&&e.concentration))patches.set(caster.id,endConcentration(patches.get(caster.id)));
    return accept({...update(patches,nextTurn),activeEffects},events);
   }
   if(command.type==='disengage'||command.type==='dodge'){
    const spent=spendCombatAction(turn,'action');if(!spent.ok)return reject(spent.reason);
    if(command.type==='disengage')return accept(update(new Map(),{...spent.turn,disengaged:true}),{type:'disengaged'});
    return accept(update(new Map([[actor.id,{...actor,dodging:effectiveSpeed(state,actor)>0}]]),spent.turn),{type:'dodged'});
   }
   if(command.type==='dash'){
    const spent=spendCombatAction(turn,'action');
    if(!spent.ok)return reject(spent.reason);
    const extra=effectiveSpeed(state,actor);
    return accept(update(new Map(),{...spent.turn,movementRemaining:spent.turn.movementRemaining+extra,dashCount:(turn.dashCount||0)+1}),{type:'dashed',extraMovement:extra});
   }
   if(command.type==='release-grapple'){
    const link=(state.activeEffects||[]).find(e=>e.grapple&&e.casterId===actor.id&&e.targetId===command.targetId);
    if(!link)return reject('unknown-grapple');
    return accept({...state,activeEffects:state.activeEffects.filter(e=>e!==link)},{type:'grapple-released',targetId:link.targetId});
   }
   if(command.type==='escape-grapple'){
    const link=(state.activeEffects||[]).find(e=>e.grapple&&e.targetId===actor.id&&e.casterId===command.targetId);
    if(!link)return reject('unknown-grapple');
    if(!['athletics','acrobatics'].includes(command.skill))return reject('invalid-escape-skill');
    const spent=spendCombatAction(turn,'action');if(!spent.ok)return reject(spent.reason);
    const fear=fearVisible(state,actor);if(fear===null)return reject('condition-context-required');
    const mode=rollMode(command.skill==='athletics'&&!!actor.rage,conditions.includes('poisoned')||fear);
    const roll=chooseD20(dice.d20,mode==='normal'?dice.d20:dice.secondD20,mode);
    const result=check(roll,command.skill==='athletics'?actor.athleticsBonus:actor.acrobaticsBonus,link.dc);
    return accept({...state,turn:spent.turn,activeEffects:result.success?state.activeEffects.filter(e=>e!==link):state.activeEffects},{type:'grapple-escape',targetId:link.casterId,skill:command.skill,roll,mode,...result});
   }
   if(command.type==='shove'||command.type==='grapple'){
    const target=state.actors.find(a=>a.id===command.targetId);
    if(!target||target.id===actor.id||target.dead||gridDistance(actor.position,target.position)!==5)return reject('invalid-unarmed-target');
    if(hostile(actor,target)&&hiddenLink(state,target))return reject('target-hidden');
    if(targetCover(state.grid,state.actors,actor,target).kind==='total')return reject('total-cover');
    if(SIZE_ORDER.indexOf(target.size)>SIZE_ORDER.indexOf(actor.size)+1)return reject('target-too-large');
    const charm=charmTarget(state,actor,target);if(charm)return reject(charm);
    if(command.type==='grapple'){
     const links=(state.activeEffects||[]).filter(e=>e.grapple&&e.casterId===actor.id);
     if(links.some(e=>e.targetId===target.id)||links.length>=actor.freeHands)return reject('free-hand-required');
    }else if(!['push','prone'].includes(command.effect))return reject('invalid-shove-effect');
    // Defender's Strength/Dexterity choice is injected by the trusted simulation,
    // not selected by the attacking player command.
    const ability=dice.targetAbility;if(!['str','dex'].includes(ability))return reject('target-save-choice-required');
    let nextTurn;
    if(command.bonusUnarmed===true){if(!turn.unarmedBonusRemaining)return reject('bonus-unarmed-unavailable');nextTurn={...turn,unarmedBonusRemaining:turn.unarmedBonusRemaining-1};}
    else if((turn.attacksRemaining||0)>0)nextTurn={...turn,attacksRemaining:turn.attacksRemaining-1};
    else {const spent=spendCombatAction(turn,'action');if(!spent.ok)return reject(spent.reason);nextTurn={...spent.turn,loadingWeapons:[],attacksRemaining:actor.attacksPerAction-1};}
    const dc=8+actor.proficiencyBonus+actor.abilityModifiers.str,save=combatSavingThrow(target,ability,target.savingThrowBonuses[ability],dc,dice,{state});
    let after=target,source=actor,activeEffects=state.activeEffects||[],events=[{type:command.type==='shove'?'shove-resolved':'grapple-resolved',targetId:target.id,save,dc,ability,effect:command.effect??null}];
    if(actor.rage&&actor.team!==target.team)source={...actor,rage:{...actor.rage,expiresRound:Math.min(state.round+1,actor.rage.maxRound)}};
    if(!save.success){
     if(command.type==='grapple'&&!target.conditionImmunities.includes('grappled'))activeEffects=[...activeEffects,{kind:'condition',grapple:true,condition:'grappled',casterId:actor.id,targetId:target.id,spellId:'grapple',dc,concentration:false}];
     if(command.type==='shove'&&command.effect==='prone'&&!target.conditionImmunities.includes('prone'))after={...target,conditions:setCondition(target.conditions,'prone')};
     if(command.type==='shove'&&command.effect==='push'){
      const movement=forcedMove(state,target,actor.position,'push',5);after={...target,position:movement.position};
      if(movement.moved)events.push({type:'forced-moved',actorId:target.id,from:target.position,to:movement.position,distance:movement.moved,path:movement.path});
     }
    }
    return accept({...update(new Map([[target.id,after],[actor.id,source]]),nextTurn),activeEffects},events);
   }
   if(command.type==='stabilize'){
    const target=state.actors.find(a=>a.id===command.targetId);
    if(!target||!needsDeathSave(target)||gridDistance(actor.position,target.position)!==5)return reject('invalid-stabilization-target');
    if(targetCover(state.grid,state.actors,actor,target).kind==='total')return reject('total-cover');
    const fear=fearVisible(state,actor);if(fear===null)return reject('condition-context-required');
    const spent=spendCombatAction(turn,'action');if(!spent.ok)return reject(spent.reason);
    const mode=conditions.includes('poisoned')||fear?'disadvantage':'normal';
    const roll=chooseD20(dice.d20,mode==='normal'?dice.d20:dice.secondD20,mode);
    const result=check(roll,actor.medicineBonus??0,10);
    return accept(update(new Map([[target.id,result.success?stabilizeCombatant(target):target]]),spent.turn),{type:'stabilization',targetId:target.id,roll,total:result.total,success:result.success});
   }
   if(!['attack','light-attack','cleave-attack','bonus-unarmed-attack'].includes(command.type))return reject('unknown-command');
   const target=state.actors.find(a=>a.id===command.targetId);
   if(!target||target.id===actor.id)return reject('invalid-target');
   if(target.dead||(target.hp<=0&&target.deathSaveEnabled!==true))return reject('target-down');
   const profile=(actor.attacks||[]).find(a=>a.id===command.attackId);
   if(!profile)return reject('unknown-attack');
   let nextTurn,attackProfile=profile;
   if(command.type==='bonus-unarmed-attack'){
    if(!turn.unarmedBonusRemaining||!profile.unarmed||profile.kind!=='melee')return reject('bonus-unarmed-unavailable');
    nextTurn={...turn,unarmedBonusRemaining:turn.unarmedBonusRemaining-1};
   }else if(command.type==='light-attack'){
    if(turn.lightUsed||!profile.light||!(turn.lightWeapons||[]).some(id=>id!==profile.weaponId))return reject('light-attack-unavailable');
    if(profile.mastery==='nick'&&command.useMastery!==false)nextTurn={...turn,lightUsed:true};
    else {const spent=spendTurn(turn,'bonusAction');if(!spent.ok)return reject(spent.reason);nextTurn={...spent.turn,lightUsed:true};}
    attackProfile={...profile,damage:lightDamage(profile,actor.twoWeaponFighting)};
   }else if(command.type==='cleave-attack'){
    const offer=turn.cleaveOffer;
    if(turn.cleaveUsed||!offer||offer.attackId!==profile.id||offer.targetId===target.id||gridDistance(offer.position,target.position)>5)return reject('cleave-attack-unavailable');
    nextTurn={...turn,cleaveUsed:true,cleaveOffer:null};
    attackProfile={...profile,damage:lightDamage(profile)};
   }else if((turn.attacksRemaining||0)>0)nextTurn={...turn,attacksRemaining:turn.attacksRemaining-1};
   else {
    const spent=spendCombatAction(turn,'action');
    if(!spent.ok)return reject(spent.reason);
    nextTurn={...spent.turn,loadingWeapons:[],attacksRemaining:integer(actor.attacksPerAction??1,'attacks per action',1)-1};
   }
   if(profile.loading&&(command.type==='attack'||command.type==='light-attack'&&profile.mastery==='nick'&&command.useMastery!==false)){if((nextTurn.loadingWeapons||[]).includes(profile.weaponId))return reject('loading-limit');nextTurn={...nextTurn,loadingWeapons:[...(nextTurn.loadingWeapons||[]),profile.weaponId]};}
   const stock=attackInventory(actor,profile);if(!stock.ok)return reject(stock.reason);
   let attacker=actor,smiteProfile=null,smiteAfter=null,smiteTurn=null;
   if(command.reckless===true){
    if(turn.attackRollMade||!actor.classAbilities.some(a=>a.kind==='reckless-attack'))return reject('reckless-attack-unavailable');
    attacker={...actor,reckless:true};
   }
   if(command.smite!=null){
    const ability=actor.classAbilities.find(a=>a.kind==='divine-smite');
    if(!ability||actor.rage||profile.kind!=='melee'||!(profile.weaponAttack||profile.unarmed)||conditions.includes('silenced'))return reject('divine-smite-unavailable');
    const spent=spendTurn(nextTurn,'bonusAction');if(!spent.ok)return reject(spent.reason);
    const source=command.smite.source??'standard';let level=command.smite.level??1;
    if(source==='free'){if(!ability.resourceId||level!==1)return reject('invalid-smite-source');smiteAfter=spendClassResource(attacker,ability.resourceId);if(!smiteAfter)return reject('insufficient-class-resource');}
    else {
     if(turn.spellSlotSpent)return reject('spell-slot-already-spent-this-turn');
     if(source==='pact'){if(!attacker.pactSlots?.remaining)return reject('insufficient-spell-slots');level=attacker.pactSlots.level;if(command.smite.level!==undefined&&command.smite.level!==level)return reject('invalid-slot-level');smiteAfter={...attacker,pactSlots:{...attacker.pactSlots,remaining:attacker.pactSlots.remaining-1}};}
     else if(source==='standard'){if(!Number.isSafeInteger(level)||level<1||level>9)return reject('invalid-slot-level');if(!attacker.spellSlots[level-1])return reject('insufficient-spell-slots');const slots=[...attacker.spellSlots];slots[level-1]--;smiteAfter={...attacker,spellSlots:slots};}
     else return reject('invalid-smite-source');
    }
    smiteProfile={level};smiteTurn={...spent.turn,spellSlotSpent:source!=='free'||turn.spellSlotSpent===true};
   }
   const result=resolveCombatAttack(state,attacker,target,attackProfile,dice,{...command,smiteProfile},continuation?.choice);
   if(!result.ok)return reject(result.reason);
   const pendingDefense=openDefense(attacker,target,result.event);if(pendingDefense)return pendingDefense;
   if(result.smiteUsed){attacker=smiteAfter;nextTurn=smiteTurn;}
   if(result.ok){nextTurn={...nextTurn,attackRollMade:true};if(attacker.rage&&attacker.team!==target.team)attacker={...attacker,rage:{...attacker.rage,expiresRound:Math.min(state.round+1,attacker.rage.maxRound)}};}
   if(!result.ok)return reject(result.reason);
   attacker=expendAttackInventory(attacker,profile,stock);
   if(command.type==='attack'&&profile.light)nextTurn={...nextTurn,lightWeapons:[...new Set([...(turn.lightWeapons||[]),profile.weaponId])]};
   if(command.type!=='cleave-attack'){
    const offer=command.type==='attack'&&profile.mastery==='cleave'&&command.useMastery!==false&&result.event.hit&&!turn.cleaveUsed?{attackId:profile.id,targetId:target.id,position:{...target.position}}:null;
    if(offer||turn.cleaveOffer)nextTurn={...nextTurn,cleaveOffer:offer};
   }
   if(result.stunningStrikeResource){attacker=spendClassResource(attacker,result.stunningStrikeResource);if(!attacker)return reject('insufficient-class-resource');attacker={...attacker,stunningStrikeTurn:state.round+':'+state.index};}
   const patches=new Map([[target.id,result.after]]);if(result.sneakAttackUsed)attacker={...attacker,sneakAttackTurn:state.round+':'+state.index};if(attacker!==actor)patches.set(actor.id,attacker);
   return accept({...update(patches,nextTurn),activeEffects:result.activeEffects},[result.event,...result.extraEvents]);
  }catch(error){if(error instanceof TypeError||error instanceof RangeError)return reject('invalid-input');throw error;}
 };
 return Object.freeze({version:1,xpThreshold,levelForXP,characterProgress,claimStoryReward,classAdvancementOptions,classAdvancementDetails,levelUpFromPlanner,campaignTime,longRestWaitSeconds,effectRemainingSeconds,readCampaignDefinition,startStoryCampaign,storyProgress,advanceStoryCampaign,createCampaignSave,readCampaignSave,campaignCheckpointReady,encounterOutcome,recoveryCommand,continueEncounter,classHitDice,perceptionView,importCharacter,recoverSpentAmmunition,modifier,proficiencyBonus,check,attack,savingThrow,skillCheck,applyDamage,heal,grantTemporaryHitPoints,spend,initiativeOrder,startTurn,spendTurn,gridDistance,advanceTurn,CONDITIONS,setCondition,concentrationCheckDC,startConcentration,endConcentration,concentrationSave,spendSpellSlot,restoreSpellSlots,restoreHitPoints,rollMode,chooseD20,conditionEffects,attackRollMode,movementCost,DAMAGE_TYPES,damageAfterDefenses,rollDamage,rollExplodingDamage,normalizeExplodingProfile,normalizeEncounterRules,criticalModeFor,traceCells,targetCover,attackRange,combatDamage,recoverCombatant,deathSave,stabilizeCombatant,isDodging,combatSavingThrow,opportunityCandidates,normalizeSpell,areaContains,selectAreaTargets,effectiveAC,effectiveSpeed,effectModifier,MASTERIES,recoverClassResources,forcedMove,zoneContains,createEncounter,encounterCommand});
});
