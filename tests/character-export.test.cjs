const assert=require('node:assert/strict');
const gameRules=require('../adventurer-rules.js');
assert.equal(gameRules.version,1);
assert.equal(gameRules.modifier(8),-1);
assert.equal(gameRules.modifier(18),4);
assert.equal(gameRules.proficiencyBonus(1),2);
assert.equal(gameRules.proficiencyBonus(5),3);
assert.equal(gameRules.proficiencyBonus(17),6);
assert.deepEqual(gameRules.attack(1,12,10),{total:13,success:true,hit:false,critical:false});
assert.deepEqual(gameRules.attack(20,0,25),{total:20,success:false,hit:true,critical:true});
assert.equal(gameRules.savingThrow(11,3,14).success,true);
assert.equal(gameRules.skillCheck(10,4,3,2,20).success,true);
assert.deepEqual(gameRules.applyDamage({hp:12,maxHp:20,temporaryHp:5},8),{hp:9,maxHp:20,temporaryHp:0,damageAbsorbed:5});
assert.deepEqual(gameRules.heal({hp:9,maxHp:20},99),{hp:20,maxHp:20});
assert.deepEqual(gameRules.grantTemporaryHitPoints({hp:7,maxHp:20,temporaryHp:5},3),{hp:7,maxHp:20,temporaryHp:5});
assert.deepEqual(gameRules.grantTemporaryHitPoints({hp:7,maxHp:20,temporaryHp:5},9),{hp:7,maxHp:20,temporaryHp:9});
assert.deepEqual(gameRules.grantTemporaryHitPoints({hp:7,maxHp:20,temporaryHp:5},0),{hp:7,maxHp:20,temporaryHp:5});
assert.throws(()=>gameRules.grantTemporaryHitPoints({temporaryHp:5},-1),RangeError);
const downedWithBuffer={hp:0,maxHp:20,temporaryHp:9,deathSaveEnabled:true,dead:false,stable:true,deathFailures:0,conditions:['unconscious']};
const bufferedHit=gameRules.combatDamage(downedWithBuffer,6);
assert.equal(bufferedHit.hp,0);
assert.equal(bufferedHit.temporaryHp,3);
assert.equal(bufferedHit.deathFailures,0);
assert.equal(bufferedHit.stable,true);
const penetratingHit=gameRules.combatDamage(downedWithBuffer,11);
assert.equal(penetratingHit.temporaryHp,0);
assert.equal(penetratingHit.deathFailures,1);
assert.equal(penetratingHit.stable,false);
assert.deepEqual(gameRules.applyDamage(gameRules.grantTemporaryHitPoints({hp:7,maxHp:20,temporaryHp:5},9),11),{hp:5,maxHp:20,temporaryHp:0,damageAbsorbed:9});
assert.deepEqual(gameRules.spend({slots:2},'slots',1),{ok:true,resources:{slots:1}});
assert.equal(gameRules.spend({slots:0},'slots',1).reason,'insufficient-resource');
assert.throws(()=>gameRules.attack(21,2,15),RangeError);
assert.throws(()=>gameRules.applyDamage({hp:5,maxHp:5,temporaryHp:0},-1),RangeError);
console.log('PASS: Adventurer pure rules kernel, attack edge cases, resources and HP state transitions');
const order=gameRules.initiativeOrder([{id:'a',initiative:14,dexterityModifier:1},{id:'b',initiative:14,dexterityModifier:3},{id:'c',initiative:8,dexterityModifier:4}]);
assert.deepEqual(order.map(x=>x.id),['b','a','c']);
assert.throws(()=>gameRules.initiativeOrder([{id:'a',initiative:1,dexterityModifier:0},{id:'a',initiative:2,dexterityModifier:0}]),RangeError);
const fresh=gameRules.startTurn(30);
assert.equal(fresh.actionAvailable,true);
assert.equal(fresh.reactionAvailable,true);
const used=gameRules.spendTurn(fresh,'action');
assert.equal(used.ok,true);
assert.equal(gameRules.spendTurn(used.turn,'action').reason,'already-spent');
assert.equal(gameRules.spendTurn(fresh,'movement',35).reason,'insufficient-movement');
assert.deepEqual(gameRules.spendTurn(fresh,'movement',10).turn,{...fresh,movementRemaining:20,movementSpent:10});
assert.equal(gameRules.gridDistance({x:0,y:0},{x:3,y:2}),15);
assert.equal(gameRules.gridDistance({x:0,y:0},{x:3,y:2},'no-diagonal'),25);
assert.deepEqual(gameRules.advanceTurn({order:['a','b'],index:1,round:2}),{order:['a','b'],index:0,round:3});
assert.throws(()=>gameRules.advanceTurn({order:[],index:0,round:1}),RangeError);
console.log('PASS: deterministic initiative tie-breaking, action economy, grid movement and turn advancement');
assert.equal(gameRules.CONDITIONS.length,15);
assert.deepEqual(gameRules.setCondition(['prone'],'poisoned'),['prone','poisoned']);
assert.deepEqual(gameRules.setCondition(['prone','poisoned'],'prone',false),['poisoned']);
assert.throws(()=>gameRules.setCondition([],'exhaustion'),RangeError);
assert.equal(gameRules.concentrationCheckDC(21),10);
assert.equal(gameRules.concentrationCheckDC(22),11);
const focused=gameRules.startConcentration({hp:20,concentration:null},'bless-1');
assert.equal(focused.concentration.spellId,'bless-1');
assert.equal(gameRules.startConcentration(focused,'shield-of-faith').concentration.spellId,'shield-of-faith');
assert.equal(gameRules.concentrationSave(focused,24,10,1).success,false);
assert.equal(gameRules.concentrationSave(focused,24,10,1).state.concentration,null);
assert.equal(gameRules.concentrationSave(focused,24,11,1).success,true);
assert.equal(gameRules.concentrationSave({concentration:null},20,1,0).required,false);
assert.deepEqual(gameRules.spendSpellSlot([4,3,2],2),{ok:true,slots:[4,2,2]});
assert.equal(gameRules.spendSpellSlot([0,0],2).reason,'insufficient-spell-slots');
assert.deepEqual(gameRules.restoreSpellSlots([1,0,0],[4,3,2]),[4,3,2]);
assert.deepEqual(gameRules.restoreHitPoints({hp:2,maxHp:19}),{hp:19,maxHp:19});
assert.throws(()=>gameRules.restoreSpellSlots([4],[3]),RangeError);
console.log('PASS: conditions, concentration DC and transitions, spell-slot expenditure and recovery');
assert.equal(gameRules.rollMode(true,true),'normal');
assert.equal(gameRules.rollMode(true,false),'advantage');
assert.equal(gameRules.chooseD20(7,18,'advantage'),18);
assert.equal(gameRules.chooseD20(7,18,'disadvantage'),7);
assert.equal(gameRules.chooseD20(7,18,'normal'),7);
assert.equal(gameRules.conditionEffects(['stunned']).canTakeActions,false);
assert.equal(gameRules.conditionEffects(['grappled']).speedZero,true);
assert.equal(gameRules.conditionEffects(['poisoned']).attackDisadvantage,true);
assert.equal(gameRules.attackRollMode(['poisoned'],['restrained']),'normal');
assert.equal(gameRules.attackRollMode([],['prone'],5),'advantage');
assert.equal(gameRules.attackRollMode([],['prone'],10),'disadvantage');
assert.equal(gameRules.attackRollMode([],['invisible']),'disadvantage');
assert.equal(gameRules.movementCost(5,['grappled']).allowed,false);
assert.equal(gameRules.movementCost(5,['poisoned']).cost,5);
assert.throws(()=>gameRules.chooseD20(0,10,'advantage'),RangeError);
assert.throws(()=>gameRules.conditionEffects(['made-up']),RangeError);
console.log('PASS: condition enforcement, advantage cancellation and movement constraints');





assert.equal(gameRules.concentrationCheckDC(100),30);
assert.equal(gameRules.concentrationSave(focused,0,0,0).required,false);
assert.equal(gameRules.conditionEffects(['stunned']).speedZero,false);
assert.equal(gameRules.conditionEffects(['petrified']).savingThrowStrengthDexterityAutoFail,true);
assert.equal(gameRules.attackRollMode(['invisible'],[]),'advantage');
assert.equal(gameRules.attackRollMode(['invisible'],[],5,{defenderSeesInvisibleAttacker:true}),'normal');
assert.equal(gameRules.attackRollMode(['frightened'],[],5,{fearSourceVisible:false}),'normal');
assert.equal(gameRules.attackRollMode(['grappled'],[],5,{targetIsGrappler:false}),'disadvantage');
assert.equal(gameRules.movementCost(5,['prone']).cost,10);
assert.deepEqual(gameRules.rollDamage([{type:'slashing',count:1,sides:8,bonus:3}],[4,5],true),[{type:'slashing',amount:12}]);
assert.throws(()=>gameRules.rollDamage([{type:'fire',count:1,sides:6}],[7]),RangeError);
assert.throws(()=>gameRules.rollDamage([{type:'fire',count:1,sides:6}],[3,4]),RangeError);
assert.deepEqual(gameRules.damageAfterDefenses([{type:'fire',amount:3},{type:'fire',amount:4}],{resistances:['fire'],vulnerabilities:['fire']}),[{type:'fire',raw:7,amount:6,immune:false,resistant:true,vulnerable:true}]);
assert.equal(gameRules.damageAfterDefenses([{type:'cold',amount:15}],{immunities:['cold']})[0].amount,0);
assert.equal(gameRules.damageAfterDefenses([{type:'piercing',amount:9}],{conditions:['petrified']})[0].amount,4);
const blade={id:'blade',kind:'melee',reach:5,bonus:5,damage:[{type:'slashing',count:1,sides:8,bonus:3}]};
const hero={id:'hero',hp:20,maxHp:20,temporaryHp:0,ac:15,speed:30,position:{x:0,y:0},conditions:[],attacks:[blade],attacksPerAction:2};
const foe={id:'foe',hp:20,maxHp:20,temporaryHp:2,ac:13,speed:25,position:{x:1,y:0},conditions:[],concentration:{spellId:'focus'},constitutionSaveBonus:1};
const encounter={round:1,index:0,order:['hero','foe'],actors:[hero,foe],turn:gameRules.startTurn(30),grid:{width:5,height:5,blocked:[{x:0,y:2}],difficult:[{x:1,y:1}]}};
const originalEncounter=JSON.stringify(encounter);
const cmd=(state,type,fields={},dice={})=>gameRules.encounterCommand(state,{type,actorId:'hero',...fields},dice);
const atk=(state,dice,fields={})=>cmd(state,'attack',{targetId:'foe',attackId:'blade',...fields},dice);
const refused=(r,reason,state=encounter)=>{assert.equal(r.ok,false);assert.equal(r.reason,reason);assert.equal(r.state,state);assert.deepEqual(r.events,[]);};
refused(cmd(encounter,'move',{actorId:'foe',destination:{x:2,y:0}}),'not-active-actor');
refused(cmd(encounter,'move',{destination:{x:1,y:0}}),'occupied-cell');
refused(cmd(encounter,'move',{destination:{x:3,y:0}}),'non-adjacent-move');
refused(cmd(encounter,'move',{destination:{x:-1,y:0}}),'out-of-bounds');
refused(atk(encounter,{d20:18,damage:[9]}),'invalid-input');
refused(atk(encounter,{d20:18,damage:[4]}),'invalid-input');
refused(atk(encounter,{d20:18,damage:[4],concentrationD20:12},{attackId:'missing'}),'unknown-attack');
const hit=atk(encounter,{d20:12,damage:[4],concentrationD20:8});
assert.equal(hit.ok,true);
assert.equal(hit.state.actors[1].hp,15);
assert.equal(hit.state.actors[1].temporaryHp,0);
assert.equal(hit.state.actors[1].concentration,null);
assert.equal(hit.events[0].concentration.dc,10);
assert.equal(hit.state.turn.actionAvailable,false);
assert.equal(hit.state.turn.attacksRemaining,1);
assert.deepEqual(atk(encounter,{d20:12,damage:[4],concentrationD20:8}),hit);
const miss=atk(hit.state,{d20:1});
assert.equal(miss.ok,true);
assert.equal(miss.events[0].hit,false);
assert.equal(miss.state.turn.attacksRemaining,0);
refused(atk(miss.state,{d20:20,damage:[4,4]}),'already-spent',miss.state);
refused(cmd(miss.state,'dash'),'already-spent',miss.state);
const crit=atk(encounter,{d20:20,damage:[8,8],concentrationD20:20});
assert.equal(crit.events[0].critical,true);
assert.equal(crit.state.actors[1].hp,3);
const paralysed={...encounter,actors:[hero,{...foe,conditions:['paralyzed']}]};
const autoCrit=atk(paralysed,{d20:1,secondD20:15,damage:[4,4]});
assert.equal(autoCrit.events[0].critical,true);
assert.equal(autoCrit.events[0].mode,'advantage');
assert.equal(autoCrit.state.actors[1].concentration,null);
const moving=cmd(encounter,'move',{destination:{x:1,y:1}});
assert.equal(moving.state.turn.movementRemaining,20);
assert.deepEqual(moving.state.actors[0].position,{x:1,y:1});
refused(cmd(moving.state,'move',{destination:{x:0,y:2}}),'blocked-cell',moving.state);
refused(cmd(moving.state,'move',{destination:{x:1,y:0}}),'occupied-cell',moving.state);
const proneEncounter={...encounter,actors:[{...hero,conditions:['prone']},foe]};
const crawl=cmd(proneEncounter,'move',{destination:{x:1,y:1}});
assert.equal(crawl.events[0].cost,15);
const stand=cmd(proneEncounter,'stand');
assert.equal(stand.state.turn.movementRemaining,15);
assert.deepEqual(stand.state.actors[0].conditions,[]);
const stunnedEncounter={...encounter,actors:[{...hero,conditions:['stunned']},foe]};
refused(cmd(stunnedEncounter,'dash'),'incapacitated',stunnedEncounter);
assert.equal(cmd(stunnedEncounter,'move',{destination:{x:0,y:1}}).ok,true);
const fearedEncounter={...encounter,actors:[{...hero,conditions:['frightened']},foe]};
refused(cmd(fearedEncounter,'move',{destination:{x:0,y:1}}),'condition-context-required',fearedEncounter);
const dash=cmd(encounter,'dash');
assert.equal(dash.state.turn.movementRemaining,60);
refused(atk(dash.state,{d20:20,damage:[4,4]}),'already-spent',dash.state);
const ended=cmd(miss.state,'end-turn');
assert.equal(ended.state.index,1);
assert.equal(ended.state.turn.movementRemaining,25);
assert.equal(ended.state.turn.actionAvailable,true);
const nextRound=gameRules.encounterCommand(ended.state,{type:'end-turn',actorId:'foe'});
assert.equal(nextRound.state.round,2);
assert.equal(nextRound.state.index,0);
assert.equal(JSON.stringify(encounter),originalEncounter);
console.log('PASS: deterministic encounter commands, movement, critical damage, defenses, concentration, multiattack, atomic rejection and turn changes');

const initialized=gameRules.createEncounter({actors:[{...hero,initiative:16,dexterityModifier:2},{...foe,initiative:8,dexterityModifier:1}],grid:encounter.grid});
assert.equal(initialized.version,1);
assert.equal(initialized.revision,0);
assert.deepEqual(initialized.order,['hero','foe']);
assert.notEqual(initialized.actors[0].position,hero.position);
assert.notEqual(initialized.actors[0].attacks[0].damage,blade.damage);
assert.deepEqual(JSON.parse(JSON.stringify(initialized)),initialized);
assert.throws(()=>gameRules.createEncounter({actors:[{...hero,initiative:16,dexterityModifier:2},{...foe,position:hero.position,initiative:8,dexterityModifier:1}],grid:encounter.grid}),RangeError);
assert.throws(()=>gameRules.createEncounter({actors:[{...hero,initiative:16,dexterityModifier:2,hp:21}],grid:encounter.grid}),RangeError);
assert.throws(()=>gameRules.createEncounter({actors:[{...hero,initiative:16,dexterityModifier:2,attacks:[{...blade,kind:'ranged'}]}],grid:encounter.grid}),RangeError);
const sequenced=cmd(initialized,'move',{destination:{x:0,y:1},expectedRevision:0});
assert.equal(sequenced.state.revision,1);
assert.equal(sequenced.events[0].revision,1);
refused(cmd(sequenced.state,'dash',{expectedRevision:0}),'stale-revision',sequenced.state);
const sequencedDash=cmd(sequenced.state,'dash',{expectedRevision:1});
assert.equal(sequencedDash.state.revision,2);
assert.equal(sequencedDash.events[0].revision,2);
console.log('PASS: encounter construction, serialized runtime state, immutable profile copies and stale-command rejection');


const bow={id:'bow',kind:'ranged',normalRange:20,longRange:60,bonus:5,damage:[{type:'piercing',count:1,sides:6,bonus:3}]};
const archer={...hero,team:'party',attacks:[bow],initiative:18,dexterityModifier:2,medicineBonus:3,deathSaveEnabled:true};
const distant={...foe,team:'foes',position:{x:4,y:0},initiative:9,dexterityModifier:1,concentration:null};
const rangedEncounter=(target=distant,grid={},others=[])=>gameRules.createEncounter({actors:[archer,target,...others],grid:{width:20,height:10,...grid}});
const shoot=(state,dice)=>cmd(state,'attack',{targetId:'foe',attackId:'bow'},dice);
assert.deepEqual(gameRules.traceCells({x:0,y:0},{x:3,y:0}),[{x:1,y:0},{x:2,y:0}]);
assert.deepEqual(gameRules.traceCells({x:0,y:0},{x:1,y:1}),[{x:1,y:0},{x:0,y:1}]);
assert.equal(gameRules.attackRange(bow,20),'normal');
assert.equal(gameRules.attackRange(bow,21),'long');
assert.equal(gameRules.attackRange(bow,60),'long');
assert.equal(gameRules.attackRange(bow,61),'out');
const clearShot=rangedEncounter();
assert.equal(shoot(clearShot,{d20:12,damage:[4]}).events[0].hit,true);
const longShot=rangedEncounter({...distant,position:{x:5,y:0}});
const longResult=shoot(longShot,{d20:18,secondD20:6});
assert.equal(longResult.events[0].mode,'disadvantage');
assert.equal(longResult.events[0].hit,false);
const unreachable=rangedEncounter({...distant,position:{x:13,y:0}});
refused(shoot(unreachable,{d20:20}),'out-of-range',unreachable);
const wall=rangedEncounter(distant,{blocked:[{x:2,y:0}]});
refused(shoot(wall,{d20:20}),'total-cover',wall);
const half=rangedEncounter(distant,{cover:[{x:2,y:0,kind:'half'}]});
assert.equal(shoot(half,{d20:9}).events[0].hit,false);
assert.equal(shoot(half,{d20:10,damage:[4]}).events[0].cover.acBonus,2);
const threeQuarter=rangedEncounter(distant,{cover:[{x:1,y:0,kind:'half'},{x:3,y:0,kind:'three-quarters'}]});
assert.equal(shoot(threeQuarter,{d20:12}).events[0].hit,false);
assert.equal(shoot(threeQuarter,{d20:13,damage:[4]}).events[0].cover.acBonus,5);
const nearby={...distant,id:'nearby',position:{x:0,y:1},initiative:5};
const threatenedShot=rangedEncounter(distant,{},[nearby]);
assert.equal(shoot(threatenedShot,{d20:18,secondD20:6}).events[0].threatened,true);
const friendlyShot=rangedEncounter(distant,{},[{...nearby,team:'party'}]);
assert.equal(shoot(friendlyShot,{d20:12,damage:[4]}).events[0].mode,'normal');
const blindedFoe=rangedEncounter(distant,{},[{...nearby,conditions:['blinded']}]);
assert.equal(shoot(blindedFoe,{d20:12,damage:[4]}).events[0].threatened,false);
const bodyCover=rangedEncounter(distant,{},[{...nearby,position:{x:2,y:0}}]);
assert.equal(shoot(bodyCover,{d20:9}).events[0].cover.kind,'half');
const downTarget=rangedEncounter({...distant,conditions:['paralyzed']});
const remoteCrit=shoot(downTarget,{d20:13,secondD20:15,damage:[4]});
assert.equal(remoteCrit.events[0].critical,false);
assert.equal(remoteCrit.events[0].mode,'advantage');
const adventurer={...hero,deathSaveEnabled:true,deathSuccesses:0,deathFailures:0,stable:false,dead:false,concentration:{spellId:'focus'}};
const fallen=gameRules.combatDamage(adventurer,20);
assert.equal(fallen.hp,0);
assert.equal(fallen.dead,false);
assert.equal(fallen.concentration,null);
assert.deepEqual(fallen.conditions,['unconscious','prone']);
assert.equal(gameRules.combatDamage(adventurer,40).dead,true);
assert.equal(gameRules.combatDamage({...adventurer,deathSaveEnabled:false},20).dead,true);
assert.equal(gameRules.deathSave(fallen,1).deathFailures,2);
assert.equal(gameRules.deathSave(gameRules.deathSave(fallen,1),5).dead,true);
assert.equal(gameRules.deathSave(gameRules.deathSave(gameRules.deathSave(fallen,10),10),10).stable,true);
const recovered=gameRules.deathSave(fallen,20);
assert.equal(recovered.hp,1);
assert.deepEqual(recovered.conditions,['prone']);
assert.equal(recovered.deathFailures,0);
assert.equal(gameRules.combatDamage(fallen,2,true).deathFailures,2);
assert.equal(gameRules.combatDamage(gameRules.stabilizeCombatant(fallen),2).stable,false);
assert.equal(gameRules.combatDamage(fallen,0).deathFailures,0);
assert.equal(gameRules.combatDamage(fallen,20).dead,true);
assert.throws(()=>gameRules.recoverCombatant(gameRules.combatDamage(adventurer,40),1),RangeError);
const fallenStart=gameRules.createEncounter({actors:[{...archer,hp:0},distant],grid:{width:20,height:10}});
assert.equal(fallenStart.turn.deathSaveRequired,true);
refused(cmd(fallenStart,'end-turn'),'death-save-required',fallenStart);
const nat20=cmd(fallenStart,'death-save',{}, {d20:20});
assert.equal(nat20.state.actors[0].hp,1);
assert.equal(nat20.state.turn.movementRemaining,30);
assert.equal(nat20.state.turn.deathSaveRequired,false);
refused(cmd(nat20.state,'death-save',{}, {d20:20}),'death-save-not-required',nat20.state);
const nat1=cmd(fallenStart,'death-save',{}, {d20:1});
assert.equal(nat1.state.actors[0].deathFailures,2);
assert.equal(cmd(nat1.state,'end-turn').ok,true);
const rescue=gameRules.createEncounter({actors:[archer,{...distant,hp:0,deathSaveEnabled:true,position:{x:1,y:0}}],grid:{width:20,height:10}});
const rescueSuccess=cmd(rescue,'stabilize',{targetId:'foe'},{d20:7});
assert.equal(rescueSuccess.state.actors[1].stable,true);
assert.equal(rescueSuccess.state.turn.actionAvailable,false);
const rescueFail=cmd(rescue,'stabilize',{targetId:'foe'},{d20:6});
assert.equal(rescueFail.state.actors[1].stable,false);
assert.equal(rescueFail.state.turn.actionAvailable,false);
const adjacentDown=shoot(rescue,{d20:10,secondD20:16,damage:[2,3]});
assert.equal(adjacentDown.events[0].critical,true);
assert.equal(adjacentDown.state.actors[1].deathFailures,2);
const dyingRemote=rangedEncounter({...distant,hp:0,deathSaveEnabled:true});
const remoteDeath=shoot(dyingRemote,{d20:15,damage:[2]});
assert.equal(remoteDeath.events[0].mode,'normal');
assert.equal(remoteDeath.events[0].critical,false);
assert.equal(remoteDeath.state.actors[1].deathFailures,1);
console.log('PASS: ranged range bands, cover geometry, hostile adjacency, critical range, death saves, damage at zero HP and stabilization');

assert.throws(()=>gameRules.traceCells({x:0,y:0},{x:Infinity,y:0}),RangeError);
const reachActor={...archer,attacks:[{...blade,reach:10}]};
const reachTarget={...distant,position:{x:2,y:0},conditions:['paralyzed']};
const reachState=gameRules.createEncounter({actors:[reachActor,reachTarget],grid:{width:5,height:5}});
const reachHit=atk(reachState,{d20:13,secondD20:15,damage:[4]});
assert.equal(reachHit.events[0].hit,true);
assert.equal(reachHit.events[0].critical,false);
const diagonalBlocked=rangedEncounter({...distant,position:{x:1,y:1}},{blocked:[{x:0,y:1}]});
refused(shoot(diagonalBlocked,{d20:20}),'total-cover',diagonalBlocked);


const reactHero={...archer,position:{x:2,y:2},attacks:[blade],initiative:20,concentration:null};
const reactFoe={...distant,position:{x:1,y:2},attacks:[blade],initiative:10};
const reactFoe2={...reactFoe,id:'foe2',position:{x:2,y:1},initiative:5};
const reactionState=(mover=reactHero,foes=[reactFoe])=>gameRules.createEncounter({actors:[mover,...foes],grid:{width:8,height:8}});
const moveAway=s=>cmd(s,'move',{destination:{x:3,y:3}});
const react=(s,actorId,type,dice={},attackId='blade')=>gameRules.encounterCommand(s,{actorId,type,attackId},dice);
const r0= reactionState();
const opened=moveAway(r0);
assert.equal(opened.ok,true);
assert.equal(opened.events[0].type,'reaction-window-opened');
assert.equal(opened.state.pendingMovement.candidates[0].actorId,'foe');
assert.deepEqual(opened.state.actors[0].position,{x:2,y:2});
assert.equal(opened.state.turn.movementRemaining,30);
assert.equal(JSON.stringify(opened.state),JSON.stringify(JSON.parse(JSON.stringify(opened.state))));
refused(cmd(opened.state,'end-turn'),'reaction-pending',opened.state);
refused(react(opened.state,'foe','opportunity-attack',{d20:18,damage:[4]},'bogus'),'invalid-reaction-attack',opened.state);
refused(react(opened.state,'foe','opportunity-attack',{d20:18,damage:[99]}),'invalid-input',opened.state);
const reactionHit=react(opened.state,'foe','opportunity-attack',{d20:18,damage:[4]});
assert.equal(reactionHit.ok,true);
assert.equal(reactionHit.events[0].type,'opportunity-attack-resolved');
assert.equal(reactionHit.events[1].type,'moved');
assert.equal(reactionHit.events[1].actorId,'hero');
assert.equal(reactionHit.state.actors[0].hp,13);
assert.equal(reactionHit.state.actors[1].reactionAvailable,false);
assert.equal(reactionHit.state.pendingMovement,null);
assert.deepEqual(reactionHit.state.actors[0].position,{x:3,y:3});
assert.equal(reactionHit.state.turn.movementRemaining,25);
assert.equal(reactionHit.state.turn.actionAvailable,true);
const back=cmd(reactionHit.state,'move',{destination:{x:2,y:2}});
const noSecondReaction=moveAway(back.state);
assert.equal(noSecondReaction.events[0].type,'moved');
const resetReaction=cmd(noSecondReaction.state,'end-turn');
assert.equal(resetReaction.state.actors[1].reactionAvailable,true);
const passed=react(opened.state,'foe','reaction-pass');
assert.equal(passed.state.actors[1].reactionAvailable,true);
assert.equal(passed.state.actors[0].hp,20);
assert.equal(passed.state.turn.movementRemaining,25);
const multi=moveAway(reactionState(reactHero,[reactFoe,reactFoe2]));
assert.deepEqual(multi.state.pendingMovement.candidates.map(c=>c.actorId),['foe','foe2']);
refused(react(multi.state,'foe2','reaction-pass'),'reaction-pending',multi.state);
const firstPass=react(multi.state,'foe','reaction-pass');
assert.equal(firstPass.state.pendingMovement.candidates[0].actorId,'foe2');
assert.equal(firstPass.state.turn.movementRemaining,30);
const secondHit=react(firstPass.state,'foe2','opportunity-attack',{d20:18,damage:[4]});
assert.equal(secondHit.state.actors[2].reactionAvailable,false);
assert.equal(secondHit.state.actors[1].reactionAvailable,true);
assert.equal(secondHit.state.actors[0].hp,13);
const fragile=moveAway(reactionState({...reactHero,hp:1},[reactFoe,reactFoe2]));
const interrupted=react(fragile.state,'foe','opportunity-attack',{d20:18,damage:[4]});
assert.equal(interrupted.events[1].type,'movement-interrupted');
assert.equal(interrupted.state.actors[0].hp,0);
assert.equal(interrupted.state.pendingMovement,null);
assert.deepEqual(interrupted.state.actors[0].position,{x:2,y:2});
assert.equal(interrupted.state.turn.movementRemaining,30);
assert.equal(interrupted.state.actors[2].reactionAvailable,true);
const disengaged=cmd(r0,'disengage');
assert.equal(disengaged.state.turn.actionAvailable,false);
assert.equal(moveAway(disengaged.state).events[0].type,'moved');
const dodging=cmd(r0,'dodge');
assert.equal(gameRules.isDodging(dodging.state.actors[0]),true);
const dodgingOpened=moveAway(dodging.state);
const dodgeReaction=react(dodgingOpened.state,'foe','opportunity-attack',{d20:18,secondD20:3});
assert.equal(dodgeReaction.events[0].mode,'disadvantage');
assert.equal(dodgeReaction.events[0].hit,false);
const dodgeFoeTurn=cmd(dodgeReaction.state,'end-turn');
assert.equal(gameRules.isDodging(dodgeFoeTurn.state.actors[0]),true);
const dodgeExpired=react(dodgeFoeTurn.state,'foe','end-turn');
assert.equal(gameRules.isDodging(dodgeExpired.state.actors[0]),false);
assert.equal(gameRules.combatSavingThrow(dodging.state.actors[0],'dex',2,12,{d20:3,secondD20:13}).success,true);
assert.equal(gameRules.combatSavingThrow(dodging.state.actors[0],'con',2,12,{d20:3}).mode,'normal');
assert.equal(gameRules.combatSavingThrow({...dodging.state.actors[0],conditions:['restrained']},'dex',2,12,{d20:3,secondD20:13}).mode,'disadvantage');
assert.equal(gameRules.combatSavingThrow({...dodging.state.actors[0],conditions:['paralyzed']},'dex',2,12,{}).automatic,true);
const allied=reactionState(reactHero,[{...reactFoe,team:'party'}]);
assert.equal(moveAway(allied).events[0].type,'moved');
const invisibleMove=reactionState({...reactHero,conditions:['invisible']});
assert.equal(moveAway(invisibleMove).events[0].type,'moved');
const blindedEnemy=reactionState(reactHero,[{...reactFoe,conditions:['blinded']}]);
assert.equal(moveAway(blindedEnemy).events[0].type,'moved');
const longReach=reactionState(reactHero,[{...reactFoe,attacks:[{...blade,reach:10}]}]);
assert.equal(moveAway(longReach).events[0].type,'moved');
const longReachOpened=cmd(moveAway(longReach).state,'move',{destination:{x:4,y:3}});
assert.equal(longReachOpened.events[0].type,'reaction-window-opened');
console.log('PASS: ordered reaction windows, reaction economy, validated pending movement, opportunity interrupts, disengage, dodge and Dexterity saving throws');

const notEligible=reactionState(reactHero,[{...reactFoe,attacks:[{...blade,opportunityEligible:false}]}]);
assert.equal(moveAway(notEligible).events[0].type,'moved');
refused(gameRules.encounterCommand(opened.state,{actorId:'foe',type:'reaction-pass',expectedRevision:0}),'stale-revision',opened.state);

{

const bolt={id:'bolt',level:0,action:'action',kind:'attack',attackKind:'ranged',attackBonus:5,target:'enemy',range:60,damage:[{type:'fire',count:1,sides:10}]};
const burst={id:'burst',level:1,action:'action',kind:'save',ability:'dex',dc:13,onSuccess:'half',target:'enemy',range:30,damage:[{type:'fire',count:2,sides:6,upcastDice:1}]};
const mend={id:'mend',level:1,action:'bonusAction',kind:'heal',target:'ally',range:30,healing:{count:1,sides:8,bonus:3,upcastDice:1}};
const ward={id:'ward',level:1,action:'bonusAction',kind:'ac-buff',target:'ally',range:30,acBonus:2,durationRounds:2,concentration:true};
const ward2={...ward,id:'ward2',acBonus:3,concentration:true};
const brief={...ward,id:'brief',acBonus:1,durationRounds:1,concentration:false};
const instant={id:'instant',level:1,action:'action',kind:'damage',target:'enemy',range:30,damage:[{type:'force',count:1,sides:4,bonus:1}]};
const caster={...reactHero,spells:[bolt,burst,mend,ward,ward2,brief,instant,{...instant,id:'unready',componentsReady:false}],spellSlots:[2,2],pactSlots:{level:2,remaining:1},concentration:null,constitutionSaveBonus:2};
const spellFoe={...reactFoe,position:{x:5,y:2},savingThrowBonuses:{dex:2},temporaryHp:0,concentration:null};
const spellState=(mage=caster,enemy=spellFoe,grid={},others=[])=>gameRules.createEncounter({actors:[mage,enemy,...others],grid:{width:20,height:10,...grid}});
const cast=(s,id,targetId,dice={},fields={})=>cmd(s,'cast-spell',{spellId:id,targetId,...fields},dice);
const spells0=spellState();
const boltHit=cast(spells0,'bolt','foe',{d20:15,damage:[8]});
assert.equal(boltHit.ok,true);
assert.equal(boltHit.state.actors[1].hp,12);
assert.deepEqual(boltHit.state.actors[0].spellSlots,[2,2]);
assert.equal(boltHit.state.turn.actionAvailable,false);
refused(cast(spells0,'bolt','foe',{d20:15,damage:[8]},{slotLevel:1}),'cantrip-does-not-use-slot',spells0);
refused(cast(spells0,'missing','foe'),'unknown-spell',spells0);
refused(cast(spells0,'unready','foe'),'spell-components-unavailable',spells0);
refused(cast(spells0,'mend','foe',{healing:[4]}),'invalid-spell-target',spells0);
refused(cast(spells0,'burst','foe',{save:{d20:2},damage:[3,3]},{slotLevel:0}),'invalid-slot-level',spells0);
const failedSave=cast(spells0,'burst','foe',{save:{d20:6},damage:[4,5]});
assert.equal(failedSave.events[0].save.success,false);
assert.equal(failedSave.state.actors[1].hp,11);
assert.deepEqual(failedSave.state.actors[0].spellSlots,[1,2]);
const successfulSave=cast(spells0,'burst','foe',{save:{d20:11},damage:[4,5]});
assert.equal(successfulSave.events[0].save.success,true);
assert.equal(successfulSave.state.actors[1].hp,16);
const resistedSpell=spellState(caster,{...spellFoe,resistances:['fire']});
assert.equal(cast(resistedSpell,'burst','foe',{save:{d20:11},damage:[4,5]}).state.actors[1].hp,18);
const upcast=cast(spells0,'burst','foe',{save:{d20:3},damage:[4,4,4]},{slotLevel:2});
assert.deepEqual(upcast.state.actors[0].spellSlots,[2,1]);
assert.equal(upcast.state.actors[1].hp,8);
refused(cast(spells0,'burst','foe',{save:{d20:3},damage:[4,4]},{slotLevel:2}),'invalid-input',spells0);
const pact=cast(spells0,'burst','foe',{save:{d20:3},damage:[4,4,4]},{slotSource:'pact'});
assert.equal(pact.events[0].castLevel,2);
assert.equal(pact.state.actors[0].pactSlots.remaining,0);
assert.deepEqual(pact.state.actors[0].spellSlots,[2,2]);
const wounded=spellState({...caster,hp:8});
const healed=cast(wounded,'mend','hero',{healing:[4]});
assert.equal(healed.state.actors[0].hp,15);
assert.deepEqual(healed.state.actors[0].spellSlots,[1,2]);
assert.equal(healed.state.turn.bonusActionAvailable,false);
assert.equal(healed.state.turn.actionAvailable,true);
refused(cast(healed.state,'burst','foe',{save:{d20:3},damage:[4,4]}),'spell-slot-already-spent-this-turn',healed.state);
assert.equal(cast(healed.state,'bolt','foe',{d20:15,damage:[8]}).ok,true);
const healAlly={...reactFoe2,id:'ally',team:'party',hp:0,deathSaveEnabled:true,position:{x:2,y:1},concentration:null};
const rescueSpell=spellState(caster,spellFoe,{},[healAlly]);
const revival=cast(rescueSpell,'mend','ally',{healing:[4]});
assert.equal(revival.state.actors[2].hp,7);
assert.deepEqual(revival.state.actors[2].conditions,['prone']);
const blockedMagic=spellState(caster,spellFoe,{blocked:[{x:3,y:2}]});
refused(cast(blockedMagic,'burst','foe',{save:{d20:3},damage:[4,4]}),'total-cover',blockedMagic);
const coverMagic=spellState(caster,spellFoe,{cover:[{x:3,y:2,kind:'half'}]});
assert.equal(cast(coverMagic,'burst','foe',{save:{d20:9},damage:[4,4]}).events[0].save.success,true);
const immuneSaving=spellState(caster,{...spellFoe,conditions:['paralyzed']});
assert.equal(cast(immuneSaving,'burst','foe',{damage:[4,4]}).events[0].save.automatic,true);
assert.equal(cast(spells0,'instant','foe',{damage:[4]}).state.actors[1].hp,15);
const shielded=cast(spells0,'ward','hero');
assert.equal(shielded.state.actors[0].concentration.spellId,'ward');
assert.equal(gameRules.effectiveAC(shielded.state,shielded.state.actors[0]),17);
assert.equal(shielded.state.activeEffects.length,1);
const voluntarilyEnded=cmd(shielded.state,'end-concentration');
assert.equal(voluntarilyEnded.state.activeEffects.length,0);
assert.equal(voluntarilyEnded.state.actors[0].concentration,null);
assert.equal(voluntarilyEnded.state.turn.bonusActionAvailable,false);
assert.equal(voluntarilyEnded.events[1].type,'spell-effect-ended');
const adjacentCaster=spellState(caster,{...spellFoe,position:{x:1,y:2}});
const activeWard=cast(adjacentCaster,'ward','hero');
const enemyTurn=cmd(activeWard.state,'end-turn');
const deflected=react(enemyTurn.state,'foe','attack',{d20:11},'blade');
assert.equal(deflected.ok,false); // react helper does not include target ID
const enemyAtk=(s,dice)=>gameRules.encounterCommand(s,{actorId:'foe',type:'attack',attackId:'blade',targetId:'hero'},dice);
assert.equal(enemyAtk(enemyTurn.state,{d20:11}).events[0].hit,false);
const brokenWard=enemyAtk(enemyTurn.state,{d20:15,damage:[4],concentrationD20:2});
assert.equal(brokenWard.ok,true);
assert.equal(brokenWard.state.activeEffects.length,0);
assert.equal(brokenWard.state.actors[0].concentration,null);
assert.equal(brokenWard.events[1].reason,'concentration-ended');
const keptWard=enemyAtk(enemyTurn.state,{d20:15,damage:[4],concentrationD20:12});
assert.equal(keptWard.state.activeEffects.length,1);
const returnMage=react(enemyTurn.state,'foe','end-turn');
const replaced=cast(returnMage.state,'ward2','hero');
assert.equal(replaced.state.activeEffects.length,1);
assert.equal(replaced.state.actors[0].concentration.spellId,'ward2');
assert.equal(gameRules.effectiveAC(replaced.state,replaced.state.actors[0]),18);
const shortWard=cast(spells0,'brief','hero');
const eTurn=cmd(shortWard.state,'end-turn');
const expired=react(eTurn.state,'foe','end-turn');
assert.equal(expired.state.activeEffects.length,0);
assert.equal(expired.events[1].reason,'duration-ended');
const durationTurn=react(cmd(returnMage.state,'end-turn').state,'foe','end-turn');
assert.equal(durationTurn.state.activeEffects.length,0);
assert.equal(durationTurn.state.actors[0].concentration,null);
assert.equal(JSON.stringify(spells0),JSON.stringify(spellState()));
console.log('PASS: spell attacks, save-based and automatic damage, upcasting, normal and pact slots, healing, cover, turn limits and linked concentration effects');

const upHeal=cast(wounded,'mend','hero',{healing:[4,6]},{slotLevel:2});
assert.equal(upHeal.state.actors[0].hp,20);
assert.deepEqual(upHeal.state.actors[0].spellSlots,[2,1]);
const depleted=spellState({...caster,spellSlots:[0,0],pactSlots:{level:2,remaining:0}});
refused(cast(depleted,'mend','hero',{healing:[4]}),'insufficient-spell-slots',depleted);
refused(cast(depleted,'burst','foe',{save:{d20:3},damage:[4,4,4]},{slotSource:'pact'}),'insufficient-spell-slots',depleted);
const sightSpell={...instant,id:'sight',requiresSight:true};
const sightState=spellState({...caster,spells:[sightSpell]},{...spellFoe,conditions:['invisible']});
refused(cast(sightState,'sight','foe',{damage:[4]}),'target-not-visible',sightState);
assert.throws(()=>spellState({...caster,spells:[bolt,bolt]}),RangeError);
assert.throws(()=>spellState({...caster,spells:[{...burst,concentration:true}]}),RangeError);
assert.throws(()=>spellState({...caster,spells:[{...burst,action:'reaction'}]}),RangeError);
const stacking={...shielded.state,activeEffects:[...shielded.state.activeEffects,{...shielded.state.activeEffects[0],casterId:'another',acBonus:1}]};
assert.equal(gameRules.effectiveAC(stacking,stacking.actors[0]),17);

}

{
const mage={...reactHero,spells:[],spellSlots:[5,5],concentration:null,team:'party',position:{x:1,y:1}};
const enemy={...reactFoe,position:{x:4,y:2},initiative:10,team:'foes',hp:20,maxHp:20,temporaryHp:0,concentration:null,savingThrowBonuses:{dex:0,wis:0}};
const enemy2={...enemy,id:'foe2',position:{x:5,y:2},initiative:5};
const ally={...enemy,id:'ally',team:'party',position:{x:4,y:1},initiative:4};
const aoe={id:'area',level:1,action:'action',kind:'save',ability:'dex',dc:13,onSuccess:'half',target:'any',range:60,area:{shape:'sphere',origin:'point',size:10},damage:[{type:'fire',count:2,sides:6}]};
const pair={...aoe,id:'pair',target:'enemy',area:null,maxTargets:2};
const bind={id:'bind',level:1,action:'action',kind:'condition',target:'enemy',range:60,condition:'restrained',ability:'wis',dc:13,repeatSave:true,concentration:true,durationRounds:3};
const poison={...bind,id:'poison',condition:'poisoned',ability:null,repeatSave:false,concentration:false,durationRounds:1};
const tick={id:'tick',level:1,action:'action',kind:'ongoing-damage',target:'enemy',range:60,concentration:true,durationRounds:2,damage:[{type:'acid',count:1,sides:6}]};
const fixtures=(spells=[aoe,pair,bind,poison,tick],foes=[enemy,enemy2,ally],grid={})=>gameRules.createEncounter({actors:[{...mage,spells},...foes],grid:{width:15,height:10,...grid}});
const castArea=(s,fields={},dice={})=>cmd(s,'cast-spell',{spellId:'area',origin:{x:4,y:2},...fields},dice);
const areaState=fixtures(),areaDice={damage:[4,4],targets:{foe:{save:{d20:5}},foe2:{save:{d20:15}},ally:{save:{d20:6}}}};
const hit=castArea(areaState,{},areaDice);
assert.equal(hit.ok,true);
assert.deepEqual(hit.events[0].targetIds,['foe','foe2','ally']);
assert.deepEqual(hit.state.actors.map(a=>a.hp),[20,12,16,12]);
assert.equal(hit.state.actors[0].spellSlots[0],4);
refused(castArea(areaState,{targetIds:['foe']},areaDice),'area-targets-are-automatic',areaState);
refused(castArea(areaState,{origin:{x:99,y:2}},areaDice),'invalid-area-origin',areaState);
refused(castArea(areaState,{}, {damage:[4,4],targets:{foe:{save:{d20:5}}}}),'invalid-input',areaState);
const clipped=fixtures([aoe],[enemy,{...enemy2,position:{x:6,y:2}},ally],{blocked:[{x:5,y:2}]});
const clippedHit=castArea(clipped,{},areaDice);
assert.equal(clippedHit.ok,true);assert.deepEqual(clippedHit.events[0].targetIds,['foe','ally']);
const blockedOrigin=fixtures([aoe],[enemy2],{blocked:[{x:4,y:2}]});
refused(castArea(blockedOrigin,{},areaDice),'blocked-area-origin',blockedOrigin);
const center={x:3,y:3};
const geometry=(shape,size,point,direction,width)=>gameRules.areaContains({shape,size,width,includeOrigin:false},center,point,direction);
assert.equal(geometry('sphere',10,{x:5,y:3}),true);
assert.equal(geometry('sphere',10,{x:5,y:5}),false);
assert.equal(geometry('cylinder',10,{x:3,y:5}),true);
assert.equal(geometry('emanation',10,{x:2,y:3}),true);
assert.equal(geometry('cone',15,{x:6,y:4},{x:1,y:0}),true);
assert.equal(geometry('cone',15,{x:4,y:4},{x:1,y:0}),false);
assert.equal(geometry('line',15,{x:6,y:3},{x:1,y:0},5),true);
assert.equal(geometry('line',15,{x:6,y:4},{x:1,y:0},5),false);
assert.equal(geometry('cube',10,{x:5,y:3},{x:1,y:0}),true);
assert.equal(geometry('cube',10,{x:6,y:3},{x:1,y:0}),false);
const paired=cmd(areaState,'cast-spell',{spellId:'pair',targetIds:['foe','foe2']},areaDice);
assert.equal(paired.ok,true);assert.deepEqual(paired.state.actors.map(a=>a.hp),[20,12,16,20]);
refused(cmd(areaState,'cast-spell',{spellId:'pair',targetIds:['foe','foe']},areaDice),'invalid-spell-targets',areaState);
refused(cmd(areaState,'cast-spell',{spellId:'pair',targetIds:['foe','foe2','ally']},areaDice),'invalid-spell-targets',areaState);
const castOne=(s,id,dice={})=>cmd(s,'cast-spell',{spellId:id,targetId:'foe'},dice);
const bound=castOne(areaState,'bind',{save:{d20:5}});
assert.equal(bound.ok,true);assert.equal(bound.events[0].applied,true);
assert.equal(bound.state.actors[1].conditions.includes('restrained'),true);
assert.equal(bound.state.actors[0].concentration.spellId,'bind');
const saved=castOne(areaState,'bind',{save:{d20:17}});
assert.equal(saved.state.activeEffects.length,0);assert.equal(saved.state.actors[0].concentration,null);
const immune=fixtures([bind],[{...enemy,conditionImmunities:['restrained']}]);
assert.equal(castOne(immune,'bind').events[0].immune,true);
const released=cmd(bound.state,'end-concentration');
assert.equal(released.state.actors[1].conditions.includes('restrained'),false);
const preexisting=fixtures([bind],[{...enemy,conditions:['restrained']}]);
const prestuck=castOne(preexisting,'bind',{save:{d20:3}});
assert.equal(cmd(prestuck.state,'end-concentration').state.actors[1].conditions.includes('restrained'),true);
const boundTurn=cmd(bound.state,'end-turn');
assert.equal(boundTurn.state.turn.movementRemaining,0);
refused(react(boundTurn.state,'foe','end-turn'),'end-effects-required',boundTurn.state);
const escaped=gameRules.encounterCommand(boundTurn.state,{actorId:'foe',type:'resolve-end-effects'},{effects:{'hero:bind':{d20:15}}});
assert.equal(escaped.ok,true);
assert.equal(escaped.state.actors[1].conditions.includes('restrained'),false);
assert.equal(escaped.state.actors[0].concentration,null);
assert.equal(escaped.state.order[escaped.state.index],'foe2');
const failedRepeat=gameRules.encounterCommand(boundTurn.state,{actorId:'foe',type:'resolve-end-effects'},{effects:{'hero:bind':{d20:5}}});
assert.equal(failedRepeat.state.actors[1].conditions.includes('restrained'),true);
const poisoned=castOne(fixtures([poison],[enemy]),'poison');
const poisonedTurn=cmd(poisoned.state,'end-turn');
const poisonExpired=react(poisonedTurn.state,'foe','end-turn');
assert.equal(poisonExpired.state.actors[1].conditions.includes('poisoned'),false);
assert.equal(poisonExpired.state.activeEffects.length,0);
const ongoing=castOne(fixtures([tick],[enemy]),'tick');
assert.equal(ongoing.state.actors[1].hp,20);
const ongoingTurn=cmd(ongoing.state,'end-turn');
refused(react(ongoingTurn.state,'foe','end-turn'),'start-effects-required',ongoingTurn.state);
const ticked=gameRules.encounterCommand(ongoingTurn.state,{actorId:'foe',type:'resolve-start-effects'},{effects:{'hero:tick':{damage:[4]}}});
assert.equal(ticked.state.actors[1].hp,16);
refused(react(ticked.state,'foe','resolve-start-effects'),'no-start-effects',ticked.state);
const nextCaster=react(ticked.state,'foe','end-turn');
const canceled=cmd(nextCaster.state,'end-concentration');
assert.equal(canceled.state.activeEffects.length,0);
assert.equal(react(cmd(canceled.state,'end-turn').state,'foe','end-turn').ok,true);
const selfTick={...tick,target:'self',range:0};
const selfState=fixtures([selfTick],[enemy]);
const selfCast=cmd(selfState,'cast-spell',{spellId:'tick',targetId:'hero'});
assert.equal(selfCast.ok,true);
assert.equal(cmd(selfCast.state,'end-turn').ok,true);
const selfNext=react(cmd(selfCast.state,'end-turn').state,'foe','end-turn');
refused(cmd(selfNext.state,'end-turn'),'start-effects-required',selfNext.state);
assert.equal(JSON.stringify(areaState),JSON.stringify(fixtures()));
console.log('PASS: grid area shapes, automatic target selection, shared damage, multi-target limits, condition sources, repeat saves and ongoing spell ticks');
}

{
const fear={id:'fear',level:1,action:'action',kind:'condition',target:'enemy',range:60,condition:'frightened',ability:'wis',dc:14,repeatSave:true,concentration:true,durationRounds:10};
const charm={...fear,id:'charm',condition:'charmed'};
const harm={id:'harm',level:0,action:'action',kind:'save',target:'any',range:60,ability:'wis',dc:14,onSuccess:'none',damage:[{type:'psychic',count:1,sides:6}]};
const heal={id:'heal',level:0,action:'action',kind:'heal',target:'any',range:60,healing:{count:1,sides:4,bonus:0}};
const source={...reactHero,position:{x:2,y:2},team:'party',initiative:20,hp:20,maxHp:30,spells:[fear,charm],spellSlots:[2],concentration:null};
const subject={...reactFoe,position:{x:3,y:2},team:'foes',initiative:10,hp:30,maxHp:30,attacks:[blade],spells:[harm,heal],concentration:null,freeHands:1};
const other={...source,id:'other',position:{x:3,y:3},initiative:5,spells:[]};
const make=(a=source,b=subject,others=[other],grid={})=>gameRules.createEncounter({actors:[a,b,...others],grid:{width:10,height:10,...grid}});
const cast=(s,spellId)=>cmd(s,'cast-spell',{spellId,targetId:'foe'},{save:{d20:1}});
const foeTurn=(s,id)=>cmd(cast(s,id).state,'end-turn').state;
const foeCmd=(s,type,fields={},dice={})=>gameRules.encounterCommand(s,{actorId:'foe',type,...fields},dice);
const attack=(s,targetId,dice)=>foeCmd(s,'attack',{attackId:'blade',targetId},dice);
const feared=foeTurn(make(),'fear');assert.ok(feared.actors[1].conditions.includes('frightened'));
const fearfulHit=attack(feared,'other',{d20:18,secondD20:1});assert.equal(fearfulHit.ok,true);assert.equal(fearfulHit.events[0].mode,'disadvantage');
const distant=foeTurn(make(source,{...subject,position:{x:4,y:2}},[]),'fear');
refused(foeCmd(distant,'move',{destination:{x:3,y:2}}),'cannot-approach-fear-source',distant);
assert.equal(foeCmd(distant,'move',{destination:{x:5,y:2}}).ok,true);
const invisible=foeTurn(make({...source,conditions:['invisible']}),'fear');
const unseen=attack(invisible,'other',{d20:18,damage:[4]});assert.equal(unseen.ok,true);assert.equal(unseen.events[0].mode,'normal');
const unseenDistant=foeTurn(make({...source,conditions:['invisible']},{...subject,position:{x:4,y:2}},[]),'fear');
refused(foeCmd(unseenDistant,'move',{destination:{x:3,y:2}}),'cannot-approach-fear-source',unseenDistant);
const blinded=foeTurn(make(source,{...subject,conditions:['blinded']}),'fear');
assert.equal(attack(blinded,'other',{d20:18,secondD20:1}).events[0].mode,'disadvantage');
const charmed=foeTurn(make(),'charm');
refused(attack(charmed,'hero',{d20:18,damage:[4]}),'cannot-harm-charmer',charmed);
refused(foeCmd(charmed,'grapple',{targetId:'hero'},{targetAbility:'str',d20:1}),'cannot-harm-charmer',charmed);
refused(foeCmd(charmed,'cast-spell',{spellId:'harm',targetId:'hero'},{save:{d20:1},damage:[4]}),'cannot-harm-charmer',charmed);
assert.equal(attack(charmed,'other',{d20:18,damage:[4]}).ok,true);
const friendly=foeCmd(charmed,'cast-spell',{spellId:'heal',targetId:'hero'},{healing:[4]});assert.equal(friendly.ok,true);assert.equal(friendly.state.actors[0].hp,24);
const ended=foeCmd(charmed,'resolve-end-effects',{}, {effects:{'hero:charm':{d20:20}}});assert.equal(ended.ok,true);assert.equal(ended.state.actors[1].conditions.includes('charmed'),false);
const immune=cast(make(source,{...subject,conditionImmunities:['frightened']}),'fear');assert.equal(immune.events[0].immune,true);assert.equal(immune.state.activeEffects.length,0);
const otherSource={...other,initiative:15,spells:[fear],spellSlots:[1]};
const dualCast=cmd(cast(make(source,subject,[otherSource]),'fear').state,'end-turn');
const dual=gameRules.encounterCommand(dualCast.state,{actorId:'other',type:'cast-spell',spellId:'fear',targetId:'foe'},{save:{d20:1}});
const dualTurn=gameRules.encounterCommand(dual.state,{actorId:'other',type:'end-turn'});
const oneSaved=foeCmd(dualTurn.state,'resolve-end-effects',{}, {effects:{'hero:fear':{d20:20},'other:fear':{d20:1}}});
assert.equal(oneSaved.ok,true);assert.equal(oneSaved.state.actors[1].conditions.includes('frightened'),true);assert.equal(oneSaved.state.activeEffects.length,1);
assert.equal(oneSaved.state.activeEffects[0].casterId,'other');
console.log('PASS: source-linked fear movement, visibility-dependent attack rolls, charm protection, beneficial spells, immunities and overlapping sources');
}

{
const a={...reactHero,position:{x:2,y:2},team:'party',initiative:20,stealthBonus:6,perceptionBonus:2,attacks:[blade],classAbilities:[{id:'cunning',kind:'cunning-action'}],spells:[{id:'silent',level:0,action:'action',kind:'heal',target:'self',range:0,verbal:false,healing:{count:1,sides:4}},{id:'spoken',level:0,action:'action',kind:'heal',target:'self',range:0,verbal:true,healing:{count:1,sides:4}}],concentration:null};
const b={...reactFoe,position:{x:3,y:2},team:'foes',initiative:10,perceptionBonus:2,passivePerception:12,attacks:[blade],concentration:null};
const make=(hero=a,foe=b,grid={obscured:[{x:2,y:2}]})=>gameRules.createEncounter({actors:[hero,foe],grid:{width:10,height:10,...grid}});
const initial=make(), hide=(s,d20=12,secondD20)=>cmd(s,'hide',{}, {d20,secondD20});
const plain=make(a,b,{});refused(hide(plain),'not-concealed',plain);
const low=hide(initial,8);assert.equal(low.ok,true);assert.equal(low.events[0].success,false);assert.equal(low.state.turn.actionAvailable,false);assert.equal(low.state.activeEffects.length,0);
const success=hide(initial);assert.equal(success.ok,true);assert.ok(success.state.actors[0].conditions.includes('invisible'));assert.equal(success.state.activeEffects[0].dc,18);
assert.equal(success.state.turn.actionAvailable,false);assert.equal(success.state.actors[0].passivePerception,12);assert.equal(initial.activeEffects.length,0);
const armor=hide(make({...a,stealthDisadvantage:true}),18,8);assert.equal(armor.events[0].mode,'disadvantage');assert.equal(armor.events[0].success,false);
const passive=hide(make(a,{...b,passivePerception:18}));assert.equal(passive.ok,true);assert.equal(passive.state.actors[0].conditions.includes('invisible'),false);assert.ok(passive.events.some(e=>e.reason==='passive-perception'));
const bonus=cmd(initial,'use-class-ability',{abilityId:'cunning',action:'hide'},{d20:12});assert.equal(bonus.ok,true);assert.equal(bonus.state.turn.actionAvailable,true);assert.equal(bonus.state.turn.bonusActionAvailable,false);
const attacked=cmd(bonus.state,'attack',{targetId:'foe',attackId:'blade'},{d20:1,secondD20:1});assert.equal(attacked.ok,true);assert.equal(attacked.events[0].mode,'advantage');assert.equal(attacked.state.actors[0].conditions.includes('invisible'),false);
const quiet=cmd(bonus.state,'cast-spell',{spellId:'silent',targetId:'hero'},{healing:[1]});assert.equal(quiet.ok,true);assert.ok(quiet.state.actors[0].conditions.includes('invisible'));
const loud=cmd(bonus.state,'cast-spell',{spellId:'spoken',targetId:'hero'},{healing:[1]});assert.equal(loud.ok,true);assert.equal(loud.state.actors[0].conditions.includes('invisible'),false);
const exposed=cmd(success.state,'move',{destination:{x:1,y:2}});assert.equal(exposed.ok,true);assert.equal(exposed.state.actors[0].conditions.includes('invisible'),false);assert.ok(exposed.events.some(e=>e.reason==='exposed'));
const foeTurn=cmd(success.state,'end-turn').state;
const view=gameRules.perceptionView(foeTurn,'foe');assert.equal(view.actors.some(a=>a.actorId==='hero'),false);assert.equal(JSON.stringify(view).includes('dc'),false);
const ownView=gameRules.perceptionView(foeTurn,'hero');assert.equal(ownView.actors.find(a=>a.actorId==='hero').hidden,true);
assert.throws(()=>gameRules.perceptionView(foeTurn,'unknown'),/unknown viewer/);
const foeCmd=(s,type,fields={},dice={})=>gameRules.encounterCommand(s,{actorId:'foe',type,...fields},dice);
refused(foeCmd(foeTurn,'attack',{targetId:'hero',attackId:'blade'},{d20:18}), 'target-hidden',foeTurn);
const missSearch=foeCmd(foeTurn,'search',{}, {d20:15});assert.equal(missSearch.ok,true);assert.equal(missSearch.events[0].foundIds.length,0);assert.ok(missSearch.state.actors[0].conditions.includes('invisible'));
const found=foeCmd(JSON.parse(JSON.stringify(foeTurn)),'search',{}, {d20:16});assert.equal(found.ok,true);assert.equal(found.events[0].foundIds[0],'hero');assert.equal(found.state.actors[0].conditions.includes('invisible'),false);assert.equal(found.state.turn.actionAvailable,false);assert.equal(gameRules.perceptionView(found.state,'foe').actors.some(a=>a.actorId==='hero'),true);
const deaf=cmd(hide(make(a,{...b,conditions:['deafened']})).state,'end-turn').state;assert.equal(foeCmd(deaf,'search',{}, {d20:20}).events[0].foundIds.length,0);
const noHearing=cmd(hide(make(a,b,{obscured:[{x:2,y:2}],hearingRange:0})).state,'end-turn').state;assert.equal(foeCmd(noHearing,'search',{}, {d20:20}).events[0].foundIds.length,0);
const wall=make(a,{...b,position:{x:4,y:2}},{blocked:[{x:3,y:2}]});assert.equal(hide(wall).ok,true);
const partial=make(a,{...b,position:{x:4,y:2}},{cover:[{x:3,y:2,kind:'three-quarters'}]});refused(hide(partial),'not-concealed',partial);
const magical=cmd(hide(make({...a,conditions:['invisible']})).state,'end-turn').state;
const discoveredMagic=foeCmd(magical,'search',{}, {d20:20});assert.equal(discoveredMagic.ok,true);assert.equal(discoveredMagic.state.activeEffects.some(e=>e.hide),false);assert.ok(discoveredMagic.state.actors[0].conditions.includes('invisible'));
const noise=cmd(success.state,'make-noise');assert.equal(noise.ok,true);assert.equal(noise.state.actors[0].conditions.includes('invisible'),false);
console.log('PASS: Hide and Cunning Action, retained Stealth DC, passive and active Perception, concealed targeting, noise, verbal spells and independent invisibility');
}




{
const zMage={...reactHero,team:'party',position:{x:1,y:1},initiative:20,concentration:null,spellSlots:[5,5]};
const zFoe={...reactFoe,team:'foes',position:{x:4,y:1},initiative:10,hp:20,maxHp:20,temporaryHp:0,concentration:null,savingThrowBonuses:{dex:0}};
const zone={id:'zone',level:1,action:'action',kind:'zone',target:'enemy',range:60,area:{shape:'sphere',origin:'point',size:5},triggers:['start','enter','end'],durationRounds:3,concentration:true,damage:[{type:'fire',count:1,sides:6}]};
const gust={id:'gust',level:0,action:'action',kind:'forced-move',target:'enemy',range:60,direction:'push',distance:15};
const pull={...gust,id:'pull',direction:'pull',distance:10};
const haste={id:'swift',level:1,action:'bonusAction',kind:'modifier',target:'self',range:0,modifiers:{speedDelta:10,attackBonus:2,saveBonus:2},durationRounds:2,concentration:true};
const slow={...haste,id:'slow',target:'enemy',range:60,modifiers:{speedDelta:-10,attackBonus:-2,saveBonus:-2},concentration:false};
const zState=(mage=zMage,foe=zFoe,grid={})=>gameRules.createEncounter({actors:[{...mage,spells:[zone,gust,pull,haste,slow]},foe],grid:{width:15,height:10,...grid}});
const zCast=(s,origin={x:4,y:1})=>cmd(s,'cast-spell',{spellId:'zone',origin});
const trigger=(s,actorId='foe',dice={damage:[4]})=>gameRules.encounterCommand(s,{actorId,type:'resolve-zone-effect'},dice);
const z0=zState();
const created=zCast(z0);
assert.equal(created.ok,true);assert.equal(created.events[0].type,'zone-created');assert.equal(created.state.activeEffects.length,1);
assert.equal(created.state.actors[1].hp,20);
const zTurn=cmd(created.state,'end-turn');
assert.equal(zTurn.state.pendingZoneTriggers[0].trigger,'start');
refused(react(zTurn.state,'foe','end-turn'),'zone-trigger-pending',zTurn.state);
const ticked=trigger(zTurn.state);
assert.equal(ticked.state.actors[1].hp,16);
refused(trigger(ticked.state),'no-zone-trigger',ticked.state);
const backAgain=react(ticked.state,'foe','end-turn');
assert.equal(backAgain.state.index,0);assert.equal(backAgain.state.actors[1].hp,16);
const cancel=cmd(backAgain.state,'end-concentration');
assert.equal(cancel.state.activeEffects.length,0);
assert.equal(cmd(cancel.state,'end-turn').state.pendingZoneTriggers?.length??0,0);
const outside=zCast(zState(),{x:6,y:1});
const outsideTurn=cmd(outside.state,'end-turn');
const entry=gameRules.encounterCommand(outsideTurn.state,{actorId:'foe',type:'move',destination:{x:5,y:1}});
assert.equal(entry.state.pendingZoneTriggers[0].trigger,'enter');
const entryDone=trigger(entry.state);
assert.equal(entryDone.state.actors[1].hp,16);
const exit=gameRules.encounterCommand(entryDone.state,{actorId:'foe',type:'move',destination:{x:4,y:1}});
const reenter=gameRules.encounterCommand(exit.state,{actorId:'foe',type:'move',destination:{x:5,y:1}});
assert.equal(reenter.state.pendingZoneTriggers.length,0);
const endOnly={...outsideTurn.state,activeEffects:outsideTurn.state.activeEffects.map(e=>({...e,triggers:['end']}))};
const entered=gameRules.encounterCommand(endOnly,{actorId:'foe',type:'move',destination:{x:5,y:1}});
const ending=react(entered.state,'foe','end-turn');
assert.equal(ending.state.pendingZoneTriggers[0].trigger,'end');
const endDone=trigger(ending.state);
refused(gameRules.encounterCommand(endDone.state,{actorId:'foe',type:'move',destination:{x:6,y:1}}),'turn-ending',endDone.state);
assert.equal(react(endDone.state,'foe','end-turn').state.index,0);
const pushed=cmd(z0,'cast-spell',{spellId:'gust',targetId:'foe'});
assert.equal(pushed.ok,true);assert.deepEqual(pushed.state.actors[1].position,{x:7,y:1});
assert.equal(pushed.events[1].type,'forced-moved');
assert.equal(pushed.state.turn.movementRemaining,30);
assert.equal(pushed.state.actors[1].reactionAvailable,true);
const wall=zState(zMage,zFoe,{blocked:[{x:6,y:1}]});
assert.deepEqual(cmd(wall,'cast-spell',{spellId:'gust',targetId:'foe'}).state.actors[1].position,{x:5,y:1});
assert.deepEqual(cmd(z0,'cast-spell',{spellId:'pull',targetId:'foe'}).state.actors[1].position,{x:2,y:1});
const across=zCast(z0,{x:6,y:1});
const acrossFoe=cmd(across.state,'end-turn');
const acrossHero=react(acrossFoe.state,'foe','end-turn');
const crossed=cmd(acrossHero.state,'cast-spell',{spellId:'gust',targetId:'foe'});
assert.equal(crossed.state.pendingZoneTriggers[0].trigger,'enter');
assert.equal(crossed.state.pendingZoneTriggers[0].targetId,'foe');
assert.deepEqual(crossed.state.actors[1].position,{x:7,y:1});
assert.equal(trigger(crossed.state).state.actors[1].hp,16);
const swift=cmd(z0,'cast-spell',{spellId:'swift',targetId:'hero'});
assert.equal(swift.state.turn.movementRemaining,40);
assert.equal(gameRules.effectiveSpeed(swift.state,swift.state.actors[0]),40);
const dashSwift=cmd(swift.state,'dash');
assert.equal(dashSwift.state.turn.movementRemaining,80);
const speedRestored=cmd(dashSwift.state,'end-concentration');
assert.equal(speedRestored.state.turn.movementRemaining,60);
const slowed=cmd(z0,'cast-spell',{spellId:'slow',targetId:'foe'});
const slowedTurn=cmd(slowed.state,'end-turn');
assert.equal(slowedTurn.state.turn.movementRemaining,zFoe.speed-10);
assert.equal(gameRules.effectModifier(slowedTurn.state,slowedTurn.state.actors[1],'attackBonus'),-2);
assert.equal(gameRules.combatSavingThrow(swift.state.actors[0],'dex',0,12,{d20:10},{state:swift.state}).success,true);
const longPush={...acrossHero.state,actors:acrossHero.state.actors.map(a=>a.id==='hero'?{...a,spells:a.spells.map(p=>p.id==='gust'?{...p,distance:25}:p)}:a)};
const crossedOutside=cmd(longPush,'cast-spell',{spellId:'gust',targetId:'foe'});
assert.deepEqual(crossedOutside.state.actors[1].position,{x:9,y:1});
assert.equal(crossedOutside.state.pendingZoneTriggers[0].trigger,'enter');
assert.equal(trigger(crossedOutside.state).state.actors[1].hp,16);
const guarded={...zFoe,position:{x:2,y:1}};
const nearZone=zCast(zState(zMage,guarded),{x:2,y:1});
const nearTurn=cmd(nearZone.state,'end-turn');
const nearHit=trigger(nearTurn.state);
const broken=gameRules.encounterCommand(nearHit.state,{actorId:'foe',type:'attack',attackId:'blade',targetId:'hero'},{d20:18,damage:[4],concentrationD20:1});
assert.equal(broken.state.activeEffects.length,0);
assert.equal(broken.state.actors[0].concentration,null);
assert.equal(JSON.stringify(z0),JSON.stringify(zState()));
console.log('PASS: persistent zones, start/enter/end trigger gates, forced movement, once-per-turn checks and temporary movement/attack/save modifiers');
}


{
const masteryWeapon=(mastery,id='blade',more={})=>({...blade,id,mastery,abilityModifier:3,...more});
const fighter={...reactHero,team:'party',position:{x:2,y:2},initiative:20,attacksPerAction:2,proficiencyBonus:3,concentration:null,classResources:{wind:{max:2,remaining:2,shortRest:1,longRest:'all'},surge:{max:1,remaining:1,shortRest:'all',longRest:'all'}},classAbilities:[{id:'wind',kind:'second-wind',resourceId:'wind',fighterLevel:5},{id:'surge',kind:'action-surge',resourceId:'surge'}]};
const victim={...reactFoe,team:'foes',position:{x:3,y:2},initiative:10,hp:30,maxHp:30,temporaryHp:0,concentration:null};
const mState=(weapons,mage=fighter,foe=victim,others=[],grid={})=>gameRules.createEncounter({actors:[{...mage,attacks:weapons},foe,...others],grid:{width:15,height:10,...grid}});
const mAtk=(s,dice={},fields={})=>cmd(s,'attack',{targetId:'foe',attackId:'blade',...fields},dice);
const graze=mState([masteryWeapon('graze')]);
const missed=mAtk(graze,{d20:1});
assert.equal(missed.events[0].hit,false);
assert.equal(missed.state.actors[1].hp,27);
assert.equal(missed.events[0].mastery[0].kind,'graze');
assert.equal(mAtk(graze,{d20:1},{useMastery:false}).state.actors[1].hp,30);
const push=mState([masteryWeapon('push')]);
const pushed=mAtk(push,{d20:18,damage:[4]});
assert.deepEqual(pushed.state.actors[1].position,{x:5,y:2});
assert.equal(pushed.events[1].type,'forced-moved');
assert.equal(mAtk(push,{d20:18,damage:[4]},{pushFeet:5}).state.actors[1].position.x,4);
refused(mAtk(push,{d20:18,damage:[4]},{pushFeet:15}),'invalid-push-distance',push);
const huge=mState([masteryWeapon('push')],fighter,{...victim,size:'huge'});
assert.equal(mAtk(huge,{d20:18,damage:[4]}).state.actors[1].position.x,3);
const topple=mState([masteryWeapon('topple')]);
const tripped=mAtk(topple,{d20:18,damage:[4],masterySave:{d20:5}});
assert.equal(tripped.state.actors[1].conditions.includes('prone'),true);
assert.equal(tripped.events[0].mastery[0].save.success,false);
const resisted=mAtk(topple,{d20:18,damage:[4],masterySave:{d20:20}});
assert.equal(resisted.state.actors[1].conditions.includes('prone'),false);
const vex=mState([masteryWeapon('vex')]);
const vexed=mAtk(vex,{d20:18,damage:[4]});
const vexAgain=mAtk(vexed.state,{d20:2,secondD20:18,damage:[4]});
assert.equal(vexAgain.events[0].mode,'advantage');
assert.equal(vexAgain.state.activeEffects.filter(e=>e.kind==='mastery-vex').length,1);
const vexMiss=mAtk(vexed.state,{d20:1,secondD20:2});
assert.equal(vexMiss.state.activeEffects.length,0);
const sap=mState([masteryWeapon('sap')]);
const sapped=mAtk(sap,{d20:18,damage:[4]});
const sapTurn=cmd(sapped.state,'end-turn');
const foeAtk=(s,dice)=>gameRules.encounterCommand(s,{actorId:'foe',type:'attack',targetId:'hero',attackId:'blade'},dice);
const sapHit=foeAtk(sapTurn.state,{d20:18,secondD20:1});
assert.equal(sapHit.events[0].mode,'disadvantage');
assert.equal(sapHit.state.activeEffects.length,0);
const sapExpires=react(sapTurn.state,'foe','end-turn');
assert.equal(sapExpires.state.activeEffects.length,0);
const slowing=mState([masteryWeapon('slow')]);
const slowHit=mAtk(slowing,{d20:18,damage:[4]});
const slowAgain=mAtk(slowHit.state,{d20:18,damage:[4]});
assert.equal(gameRules.effectiveSpeed(slowAgain.state,slowAgain.state.actors[1]),victim.speed-10);
const slowTurn=cmd(slowAgain.state,'end-turn');
assert.equal(slowTurn.state.turn.movementRemaining,victim.speed-10);
const slowEnds=react(slowTurn.state,'foe','end-turn');
assert.equal(gameRules.effectiveSpeed(slowEnds.state,slowEnds.state.actors[1]),victim.speed);
const secondVictim={...victim,id:'foe2',position:{x:3,y:3},initiative:5};
const cleave=mState([masteryWeapon('cleave')],fighter,victim,[secondVictim]);
const cleaveHit=mAtk(cleave,{d20:18,damage:[4]});
const cleaved=cmd(cleaveHit.state,'cleave-attack',{targetId:'foe2',attackId:'blade'},{d20:18,damage:[4]});
assert.equal(cleaved.ok,true);
assert.equal(cleaved.state.actors[2].hp,26);
assert.equal(cleaved.state.turn.attacksRemaining,1);
refused(cmd(cleaved.state,'cleave-attack',{targetId:'foe2',attackId:'blade'},{d20:18,damage:[4]}),'cleave-attack-unavailable',cleaved.state);
const light1=masteryWeapon('vex','blade',{light:true,weaponId:'one'});
const light2=masteryWeapon('nick','off',{light:true,weaponId:'two'});
const lights=mState([light1,light2]);
refused(cmd(lights,'light-attack',{targetId:'foe',attackId:'off'},{d20:18,damage:[4]}),'light-attack-unavailable',lights);
const firstLight=mAtk(lights,{d20:18,damage:[4]});
const nick=cmd(firstLight.state,'light-attack',{targetId:'foe',attackId:'off'},{d20:18,secondD20:12,damage:[4]});
assert.equal(nick.ok,true);
assert.equal(nick.state.actors[1].hp,19);
assert.equal(nick.state.turn.bonusActionAvailable,true);
assert.equal(nick.state.turn.attacksRemaining,1);
refused(cmd(nick.state,'light-attack',{targetId:'foe',attackId:'off'},{d20:18,damage:[4]}),'light-attack-unavailable',nick.state);
const conventional=mState([light1,{...light2,mastery:null}]);
const conventionalHit=mAtk(conventional,{d20:18,damage:[4]});
const bonusLight=cmd(conventionalHit.state,'light-attack',{targetId:'foe',attackId:'off'},{d20:18,secondD20:12,damage:[4]});
assert.equal(bonusLight.state.turn.bonusActionAvailable,false);
const twf=mState([light1,light2],{...fighter,twoWeaponFighting:true});
const twfFirst=mAtk(twf,{d20:18,damage:[4]});
const twfNick=cmd(twfFirst.state,'light-attack',{targetId:'foe',attackId:'off'},{d20:18,secondD20:12,damage:[4]});
assert.equal(twfNick.state.actors[1].hp,16);
const woundedFighter=mState([blade],{...fighter,hp:8});
const wind=cmd(woundedFighter,'use-class-ability',{abilityId:'wind'},{d10:4});
assert.equal(wind.state.actors[0].hp,17);
assert.equal(wind.state.actors[0].classResources.wind.remaining,1);
assert.equal(wind.state.turn.bonusActionAvailable,false);
refused(cmd(wind.state,'use-class-ability',{abilityId:'wind'},{d10:4}),'already-spent',wind.state);
const recovered=gameRules.recoverClassResources(wind.state.actors[0].classResources,'shortRest');
assert.equal(recovered.wind.remaining,2);
const surgeState=mState([blade]);
const a1=mAtk(surgeState,{d20:12,damage:[1]});
const a2=mAtk(a1.state,{d20:12,damage:[1]});
const surged=cmd(a2.state,'use-class-ability',{abilityId:'surge'});
assert.equal(surged.state.actors[0].classResources.surge.remaining,0);
assert.equal(surged.state.turn.surgeActionAvailable,true);
const a3=mAtk(surged.state,{d20:12,damage:[1]});
const a4=mAtk(a3.state,{d20:12,damage:[1]});
assert.equal(a4.state.actors[1].hp,14);
assert.equal(a4.state.turn.surgeActionAvailable,false);
refused(mAtk(a4.state,{d20:12,damage:[1]}),'already-spent',a4.state);
const magicProfile={id:'surge-cantrip',level:0,action:'action',kind:'damage',target:'enemy',range:30,damage:[{type:'force',count:1,sides:4}]};
const magicFighter=mState([blade],{...fighter,spells:[magicProfile]});
const regularUsed=cmd(magicFighter,'dodge');
const surgeMagic=cmd(regularUsed.state,'use-class-ability',{abilityId:'surge'});
refused(cmd(surgeMagic.state,'cast-spell',{spellId:'surge-cantrip',targetId:'foe'},{damage:[3]}),'already-spent',surgeMagic.state);
assert.equal(cmd(surgeMagic.state,'dash').ok,true);
const rogue={...fighter,sneakAttackDice:2};
const friend={...secondVictim,id:'friend',team:'party'};
const finesse=masteryWeapon('vex','blade',{finesse:true});
const sneak=mState([finesse],rogue,victim,[friend]);
const sneakHit=mAtk(sneak,{d20:18,damage:[4],sneakDamage:[3,4]},{sneakAttack:true});
assert.equal(sneakHit.state.actors[1].hp,16);
assert.equal(sneakHit.events[0].sneakAttack,true);
refused(mAtk(sneakHit.state,{d20:18,secondD20:14,damage:[4],sneakDamage:[3,4]},{sneakAttack:true}),'sneak-attack-unavailable',sneakHit.state);
const noAlly=mState([finesse],rogue);
refused(mAtk(noAlly,{d20:18,damage:[4],sneakDamage:[3,4]},{sneakAttack:true}),'sneak-attack-unavailable',noAlly);
const sneakCrit=mAtk(sneak,{d20:20,damage:[4,4],sneakDamage:[1,2,3,4]},{sneakAttack:true});
assert.equal(sneakCrit.state.actors[1].hp,9);
console.log('PASS: eight weapon mastery paths, Light/Nick/Cleave economy, damage modifiers, class resource recovery, Second Wind and restricted Action Surge');
}


{
const classBlade={...blade,ability:'str'},fist={...classBlade,id:'fist',unarmed:true,weaponAttack:false};
const base={...reactHero,team:'party',position:{x:2,y:2},initiative:20,attacksPerAction:2,concentration:null,classResources:{rage:{max:2,remaining:2,shortRest:1,longRest:'all'},focus:{max:3,remaining:3,shortRest:'all',longRest:'all'},smite:{max:1,remaining:1,shortRest:0,longRest:'all'}},classAbilities:[{id:'rage',kind:'rage',resourceId:'rage',damageBonus:2},{id:'reckless',kind:'reckless-attack'},{id:'cunning',kind:'cunning-action'},{id:'patient',kind:'patient-defense',resourceId:'focus'},{id:'wind',kind:'step-of-wind',resourceId:'focus'},{id:'flurry',kind:'flurry-of-blows',resourceId:'focus'},{id:'arts',kind:'martial-arts'},{id:'smite',kind:'divine-smite',resourceId:'smite'}],spellSlots:[2,1],pactSlots:{level:2,remaining:1},attacks:[classBlade,fist]};
const foe={...reactFoe,team:'foes',position:{x:3,y:2},initiative:10,hp:100,maxHp:100,temporaryHp:0,concentration:null,creatureType:'undead'};
const make=(overrides={})=>gameRules.createEncounter({actors:[{...base,...overrides},foe],grid:{width:10,height:10}});
const use=(s,id,fields={})=>cmd(s,'use-class-ability',{abilityId:id,...fields});
const hit=(s,dice,fields={})=>cmd(s,'attack',{targetId:'foe',attackId:'blade',...fields},dice);
const initial=make();
const cunning=use(initial,'cunning',{action:'dash'});
assert.equal(cunning.state.turn.movementRemaining,base.speed*2);
assert.equal(cunning.state.turn.actionAvailable,true);
assert.equal(cunning.state.turn.bonusActionAvailable,false);
assert.equal(use(initial,'cunning',{action:'disengage'}).state.turn.disengaged,true);
refused(use(initial,'cunning',{action:'hide'}),'not-concealed',initial);
const patient=use(initial,'patient',{enhanced:true});
assert.equal(patient.state.actors[0].classResources.focus.remaining,2);
assert.equal(patient.state.actors[0].dodging,true);
assert.equal(patient.state.turn.disengaged,true);
assert.equal(use(initial,'patient').state.actors[0].classResources.focus.remaining,3);
const wind=use(initial,'wind',{enhanced:true});
assert.equal(wind.state.turn.movementRemaining,base.speed*2);
assert.equal(wind.state.turn.disengaged,true);
assert.equal(wind.state.actors[0].classResources.focus.remaining,2);
const flurry=use(initial,'flurry');
assert.equal(flurry.state.turn.unarmedBonusRemaining,2);
assert.equal(flurry.state.actors[0].classResources.focus.remaining,2);
const bonusHit=s=>cmd(s,'bonus-unarmed-attack',{targetId:'foe',attackId:'fist'},{d20:18,damage:[4]});
refused(cmd(flurry.state,'bonus-unarmed-attack',{targetId:'foe',attackId:'blade'},{d20:18,damage:[4]}),'bonus-unarmed-unavailable',flurry.state);
const f1=bonusHit(flurry.state),f2=bonusHit(f1.state);
assert.equal(f2.state.actors[1].hp,86);
assert.equal(f2.state.turn.actionAvailable,true);
refused(bonusHit(f2.state),'bonus-unarmed-unavailable',f2.state);
assert.equal(use(initial,'arts').state.turn.unarmedBonusRemaining,1);
const raging=use(make({concentration:{spellId:'previous'}}),'rage');
assert.equal(raging.state.actors[0].concentration,null);
assert.equal(raging.state.actors[0].classResources.rage.remaining,1);
assert.equal(gameRules.damageAfterDefenses([{type:'slashing',amount:7},{type:'fire',amount:7}],raging.state.actors[0])[0].amount,3);
assert.equal(gameRules.combatSavingThrow(raging.state.actors[0],'str',0,12,{d20:2,secondD20:15}).success,true);
refused(cmd(raging.state,'cast-spell',{spellId:'anything'}),'raging-cannot-cast',raging.state);
const heavy=make({heavyArmor:true});refused(use(heavy,'rage'),'rage-unavailable',heavy);
const rageHit=hit(raging.state,{d20:18,damage:[4]});
assert.equal(rageHit.state.actors[1].hp,91);
const rNext=react(cmd(rageHit.state,'end-turn').state,'foe','end-turn');
const rExpired=cmd(rNext.state,'end-turn');assert.equal(rExpired.state.actors[0].rage,null);
const rExtended=cmd(rNext.state,'extend-rage');assert.equal(rExtended.state.actors[0].rage.expiresRound,3);
const rageRenewed=hit(rNext.state,{d20:18,damage:[4]});assert.equal(rageRenewed.state.actors[0].rage.expiresRound,3);
const emptyFocus=make({classResources:{...base.classResources,focus:{...base.classResources.focus,remaining:0}}});
refused(use(emptyFocus,'flurry'),'insufficient-class-resource',emptyFocus);
assert.equal(use(emptyFocus,'patient').ok,true);
const dexRage=use(make({attacks:[{...classBlade,ability:'dex'}]}),'rage');
assert.equal(hit(dexRage.state,{d20:18,damage:[4]}).state.actors[1].hp,93);
const reckless=hit(initial,{d20:2,secondD20:18,damage:[4]},{reckless:true});
assert.equal(reckless.events[0].mode,'advantage');
refused(hit(reckless.state,{d20:18,secondD20:18,damage:[4]},{reckless:true}),'reckless-attack-unavailable',reckless.state);
const enemyTurn=cmd(reckless.state,'end-turn');
const enemyHit=gameRules.encounterCommand(enemyTurn.state,{actorId:'foe',type:'attack',attackId:'blade',targetId:'hero'},{d20:2,secondD20:18,damage:[4]});
assert.equal(enemyHit.events[0].mode,'advantage');
assert.equal(react(enemyHit.state,'foe','end-turn').state.actors[0].reckless,false);
const smite=hit(initial,{d20:18,damage:[4],smiteDamage:[3,3,3,3]},{smite:{level:2}});
assert.equal(smite.events[0].divineSmite,true);
assert.equal(smite.state.actors[1].hp,81);
assert.equal(smite.state.actors[0].spellSlots[1],0);
assert.equal(smite.state.turn.spellSlotSpent,true);
assert.equal(smite.state.turn.bonusActionAvailable,false);
const missed=hit(initial,{d20:1},{smite:{level:2}});
assert.equal(missed.state.actors[0].spellSlots[1],1);
assert.equal(missed.state.turn.bonusActionAvailable,true);
const free=hit(initial,{d20:18,damage:[4],smiteDamage:[1,1,1]},{smite:{source:'free'}});
assert.equal(free.state.actors[0].classResources.smite.remaining,0);
assert.equal(free.state.turn.spellSlotSpent,false);
const pact=hit(initial,{d20:18,damage:[4],smiteDamage:[1,1,1,1]},{smite:{source:'pact'}});
assert.equal(pact.state.actors[0].pactSlots.remaining,0);
const crit=hit(initial,{d20:20,damage:[4,4],smiteDamage:[1,1,1,1,1,1]},{smite:{source:'free'}});
assert.equal(crit.state.actors[1].hp,83);
assert.equal(JSON.stringify(initial),JSON.stringify(make()));
console.log('PASS: Cunning Action, Monk Focus and unarmed economy, Rage lifecycle and resistance, Reckless Attack, Divine Smite slots and free uses');
}


{
const a={...reactHero,team:'party',position:{x:2,y:2},initiative:20,hp:30,maxHp:30,concentration:null,attacks:[blade],attacksPerAction:2,abilityModifiers:{str:3},proficiencyBonus:2,freeHands:1};
const b={...reactFoe,team:'foes',position:{x:3,y:2},initiative:10,hp:30,maxHp:30,temporaryHp:0,concentration:null,athleticsBonus:3,acrobaticsBonus:2};
const c={...b,id:'other',position:{x:3,y:3},initiative:5,team:'party'};
const make=(first=a,second=b,others=[])=>gameRules.createEncounter({actors:[first,second,...others],grid:{width:10,height:10}});
const initial=make();
const shove=(s,fields={},dice={d20:1,targetAbility:'str'})=>cmd(s,'shove',{targetId:'foe',effect:'push',...fields},dice);
const pushed=shove(initial);assert.equal(pushed.ok,true);assert.equal(pushed.state.actors[1].position.x,4);assert.equal(pushed.state.turn.attacksRemaining,1);
const prone=shove(initial,{effect:'prone'});assert.equal(prone.state.actors[1].conditions.includes('prone'),true);
assert.equal(shove(initial,{}, {d20:20,targetAbility:'dex'}).state.actors[1].position.x,3);
refused(shove(initial,{}, {d20:1}),'target-save-choice-required',initial);
const huge=make(a,{...b,size:'huge'});refused(shove(huge),'target-too-large',huge);
const grapple=(s)=>cmd(s,'grapple',{targetId:'foe'},{d20:1,targetAbility:'dex'});
const grappled=grapple(initial);assert.equal(grappled.ok,true);assert.equal(grappled.state.actors[1].conditions.includes('grappled'),true);
assert.equal(gameRules.effectiveSpeed(grappled.state,grappled.state.actors[1]),0);
assert.equal(grappled.state.activeEffects[0].dc,13);
refused(cmd(grappled.state,'move',{destination:{x:1,y:2}}),'release-grapple-or-drag-required',grappled.state);
const released=cmd(grappled.state,'release-grapple',{targetId:'foe'});assert.equal(released.state.actors[1].conditions.includes('grappled'),false);
const hands=make({...a,freeHands:0});refused(grapple(hands),'free-hand-required',hands);
const foeTurn=cmd(grappled.state,'end-turn');
const escape=(s,d20)=>gameRules.encounterCommand(s,{actorId:'foe',type:'escape-grapple',targetId:'hero',skill:'athletics'},{d20});
assert.equal(escape(foeTurn.state,1).state.actors[1].conditions.includes('grappled'),true);
assert.equal(escape(foeTurn.state,18).state.actors[1].conditions.includes('grappled'),false);
const third=make(a,b,[c]);const link=grapple(third);const enemy=cmd(link.state,'end-turn').state;
const vsGrappler=gameRules.encounterCommand(enemy,{actorId:'foe',type:'attack',targetId:'hero',attackId:'blade'},{d20:18,damage:[4]});
assert.equal(vsGrappler.events[0].mode,'normal');
const vsOther=gameRules.encounterCommand(enemy,{actorId:'foe',type:'attack',targetId:'other',attackId:'blade'},{d20:18,secondD20:1});
assert.equal(vsOther.events[0].mode,'disadvantage');
const pushedFree=shove(grappled.state);assert.equal(pushedFree.state.actors[1].conditions.includes('grappled'),false);
assert.equal(JSON.stringify(initial),JSON.stringify(make()));
console.log('PASS: shove, target size and saving throw choice, source-owned grapples, release, escape and attack disadvantage');
}

{
const a={...reactHero,team:'party',position:{x:2,y:2},initiative:20,hp:30,maxHp:30,speed:30,size:'medium',concentration:null,freeHands:1,abilityModifiers:{str:3},proficiencyBonus:2};
const b={...reactFoe,team:'foes',position:{x:3,y:2},initiative:10,hp:30,maxHp:30,size:'medium',concentration:null};
const make=(first=a,second=b,others=[],grid={})=>gameRules.createEncounter({actors:[first,second,...others],grid:{width:10,height:10,...grid}});
const grapple=s=>cmd(s,'grapple',{targetId:'foe'},{d20:1,targetAbility:'dex'}).state;
const move=(s,point={x:2,y:2},targetId='foe')=>cmd(s,'move',{destination:{x:1,y:2},drag:{targetId,destination:point}});
const original=grapple(make()), before=JSON.stringify(original);
const moved=move(original);assert.equal(moved.ok,true);assert.equal(moved.state.actors[0].position.x,1);assert.equal(moved.state.actors[1].position.x,2);
assert.equal(moved.state.turn.movementRemaining,20);assert.equal(moved.state.actors[1].conditions.includes('grappled'),true);
assert.equal(moved.events.find(e=>e.type==='forced-moved').actorId,'foe');assert.equal(JSON.stringify(original),before);
const unlinked=make();refused(move(unlinked),'unknown-grapple',unlinked);
refused(move(original,{x:3,y:3}),'invalid-drag-distance',original);
refused(move(original,{x:1,y:2}),'invalid-drag-distance',original);
refused(move(original,{x:-1,y:2}),'invalid-drag-destination',original);
const tiny=move(grapple(make(a,{...b,size:'tiny'})));assert.equal(tiny.state.turn.movementRemaining,25);
const large=move(grapple(make({...a,size:'huge'},b)));assert.equal(large.state.turn.movementRemaining,25);
const difficult=move(grapple(make(a,b,[],{difficult:[{x:1,y:2}]})));assert.equal(difficult.state.turn.movementRemaining,15);
const crawling=move(grapple(make({...a,conditions:['prone']})));assert.equal(crawling.state.turn.movementRemaining,15);
const blocked=grapple(make(a,b,[],{blocked:[{x:2,y:3}]}));refused(move(blocked,{x:2,y:3}),'blocked-drag-cell',blocked);
const ally={...b,id:'ally',team:'party',position:{x:2,y:3},initiative:5};
const occupied=grapple(make(a,b,[ally]));refused(move(occupied,{x:2,y:3}),'occupied-drag-cell',occupied);
const guard={...b,id:'guard',position:{x:3,y:1},initiative:5};
const staged=move(grapple(make(a,b,[guard])));assert.equal(staged.ok,true);assert.equal(staged.state.pendingMovement.candidates[0].actorId,'guard');assert.equal(staged.state.actors[1].position.x,3);
const resumed=gameRules.encounterCommand(JSON.parse(JSON.stringify(staged.state)),{actorId:'guard',type:'reaction-pass'});assert.equal(resumed.ok,true);assert.equal(resumed.state.pendingMovement,null);assert.equal(resumed.state.actors[1].position.x,2);assert.equal(resumed.state.turn.movementRemaining,20);
const fatal=gameRules.encounterCommand(staged.state,{actorId:'guard',type:'opportunity-attack',attackId:'blade'},{d20:20,damage:[8,8]});assert.equal(fatal.ok,true);assert.equal(fatal.state.actors[1].position.x,2);
const weak=move(grapple(make({...a,hp:1},b,[guard])));const stopped=gameRules.encounterCommand(weak.state,{actorId:'guard',type:'opportunity-attack',attackId:'blade'},{d20:18,damage:[4]});assert.equal(stopped.ok,true);assert.equal(stopped.state.pendingMovement,null);assert.equal(stopped.state.actors[1].position.x,3);assert.equal(stopped.state.actors[1].conditions.includes('grappled'),false);
console.log('PASS: grapple drag movement costs, size exemptions, grid collisions, reaction resumption and interrupted movement');
}


{
const monk={...reactHero,position:{x:2,y:2},initiative:20,team:'party',attacksPerAction:2,attacks:[{...blade,monkWeapon:true}],classResources:{focus:{max:3,remaining:3,shortRest:'all',longRest:'all'}},classAbilities:[{id:'stun',kind:'stunning-strike',resourceId:'focus',dc:14}],concentration:null};
const foe={...reactFoe,team:'foes',position:{x:3,y:2},initiative:10,hp:50,maxHp:50,temporaryHp:0,concentration:null};
const make=(overrides={})=>gameRules.createEncounter({actors:[monk,{...foe,...overrides}],grid:{width:10,height:10}});
const stun=(s,save)=>cmd(s,'attack',{attackId:'blade',targetId:'foe',stunningStrike:true},{d20:18,damage:[4],stunningSave:{d20:save}});
const initial=make();
const failed=stun(initial,1);
assert.equal(failed.ok,true);
assert.equal(failed.state.actors[0].classResources.focus.remaining,2);
assert.equal(failed.state.actors[1].conditions.includes('stunned'),true);
refused(cmd(failed.state,'attack',{attackId:'blade',targetId:'foe',stunningStrike:true},{d20:18,secondD20:18,damage:[4],stunningSave:{d20:1}}),'stunning-strike-unavailable',failed.state);
const foeTurn=cmd(failed.state,'end-turn');
refused(gameRules.encounterCommand(foeTurn.state,{actorId:'foe',type:'attack',targetId:'hero',attackId:'blade'},{d20:18,damage:[4]}),'incapacitated',foeTurn.state);
assert.equal(react(foeTurn.state,'foe','end-turn').state.actors[1].conditions.includes('stunned'),false);
const saved=stun(initial,20);
assert.equal(gameRules.effectiveSpeed(saved.state,saved.state.actors[1]),Math.floor(foe.speed/2));
assert.equal(saved.state.actors[1].conditions.includes('stunned'),false);
const follow=cmd(saved.state,'attack',{attackId:'blade',targetId:'foe'},{d20:1,secondD20:18,damage:[4]});
assert.equal(follow.events[0].mode,'advantage');
assert.equal(follow.state.activeEffects[0].advantagePending,false);
assert.equal(gameRules.effectiveSpeed(follow.state,follow.state.actors[1]),Math.floor(foe.speed/2));
const expired=react(cmd(follow.state,'end-turn').state,'foe','end-turn');
assert.equal(gameRules.effectiveSpeed(expired.state,expired.state.actors[1]),foe.speed);
const miss=cmd(initial,'attack',{attackId:'blade',targetId:'foe',stunningStrike:true},{d20:1});
assert.equal(miss.state.actors[0].classResources.focus.remaining,3);
const immune=stun(make({conditionImmunities:['stunned']}),1);
assert.equal(immune.state.actors[1].conditions.includes('stunned'),false);
console.log('PASS: Stunning Strike hit/once-per-turn Focus expenditure, successful save slowdown, one attack advantage and expiration');
}


{
const striker={...reactHero,position:{x:2,y:2},team:'party',initiative:20,attacksPerAction:2};
const defender={...reactFoe,position:{x:3,y:2},initiative:10,team:'foes',hp:30,maxHp:30,temporaryHp:0,ac:13,concentration:null,uncannyDodge:true,shieldSpell:true,spellSlots:[2]};
const make=(target=defender,attacker=striker)=>gameRules.createEncounter({actors:[attacker,target],grid:{width:10,height:10}});
const swing=(s,roll=10,damage=[4])=>cmd(s,'attack',{targetId:'foe',attackId:'blade'},{d20:roll,damage});
const choose=(s,choice,fields={})=>gameRules.encounterCommand(s,{type:'defense-reaction',actorId:'foe',choice,...fields},{d20:1,damage:[1]});
const init=make(),opened=swing(init);
assert.equal(opened.ok,true);assert.equal(opened.events[0].type,'defense-reaction-opened');
assert.deepEqual(opened.state.pendingDefense.choices,['uncanny-dodge','shield']);
assert.equal(opened.state.actors[1].hp,30);assert.equal(opened.state.turn.actionAvailable,true);
assert.deepEqual(JSON.parse(JSON.stringify(opened.state)),opened.state);
refused(cmd(opened.state,'end-turn'),'defense-reaction-pending',opened.state);
refused(choose(opened.state,'counterspell'),'invalid-defense-reaction',opened.state);
refused(choose(opened.state,'shield',{slotLevel:2}),'insufficient-spell-slots',opened.state);
refused(choose(opened.state,'pass',{expectedRevision:0}),'stale-revision',opened.state);
const passed=choose(opened.state,'pass');assert.equal(passed.ok,true);assert.equal(passed.state.actors[1].hp,23);assert.equal(passed.state.actors[1].reactionAvailable,true);
assert.equal(passed.state.turn.actionAvailable,false);assert.equal(passed.state.turn.attacksRemaining,1);
assert.equal(passed.state.revision,2);assert.equal(passed.state.pendingDefense,null);
const dodged=choose(opened.state,'uncanny-dodge');assert.equal(dodged.state.actors[1].hp,27);assert.equal(dodged.state.actors[1].reactionAvailable,false);
assert.equal(dodged.state.actors[1].spellSlots[0],2);
assert.equal(swing(dodged.state).state.actors[1].hp,20);
const resisted=swing(make({...defender,resistances:['slashing']}));
assert.equal(choose(resisted.state,'uncanny-dodge').state.actors[1].hp,29);
const shielded=choose(opened.state,'shield');assert.equal(shielded.ok,true);assert.equal(shielded.state.actors[1].hp,30);
assert.equal(shielded.state.actors[1].spellSlots[0],1);assert.equal(shielded.state.actors[1].reactionAvailable,false);
assert.equal(shielded.events[1].hit,false);assert.equal(gameRules.effectiveAC(shielded.state,shielded.state.actors[1]),18);
assert.equal(swing(shielded.state).events[0].hit,false);
const targetTurn=cmd(shielded.state,'end-turn');assert.equal(gameRules.effectiveAC(targetTurn.state,targetTurn.state.actors[1]),13);assert.equal(targetTurn.state.actors[1].reactionAvailable,true);
const crit=swing(init,20,[4,4]);const critShield=choose(crit.state,'shield');assert.equal(critShield.events[1].hit,true);assert.equal(critShield.state.actors[1].hp,19);
const unseen=cmd(make({...defender,shieldSpell:false},{...striker,conditions:['invisible']}),'attack',{targetId:'foe',attackId:'blade'},{d20:10,secondD20:10,damage:[4]});assert.equal(unseen.ok,true);assert.equal(unseen.state.pendingDefense,undefined);
const spellcaster={...striker,spells:[{id:'bolt',level:0,kind:'attack',action:'action',target:'enemy',range:60,attackKind:'ranged',attackBonus:5,damage:[{type:'fire',count:1,sides:10}]}]};
const spellPending=cmd(make(defender,spellcaster),'cast-spell',{spellId:'bolt',targetId:'foe'},{d20:10,secondD20:10,damage:[6]});
assert.equal(spellPending.events[0].type,'defense-reaction-opened');assert.equal(choose(spellPending.state,'shield').state.actors[1].hp,30);
const mover={...reactHero,shieldSpell:true,spellSlots:[1],concentration:null};
const movement=moveAway(reactionState(mover));
const oa=react(movement.state,'foe','opportunity-attack',{d20:11,damage:[4]});
assert.equal(oa.events[0].type,'defense-reaction-opened');
const moveDef=gameRules.encounterCommand(oa.state,{actorId:'hero',type:'defense-reaction',choice:'shield'});
assert.equal(moveDef.ok,true);assert.equal(moveDef.state.actors[0].hp,mover.hp);assert.equal(moveDef.state.actors[0].spellSlots[0],0);assert.equal(moveDef.state.turn.spellSlotSpent,true);
assert.deepEqual(moveDef.state.actors[0].position,{x:3,y:3});
assert.equal(moveDef.state.pendingMovement,null);

const concentrating=make({...defender,hp:6,maxHp:30,concentration:{spellId:'focus'},shieldSpell:false});
refused(swing(concentrating),'defense-input-required',concentrating);
const supplied=cmd(concentrating,'attack',{targetId:'foe',attackId:'blade'},{d20:10,damage:[4],concentrationD20:12});
assert.equal(supplied.events[0].type,'defense-reaction-opened');
assert.equal(choose(supplied.state,'uncanny-dodge').state.actors[1].hp,3);
const pactOnly=make({...defender,spellSlots:[],pactSlots:{level:2,remaining:1},uncannyDodge:false});
const pactPending=swing(pactOnly);const pactShield=choose(pactPending.state,'shield',{slotSource:'pact'});
assert.equal(pactShield.state.actors[1].pactSlots.remaining,0);
const shieldNoComponents=swing(make({...defender,uncannyDodge:false,shieldComponentsReady:false}));
assert.equal(shieldNoComponents.state.pendingDefense,undefined);

assert.equal(JSON.stringify(init),JSON.stringify(make()));
console.log('PASS: defensive reaction windows, replay protection, Uncanny Dodge mitigation and Shield across attack, spell and opportunity attack paths');
}

const fs=require('node:fs');
const vm=require('node:vm');
const html=fs.readFileSync(require('node:path').join(__dirname,'..','index.html'),'utf8');
const start=html.indexOf('function exportItemDescriptor(');
const end=html.indexOf('\nfunction exportBuild()',start);
assert.ok(start>=0&&end>start,'Versioned export function exists');
const code=html.slice(start,end);
const state={name:'Test',player:'',species:'Human',variant:'',background:'',alignment:'',size:'M',plan:['rogue'],spells:{rogue:['Mage Hand']},gearSlots:{armor:'',offhand:''},purchases:[]};
const d={score:{str:10,dex:18,con:12,int:10,wis:10,cha:10},m:{str:0,dex:4,con:1,int:0,wis:0,cha:0},saves:['dex'],skills:['stealth'],prof:2,ac:15,initiative:4,initiativeAdvantage:false,hp:9,speed:30,speeds:{walk:30},counts:{rogue:1}};
let castingRows=[],spellSlots={slots:[]},sourceRows=[],grantRows=[];
const ctx=vm.createContext({BUNDLED_REFERENCE_ENTRIES:{'spell:mage hand':['Spectral hand appears.'],'feature:sneak attack':['Deal extra damage.']},flattenEntry:x=>x.join(' '),refKey:(_type,name)=>name,D:{spells:[{name:'Mage Hand',level:0,school:'C'}]},ITEM_PREVIEW_METADATA:{'dagger':{name:'Dagger',category:'Melee weapon',weight:1,value:200,damageDice:'1d4',dmg1:'1d4',dmgType:'P',page:215}},START_PACKAGES:{items:{}},selectedPackage:()=>['Dagger'],subclassGrantedItems:()=>[],state,A:Object.keys(d.score),SKILLS:{stealth:'dex'},derived:()=>d,expertiseAllocation:()=>({applied:['stealth']}),savingThrowModifier:(key)=>d.m[key]+(key==='dex'?2:0),skillCheckModifier:()=>8,spellSaveDCs:()=>castingRows,slotTotals:()=>spellSlots,autoGrants:()=>grantRows,spellSources:()=>sourceRows,subOf:()=>null,invocationReviewRows:()=>[],isLegalSpell:(spell,source)=>!source.invalid,defenseProfile:()=>({resistances:[]}),companionProfile:()=>null,activeKnownSpells:()=>['Mage Hand'],startingMoney:()=>500,purchaseTotal:()=>100,equipmentTraining:()=>({armor:new Set(),martial:false}),carryingWeight:()=>({}),masteryGroups:()=>[],warnings:()=>[],attackActionCount:()=>1,timeline:()=>[{i:1,id:state.plan[0],l:1,sub:null,features:state.plan[0]==='rogue'?['Sneak Attack']:[]}],selectedFeats:()=>[],effectiveDarkvision:()=>0,knownLanguages:()=>['Common','Elvish'],automaticLanguages:()=>['Common'],classLanguageRows:()=>[],reviewAttackRows:()=>[{name:'Dagger',hand:'Main',kind:'melee',mode:'One-handed',range:'5 ft',hit:6,damage:'1d4+4',mastery:'Nick',extra:false,info:['Proficient']}],effectiveToolProficiencies:()=>[]});
vm.runInContext(code,ctx);
const output=JSON.parse(JSON.stringify(ctx.characterExportV2()));

{
state.background='Acolyte';
const importOutput=JSON.parse(JSON.stringify(ctx.characterExportV2()));
state.background='';
const original=JSON.stringify(importOutput);
const opts={id:'imported-hero',position:{x:1,y:1},initiative:16,attackProfiles:[{rowIndex:0,profile:{id:'dagger',kind:'melee',reach:5,bonus:6,damage:[{type:'piercing',count:1,sides:4,bonus:4}],mastery:'nick',abilityModifier:4,ability:'dex',light:true,finesse:true}}]};
const imported=gameRules.importCharacter(importOutput,opts);
assert.equal(imported.actor.stealthBonus,8);assert.equal(imported.actor.perceptionBonus,0);
const defenseImport=JSON.parse(JSON.stringify(importOutput));
defenseImport.derived.features.push({classId:'rogue',name:'Uncanny Dodge'});
defenseImport.derived.spellcasting.spellEntries=[{name:'Shield',level:1,availability:'eligible-selection',castingMethods:[{mode:'spell-slot'}]}];
defenseImport.derived.spellcasting.slotPools={standard:[{spellLevel:1,maximum:2}]};
const importedDefense=gameRules.importCharacter(defenseImport,opts);
assert.equal(importedDefense.actor.uncannyDodge,true);
assert.equal(importedDefense.actor.shieldSpell,true);
assert.equal(importedDefense.coverage.unsupportedSpells.length,0);

assert.equal(imported.actor.ac,15);
assert.equal(imported.actor.hp,9);
assert.equal(imported.actor.abilityModifiers.dex,4);
assert.equal(imported.actor.savingThrowBonuses.dex,6);
assert.equal(imported.actor.attacks[0].bonus,6);
assert.equal(imported.actor.sneakAttackDice,1);
assert.equal(imported.coverage.unsupportedAttacks.length,0);
assert.equal(imported.coverage.unsupportedSpells.length,1);
const encounter=gameRules.createEncounter({actors:[imported.actor],grid:{width:5,height:5}});
assert.equal(encounter.actors[0].name,'Test');
assert.equal(encounter.actors[0].abilityModifiers.dex,4);
assert.equal(encounter.actors[0].attacks[0].mastery,'nick');
assert.equal(gameRules.importCharacter(importOutput,{...opts,attackProfiles:[]}).coverage.unsupportedAttacks.length,1);
assert.throws(()=>gameRules.importCharacter({...importOutput,schemaVersion:1},opts),/unsupported character export/);
assert.throws(()=>gameRules.importCharacter({...importOutput,derived:{...importOutput.derived,consistency:{passed:false}}},opts),/incomplete or inconsistent/);
assert.throws(()=>gameRules.importCharacter(importOutput,{...opts,attackProfiles:[{...opts.attackProfiles[0],profile:{...opts.attackProfiles[0].profile,bonus:99}}]}),/invalid attack binding/);
const importCaster=JSON.parse(original);
importCaster.derived.spellcasting.slotPools={standard:[{spellLevel:1,maximum:2,remaining:null}],pact:{spellLevel:2,maximum:2,remaining:1}};
importCaster.derived.spellcasting.spellEntries=[{name:'Fire Bolt',source:'test',level:0,availability:'eligible-selection',casting:{spellAttackBonus:6},castingMethods:[{mode:'cantrip'}]}];
const fireBolt={id:'fire-bolt',level:0,kind:'attack',attackKind:'ranged',action:'action',target:'enemy',range:120,damage:[{type:'fire',count:1,sides:10}]};
const readyCaster=gameRules.importCharacter(importCaster,{...opts,spellProfiles:[{entryIndex:0,profile:fireBolt}]});
assert.equal(readyCaster.actor.spells[0].attackBonus,6);
assert.equal(readyCaster.actor.spellSlots[0],2);
assert.equal(readyCaster.actor.pactSlots.remaining,1);
assert.throws(()=>gameRules.importCharacter(importCaster,{...opts,spellProfiles:[{entryIndex:0,profile:{...fireBolt,attackBonus:99}}]}),/spell attack bonus mismatch/);
importCaster.derived.spellcasting.spellEntries[0].castingMethods=[{mode:'limited-free-use'}];
assert.throws(()=>gameRules.importCharacter(importCaster,{...opts,spellProfiles:[{entryIndex:0,profile:fireBolt}]}),/unsupported casting method/);
assert.equal(JSON.stringify(importOutput),original);
console.log('PASS: actual V2 character export import, core statistics, explicit attack bindings, unsupported mechanics and snapshot immutability');
}


{
state.background='Acolyte';
const snapshot=JSON.parse(JSON.stringify(ctx.characterExportV2()));
state.background='';
const opts={id:'auto-hero',position:{x:2,y:2},initiative:20};
const atk=(name,hand,kind,range,damage,notes,mastery=null,mode='Melee',extraAttack=false)=>({name,hand,kind,range,damage,notes,mastery,mode,extraAttack,attackBonus:6});
snapshot.derived.attacks=[
 atk('Dagger','Main','melee','5 ft.','1d4+4 piercing',['DEX','Proficient'],'Nick'),
 atk('Dagger','Main','ranged','20/60 ft.','1d4+4 piercing',['DEX','Proficient'],'Nick','Thrown'),
 atk('Scimitar','Off','melee','5 ft.','1d6+4 slashing',['DEX','Proficient'],'Nick'),
 atk('Scimitar','Off','melee','5 ft.','1d6 slashing',['DEX','Proficient'],'Nick','Light extra attack',true),
 atk('Unarmed Strike','Unarmed','melee','5 ft.','1 bludgeoning',['STR','Proficient'],null,'Damage'),
 atk('Unknown Item','Main','melee','5 ft.','1d99+4 force',['DEX','Proficient'])
];
const imported=gameRules.importCharacter(snapshot,opts);
assert.equal(imported.actor.attacks.length,4);
assert.equal(imported.actor.attacks[0].weaponId,imported.actor.attacks[1].weaponId);
assert.equal(imported.actor.attacks[1].rangedWeapon,false);
assert.equal(imported.actor.attacks[1].thrown,true);
assert.equal(imported.actor.attacks[2].light,true);
assert.equal(imported.actor.attacks[3].damage[0].count,0);
assert.equal(imported.actor.attacks[3].damage[0].bonus,1);
assert.deepEqual(imported.coverage.alternativeAttackRows,[3]);
assert.deepEqual(imported.coverage.inventoryLimitedAttacks,['planner-attack-1']);
assert.equal(imported.coverage.unsupportedAttacks[0].name,'Unknown Item');
const malformed=JSON.parse(JSON.stringify(snapshot));malformed.derived.attacks=[{...snapshot.derived.attacks[0],damage:'1d4+4 piercing plus magic'}];
assert.equal(gameRules.importCharacter(malformed,opts).coverage.unsupportedAttacks.length,1);
const heavy=JSON.parse(JSON.stringify(snapshot));heavy.derived.attacks=[atk('Greatsword','Main','melee','5 ft.','2d6 slashing',['STR','Proficient','Great Weapon Fighting · treat damage dice of 1 or 2 as 3'],'Graze')];heavy.derived.equipment.equipped={main:'Greatsword',offhand:'',armor:'Chain Mail'};
const big=gameRules.importCharacter(heavy,opts);
assert.equal(big.actor.heavyArmor,true);
assert.equal(big.actor.freeHands,0);
assert.equal(big.actor.attacks[0].greatWeaponFighting,true);
assert.equal(big.actor.attacks[0].heavyDisadvantage,true);
const victim={...reactFoe,team:'foes',position:{x:3,y:2},initiative:10,hp:30,maxHp:30,temporaryHp:0,concentration:null};
const make=(actor)=>gameRules.createEncounter({actors:[{...actor,attacksPerAction:2},victim],grid:{width:20,height:20}});
const g=make(big.actor);
const gHit=gameRules.encounterCommand(g,{actorId:'auto-hero',type:'attack',targetId:'foe',attackId:'planner-attack-0'},{d20:18,secondD20:18,damage:[1,2]});
assert.equal(gHit.events[0].mode,'disadvantage');
assert.equal(gHit.state.actors[1].hp,24);
const cross=JSON.parse(JSON.stringify(snapshot));cross.derived.attacks=[atk('Light Crossbow','Main','ranged','80/320 ft.','1d8+4 piercing',['DEX','Proficient'],'Slow','Ranged')];
cross.derived.equipment.items.purchased=[{name:'Bolts (20)',quantity:1}];
const loading=gameRules.importCharacter(cross,opts);
const l=make(loading.actor);
const shoot=s=>gameRules.encounterCommand(s,{actorId:'auto-hero',type:'attack',targetId:'foe',attackId:'planner-attack-0'},{d20:18,secondD20:18,damage:[4]});
const first=shoot(l);assert.equal(first.ok,true);assert.equal(first.state.actors[0].inventory.bolt,19);refused(shoot(first.state),'loading-limit',first.state);
const realData=JSON.parse(html.match(/window\.PLANNER_DATA = (.+);\n/)[1]);
const names=['Fire Bolt','Poison Spray','Inflict Wounds','Fireball','Lightning Bolt','Burning Hands','Cone of Cold','Cure Wounds','Healing Word','Acid Splash','Thunderclap','Sacred Flame','Ray of Frost','Guiding Bolt','Ray of Sickness','Shatter','Blight','Shocking Grasp','Shield of Faith','Longstrider','Hold Person','Hold Monster','Toll the Dead','Mass Healing Word','Invisibility','Greater Invisibility'];
const caster=JSON.parse(JSON.stringify(snapshot));caster.derived.attacks=[];
caster.derived.identity.level=5;caster.derived.classLevels={rogue:1,wizard:4};caster.derived.proficiencyBonus=3;
caster.derived.spellcasting.spellEntries=names.map(name=>{
 const raw=realData.spells.find(s=>s.name===name);
 const mechanics=JSON.parse(JSON.stringify(ctx.exportSpellMetadata(raw)));
 return {name,source:'test',level:raw.level,availability:'eligible-selection',castingTime:raw.time,mechanics,casting:{spellAttackBonus:6,saveDC:14,abilityModifier:3},castingMethods:[{mode:raw.level===0?'cantrip':'spell-slot'}],modifiers:[]};
});
caster.derived.spellcasting.slotPools={standard:[{spellLevel:1,maximum:4},{spellLevel:2,maximum:3},{spellLevel:3,maximum:2},{spellLevel:4,maximum:1}]};
const autoCaster=gameRules.importCharacter(caster,opts);
assert.equal(autoCaster.actor.spells.length,26,JSON.stringify(autoCaster.coverage.unsupportedSpells));
assert.equal(autoCaster.coverage.unsupportedSpells.length,0);
assert.equal(autoCaster.actor.spells[0].damage[0].count,2);
assert.equal(autoCaster.actor.spells[3].area.size,20);
assert.equal(autoCaster.actor.spells[3].componentsReady,false);
assert.equal(autoCaster.actor.spells[8].action,'bonusAction');
assert.equal(autoCaster.actor.spells[7].healing.bonus,3);
assert.equal(autoCaster.actor.spells[7].healing.upcastDice,2);
assert.equal(gameRules.importCharacter(caster,{...opts,materialComponentsReady:[3]}).actor.spells[3].componentsReady,true);
const combat=make(autoCaster.actor);
const cast=gameRules.encounterCommand(combat,{actorId:'auto-hero',type:'cast-spell',spellId:'planner-spell-0',targetId:'foe'},{d20:18,secondD20:18,damage:[5,5]});
assert.equal(cast.ok,true);assert.equal(cast.state.actors[1].hp,20);
refused(gameRules.encounterCommand(combat,{actorId:'auto-hero',type:'cast-spell',spellId:'planner-spell-3',origin:{x:3,y:2},slotLevel:3},{damage:Array(8).fill(3)}),'spell-components-unavailable',combat);

const inventoryActor=gameRules.importCharacter(cross,{...opts,inventory:{bolt:2}}).actor;
const iState=make(inventoryActor);
const missShot=gameRules.encounterCommand(iState,{actorId:'auto-hero',type:'attack',targetId:'foe',attackId:'planner-attack-0'},{d20:1,secondD20:1});
assert.equal(missShot.ok,true);assert.equal(missShot.state.actors[0].inventory.bolt,1);
assert.equal(iState.actors[0].inventory.bolt,2);
const out=make({...inventoryActor,inventory:{bolt:0}});refused(shoot(out),'ammunition-unavailable',out);
const next=gameRules.encounterCommand(missShot.state,{actorId:'auto-hero',type:'end-turn'});
const again=gameRules.encounterCommand(next.state,{actorId:'foe',type:'end-turn'});
const shot2=shoot(again.state);assert.equal(shot2.state.actors[0].inventory.bolt,0);
assert.equal(shot2.state.actors[0].spentAmmunition.bolt,2);
const recovered=gameRules.recoverSpentAmmunition(shot2.state.actors[0]);assert.equal(recovered.inventory.bolt,1);
assert.deepEqual(gameRules.recoverSpentAmmunition(recovered),recovered);
const dag=gameRules.importCharacter(snapshot,{...opts,inventory:{dagger:1,scimitar:1}}).actor;
const throwState=make(dag);
const throwHit=gameRules.encounterCommand(throwState,{actorId:'auto-hero',type:'attack',targetId:'foe',attackId:'planner-attack-1'},{d20:18,secondD20:18,damage:[3]});
assert.equal(throwHit.ok,true);assert.equal(throwHit.state.actors[0].inventory.dagger,0);
refused(gameRules.encounterCommand(throwHit.state,{actorId:'auto-hero',type:'attack',targetId:'foe',attackId:'planner-attack-0'},{d20:18,damage:[3]}),'weapon-unavailable',throwHit.state);
const extraAmmo=JSON.parse(JSON.stringify(cross));extraAmmo.derived.equipment.items={starting:[{name:'Bolts (20)',quantity:1}],purchased:[{name:'Bolts (20)',quantity:2},{name:'Bolt',quantity:1}],equipped:[{name:'Bolts (20)',quantity:1}]};
assert.equal(gameRules.importCharacter(extraAmmo,opts).actor.inventory.bolt,61);
const casterAttack=(state,index,dice)=>gameRules.encounterCommand(state,{actorId:'auto-hero',type:'cast-spell',spellId:'planner-spell-'+index,targetId:'foe'},dice);
const ray=casterAttack(combat,12,{d20:18,secondD20:18,damage:[2,2]});
assert.equal(ray.ok,true);assert.equal(gameRules.effectiveSpeed(ray.state,ray.state.actors[1]),victim.speed-10);
const endHero=s=>gameRules.encounterCommand(s,{actorId:'auto-hero',type:'end-turn'}).state;
const endFoe=s=>gameRules.encounterCommand(s,{actorId:'foe',type:'end-turn'}).state;
assert.equal(gameRules.effectiveSpeed(endFoe(endHero(ray.state)),victim),victim.speed);
const guide=casterAttack(combat,13,{d20:18,secondD20:18,damage:[2,2,2,2]});
assert.equal(guide.ok,true);assert.equal(guide.state.activeEffects.some(e=>e.kind==='next-attack-advantage'),true);
const castAgain=casterAttack(endFoe(endHero(guide.state)),0,{d20:18,secondD20:18,damage:[1,1]});
assert.equal(castAgain.ok,true);assert.equal(castAgain.state.activeEffects.some(e=>e.kind==='next-attack-advantage'),false);
const sick=casterAttack(combat,14,{d20:18,secondD20:18,damage:[2,2]});
assert.equal(sick.ok,true);assert.ok(sick.state.actors[1].conditions.includes('poisoned'));
const nextHero=endFoe(endHero(sick.state));assert.ok(nextHero.actors[1].conditions.includes('poisoned'));
assert.equal(endHero(nextHero).actors[1].conditions.includes('poisoned'),false);
const plant=gameRules.createEncounter({actors:[autoCaster.actor,{...victim,creatureType:'plant'}],grid:{width:10,height:10}});
const blight=casterAttack(plant,16,{damage:Array(8).fill(2)});
assert.equal(blight.ok,true);assert.equal(blight.events[0].save.automatic,true);assert.equal(blight.state.actors[1].hp,14);

const evasionCaster={...autoCaster.actor,spells:[{id:'dex-save',level:0,action:'action',kind:'save',target:'enemy',range:30,ability:'dex',dc:14,onSuccess:'half',damage:[{type:'fire',count:2,sides:6}]}]};
const evState=(overrides={})=>gameRules.createEncounter({actors:[evasionCaster,{...victim,evasion:true,...overrides}],grid:{width:10,height:10}});
const evCast=(st,d20,damage)=>gameRules.encounterCommand(st,{actorId:'auto-hero',type:'cast-spell',spellId:'dex-save',targetId:'foe'},{save:{d20},damage});
assert.equal(evCast(evState(),20).state.actors[1].hp,30);
assert.equal(evCast(evState(),1,[5,6]).state.actors[1].hp,25);
assert.equal(evCast(evState({conditions:['stunned']}),1,[5,6]).state.actors[1].hp,19);
const evImport=JSON.parse(JSON.stringify(snapshot));evImport.derived.features.push({classId:'rogue',name:'Evasion'});assert.equal(gameRules.importCharacter(evImport,opts).actor.evasion,true);

const cases=[
 ['barbarian',['Rage','Reckless Attack'],['rage','reckless-attack']],
 ['bard',['Bardic Inspiration'],[]],
 ['cleric',['Channel Divinity'],[]],
 ['druid',['Wild Shape'],[]],
 ['fighter',['Second Wind','Action Surge'],['second-wind','action-surge']],
 ['monk',["Monk's Focus",'Martial Arts','Stunning Strike','Evasion'],['martial-arts','patient-defense','step-of-wind','flurry-of-blows','stunning-strike']],
 ['paladin',["Paladin's Smite",'Lay on Hands'],['divine-smite']],
 ['ranger',['Favored Enemy'],[]],
 ['rogue',['Sneak Attack','Cunning Action','Evasion'],['cunning-action']],
 ['sorcerer',['Font of Magic'],[]],
 ['warlock',['Pact Magic'],[]],
 ['wizard',['Spellcasting'],[]]
];
for(const [id,featureNames,expectedAbilities] of cases){
 const sample=JSON.parse(JSON.stringify(snapshot));sample.derived.identity.level=7;sample.derived.classLevels={[id]:7};sample.derived.proficiencyBonus=3;
 sample.derived.features=JSON.parse(JSON.stringify(featureNames.map(name=>({name,classId:id,classLevel:7,characterLevel:7,...ctx.exportFeatureMechanics(name,{[id]:7},id,{cha:2})}))));
 sample.derived.resources=JSON.parse(JSON.stringify(ctx.exportResources(sample.derived.features)));
 sample.derived.spellcasting.spellEntries=[];
 sample.derived.spellcasting.slotPools=id==='warlock'?{standard:[],pact:{spellLevel:4,maximum:2}}:{standard:['bard','cleric','druid','sorcerer','wizard'].includes(id)?[{spellLevel:1,maximum:4}]:[]};
 const got=gameRules.importCharacter(sample,opts);
 assert.deepEqual(got.actor.classAbilities.map(a=>a.kind),expectedAbilities,id);
 assert.equal(got.actor.proficiencyBonus,3,id);
 assert.equal(got.actor.evasion,['rogue','monk'].includes(id),id);
 for(const p of sample.derived.resources)assert.equal(got.actor.classResources[p.id].remaining,p.maximum,id);
 if(id==='warlock')assert.equal(got.actor.pactSlots.remaining,2);
 if(id==='rogue')assert.equal(got.actor.sneakAttackDice,4);
 assert.equal(gameRules.createEncounter({actors:[got.actor],grid:{width:5,height:5}}).actors[0].id,'auto-hero');
}
console.log('PASS: 12 class import fixtures using planner feature resource generator and encounter validation');

console.log('PASS: Evasion success, failed save, incapacitated exception and character import');

console.log('PASS: ammunition expenditure and recovery, thrown weapon availability, hit riders and creature-specific saves');


const readyBuffs=gameRules.importCharacter(caster,{...opts,materialComponentsReady:[18,19,20,21,24,25]}).actor;
const buffTarget={...victim,creatureType:'humanoid'};
const buffState=gameRules.createEncounter({actors:[readyBuffs,buffTarget],grid:{width:10,height:10}});
const buff=(st,index,targetId,fields={},dice={})=>gameRules.encounterCommand(st,{actorId:'auto-hero',type:'cast-spell',spellId:'planner-spell-'+index,targetId,...fields},dice);
const faith=buff(buffState,18,'auto-hero');assert.equal(faith.ok,true);
assert.equal(gameRules.effectiveAC(faith.state,faith.state.actors[0]),readyBuffs.ac+2);
assert.equal(faith.state.actors[0].concentration.spellId,'planner-spell-18');
assert.equal(gameRules.encounterCommand(faith.state,{actorId:'auto-hero',type:'end-concentration'}).state.activeEffects.length,0);
const strider=buff(buffState,19,'auto-hero');assert.equal(strider.ok,true);
assert.equal(gameRules.effectiveSpeed(strider.state,strider.state.actors[0]),readyBuffs.speed+10);
assert.equal(strider.state.turn.movementRemaining,readyBuffs.speed+10);
const hold=buff(buffState,20,'foe',{}, {save:{d20:1}});
assert.equal(hold.ok,true);assert.ok(hold.state.actors[1].conditions.includes('paralyzed'));
const holdFoe=endHero(hold.state);
const repeat=gameRules.encounterCommand(holdFoe,{actorId:'foe',type:'resolve-end-effects'},{effects:{'auto-hero:planner-spell-20':{d20:20}}});
assert.equal(repeat.ok,true);assert.equal(repeat.state.actors[1].conditions.includes('paralyzed'),false);
const notHumanoid=gameRules.createEncounter({actors:[readyBuffs,{...buffTarget,creatureType:'beast'}],grid:{width:10,height:10}});
refused(buff(notHumanoid,20,'foe',{}, {save:{d20:1}}),'invalid-creature-type',notHumanoid);
const grasp=buff(buffState,17,'foe',{}, {d20:18,damage:[2,2]});
assert.equal(grasp.ok,true);
const withdrawal=gameRules.encounterCommand(grasp.state,{actorId:'auto-hero',type:'move',destination:{x:1,y:2}});
assert.equal(withdrawal.ok,true);assert.equal(withdrawal.state.pendingMovement,undefined);
console.log('PASS: imported concentration buffs, Longstrider movement, Hold Person repeat saves and Shocking Grasp opportunity suppression');

const monsterState=gameRules.createEncounter({actors:[{...readyBuffs,spellSlots:[4,3,2,1,1,0,0,0,0],spellSlotMaximums:[4,3,2,1,1,0,0,0,0]},{...buffTarget,creatureType:'beast'}],grid:{width:10,height:10}});
const monster=buff(monsterState,21,'foe',{}, {save:{d20:1}});assert.equal(monster.ok,true);assert.ok(monster.state.actors[1].conditions.includes('paralyzed'));
assert.equal(monster.state.actors[0].spellSlots[4],0);
const fullToll=buff(buffState,22,'foe',{}, {save:{d20:1},damage:[8,8]});assert.equal(fullToll.ok,true);assert.equal(fullToll.state.actors[1].hp,14);
assert.equal(buff(buffState,22,'foe',{}, {save:{d20:1},damage:[9,8]}).ok,false);
const injuredState=gameRules.createEncounter({actors:[readyBuffs,{...buffTarget,hp:29}],grid:{width:10,height:10}});
const injuredToll=buff(injuredState,22,'foe',{}, {save:{d20:1},damage:[12,12]});assert.equal(injuredToll.ok,true);assert.equal(injuredToll.state.actors[1].hp,5);
const savedToll=buff(injuredState,22,'foe',{}, {save:{d20:20}});assert.equal(savedToll.ok,true);assert.equal(savedToll.state.actors[1].hp,29);
const healingState=gameRules.createEncounter({actors:[{...readyBuffs,hp:1},...Array.from({length:6},(_,i)=>({...buffTarget,id:'ally'+i,team:'party',hp:1,position:{x:3,y:i},initiative:10-i}))],grid:{width:10,height:10}});
const healMany=(ids,slotLevel,healing)=>gameRules.encounterCommand(healingState,{actorId:'auto-hero',type:'cast-spell',spellId:'planner-spell-23',targetIds:ids,slotLevel},{healing});
const ids=Array.from({length:6},(_,i)=>'ally'+i);const healed=healMany(ids,3,[4,4]);assert.equal(healed.ok,true);assert.ok(healed.state.actors.slice(1).every(a=>a.hp===12));assert.equal(healed.state.turn.bonusActionAvailable,false);assert.equal(healed.state.turn.actionAvailable,true);
assert.equal(healed.state.actors[0].spellSlots[2],1);
const upHealed=healMany(ids,4,[4,4,4]);assert.equal(upHealed.ok,true);assert.ok(upHealed.state.actors.slice(1).every(a=>a.hp===16));
refused(healMany([...ids,'auto-hero'],3,[4,4]),'invalid-spell-targets',healingState);
refused(healMany(['ally0','ally0'],3,[4,4]),'invalid-spell-targets',healingState);
console.log('PASS: Hold Monster non-humanoid targeting, Toll the Dead health-dependent die, Mass Healing Word six-target limit and upcasting');
const invisCaster={...readyBuffs,attacks:[blade]};
const invisState=gameRules.createEncounter({actors:[invisCaster,buffTarget],grid:{width:10,height:10}});
const invisible=buff(invisState,24,'auto-hero');
assert.equal(invisible.ok,true);assert.ok(invisible.state.actors[0].conditions.includes('invisible'));assert.equal(invisible.state.actors[0].concentration.spellId,'planner-spell-24');
const advanceHero=s=>gameRules.encounterCommand(endHero(s),{actorId:'foe',type:'end-turn'}).state;
const invisibleTurn=advanceHero(invisible.state);
const invisibleAttack=gameRules.encounterCommand(invisibleTurn,{actorId:'auto-hero',type:'attack',targetId:'foe',attackId:'blade'},{d20:1,secondD20:1});
assert.equal(invisibleAttack.ok,true);assert.equal(invisibleAttack.events[0].mode,'advantage');assert.equal(invisibleAttack.state.actors[0].conditions.includes('invisible'),false);assert.equal(invisibleAttack.state.actors[0].concentration,null);
assert.ok(invisibleAttack.events.some(e=>e.reason==='offensive-action'));
const invisibleSpell=buff(invisibleTurn,22,'foe',{}, {save:{d20:20}});assert.equal(invisibleSpell.ok,true);assert.equal(invisibleSpell.state.actors[0].conditions.includes('invisible'),false);
const greater=buff(invisState,25,'auto-hero');assert.equal(greater.ok,true);assert.ok(greater.state.actors[0].conditions.includes('invisible'));
const greaterAttack=gameRules.encounterCommand(advanceHero(greater.state),{actorId:'auto-hero',type:'attack',targetId:'foe',attackId:'blade'},{d20:1,secondD20:1});assert.equal(greaterAttack.ok,true);assert.ok(greaterAttack.state.actors[0].conditions.includes('invisible'));
const multiple=gameRules.encounterCommand(invisState,{actorId:'auto-hero',type:'cast-spell',spellId:'planner-spell-24',targetIds:['auto-hero','foe'],slotLevel:3});assert.equal(multiple.ok,true);assert.ok(multiple.state.actors.every(a=>a.conditions.includes('invisible')));
const foeOffense=gameRules.encounterCommand(endHero(multiple.state),{actorId:'foe',type:'attack',targetId:'auto-hero',attackId:'blade'},{d20:1});assert.equal(foeOffense.ok,true);assert.ok(foeOffense.state.actors[0].conditions.includes('invisible'));assert.equal(foeOffense.state.actors[1].conditions.includes('invisible'),false);assert.equal(foeOffense.state.actors[0].concentration.spellId,'planner-spell-24');
const shieldState=gameRules.createEncounter({actors:[invisCaster,{...buffTarget,shieldSpell:true,spellSlots:[1]}],grid:{width:10,height:10}});
const veiled=buff(shieldState,24,'foe');assert.equal(veiled.ok,true);
const hitVeil=gameRules.encounterCommand(advanceHero(veiled.state),{actorId:'auto-hero',type:'attack',attackId:'blade',targetId:'foe'},{d20:18,secondD20:18,damage:[4]});assert.equal(hitVeil.ok,true);assert.ok(hitVeil.state.pendingDefense);
const shieldUsed=gameRules.encounterCommand(hitVeil.state,{actorId:'foe',type:'defense-reaction',choice:'shield'});assert.equal(shieldUsed.ok,true);assert.equal(shieldUsed.state.actors[1].conditions.includes('invisible'),false);assert.equal(shieldUsed.state.actors[0].concentration,null);
console.log('PASS: imported Invisibility, attack and spell termination, independent upcast targets, Greater Invisibility and Shield reaction termination');



caster.derived.spellcasting.spellEntries[0].modifiers=[{kind:'damage-bonus'}];
assert.equal(gameRules.importCharacter(caster,opts).coverage.unsupportedSpells[0].name,'Fire Bolt');

const catalogue=JSON.parse(html.match(/const MASTERY_WEAPONS=(\{[^\n]+\});/)[1]);
const items=JSON.parse(html.match(/const ITEM_PREVIEW_METADATA=(\{[^\n]+\});/)[1]);
const refStats=JSON.parse(html.match(/const EQUIPMENT_REFERENCE_STATS=(\{[^\n]+\});/)[1]);
const weaponContext=vm.createContext({MASTERY_WEAPONS:catalogue,ITEM_PREVIEW_METADATA:items,EQUIPMENT_REFERENCE_STATS:refStats,state:{gearSlots:{}},equipmentTraining:()=>({martial:true,feats:new Set()}),masteryGroups:()=>[{picked:Object.keys(catalogue)}],subOf:()=>null,hasFeat:()=>false,sign:n=>n>=0?'+'+n:String(n)});
vm.runInContext(html.slice(html.indexOf('function canonicalMasteryWeapon('),html.indexOf('function reviewAttackRows(')),weaponContext);
const weaponDerived={counts:{fighter:1},m:{str:0,dex:4},score:{str:10,dex:18},prof:2};
let verifiedWeapons=0;
for(const name of Object.keys(catalogue)){
 weaponContext.state.gearSlots={main:name,offhand:'',armor:''};
 const realRows=JSON.parse(JSON.stringify(weaponContext.weaponRows(weaponDerived))).map(r=>({name:r.name,hand:r.hand,kind:r.kind,mode:r.mode,range:r.range,attackBonus:r.hit,damage:r.damage,mastery:r.mastery||null,extraAttack:!!r.extra,notes:r.info}));
 const input=JSON.parse(JSON.stringify(snapshot));input.derived.attacks=realRows;
 const current=gameRules.importCharacter(input,opts);
 if(name==='Lance'){assert.equal(current.coverage.unsupportedAttacks[0].name,'Lance');continue;}
 assert.equal(current.coverage.unsupportedAttacks.length,0,name+' '+JSON.stringify(current.coverage.unsupportedAttacks));
 assert.ok(current.actor.attacks.some(a=>!a.unarmed),name);verifiedWeapons++;
}
assert.equal(verifiedWeapons,Object.keys(catalogue).length-1);
console.log('PASS: '+verifiedWeapons+' weapon catalogue entries and staff aliases via actual planner row generator; mounted Lance explicitly deferred');

console.log('PASS: automatic weapon bindings, Light alternatives, fixed damage, heavy/loading and Great Weapon Fighting; 26 spell imports and component gates');
}

assert.equal(output.schemaVersion,2);
assert.equal(output.derived.sourceInfo.derivedValuesAreSnapshots,true);
assert.equal(output.derived.completeness.hasClass,true);
assert.equal(output.derived.spellcasting.knownSpellEntries[0].level,0);
assert.equal(output.derived.spellcasting.knownSpellEntries[0].rules.available,true);
assert.equal(output.derived.spellcasting.knownSpellEntries[0].mechanics.available,true);
assert.equal(output.derived.spellcasting.knownSpellEntries[0].mechanics.level,0);
assert.equal(output.derived.spellcasting.knownSpellEntries[0].mechanics.damage,null);
assert.equal(output.derived.spellcasting.knownSpellEntries[0].mechanics.savingThrow,null);
assert.equal(ctx.exportSpellMetadata(null).available,false);
assert.equal(ctx.exportSpellMetadata({level:2,school:'E',ritual:true,concentration:false}).ritual,true);
assert.equal(ctx.exportSpellMetadata({level:2,school:'E',ritual:true,concentration:false}).concentration,false);

assert.equal(output.derived.features[0].rules.available,true);
assert.equal(output.derived.features[0].interpretationStatus,'verified-basic-timing');
assert.equal(output.derived.features[0].actionEconomy,'passive');
assert.equal(output.derived.features[0].mechanicalClassification,'damage-modifier');
assert.equal(ctx.exportFeatureMechanics('Unknown Feature').actionEconomy,null);
assert.equal(ctx.exportFeatureMechanics('Cunning Action').actionEconomy,'bonus-action');
assert.equal(ctx.exportFeatureMechanics('Uncanny Dodge').actionEconomy,'reaction');
for(const [level,actionSurge,secondWind] of [[1,null,2],[2,1,2],[4,1,3],[10,1,4],[17,2,4]]){
 const surge=ctx.exportFeatureMechanics('Action Surge',{fighter:level},'fighter');
 assert.equal(surge.uses?.maximum??null,actionSurge);
 assert.equal(ctx.exportFeatureMechanics('Second Wind',{fighter:level},'fighter').uses.maximum,secondWind);
}
assert.equal(ctx.exportFeatureMechanics('Second Wind',{fighter:10},'fighter').uses.remaining,null);
assert.equal(ctx.exportFeatureMechanics('Second Wind',{fighter:10},'cleric').uses,null);
for(const [level,uses] of [[1,2],[2,2],[3,3],[6,4],[12,5],[17,6],[20,6]]){
 const rage=ctx.exportFeatureMechanics('Rage',{barbarian:level},'barbarian');
 assert.equal(rage.uses.maximum,uses);
 assert.equal(rage.uses.remaining,null);
 assert.equal(rage.actionEconomy,'bonus-action');
}
assert.equal(ctx.exportFeatureMechanics('Rage',{barbarian:17},'fighter').uses,null);
for(const level of [2,3,5,10,20]){
 const focus=ctx.exportFeatureMechanics("Monk's Focus",{monk:level},'monk');
 assert.equal(focus.uses.maximum,level);
 assert.equal(focus.uses.remaining,null);
}
for(const [level,cha,uses,recharge] of [[1,0,1,'long-rest'],[4,3,3,'long-rest'],[5,4,4,'short-or-long-rest'],[10,5,5,'short-or-long-rest']]){
 const inspiration=ctx.exportFeatureMechanics('Bardic Inspiration',{bard:level},'bard',{cha});
 assert.equal(inspiration.uses.maximum,uses);
 assert.equal(inspiration.recharge,recharge);
}
assert.equal(ctx.exportFeatureMechanics("Monk's Focus",{monk:10},'bard').uses,null);
for(const [level,uses] of [[2,2],[5,2],[6,3],[17,3],[18,4],[20,4]]){
 assert.equal(ctx.exportFeatureMechanics('Channel Divinity',{cleric:level},'cleric').uses.maximum,uses);
}
for(const [level,uses] of [[2,2],[5,2],[6,3],[16,3],[17,4],[20,4]]){
 assert.equal(ctx.exportFeatureMechanics('Wild Shape',{druid:level},'druid').uses.maximum,uses);
}
assert.equal(ctx.exportFeatureMechanics('Wild Shape',{druid:20},'cleric').uses,null);
const invalid=ctx.exportConsistencyChecks({...d,counts:{rogue:2}},output.derived.abilities,output.derived.skills,output.derived.features,output.derived.attacks,output.derived.spellcasting.knownSpellEntries);
assert.equal(invalid.passed,false);
assert.ok(invalid.failed.includes('classLevelSum'));
const wrongAbilities=JSON.parse(JSON.stringify(output.derived.abilities));
wrongAbilities.dexterity.modifier=99;
const badMath=ctx.exportConsistencyChecks(d,wrongAbilities,output.derived.skills,output.derived.features,output.derived.attacks,output.derived.spellcasting.knownSpellEntries);
assert.ok(badMath.failed.includes('abilityModifiersMatchDerived'));
const invalidResources=ctx.exportConsistencyChecks(d,output.derived.abilities,output.derived.skills,[{...output.derived.features[0],uses:{maximum:-1,remaining:null}}],output.derived.attacks,output.derived.spellcasting.knownSpellEntries);
assert.ok(invalidResources.failed.includes('resourceCapacityValid'));
const invalidSpell=ctx.exportConsistencyChecks(d,output.derived.abilities,output.derived.skills,output.derived.features,output.derived.attacks,[{source:'rogue',name:'Invalid',level:10}]);
assert.ok(invalidSpell.failed.includes('spellLevelsValid'));
assert.equal(output.derived.rulesCoverage.features.verifiedMechanics,1);
assert.equal(output.derived.rulesCoverage.features.unclassifiedMechanics.length,0);
assert.equal(output.derived.rulesCoverage.features.withDescription,1);
assert.equal(output.derived.rulesCoverage.spells.withDescription,1);
assert.equal(output.derived.abilities.dexterity.modifier,4);
assert.equal(output.derived.abilities.dexterity.savingThrow,6);
assert.equal(output.derived.skills.stealth.modifier,8);
assert.equal(output.derived.skills.stealth.expertise,true);
assert.equal(output.derived.combat.armorClass,15);
assert.equal(output.derived.consistency.passed,true);
assert.deepEqual(output.derived.consistency.failed,[]);
assert.equal(output.derived.attacks[0].attackBonus,6);
assert.equal(output.derived.attacks[0].mastery,'Nick');
assert.deepEqual(output.derived.languages.known,['Common','Elvish']);
assert.deepEqual(output.derived.spellcasting.selectedSpells.rogue,['Mage Hand']);
assert.ok(Array.isArray(output.derived.proficiencies.tools));
assert.equal(output.derived.equipment.items.starting[0].name,'Dagger');
assert.equal(output.derived.equipment.items.starting[0].weightPounds,1);
// Integration-style export fixtures: change the same state/derived inputs used by the planner.
state.plan=['rogue','fighter'];
d.counts={rogue:1,fighter:1};
d.prof=2;
d.ac=18;
d.initiative=4;
d.speed=35;
d.speeds={walk:35};
state.gearSlots={armor:'Chain Mail',offhand:'Shield'};
state.purchases=[{item:'dagger',qty:2}];
const multiclass=JSON.parse(JSON.stringify(ctx.characterExportV2()));
assert.equal(multiclass.derived.identity.level,2);
assert.equal(multiclass.derived.classLevels.fighter,1);
assert.equal(multiclass.derived.classLevels.rogue,1);
assert.equal(multiclass.derived.combat.armorClass,18);
assert.equal(multiclass.derived.combat.speed,35);
assert.equal(multiclass.derived.equipment.equipped.offhand,'Shield');
assert.equal(multiclass.derived.equipment.items.equipped.find(x=>x.slot==='offhand').name,'Shield');
assert.equal(multiclass.derived.equipment.items.equipped.find(x=>x.slot==='armor').name,'Chain Mail');
assert.equal(multiclass.derived.equipment.items.purchased[0].quantity,2);
assert.equal(multiclass.derived.consistency.passed,true);
state.plan=['rogue'];
d.counts={rogue:1};
d.ac=15;
d.speed=30;
d.speeds={walk:30};
state.gearSlots={armor:'',offhand:''};
state.purchases=[];
// Spellcaster fixture: ensure exported save DC, spell attack and slots reflect derived sources.
state.plan=['wizard','wizard','wizard','wizard','wizard'];
d.counts={wizard:5};
d.prof=3;
d.score.int=18;
d.m.int=4;
state.spells={wizard:['Mage Hand']};
castingRows=[{ability:'int',dc:15,names:['Wizard']}];
spellSlots={slots:[4,3,2]};
const caster=JSON.parse(JSON.stringify(ctx.characterExportV2()));
assert.equal(caster.derived.spellcasting.sources[0].saveDC,15);
assert.equal(caster.derived.spellcasting.sources[0].spellAttackBonus,7);
assert.deepEqual(caster.derived.spellcasting.sources[0].sources,['Wizard']);
assert.deepEqual(caster.derived.spellcasting.slots.slots,[4,3,2]);
assert.equal(caster.derived.abilities.intelligence.modifier,4);
assert.equal(caster.derived.identity.level,5);
assert.equal(caster.derived.consistency.passed,true);
assert.equal(caster.derived.spellcasting.knownSpellEntries[0].source,'wizard');
assert.equal(caster.derived.spellcasting.knownSpellEntries[0].name,'Mage Hand');
// Exercise the real export button handler with a minimal browser download surface.
const exportStart=html.indexOf('function exportBuild(){');
const exportEnd=html.indexOf('\nlet characterFolder=',exportStart);
assert.ok(exportStart>=0&&exportEnd>exportStart);
let clicked=0,appended=0,removed=0,notification='',downloadName='';
const exportContext=vm.createContext({
 characterExportV2:()=>({derived:{consistency:{passed:false,failed:['classLevelSum']}}}),
 Blob:class{constructor(parts,options){this.parts=parts;this.options=options;}},
 URL:{createObjectURL:()=> 'blob:test',revokeObjectURL:()=>{}},
 document:{createElement:()=>({click(){clicked++;},remove(){removed++;},set download(value){downloadName=value;},set href(value){}}),body:{append(){appended++;}}},
 state:{name:'Test Wizard'},setTimeout:fn=>fn(),notify:message=>{notification=message;}
});
vm.runInContext(html.slice(exportStart,exportEnd),exportContext);
exportContext.exportBuild();
assert.equal(clicked,1);
assert.equal(appended,1);
assert.equal(removed,1);
assert.equal(downloadName,'Test-Wizard-2024.json');
assert.match(notification,/consistency warnings: classLevelSum/);
// Success path and filename sanitization through the same download handler.
exportContext.characterExportV2=()=>({derived:{consistency:{passed:true,failed:[]}}});
exportContext.state.name='A/B: C*';
exportContext.exportBuild();
assert.equal(clicked,2);
assert.equal(appended,2);
assert.equal(removed,2);
assert.equal(downloadName,'A-B-C--2024.json');
assert.equal(notification,'Character exported.');
// Missing name uses a safe default filename.
exportContext.state.name='  ';
exportContext.exportBuild();
assert.equal(downloadName,'character-2024.json');
assert.equal(clicked,3);
console.log('PASS: versioned character export exposes readable derived statistics');

// Structured capacity and basic recovery; equal names from different classes remain separate.
const mechanic=(name,levels,id,mods={},sub=null)=>JSON.parse(JSON.stringify(ctx.exportFeatureMechanics(name,levels,id,mods,sub)));
for(const [name,levels,id,maximum,short] of [
 ['Rage',{barbarian:6},'barbarian',4,'one'],
 ['Second Wind',{fighter:10},'fighter',4,'one'],
 ['Action Surge',{fighter:17},'fighter',2,'all'],
 ['Indomitable',{fighter:13},'fighter',2,'none'],
 ['Channel Divinity',{cleric:18},'cleric',4,'one'],
 ['Channel Divinity',{paladin:3},'paladin',2,'one'],
 ['Channel Divinity',{paladin:11},'paladin',3,'one'],
 ['Wild Shape',{druid:17},'druid',4,'one'],
 ["Monk's Focus",{monk:10},'monk',10,'all'],
 ['Lay on Hands',{paladin:11},'paladin',55,'none'],
 ['Font of Magic',{sorcerer:7},'sorcerer',7,'none']
]){
 const f=mechanic(name,levels,id);
 assert.equal(f.uses.maximum,maximum,name);
 assert.equal(f.recovery.shortRest.mode,short,name);
 assert.equal(f.recovery.shortRest.amount,short==='all'?null:short==='one'?1:0,name);
 assert.equal(f.recovery.longRest.mode,'all',name);
}
assert.deepEqual(mechanic('Font of Magic',{sorcerer:7},'sorcerer').recovery.additional,[{trigger:'short-rest',mode:'fixed',amount:3,limitPerLongRest:1,source:'Sorcerous Restoration'}]);
assert.equal(mechanic('Bardic Inspiration',{bard:4},'bard',{cha:3}).recovery.shortRest.mode,'none');
assert.equal(mechanic('Bardic Inspiration',{bard:5},'bard',{cha:3}).recovery.shortRest.mode,'all');
for(const [id,sub] of [['fighter','Psi Warrior'],['rogue','Soulknife']]){
 for(const [level,count,sides] of [[3,4,6],[5,6,8],[9,8,8],[11,8,10],[13,10,10],[17,12,12]]){
  const f=mechanic('Psionic Power',{[id]:level},id,{},sub);
  assert.equal(f.uses.maximum,count);assert.equal(f.uses.dieSides,sides);
  assert.equal(f.recovery.shortRest.amount,1);
 }
 assert.equal(mechanic('Psionic Power',{[id]:20},id,{},'Other').uses,null);
}
const pools=JSON.parse(JSON.stringify(ctx.exportResources([
 {...mechanic('Channel Divinity',{cleric:6},'cleric'),name:'Channel Divinity',classId:'cleric'},
 {...mechanic('Channel Divinity',{paladin:3},'paladin'),name:'Channel Divinity',classId:'paladin'},
 {...mechanic('Channel Divinity',{cleric:6},'cleric'),name:'Channel Divinity',classId:'cleric'}
])));
assert.deepEqual(pools.map(p=>[p.id,p.maximum]),[['cleric:channel divinity',3],['paladin:channel divinity',2]]);
ctx.D.spells.push(...[['Circle of Death',6],['Eyebite',6],['Forcecage',7],['Demiplane',8],['Foresight',9]].map(([name,level])=>({name,level,classes:['Warlock']})));
for(const [level,unlocked] of [[10,0],[11,1],[12,1],[13,2],[15,3],[17,4],[20,4]]){
 const a=JSON.parse(JSON.stringify(ctx.exportMysticArcanum(level,['Circle of Death','Forcecage','Demiplane','Foresight'])));
 assert.equal(a.entries.length,unlocked);
 assert.equal(a.retainedIneligible.length,4-unlocked);
 assert.ok(a.entries.every(e=>e.status==='selected'&&!e.consumesSpellSlot&&e.maximum===1&&e.recovery.longRest.mode==='all'));
}
const conflicts=JSON.parse(JSON.stringify(ctx.exportMysticArcanum(11,['Circle of Death','Eyebite','Mage Hand'])));
assert.equal(conflicts.entries[0].status,'conflicting-selections');
assert.equal(conflicts.entries[0].selectedSpell,null);
assert.deepEqual(conflicts.retainedIneligible,['Mage Hand']);
assert.equal(ctx.exportMysticArcanum(11,[]).entries[0].status,'unselected');
ctx.BUNDLED_REFERENCE_ENTRIES['feature:warlock:11:mystic arcanum']=['Sixth-level spell.'];
assert.equal(ctx.exportRulesDescription('feature','Mystic Arcanum',{owner:'Warlock',level:11,ambiguous:true}).referenceKey,'feature:warlock:11:mystic arcanum');
assert.equal(ctx.exportRulesDescription('feature','Sneak Attack',{owner:'Rogue',level:3,ambiguous:true}).available,false);
assert.equal(caster.derived.equipment.currency.remainingCopper,400);
assert.equal(caster.derived.spellcasting.slotPools.standard[0].maximum,4);
console.log('PASS: structured recovery, subclass-specific dice, Arcanum thresholds, contextual references and currency');

const arcanumIssues=JSON.parse(JSON.stringify(ctx.exportMysticArcanum(11,['Circle of Death','Eyebite','Mage Hand','Not a spell'])));
assert.deepEqual(arcanumIssues.selectionIssues,[
 {name:'Not a spell',reason:'unknown-spell'},
 {name:'Mage Hand',reason:'not-warlock-spell'},
 {spellLevel:6,reason:'multiple-selections',names:['Circle of Death','Eyebite']}
]);
assert.deepEqual(arcanumIssues.retainedIneligible,['Mage Hand','Not a spell']);
assert.deepEqual(JSON.parse(JSON.stringify(ctx.exportMysticArcanum(17,['Circle of Death','Forcecage','Demiplane','Foresight']))).selectionIssues,[]);
console.log('PASS: Mystic Arcanum exposes unknown, off-list and conflicting choices without silently discarding them');

const fireball=JSON.parse(JSON.stringify(ctx.exportSpellMetadata({level:3,damage:['fire'],savingThrow:['dexterity'],duration:[{type:'instant'}]})));
assert.deepEqual(fireball.damage,{types:['fire'],dice:null,bonus:null});
assert.deepEqual(fireball.savingThrow,{abilities:['dexterity'],dc:null,onSuccess:null});
assert.equal(fireball.concentration,false);
const fireBolt=JSON.parse(JSON.stringify(ctx.exportSpellMetadata({level:0,attack:['R'],damage:['fire']})));
assert.deepEqual(fireBolt.attackType,['R']);
assert.equal(fireBolt.scaling,null);
const concentrating=ctx.exportSpellMetadata({duration:[{type:'timed',concentration:true}]});
assert.equal(concentrating.concentration,true);
assert.equal(ctx.exportSpellMetadata({duration:[{type:'instant'}]}).concentration,false);
console.log('PASS: source-grounded spell attack, damage, saving throw and concentration metadata');

const verifiedFireBolt=ctx.exportSpellMetadata({name:'Fire Bolt',level:0,damage:['fire'],attack:['R']});
assert.deepEqual(JSON.parse(JSON.stringify(verifiedFireBolt.damage.dice)),{count:1,sides:10});
assert.deepEqual(Array.from(verifiedFireBolt.scaling.steps,x=>x.count),[1,2,3,4]);
assert.deepEqual(Array.from(verifiedFireBolt.scaling.steps,x=>x.level),[1,5,11,17]);
const verifiedFireball=ctx.exportSpellMetadata({name:'Fireball',level:3,damage:['fire'],savingThrow:['dexterity']});
assert.deepEqual(JSON.parse(JSON.stringify(verifiedFireball.damage.dice)),{count:8,sides:6});
assert.equal(verifiedFireball.scaling.baseSlotLevel,3);
assert.equal(verifiedFireball.scaling.additionalDicePerLevel,1);
assert.equal(ctx.exportSpellMetadata({name:'Unverified Spell',damage:['fire']}).damage.dice,null);
console.log('PASS: allowlisted cantrip and spell-slot dice scaling; unknown spells remain explicitly unverified');

const plain=x=>JSON.parse(JSON.stringify(x));
const cantripCases=[
 ['Acid Splash','acid',6,'dexterity','none'],['Chill Touch','necrotic',10,null,null],
 ['Poison Spray','poison',12,null,null],['Ray of Frost','cold',8,null,null],
 ['Sacred Flame','radiant',8,'dexterity','none'],['Shocking Grasp','lightning',8,null,null],
 ['Produce Flame','fire',8,null,null],['Mind Sliver','psychic',6,'intelligence','none'],
 ['Toll the Dead','necrotic',8,'wisdom','none']
];
for(const [name,type,sides,save,onSuccess] of cantripCases){
 const m=plain(ctx.exportSpellMetadata({name,level:0,damage:[type],...(save?{savingThrow:[save]}:{})}));
 assert.equal(m.numericalStatus,'verified-base-formula',name);
 assert.deepEqual(m.damage.dice,{count:1,sides},name);
 assert.deepEqual(m.scaling.steps,[{level:1,count:1},{level:5,count:2},{level:11,count:3},{level:17,count:4}],name);
 assert.equal(m.scaling.diceSides,sides,name);
 assert.equal(m.savingThrow?.onSuccess??null,onSuccess,name);
}
const toll=plain(ctx.exportSpellMetadata({name:'Toll the Dead',level:0,damage:['necrotic']}));
assert.deepEqual(toll.damage.conditionalDice,[{condition:'target-missing-hit-points',dice:{count:1,sides:12}}]);
const blast=plain(ctx.exportSpellMetadata({name:'Eldritch Blast',level:0,damage:['force'],attack:['R']}));
assert.equal(blast.damage.scope,'per-beam');
assert.deepEqual(blast.damage.dice,{count:1,sides:10});
assert.equal(blast.scaling.appliesTo,'beam-count');
assert.deepEqual(blast.scaling.steps.map(x=>x.count),[1,2,3,4]);
const missile=plain(ctx.exportSpellMetadata({name:'Magic Missile',level:1,damage:['force']}));
assert.deepEqual(missile.damage,{types:['force'],dice:{count:1,sides:4},bonus:1,scope:'per-dart'});
assert.deepEqual(missile.scaling,{kind:'spell-slot-level',baseSlotLevel:1,appliesTo:'dart-count',baseCount:3,additionalCountPerLevel:1});
for(const [name,level,count,sides,save] of [
 ['Fireball',3,8,6,'dexterity'],['Lightning Bolt',3,8,6,'dexterity'],
 ['Burning Hands',1,3,6,'dexterity'],['Thunderwave',1,2,8,'constitution'],
 ['Guiding Bolt',1,4,6,null],['Inflict Wounds',1,2,10,'constitution']
]){
 const m=plain(ctx.exportSpellMetadata({name,level,damage:['test'],...(save?{savingThrow:[save]}:{})}));
 assert.deepEqual(m.damage.dice,{count,sides},name);
 assert.equal(m.scaling.baseSlotLevel,level,name);
 assert.equal(m.scaling.additionalDicePerLevel,1,name);
 assert.equal(m.savingThrow?.onSuccess??null,save?'half':null,name);
}
for(const [name,level,sides,additional] of [['Cure Wounds',1,8,2],['Healing Word',1,4,2],['Mass Healing Word',3,4,1]]){
 const m=plain(ctx.exportSpellMetadata({name,level}));
 assert.deepEqual(m.healing,{dice:{count:2,sides},bonus:{kind:'spellcasting-ability-modifier'}},name);
 assert.equal(m.damage,null,name);
 assert.equal(m.scaling.appliesTo,'healing',name);
 assert.equal(m.scaling.additionalDicePerLevel,additional,name);
 assert.equal(m.scaling.baseSlotLevel,level,name);
}
for(const spell of [{name:'Fire Bolt',level:1,damage:['fire']},{name:'toString',level:0,damage:['fire']},{name:'Unknown Spell',level:3,damage:['fire']}]){
 const m=ctx.exportSpellMetadata(spell);
 assert.equal(m.numericalStatus,'unverified');
 assert.equal(m.damage.dice,null);
 assert.equal(m.scaling,null);
}
ctx.D.spells.push({name:'Fire Bolt',level:0,damage:['fire'],attack:['R']},{name:'Fireball',level:3,damage:['fire'],savingThrow:['dexterity']});
state.spells={wizard:['Fire Bolt','Fireball']};
const numericalExport=plain(ctx.characterExportV2());
assert.equal(numericalExport.derived.spellcasting.knownSpellEntries[0].mechanics.scaling.kind,'character-level');
assert.equal(numericalExport.derived.spellcasting.knownSpellEntries[1].mechanics.savingThrow.onSuccess,'half');
console.log('PASS: expanded spell formulas, conditional dice, beam/dart counts, healing, and serialized export');

ctx.D.spells.push({name:'Sacred Flame',level:0,damage:['radiant'],savingThrow:['dexterity']},{name:'Lightning Bolt',level:3,damage:['lightning'],savingThrow:['dexterity'],classes:['Wizard']},{name:'Identify',level:1,ritual:true,classes:['Wizard']});
d.prof=3;d.m.int=4;d.m.wis=2;d.m.cha=-1;
sourceRows=[{id:'wizard',name:'Wizard Spellbook',ability:'int',caster:'full'},{id:'wizard-prepared',name:'Wizard Prepared',ability:'int',caster:'wizard-prepared'},{id:'cleric',name:'Cleric',ability:'wis',caster:'full'},{id:'mi-human',name:'Magic Initiate',ability:'cha',caster:'magic-initiate'},{id:'invalid',ability:'cha',invalid:true}];
state.spells={wizard:['Fire Bolt','Lightning Bolt','Identify'], 'wizard-prepared':['Lightning Bolt'],cleric:['Sacred Flame'],'mi-human':['Fire Bolt'],inactive:['Fire Bolt'],invalid:['Fire Bolt'],extra:['Fire Bolt','Lost spell']};
grantRows=[{name:'Fireball',source:'Light Domain',kind:'prepared',originType:'subclass',originId:'cleric:Light',castingAbility:'wis',requiredLevel:5},{name:'Sacred Flame',source:'Elf',kind:'known',originType:'species',originId:'Elf',castingAbility:'cha'},{name:'Mage Hand',source:'Unknown grant',kind:'known'}];
const enriched=plain(ctx.characterExportV2()).derived.spellcasting;
const entry=(source,name)=>enriched.spellEntries.find(e=>e.source===source&&e.name===name);
assert.equal(enriched.spellEntries.length,enriched.knownSpellEntries.length+enriched.automaticGrantEntries.length);
assert.equal(entry('wizard','Fire Bolt').casting.spellAttackBonus,7);
assert.equal(entry('mi-human','Fire Bolt').casting.spellAttackBonus,2);
assert.equal(entry('cleric','Sacred Flame').casting.saveDC,13);
assert.equal(entry('cleric','Sacred Flame').mechanics.savingThrow.dc,13);
assert.equal(entry('Light Domain','Fireball').casting.saveDC,13);
assert.equal(entry('Light Domain','Fireball').originId,'cleric:Light');
assert.equal(entry('Light Domain','Fireball').requiredLevel,5);
assert.equal(entry('Elf','Sacred Flame').casting.saveDC,10);
assert.equal(entry('Unknown grant','Mage Hand').casting.ability,null);
assert.equal(entry('wizard','Lightning Bolt').availability,'spellbook-only');
assert.equal(entry('wizard','Identify').availability,'spellbook-ritual');
assert.equal(entry('wizard-prepared','Lightning Bolt').availability,'eligible-selection');
assert.equal(entry('inactive','Fire Bolt').availability,'inactive-source');
assert.equal(entry('inactive','Fire Bolt').casting.spellAttackBonus,null);
assert.equal(entry('invalid','Fire Bolt').availability,'ineligible-spell');
assert.equal(entry('extra','Fire Bolt').availability,'unassigned-source');
assert.equal(entry('extra','Lost spell').availability,'unknown-spell');
assert.equal(entry('wizard','Fire Bolt').casting.saveDC,null);
assert.equal(entry('cleric','Sacred Flame').casting.spellAttackBonus,null);
d.counts={warlock:11};
state.spells={arcanum:['Circle of Death','Eyebite','Foresight']};
let arc=plain(ctx.characterExportV2()).derived.spellcasting;
assert.equal(arc.knownSpellEntries[0].availability,'conflicting-selection');
assert.equal(arc.knownSpellEntries[0].casting.ability,null);
assert.equal(arc.knownSpellEntries[2].availability,'ineligible-spell');
state.spells={arcanum:['Circle of Death']};
arc=plain(ctx.characterExportV2()).derived.spellcasting;
assert.equal(arc.knownSpellEntries[0].availability,'eligible-selection');
assert.equal(arc.knownSpellEntries[0].casting.ability,'charisma');
console.log('PASS: per-source spellcasting values, automatic grants, spellbook eligibility and retained selections');

const spellEntry=(name,source,sourceType,level,types=[],extra={})=>({name,source,sourceType,level,acquisition:'selected',availability:'eligible-selection',school:'V',range:{type:'point',distance:{type:'feet',amount:120}},mechanics:{damage:types.length?{types}:null,healing:null,attackType:['R'],ritual:false},casting:{ability:'charisma'},...extra});
const effects={subclasses:{wizard:'Evoker',sorcerer:'Draconic',warlock:'Celestial',cleric:'Life'},invocations:{'Agonizing Blast':['Eldritch Blast'],'Repelling Blast':['Eldritch Blast'],'Eldritch Spear':['Eldritch Blast']},blessedStrikes:'Potent Spellcasting',elementalFury:'Potent Spellcasting',draconicAffinity:'Fire'};
const modStats={counts:{wizard:10,sorcerer:6,warlock:6,cleric:14,druid:15},m:{int:4,wis:3,cha:5},prof:6};
const mod=(e,stats=modStats)=>plain(ctx.exportSpellModifiers(e,stats,effects));
const eb=spellEntry('Eldritch Blast','warlock','pact',0,['force']);
assert.deepEqual(mod(eb).map(m=>[m.source,m.kind,m.amount]),[['Agonizing Blast','damage-bonus',5],['Eldritch Spear','range-increase',180],['Repelling Blast','push',10]]);
assert.deepEqual(mod({...eb,source:'mi-human',sourceType:'magic-initiate'}),[]);
assert.deepEqual(mod({...eb,availability:'inactive-source'}),[]);
assert.deepEqual(mod(eb,{...modStats,counts:{warlock:1}}),[]);
const fire=spellEntry('Fireball','wizard-prepared','wizard-prepared',3,['fire']);
assert.deepEqual(mod(fire).map(m=>[m.source,m.amount,m.scope]),[['Empowered Evocation',4,'one-damage-roll-per-cast'],['Elemental Affinity',5,'one-damage-roll-per-cast'],['Radiant Soul',5,'one-target-once-per-turn']]);
assert.deepEqual(mod({...fire,source:'cleric',sourceType:'full'}).map(m=>m.source),['Elemental Affinity','Radiant Soul']);
const sacred=spellEntry('Sacred Flame','cleric','full',0,['radiant']);
assert.deepEqual(mod(sacred).map(m=>[m.source,m.amount]),[['Blessed Strikes',3],['Improved Blessed Strikes',6],['Radiant Soul',5]]);
const frost=spellEntry('Ray of Frost','Circle of the Sea','subclass',0,['cold'],{acquisition:'automatic',originId:'druid:Sea',availability:'granted'});
assert.deepEqual(mod(frost).map(m=>[m.source,m.amount]),[['Elemental Fury',3],['Improved Elemental Fury',300]]);
const heal=spellEntry('Cure Wounds','bard','full',1,[],{mechanics:{healing:{dice:{count:2,sides:8}}}});
assert.deepEqual(mod(heal)[0].formula,{constant:2,slotLevelMultiplier:1});
assert.equal(mod(heal)[0].condition,'cast-with-spell-slot');
const methods=(e,stats=modStats)=>plain(ctx.exportSpellCastingMethods(e,stats));
const grant=(name,source,sourceType,level,extra={})=>spellEntry(name,source,sourceType,level,[],{acquisition:'automatic',availability:'granted',grantKind:'prepared',...extra});
const modes=e=>methods(e).map(m=>m.mode);
assert.deepEqual(modes(eb),['cantrip']);
assert.deepEqual(modes(fire),['spell-slot']);
assert.deepEqual(modes({...fire,availability:'spellbook-only'}),[]);
assert.deepEqual(modes({...fire,availability:'spellbook-ritual'}),['ritual']);
assert.deepEqual(modes({...fire,source:'arcanum',sourceType:'mystic-arcanum',level:6}),['limited-free-use']);
for(const [source,sourceType,expected] of [['mi-human','magic-initiate','limited-free-use'],['touched:x','touched','limited-free-use'],['mastery:1','mastery','at-will'],['signature','signature','limited-free-use']]){
 const m=methods(spellEntry('Magic Missile',source,sourceType,1));
 assert.equal(m[0].mode,'spell-slot');assert.equal(m[1].mode,expected);
 if(sourceType==='signature')assert.equal(m[1].recovery.shortRest.mode,'all');
}
const armor=grant('Mage Armor','Armor of Shadows','invocation',1);
assert.deepEqual(methods(armor),[{mode:'at-will',consumesSpellSlot:false,castLevel:1,target:'self'}]);
assert.equal(methods(grant('Invisibility','One with Shadows','invocation',2))[0].condition,'caster-in-dim-light-or-darkness');
assert.equal(methods(grant('Find Familiar','Pact of the Chain','invocation',1))[0].castingTime.unit,'action');
const familiar=grant('Find Familiar','Wild Companion','class',1,{originId:'druid'});
assert.deepEqual(modes(familiar),['spell-slot','class-resource']);
assert.equal(methods(familiar)[1].resourceId,'druid:wild shape');
const mark=grant("Hunter's Mark",'Ranger','class',1,{originId:'ranger'});
for(const [n,max] of [[1,2],[5,3],[9,4],[13,5],[17,6],[20,6]])assert.equal(methods(mark,{counts:{ranger:n}})[1].maximum,max);
const species=grant('Speak with Animals','Gnome','species',1,{originId:'Gnome',grantPath:['daily','pb']});
assert.equal(methods(species)[1].maximum,6);
const telepathic=grant('Detect Thoughts','Telepathic','feat',2,{originId:'slot1'});
assert.equal(methods(telepathic)[1].requiresComponents,false);
const poolEntry={...telepathic,castingMethods:methods(telepathic)};
assert.equal(ctx.exportSpellUsePools([poolEntry,poolEntry]).length,1);
assert.equal(ctx.exportSpellUsePools([poolEntry])[0].remaining,null);
console.log('PASS: source-scoped spell modifiers, conditional effects, free casting modes and resource identity');

const bundledData=JSON.parse(html.match(/window\.PLANNER_DATA = (.+);\n/)[1]);
const spellRecord=name=>bundledData.spells.find(s=>s.name===name);
const actualSpell=name=>plain(ctx.exportSpellMetadata(spellRecord(name)));
const catalog=Array.from(vm.runInContext('Object.keys(VERIFIED_EXPORT_SPELL_NUMBERS)',ctx));
assert.equal(catalog.length,87);
for(const name of catalog){
 const m=actualSpell(name);
 assert.equal(m.numericalStatus,'verified-base-formula',name);
 assert.ok(m.damage?.dice||m.damage?.components||m.damage?.bonus!=null||m.healing||m.temporaryHitPoints,name);
}
for(const [name,count,sides,level,inc,save] of [
 ['Dissonant Whispers',3,6,1,1,'half'],['Hellish Rebuke',2,10,1,1,'half'],['Ray of Sickness',2,8,1,1,null],
 ['Shatter',3,8,2,1,'half'],['Blight',8,8,4,1,'half'],['Cone of Cold',8,8,5,1,'half'],
 ['Disintegrate',10,6,6,3,'none'],['Circle of Death',8,8,6,2,'half']
]){
 const m=actualSpell(name);assert.deepEqual(m.damage.dice,{count,sides},name);
 assert.equal(m.scaling.baseSlotLevel,level,name);assert.equal(m.scaling.additionalDicePerLevel,inc,name);
 assert.equal(m.savingThrow?.onSuccess??null,save,name);
}
assert.equal(actualSpell('Disintegrate').damage.bonus,40);
assert.equal(actualSpell('Finger of Death').damage.bonus,30);
assert.deepEqual(actualSpell('Ice Storm').damage.components,[{type:'bludgeoning',dice:{count:2,sides:10}},{type:'cold',dice:{count:4,sides:6}}]);
assert.equal(actualSpell('Ice Storm').scaling.damageType,'bludgeoning');
assert.equal(actualSpell('Flame Strike').damage.dice,null);
assert.equal(actualSpell('Flame Strike').scalingStatus,'unverified');
assert.deepEqual(actualSpell('Destructive Wave').damage.components[1].chooseType,['radiant','necrotic']);
assert.equal(actualSpell('Scorching Ray').scaling.baseCount,3);
assert.equal(actualSpell('Scorching Ray').damage.scope,'per-ray');
assert.equal(actualSpell('Chain Lightning').scaling.appliesTo,'target-count');
assert.equal(actualSpell('Chain Lightning').scaling.baseCount,4);
assert.deepEqual(actualSpell('Mass Cure Wounds').healing.dice,{count:5,sides:8});
assert.equal(actualSpell('Heal').healing.bonus,70);
assert.equal(actualSpell('Heal').scaling.additionalAmountPerLevel,10);
for(const [name,sides] of [['Thunderclap',6],['Word of Radiance',6],['Starry Wisp',8]])assert.equal(actualSpell(name).scaling.diceSides,sides);
console.log('PASS: all 87 verified formula entries match bundled spell names and levels; multi-type damage and distinct scaling modes');

const mmNames=['Careful Spell','Distant Spell','Empowered Spell','Extended Spell','Heightened Spell','Quickened Spell','Seeking Spell','Subtle Spell','Transmuted Spell','Twinned Spell'];
const mmStats=n=>({counts:{sorcerer:n},m:{cha:3},prof:3});
for(const [level,maximum] of [[0,0],[1,0],[2,2],[9,2],[10,4],[16,4],[17,6],[20,6]]){
 const p=plain(ctx.exportMetamagicProfile(mmStats(level),[]));assert.equal(p.maximum,maximum);assert.equal(p.resourceMaximum,level>=2?level:0);
}
const over=plain(ctx.exportMetamagicProfile(mmStats(2),['Quickened Spell','Seeking Spell','Subtle Spell']));
assert.equal(over.options.length,0);assert.ok(over.selections.every(e=>e.status==='over-capacity'));
assert.deepEqual(plain(ctx.exportMetamagicProfile(mmStats(2),['Quickened Spell','Quickened Spell','Invalid'])).selections.map(x=>x.status),['eligible','duplicate-option','unknown-option']);
assert.equal(ctx.exportMetamagicProfile(mmStats(1),['Quickened Spell']).selections[0].status,'inactive-source');
const profiles=mmNames.flatMap(name=>plain(ctx.exportMetamagicProfile(mmStats(20),[name])).options);
const eligible=(name,availability='eligible-selection')=>plain(ctx.exportMetamagicForSpell({name,level:spellRecord(name).level,availability,mechanics:actualSpell(name)},mmStats(20),{options:profiles}));
const effectsFor=name=>Object.fromEntries(eligible(name).map(e=>[e.name,e]));
const fireOptions=effectsFor('Fireball');
assert.equal(fireOptions['Careful Spell'].maximumCreatures,3);
assert.equal(fireOptions['Careful Spell'].negatesHalfDamage,true);
assert.equal(fireOptions['Distant Spell'].rangeMultiplier,2);
assert.equal(fireOptions['Empowered Spell'].maximumDice,3);
assert.equal(fireOptions['Empowered Spell'].combinesWithOther,true);
assert.equal(fireOptions['Heightened Spell'].cost,2);
assert.equal(fireOptions['Quickened Spell'].castingTime.unit,'bonus');
assert.equal(fireOptions['Transmuted Spell'].eligibleDamageTypes[0],'fire');
assert.ok(!fireOptions['Seeking Spell']&&!fireOptions['Twinned Spell']);
assert.equal(effectsFor('Fire Bolt')['Seeking Spell'].cost,1);
assert.equal(effectsFor('Cure Wounds')['Distant Spell'].rangeFeet,30);
assert.equal(effectsFor('Hold Person')['Extended Spell'].concentrationSaveAdvantage,true);
assert.equal(effectsFor('Hold Person')['Twinned Spell'].effectiveLevelIncrease,1);
assert.equal(effectsFor('Chain Lightning')['Twinned Spell'].cost,1);
assert.ok(!effectsFor('Scorching Ray')['Twinned Spell']);
assert.deepEqual(effectsFor('Fireball')['Subtle Spell'].materialExceptions,['consumed','specified-cost']);
assert.deepEqual(eligible('Fireball','inactive-source'),[]);
console.log('PASS: all ten Metamagic options, costs, spell eligibility, capacity and inactive selection handling');

for(const spell of bundledData.spells){
 const m=actualSpell(spell.name);
 assert.equal(m.durationProfile.length,spell.duration.length,spell.name);
 assert.deepEqual(m.conditionTags,spell.conditions||[],spell.name);
 assert.equal(m.rangeProfile.kind,spell.range.type==='point'?'point':['cone','emanation','sphere','line','cube'].includes(spell.range.type)?'caster-origin-area':spell.range.type,spell.name);
 assert.equal(m.componentProfile.verbal,spell.components.v===true,spell.name);
 assert.equal(m.durationProfile.some(d=>d.concentration),m.concentration,spell.name);
}
assert.deepEqual(actualSpell('Hold Person').effectRules[0].repeatSave,{timing:'end-of-target-turn',onSuccess:'end-effect'});
assert.equal(actualSpell('Sleep').effectRules[1].trigger,'second-failed-save');
assert.equal(actualSpell('Web').effectRules[0].escape.check,'athletics');
assert.equal(actualSpell('Haste').effectRules.find(e=>e.kind==='apply-condition').trigger,'spell-end');
assert.equal(actualSpell('Lesser Restoration').effectRules[0].kind,'remove-condition');
assert.equal(actualSpell('Fireball').effectRulesStatus,'unverified');
assert.equal(actualSpell('Bless').componentProfile.materialCostCopper,500);
assert.equal(actualSpell('Arcane Lock').componentProfile.materialConsumed,true);
assert.equal(actualSpell('Thunderwave').rangeProfile.kind,'caster-origin-area');
assert.equal(actualSpell('Thunderwave').rangeProfile.distance,null);
assert.equal(actualSpell('Hold Person').durationProfile[0].unit,'minute');
assert.equal(actualSpell('Hold Person').durationProfile[0].concentration,true);
assert.equal(actualSpell('Magic Missile').durationProfile[0].kind,'instant');
assert.equal(actualSpell('Armor of Agathys').temporaryHitPoints.bonus,5);
assert.equal(actualSpell('False Life').scaling.additionalAmountPerLevel,5);
assert.equal(actualSpell('Power Word Kill').damage.dice.count,12);
assert.equal(actualSpell('Power Word Kill').effectRules[0].kind,'instant-death');
assert.equal(actualSpell('Mass Heal').healing.scope,'distributed-total');
assert.equal(actualSpell('Meteor Swarm').damage.components.length,2);
assert.equal(actualSpell('Sorcerous Burst').damage.explodingDice.triggerFace,8);
assert.ok(!effectsFor('Thunderwave')['Distant Spell']);
assert.equal(effectsFor('Meteor Swarm')['Distant Spell'].rangeMultiplier,2);
assert.ok(!effectsFor('Haste')['Empowered Spell']);
assert.equal(mod({...eb,range:{type:'cone',distance:{type:'feet',amount:120}}}).some(e=>e.source==='Eldritch Spear'),false);

// Geometry and event-integrity contract: never confuse a point's reach with a
// caster-origin area, and never flatten separately resolved damage components.
for(const spell of bundledData.spells){
 const m=actualSpell(spell.name),p=m.rangeProfile;
 if(spell.range.type==='point'){
  assert.equal(p.kind,'point',spell.name);
  assert.equal(p.shape,null,spell.name);
  assert.equal(p.areaExtent,null,spell.name);
  assert.equal(p.origin,null,spell.name);
  assert.equal(p.distance?.unit,spell.range.distance?.type??null,spell.name);
  assert.equal(p.distance?.amount,spell.range.distance?.amount??null,spell.name);
 }else if(['cone','emanation','sphere','line','cube'].includes(spell.range.type)){
  assert.equal(p.kind,'caster-origin-area',spell.name);
  assert.equal(p.origin,'caster',spell.name);
  assert.equal(p.shape,spell.range.type,spell.name);
  assert.equal(p.distance,null,spell.name);
  assert.equal(p.areaExtent?.amount,spell.range.distance?.amount??null,spell.name);
 }
 if(m.damage?.components){
  assert.ok(m.damage.components.length>1,spell.name);
  for(const component of m.damage.components){
   assert.ok(component.type||component.chooseType?.length,spell.name);
   assert.ok(Number.isInteger(component.dice?.count)&&component.dice.count>0,spell.name);
   assert.ok(Number.isInteger(component.dice?.sides)&&component.dice.sides>0,spell.name);
  }
 }
 if(m.scaling?.additionalDicePerLevel!=null)assert.ok(Number.isInteger(m.scaling.additionalDicePerLevel)&&m.scaling.additionalDicePerLevel>0,spell.name);
}
assert.equal(actualSpell('Thunderwave').rangeProfile.shape,'cube');
assert.equal(actualSpell('Cone of Cold').rangeProfile.shape,'cone');

assert.deepEqual(actualSpell('Magic Missile').eventProfile,[{kind:'damage',scope:'per-dart',trigger:null,source:'verified-numerical-profile'}]);
assert.equal(actualSpell('Moonbeam').eventProfile[0].scope,'per-save');
assert.equal(actualSpell('Spirit Guardians').eventProfile.filter(e=>e.kind==='damage-trigger').length,3);
assert.ok(actualSpell('Spirit Guardians').eventProfile.some(e=>e.trigger==='creature-ends-turn-in-area'&&e.frequency==='once-per-turn'));
assert.ok(actualSpell('Armor of Agathys').eventProfile.some(e=>e.trigger==='melee-attack-hits-caster-while-temporary-hit-points-remain'));
assert.equal(actualSpell('Witch Bolt').eventProfileStatus,'unverified');
assert.deepEqual(actualSpell('Witch Bolt').eventProfile,[]);
assert.equal(actualSpell('Fireball').eventProfileStatus,'unverified');

for(const spell of bundledData.spells){
 const m=actualSpell(spell.name);
 assert.ok(Array.isArray(m.eventProfile),spell.name);
 const expected=[];
 if(m.damage?.scope)expected.push({kind:'damage',scope:m.damage.scope,trigger:null,source:'verified-numerical-profile'});
 for(const rule of m.effectRules){
  if(rule.kind!=='damage-trigger')continue;
  const triggers=Array.isArray(rule.triggers)?rule.triggers:rule.trigger?[rule.trigger]:[];
  for(const trigger of triggers)expected.push({kind:'damage-trigger',scope:null,trigger,frequency:rule.frequency??null,source:'verified-effect-rule'});
 }
 assert.deepEqual(m.eventProfile,expected,spell.name);
 assert.equal(m.eventProfileStatus,expected.length?'verified-partial':'unverified',spell.name);
 assert.ok(m.eventProfile.every(e=>e.source==='verified-numerical-profile'||e.source==='verified-effect-rule'),spell.name);
}

for(const spell of bundledData.spells){
 const m=actualSpell(spell.name),expected=[];
 for(let i=0;i<m.effectRules.length;i++){
  const rule=m.effectRules[i];
  if(Array.isArray(rule.chooseOne)&&rule.chooseOne.length)expected.push({ruleIndex:i,kind:'choose-one',options:[...rule.chooseOne],source:'verified-effect-rule'});
  if(typeof rule.restriction==='string'&&rule.restriction.startsWith('chosen-'))expected.push({ruleIndex:i,kind:'chosen-restriction',restriction:rule.restriction,source:'verified-effect-rule'});
 }
 assert.deepEqual(m.choiceProfile,expected,spell.name);
 assert.equal(m.choiceProfileStatus,expected.length?'verified-partial':'unverified',spell.name);
}
assert.ok(actualSpell('Lesser Restoration').choiceProfile.some(x=>x.kind==='choose-one'&&x.options.includes('paralyzed')));
assert.ok(actualSpell('Hex').choiceProfile.some(x=>x.restriction==='chosen-ability'));
assert.equal(actualSpell('Fireball').choiceProfileStatus,'unverified');

for(const spell of bundledData.spells){
 const m=actualSpell(spell.name),expected=[];
 if(m.healing?.recurring)expected.push({kind:'healing',timing:m.healing.recurring.timing??null,amount:m.healing.recurring.amount??null,source:'verified-numerical-profile'});
 for(const rule of m.effectRules){
  if(rule.kind==='temporary-hit-points'&&rule.timing)expected.push({kind:'temporary-hit-points',timing:rule.timing,amount:rule.amount??null,source:'verified-effect-rule'});
  if(rule.kind!=='damage-trigger')continue;
  const triggers=Array.isArray(rule.triggers)?rule.triggers:rule.trigger?[rule.trigger]:[];
  for(const trigger of triggers)expected.push({kind:'damage-trigger',timing:trigger,frequency:rule.frequency??null,source:'verified-effect-rule'});
 }
 assert.deepEqual(m.recurringProfile,expected,spell.name);
 assert.equal(m.recurringProfileStatus,expected.length?'verified-partial':'unverified',spell.name);
}
assert.ok(actualSpell('Heroism').recurringProfile.some(x=>x.kind==='temporary-hit-points'&&x.timing==='start-of-target-turn'&&x.amount.kind==='spellcasting-ability-modifier'));
assert.ok(actualSpell('Regenerate').recurringProfile.some(x=>x.kind==='healing'&&x.amount===1&&x.timing==='start-of-target-turn'));
assert.ok(actualSpell('Spirit Guardians').recurringProfile.some(x=>x.timing==='creature-ends-turn-in-area'&&x.frequency==='once-per-turn'));
assert.equal(actualSpell('Witch Bolt').recurringProfileStatus,'unverified');

const modifierKinds=new Set(['roll-bonus','roll-penalty','armor-class-bonus','saving-throw-bonus','speed-bonus','speed-multiplier','damage-reduction']);
for(const spell of bundledData.spells){
 const m=actualSpell(spell.name),expected=[];
 for(let i=0;i<m.effectRules.length;i++){
  const rule=m.effectRules[i];
  if(!modifierKinds.has(rule.kind))continue;
  expected.push({ruleIndex:i,kind:rule.kind,amount:rule.amount??null,dice:rule.dice??null,feet:rule.feet??null,multiplier:rule.multiplier??null,rolls:Array.isArray(rule.rolls)?[...rule.rolls]:[],ability:rule.ability??null,trigger:rule.trigger??null,frequency:rule.frequency??null,restriction:rule.restriction??null,activation:{requiresActiveSpell:true,requiresConcentration:m.concentration===true,concentrationKnown:typeof m.concentration==='boolean',durationProfile:m.durationProfile??null,trigger:rule.trigger??null,restriction:rule.restriction??null,automatic:false},source:'verified-effect-rule'});
 }
 assert.deepEqual(m.modifierProfile,expected,spell.name);
 assert.equal(m.modifierProfileStatus,expected.length?'verified-partial':'unverified',spell.name);
}
assert.ok(actualSpell('Bless').modifierProfile.some(x=>x.kind==='roll-bonus'&&x.dice.count===1&&x.dice.sides===4&&x.rolls.includes('saving-throw')));
assert.ok(actualSpell('Bane').modifierProfile.some(x=>x.kind==='roll-penalty'&&x.trigger==='failed-charisma-save'));
assert.ok(actualSpell('Shield').modifierProfile.some(x=>x.kind==='armor-class-bonus'&&x.amount===5));
assert.ok(actualSpell('Ray of Frost').modifierProfile.some(x=>x.kind==='speed-bonus'&&x.feet===-10));
assert.ok(actualSpell('Resistance').modifierProfile.some(x=>x.kind==='damage-reduction'&&x.frequency==='once-per-turn'));
assert.ok(actualSpell('Bless').modifierProfile.every(x=>x.activation.requiresActiveSpell===true&&x.activation.automatic===false));
assert.ok(actualSpell('Bane').modifierProfile.some(x=>x.activation.trigger==='failed-charisma-save'));
assert.ok(actualSpell('Bless').modifierProfile.every(x=>x.activation.requiresConcentration===true));
assert.ok(actualSpell('Shield').modifierProfile.every(x=>x.activation.requiresConcentration===false));
assert.ok(actualSpell('Bless').modifierProfile.every(x=>Array.isArray(x.activation.durationProfile)&&x.activation.durationProfile.length>0));
assert.ok(actualSpell('Resistance').modifierProfile.some(x=>x.activation.restriction==='chosen-damage-type'));
assert.equal(actualSpell('Fireball').modifierProfileStatus,'unverified');

const serializedCharacter=JSON.parse(JSON.stringify(output));
assert.equal(serializedCharacter.schemaVersion,2);
assert.equal(serializedCharacter.derived.abilities.dexterity.modifier,4);
assert.equal(serializedCharacter.derived.skills.stealth.modifier,8);
assert.equal(serializedCharacter.derived.combat.armorClass,15);
assert.equal(serializedCharacter.derived.consistency.passed,true);
assert.ok(serializedCharacter.derived.spellcasting.knownSpellEntries.every(entry=>entry.mechanics&&typeof entry.mechanics.available==='boolean'));
for(const spell of bundledData.spells){
 const m=actualSpell(spell.name);
 for(const modifier of m.modifierProfile){
  assert.equal(modifier.activation.automatic,false,spell.name);
  assert.equal(modifier.activation.requiresActiveSpell,true,spell.name);
  assert.equal(modifier.activation.requiresConcentration,m.concentration===true,spell.name);
  assert.equal(modifier.activation.concentrationKnown,typeof m.concentration==='boolean',spell.name);
  assert.deepEqual(modifier.activation.durationProfile,m.durationProfile,spell.name);
  assert.equal(modifier.source,'verified-effect-rule',spell.name);
 }
 for(const key of ['eventProfile','choiceProfile','recurringProfile','modifierProfile'])assert.ok(Array.isArray(m[key]),spell.name+' '+key);
}
console.log('PASS: expansion-readiness JSON serialization, core derived-stat access and non-passive spell modifiers');

console.log('PASS: full spell modifier catalog, activation prerequisites and verified-source integrity');

console.log('PASS: complete recurring spell effects catalog parity and unverified recurrence safeguards');

console.log('PASS: bundled spell casting-choice parity and unverified choice safeguards');

console.log('PASS: complete bundled spell event catalog parity, event provenance and unknown-status invariants');

console.log('PASS: distinct verified spell events, repeated trigger frequencies and unknown-event safeguards');

console.log('PASS: point/area geometry invariants, distinct damage components and positive dice scaling');

console.log('PASS: all bundled spell duration, range, component and condition-tag profiles; explicit effect triggers, additional numerical formulas and area-origin restrictions');
