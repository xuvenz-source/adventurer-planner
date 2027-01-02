const assert=require('node:assert/strict');
const fs=require('node:fs');
const rawRules=require('../adventurer-rules.js');let checkpointRegressionCount=0;
// Every resolved real campaign command exercised by this suite must be saveable.
const rules={...rawRules,encounterCommand(...args){
 const result=rawRules.encounterCommand(...args);
 if(result.ok&&rawRules.campaignCheckpointReady(result.state)&&result.state.actors.some(a=>a.id==='adventurer'&&a.team==='party')&&result.state.actors.some(a=>a.team==='enemy')){
  const saved=rawRules.createCampaignSave(result.state,result.events);
  assert.deepEqual(saved.state,JSON.parse(JSON.stringify(result.state)),'checkpoint preserves '+args[1].type);
  checkpointRegressionCount++;
 }
 return result;
}};
const html=fs.readFileSync(require('node:path').join(__dirname,'../combat-sandbox.html'),'utf8');
assert.match(html,/src="\.\/adventurer-rules\.js"/);
assert.match(html,/R\.importCharacter\(snapshot/);
assert.match(html,/R\.createEncounter\(/);
assert.match(html,/R\.encounterCommand\(/);
assert.match(html,/function npcDecision\(\)/);
assert.match(html,/id="death-save"/);
assert.match(html,/boundaryPending\(state,current\)/);
assert.match(html,/a\.hp<=0\|\|a\.dead\)\{b\.classList\.add\('fallen'\)/);
assert.match(html,/cross\.className='death-cross'/);
assert.match(html,/cross\.textContent='✕'/);
assert.match(html,/\.cell \.death-cross\{/);

assert.match(html,/if\(state\.pendingMovement\)\{/);
assert.match(html,/issue\('reaction-pass',\{actorId:choice\.actorId\}\)/);
assert.match(html,/choice\.attackIds\.includes\(p\.id\)&&p\.kind==='melee'/);
assert.match(html,/reactor\.reactionAvailable!==false/);
assert.match(html,/issue\('opportunity-attack',\{actorId:reactor\.id,attackId:legal\[0\]\.id\},attackDice\(legal\[0\],R\.criticalModeFor\(state,reactor\)\)\)/);

assert.match(html,/movementChoice\.actorId!=='adventurer'/);
assert.match(html,/id="opportunity-reaction"/);
assert.match(html,/issue\('opportunity-attack',\{actorId:'adventurer'/);
assert.match(html,/issue\('reaction-pass',\{actorId:'adventurer'\}\)/);

for(const id of ['ally-support','ally-defender','ally-skirmisher','enemy-ogre-a','enemy-ogre-b','enemy-veteran','enemy-boss-a','enemy-boss-b'])assert.ok(html.includes("'"+id+"'"),'missing encounter actor '+id);
assert.match(html,/level:4,proficiencyBonus:2/);
assert.match(html,/This encounter requires a level 4 imported Adventurer/);
assert.match(html,/className:'Cleric 4/);
assert.match(html,/className:'Fighter 4/);
assert.match(html,/className:'Rogue 4/);
assert.match(html,/id:'healing-word'/);
assert.match(html,/id:'cure-wounds'/);
assert.match(html,/issue\('cast-spell',\{spellId:cure.id,targetId:ally.id\}/);
assert.match(html,/\['resolve-end-effects',\{\}/);
assert.match(html,/state\.turn\.deathSaveRequired&&!actor\.dead/);
assert.match(html,/state\.turn\.attacksRemaining\|\|0/);

assert.match(html,/kind:'second-wind'/);
assert.match(html,/kind:'cunning-action'/);
assert.match(html,/id="party-loadouts"/);
assert.match(html,/const bonusDock=document.getElementById\('bonus-actions'\)/);
assert.match(html,/issue\('cast-spell',\{spellId:heal.id,targetId:injured.id\}/);
assert.match(html,/issue\('use-class-ability',\{abilityId:second.id\}/);
assert.match(html,/grid:\{width:12,height:12/);
assert.match(html,/actor\.id==='adventurer'\)return/);
assert.match(html,/actor\?\.id!=='adventurer'/);
assert.match(html,/defender\.id!=='adventurer'/);

assert.match(html,/function npcRoleScore\(/);
assert.match(html,/function npcPositionScore\(/);
assert.match(html,/function npcTeamPlan\(/);
assert.match(html,/const pressure=allies\.filter/);
assert.match(html,/enemy\.id===plan\.focus\?\.id/);
assert.match(html,/role==='defender'&&plan\.protectedAlly/);
assert.match(html,/const isolation=Math\.max/);
assert.match(html,/const nearbyThreats=enemies\.filter/);
assert.match(html,/const preferred=ranged\.length\?/);
assert.match(html,/goal\(choice\)>goal\(actor\.position\)\+0\.5/);
for(const role of ['aggressor','skirmisher','defender','support'])assert.match(html,new RegExp("role==='"+role+"'"));
assert.match(html,/npcRole\(actor\.id\)/);
assert.match(html,/goal\(choice\)>goal\(actor\.position\)/);
assert.match(html,/const attackOptions=\[\]/);
assert.match(html,/profile\.kind==='ranged'/);
assert.match(html,/attackOptions\.sort/);
assert.match(html,/const queue=\[start\],best=new Map/);
assert.match(html,/diagonal&&n\.parity\?10:5/);
assert.match(html,/if\(!profiles\.length&&!actor\.spells\?\.length\)/);
assert.match(html,/async function routeTo\(destination\)/);
assert.match(html,/plannedRoute=\{x:destination\.x/);
assert.match(html,/Click the destination again to move/);
assert.match(html,/className='moving-token'/);
assert.match(html,/place\(step,true\)/);
assert.match(html,/moving=false;render\(\);saveCheckpoint\(\);scheduleNpc\(\)/);
assert.match(html,/else routeTo\(\{x,y\}\)/);
assert.match(html,/n\.diagonal%2===1\?10:5/);
assert.match(html,/state\.pendingDefense\|\|state\.pendingMovement/);
assert.match(html,/function scheduleNpc\(\)/);
assert.match(html,/npcTimer=setTimeout/);
assert.match(html,/playerAttack\('attack'\)/);
assert.match(html,/\['end-turn'\]/);
assert.match(html,/if\(npcTimer!==null\)\{clearTimeout\(npcTimer\)/);
assert.match(html,/expectedRevision:state\.revision/);
assert.match(html,/function describeEvent\(e\)/);
assert.match(html,/function renderLog\(\)/);
assert.match(html,/id="battle-viewport"/);
assert.match(html,/body\{max-width:none;width:100%/);
assert.match(html,/grid-template-columns:minmax\(0,1fr\) clamp\(280px,24vw,420px\)/);
assert.match(html,/right:calc\(clamp\(280px,24vw,420px\) \+ 30px\)/);
assert.match(html,/@media\(max-width:850px\)/);
assert.match(html,/viewport\.addEventListener\('wheel'/);
assert.match(html,/viewport\.addEventListener\('pointerdown'/);
assert.match(html,/e\.button!==1/);
assert.match(html,/viewport\.setPointerCapture\(e\.pointerId\)/);
assert.match(html,/Math\.min\(2\.5/);
assert.match(html,/state\.grid\.height/);
assert.match(html,/state\.grid\.width/);
assert.match(html,/id="round-heading"/);
assert.match(html,/className='token-hp'/);
assert.match(html,/className='bloodied'/);
assert.match(html,/\.player-toolbar\{position:fixed/);
assert.doesNotMatch(html,/<h2>Turn and actors<\/h2>/);
assert.doesNotMatch(html,/<h2>Event log<\/h2>/);
assert.match(html,/<details class="system-settings">/);
assert.match(html,/<div class="player-toolbar"/);
assert.match(html,/aria-label="Weapon and unarmed attacks"/);
assert.match(html,/aria-label="Spellbook"/);
assert.match(html,/id="spellbook-list"/);
assert.match(html,/class="picker-content"/);
assert.match(html,/availableSpells=actor\?\.spells\|\|\[\]/);
assert.match(html,/Weapon swapping from inventory is not yet implemented/);
assert.match(html,/class="parchment-icon"/);
assert.match(html,/id="attack" class="primary-attack">Attack/);
assert.match(html,/id="dodge" title="Dodge action">Dodge/);
assert.match(html,/<details class="action-group" open><summary>Action<\/summary>/);
assert.match(html,/<summary>Bonus Action<\/summary>/);
assert.match(html,/<summary>Free Action<\/summary>/);
assert.match(html,/<div class="end-group"><button id="end">End turn<\/button>/);
assert.ok(html.indexOf('class="player-toolbar"')>html.indexOf('id="board"'));
assert.ok(html.indexOf('id="save"')<html.indexOf('id="board"'));
for(const id of ['demo','save','file','attack-profile','attack','dodge','dash','disengage','hide','end','status'])assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,'unique toolbar control '+id);
assert.match(html,/history\.filter\(e=>\['attack-resolved'/);
assert.doesNotMatch(html,/visible=history\.slice\(-60\)/);
assert.match(html,/combat-card/);
assert.match(html,/roll-header/);
assert.match(html,/roll-details/);
assert.match(html,/row\(details,'Damage'/);
assert.match(html,/document\.createElement\(tag\)/);
assert.match(html,/case 'round-started'/);
assert.match(html,/Attack roll /);
assert.match(html,/case 'death-save'/);
assert.match(html,/\.round-divider/);
assert.match(html,/lastLoggedRound!==state\.round/);
assert.match(html,/case 'attack-resolved'/);
assert.match(html,/case 'moved'/);
assert.doesNotMatch(html,/log\.textContent=history\.slice/);
assert.match(html,/kind:'melee',reach:5,bonus:4/,'demo melee attack must have legal reach');
assert.match(html,/R\.importCharacter\(snapshot,\{id:'adventurer'/,'import must provide stable actor ID');
const actor=(id,team,position,initiative)=>({id,team,position,initiative,dexterityModifier:1,maxHp:18,hp:18,ac:13,speed:30,attacks:[],spells:[],conditions:[],spellSlots:[],classAbilities:[]});
let state=rules.createEncounter({actors:[actor('adventurer','party',{x:1,y:3},15),actor('training-opponent','enemy',{x:6,y:3},10)],grid:{width:8,height:8,blocked:[{x:4,y:1},{x:4,y:2}],difficult:[{x:3,y:3}]}});
assert.equal(state.order[state.index],'adventurer');
const practice={...actor('practice','party',{x:1,y:1},12),attacks:[{id:'practice-sword',kind:'melee',reach:5,bonus:4,damage:[{type:'slashing',count:1,sides:6,bonus:2}]}]};
assert.equal(rules.createEncounter({actors:[practice],grid:{width:8,height:8}}).actors[0].attacks[0].reach,5);
const monk={...actor('unarmed-monk','party',{x:1,y:1},16),attacks:[{id:'unarmed-strike',weaponId:'unarmed',kind:'melee',reach:5,bonus:6,damage:[{type:'bludgeoning',count:1,sides:6,bonus:4}],ability:'dex',abilityModifier:4,unarmed:true,weaponAttack:false,monkWeapon:true}]};
const monkEncounter=rules.createEncounter({actors:[monk],grid:{width:8,height:8}});
assert.equal(monkEncounter.actors[0].attacks[0].unarmed,true);
assert.equal(monkEncounter.actors[0].attacks[0].weaponAttack,false);
assert.equal(monkEncounter.actors[0].attacks[0].reach,5);
let r=rules.encounterCommand(state,{type:'move',actorId:'adventurer',destination:{x:2,y:3},expectedRevision:0});
assert.equal(r.ok,true,JSON.stringify(r));state=r.state;
assert.deepEqual(state.actors[0].position,{x:2,y:3});
r=rules.encounterCommand(state,{type:'end-turn',actorId:'adventurer',expectedRevision:state.revision});
assert.equal(r.ok,true,JSON.stringify(r));
assert.equal(r.state.order[r.state.index],'training-opponent');
assert.equal(rules.encounterCommand(state,{type:'move',actorId:'adventurer',destination:{x:3,y:3},expectedRevision:0}).reason,'stale-revision');
assert.match(html,/if\(actor\.hp<=0\|\|actor\.dead\)\{if\(state\.turn\.deathSaveRequired/);
assert.match(html,/if\(a&&a\.hp>0&&!a\.dead\)/);
const fallen={...actor('fallen','enemy',{x:2,y:1},14),hp:0,dead:true};
const walker=actor('walker','party',{x:1,y:1},18);
const survivor=actor('survivor','enemy',{x:5,y:1},10);
let afterDefeat=rules.createEncounter({actors:[walker,fallen,survivor],grid:{width:8,height:8}});
let step=rules.encounterCommand(afterDefeat,{type:'move',actorId:'walker',destination:{x:2,y:1},expectedRevision:afterDefeat.revision});
assert.equal(step.ok,true,'fallen enemies must not block movement: '+JSON.stringify(step));
afterDefeat=step.state;
step=rules.encounterCommand(afterDefeat,{type:'end-turn',actorId:'walker',expectedRevision:afterDefeat.revision});
assert.equal(step.ok,true,'combat must continue after moving onto a fallen enemy');
afterDefeat=step.state;
assert.equal(afterDefeat.order[afterDefeat.index],'fallen');
step=rules.encounterCommand(afterDefeat,{type:'end-turn',actorId:'fallen',expectedRevision:afterDefeat.revision});
assert.equal(step.ok,true,'fallen NPC turn should be passable');
assert.equal(step.state.order[step.state.index],'survivor');
console.log('PASS: sandbox HTML wiring, demo encounter movement, turn advancement and revision protection');

// Execute the sandbox NPC decision in isolation with deterministic state and dice.
const vm=require('node:vm');
const npcSource=html.slice(html.indexOf('function ongoingEffects('),html.indexOf('function scheduleNpc()'));
function decide(actor,turn,effects=[],otherActors=[],patch={}){
 const issued=[];const enemy={id:'enemy',team:'enemy',hp:10,maxHp:10,position:{x:2,y:1}};
 const context={R:rules,state:{actors:[actor,...otherActors,enemy],turn,activeEffects:effects,grid:{width:8,height:8,blocked:[],difficult:[]},...patch},activeActor:()=>actor,issue:(...args)=>issued.push(args),die:()=>10,status:{},npcRole:()=> 'support',npcTeamPlan:()=>({}),npcRoleScore:()=>1,npcPositionScore:()=>0};
 const diceSource=html.slice(html.indexOf('function attackDice(profile,'),html.indexOf("document.getElementById('attack').onclick"));
 vm.runInNewContext(diceSource+'\n'+npcSource+';npcDecision()',context);
 assert.equal(issued.length,1,'NPC must issue exactly one command');return issued[0];
}
const cleric={id:'cleric',team:'party',hp:18,maxHp:18,position:{x:1,y:1},attacks:[{id:'mace',kind:'melee',reach:5,damage:[{count:1,sides:6}]}],spells:[{id:'healing-word'},{id:'cure-wounds'}],spellSlots:[3]};
const repeat=[{targetId:'cleric',casterId:'enemy',spellId:'hold',kind:'condition',repeatSave:true}];
assert.equal(decide(cleric,{actionAvailable:true,movementRemaining:0},repeat)[0],'attack','repeat save must not end turn before an action');
let repeatCommand=decide(cleric,{actionAvailable:false,movementRemaining:0},repeat);
assert.equal(repeatCommand[0],'resolve-end-effects','unset endEffectsResolved must still resolve');
assert.equal(repeatCommand[2].effects['enemy:hold'].d20,10);
assert.equal(decide({...cleric,hp:0},{deathSaveRequired:true},repeat)[0],'death-save');
assert.equal(decide({...cleric,hp:0},{deathSaveRequired:false},repeat)[0],'resolve-end-effects');
assert.equal(decide({...cleric,hp:0,dead:true},{deathSaveRequired:false},repeat)[0],'end-turn');
const hurt={id:'hurt',team:'party',hp:1,maxHp:20,position:{x:1,y:2}};
assert.equal(decide(cleric,{actionAvailable:true,bonusActionAvailable:false,spellSlotSpent:false},[],[hurt])[0],'cast-spell');
assert.equal(decide(cleric,{actionAvailable:true,bonusActionAvailable:true,spellSlotSpent:true},[],[hurt])[0],'attack','cannot spend another spell slot');
console.log('PASS: NPC decision ordering, repeating saves, death saves and spell-slot limits');

// Verify final roll selection against the real rules engine, including mixed dice.
const multi={...actor('multi','party',{x:1,y:1},18),attacks:[{id:'mixed',kind:'melee',reach:5,bonus:10,damage:[{type:'slashing',count:1,sides:6,bonus:2},{type:'fire',count:1,sides:4,bonus:0}]}]};
function hitWith(conditions,d20,secondD20){
 const target={...actor('target','enemy',{x:2,y:1},10),maxHp:50,hp:50,conditions};
 const fight=rules.createEncounter({actors:[multi,target],grid:{width:8,height:8}});
 const result=rules.encounterCommand(fight,{type:'attack',actorId:'multi',attackId:'mixed',targetId:'target',expectedRevision:0},{d20,secondD20,damage:[5,3],criticalDamage:[5,6,3,4],concentrationD20:10});
 assert.equal(result.ok,true,JSON.stringify(result));return result.events.find(e=>e.type==='attack-resolved');
}
assert.equal(hitWith([],10,20).critical,false,'unused second d20 must not produce critical');
assert.deepEqual(hitWith([],10,20).damage.map(({type,amount})=>({type,amount})),[{type:'slashing',amount:7},{type:'fire',amount:3}]);
assert.equal(hitWith(['restrained'],10,20).critical,true,'advantaged second d20 can crit');
assert.deepEqual(hitWith(['restrained'],10,20).damage.map(({type,amount})=>({type,amount})),[{type:'slashing',amount:13},{type:'fire',amount:7}]);
assert.equal(hitWith(['paralyzed'],10,11).critical,true,'adjacent paralyzed target auto-crit');
console.log('PASS: mixed damage and engine-selected critical dice');

// Mandatory boundaries, including player turns and overlapping reaction windows.
const player={...cleric,id:'adventurer'};
const tick={kind:'ongoing-damage',targetId:'adventurer',casterId:'enemy',spellId:'burn',createdRound:1,createdIndex:0,damage:[{count:2,sides:6,bonus:0,type:'fire'}]};
const zone={kind:'zone',zoneId:'hazard',damage:[{count:3,sides:8,bonus:0,type:'fire'}]};
let command=decide(player,{actionAvailable:true},[tick],[],{round:2,index:0});
assert.equal(command[0],'resolve-start-effects');assert.equal(command[2].effects['enemy:burn'].damage.length,2);
command=decide(player,{zoneEndResolved:true},[zone],[],{pendingZoneTriggers:[{zoneId:'hazard',targetId:'enemy'}]});
assert.equal(command[0],'resolve-zone-effect');assert.equal(command[1].actorId,'enemy');assert.equal(command[2].damage.length,3);
assert.equal(decide(player,{zoneEndResolved:true})[0],'end-turn');
assert.equal(decide({...cleric,conditions:['paralyzed']},{actionAvailable:true},repeat)[0],'resolve-end-effects');
assert.equal(decide({...cleric,conditions:['stunned']},{actionAvailable:true})[0],'end-turn');
assert.equal(decide(cleric,{actionAvailable:true},[],[],{pendingDefense:{targetId:'enemy'},pendingMovement:{candidates:[{actorId:'cleric'}]}})[0],'defense-reaction');
console.log('PASS: mandatory player/NPC turn boundaries and overlapping reactions');

// Drive boundary commands through the actual deterministic kernel, not only
// mock issue() calls. Start and end effects must advance without rejection.
const actorA={...actor('adventurer','party',{x:1,y:1},20),deathSaveEnabled:true};
const actorB=actor('enemy','enemy',{x:6,y:6},1);
const boundaryContext={die:s=>Math.min(s,4)};
const boundarySource=html.slice(html.indexOf('function ongoingEffects('),html.indexOf('function npcDecision()'));
vm.runInNewContext(boundarySource,boundaryContext);
function applyBoundary(s,command){
 const [type,extra={},dice={}]=command;
 const result=rules.encounterCommand(s,{type,actorId:s.order[s.index],expectedRevision:s.revision,...extra},dice);
 assert.equal(result.ok,true,JSON.stringify(result));return result.state;
}
let boundaryState=rules.createEncounter({actors:[actorA,actorB],grid:{width:8,height:8}});
boundaryState={...boundaryState,round:2,activeEffects:[{...tick,expiresRound:5,damage:[{type:'fire',count:2,sides:4,bonus:0}]}]};
boundaryState=applyBoundary(boundaryState,boundaryContext.mandatoryTurnCommand(boundaryState,boundaryState.actors[0]));
assert.equal(boundaryState.actors[0].hp,10);assert.equal(boundaryState.turn.startEffectsResolved,true);
assert.equal(boundaryContext.mandatoryTurnCommand(boundaryState,boundaryState.actors[0]),null);
boundaryState=rules.createEncounter({actors:[actorA,actorB],grid:{width:8,height:8}});
const endZone={...zone,casterId:'enemy',spellId:'hazard',target:'enemy',origin:{x:1,y:1},area:{shape:'sphere',origin:'point',size:10,includeOrigin:true},triggers:['end'],damage:[{type:'fire',count:1,sides:4,bonus:0}],expiresRound:5,triggered:[]};
boundaryState={...boundaryState,activeEffects:[endZone],pendingZoneTriggers:[{zoneId:'hazard',targetId:'adventurer',trigger:'end',key:'1:0',position:{x:1,y:1}}],turn:{...boundaryState.turn,zoneEndResolved:true}};
boundaryState=applyBoundary(boundaryState,boundaryContext.mandatoryTurnCommand(boundaryState,boundaryState.actors[0]));
assert.equal(boundaryState.actors[0].hp,14);assert.equal(boundaryState.pendingZoneTriggers.length,0);
boundaryState=applyBoundary(boundaryState,boundaryContext.mandatoryTurnCommand(boundaryState,boundaryState.actors[0]));
assert.equal(boundaryState.order[boundaryState.index],'enemy');
console.log('PASS: real engine ongoing damage, zone damage and end-turn continuation');

// Player-facing spell command packets are executed by the real rules kernel.
const spellCode=html.slice(html.indexOf('function spellLabel('),html.indexOf('const spellControl='));
const spellVM={R:rules,die:s=>Math.min(s,4),attackDice:p=>({d20:18,secondD20:20,damage:p.damage.flatMap(d=>Array(d.count).fill(3)),criticalDamage:p.damage.flatMap(d=>Array(d.count*2).fill(3)),concentrationD20:18,masterySave:18,stunningSave:18})};
vm.runInNewContext(spellCode,spellVM);
const spellProfiles=[
 {id:'bolt',level:0,action:'action',target:'enemy',kind:'attack',range:60,attackKind:'ranged',attackBonus:10,damage:[{type:'fire',count:1,sides:10}]},
 {id:'heal',level:1,action:'bonusAction',target:'ally',kind:'heal',range:60,healing:{count:2,sides:4,bonus:3,upcastDice:2}},
 {id:'burst',level:1,action:'action',target:'enemy',kind:'save',range:60,ability:'dex',dc:15,onSuccess:'half',area:{shape:'sphere',origin:'point',size:10},damage:[{type:'fire',count:2,sides:6,upcastDice:1}]},
 {id:'locked',level:1,action:'action',target:'self',kind:'ac-buff',range:0,acBonus:2,durationRounds:1,componentsReady:false},
 {id:'group-heal',level:1,action:'action',target:'ally',kind:'heal',range:60,maxTargets:1,upcastTargets:1,healing:{count:1,sides:4,bonus:1}}
];
function spellFight(){return rules.createEncounter({actors:[{...actor('adventurer','party',{x:1,y:1},20),spells:spellProfiles,spellSlots:[2,1],pactSlots:{level:2,remaining:1}}, {...actor('ally','party',{x:1,y:2},10),hp:1},actor('enemy-a','enemy',{x:4,y:4},8),actor('enemy-b','enemy',{x:5,y:4},7)],grid:{width:8,height:8}});}
function castFixture(s,id,slotValue,ids=[],origin=null){const caster=s.actors[0],spell=caster.spells.find(p=>p.id===id),slot=spellVM.spellSlotChoices(caster,spell,s.turn).find(v=>v.value===slotValue);assert.ok(slot);const packet=spellVM.spellCastPacket(s,caster,spell,slot,ids,origin,{x:1,y:0});const result=rules.encounterCommand(s,{type:'cast-spell',actorId:caster.id,expectedRevision:s.revision,...packet.command},packet.dice);assert.equal(result.ok,true,JSON.stringify(result));return result;}
let castResult=castFixture(spellFight(),'bolt','cantrip:0',['enemy-a']);assert.equal(castResult.state.actors[0].spellSlots[0],2);assert.equal(castResult.state.actors.find(a=>a.id==='enemy-a').hp,15);
castResult=castFixture(spellFight(),'heal','standard:2',['ally']);assert.equal(castResult.state.actors.find(a=>a.id==='ally').hp,18);assert.equal(castResult.state.actors[0].spellSlots[1],0);assert.equal(castResult.state.turn.bonusActionAvailable,false);
assert.equal(spellVM.spellSlotChoices(castResult.state.actors[0],castResult.state.actors[0].spells.find(p=>p.id==='burst'),castResult.state.turn).length,0);
castResult=castFixture(spellFight(),'burst','pact:2',[],{x:4,y:4});assert.equal(castResult.state.actors[0].pactSlots.remaining,0);assert.equal(castResult.events.filter(e=>e.type==='spell-resolved').length,2);
castResult=castFixture(spellFight(),'group-heal','standard:2',['adventurer','ally']);assert.equal(castResult.events.filter(e=>e.type==='spell-resolved').length,2);
const blockedSpell=spellFight();assert.equal(spellVM.spellSlotChoices(blockedSpell.actors[0],blockedSpell.actors[0].spells.find(p=>p.id==='locked'),blockedSpell.turn).length,0);
console.log('PASS: executable spell packets, cantrips, upcasting, Pact Magic, area saves, multi-target casting and components');

// Execute the actual UI packet builder with deterministic rolls against the kernel.
const attackCode=html.slice(html.indexOf('function attackChoices('),html.indexOf('const attackControl='));
const diceCode=html.slice(html.indexOf('function attackDice(profile,'),html.indexOf("document.getElementById('attack').onclick"));
let d20Calls=0;const attackVM={R:rules,die:s=>s===20&&d20Calls++<2?20:Math.min(s,4)};
vm.runInNewContext(attackCode+'\n'+diceCode,attackVM);
const comboProfile={id:'combo',kind:'melee',reach:5,bonus:8,damage:[{type:'piercing',count:1,sides:6,bonus:3}],mastery:'topple',ability:'str',abilityModifier:3,finesse:true,monkWeapon:true};
const abilityResources={smite:{max:1,remaining:1},focus:{max:2,remaining:2},surge:{max:1,remaining:1},rage:{max:2,remaining:2}};
const comboAbilities=[{id:'smite',kind:'divine-smite',resourceId:'smite'},{id:'stun',kind:'stunning-strike',resourceId:'focus',dc:14},{id:'surge',kind:'action-surge',resourceId:'surge'},{id:'rage',kind:'rage',resourceId:'rage',damageBonus:2},{id:'reckless',kind:'reckless-attack'}];
function comboFight(){return rules.createEncounter({actors:[{...actor('adventurer','party',{x:1,y:1},20),attacks:[comboProfile],sneakAttackDice:2,classResources:abilityResources,classAbilities:comboAbilities,spellSlots:[2,1]},actor('ally','party',{x:2,y:2},10),{...actor('target','enemy',{x:2,y:1},8),hp:100,maxHp:100}],grid:{width:8,height:8}});}
let combo=comboFight();let comboActor=combo.actors[0],comboTarget=combo.actors.find(a=>a.id==='target');
const comboPacket=attackVM.attackPacket(combo,comboActor,comboActor.attacks[0],comboTarget,{sneak:true,stunning:true,smite:'free:1',reckless:true});
assert.equal(comboPacket.dice.sneakDamageCritical.length,4);assert.equal(comboPacket.dice.smiteDamageCritical.length,4);
let comboResult=rules.encounterCommand(combo,{type:'attack',actorId:comboActor.id,expectedRevision:0,...comboPacket.command},comboPacket.dice);
assert.equal(comboResult.ok,true,JSON.stringify(comboResult));
const comboEvent=comboResult.events.find(e=>e.type==='attack-resolved');
assert.equal(comboEvent.critical,true);assert.equal(comboEvent.sneakAttack,true);assert.equal(comboEvent.divineSmite,true);assert.equal(comboEvent.mastery[0].kind,'topple');
assert.equal(comboResult.state.actors[0].classResources.smite.remaining,0);assert.equal(comboResult.state.actors[0].classResources.focus.remaining,1);
assert.equal(comboResult.state.actors.find(a=>a.id==='target').hp,57);
assert.ok(comboResult.events.some(e=>e.type==='stunning-strike-resolved'));
assert.equal(attackVM.attackChoices(comboResult.state,comboResult.state.actors[0],comboActor.attacks[0]).sneak,false);
assert.equal(attackVM.attackChoices(comboResult.state,comboResult.state.actors[0],comboActor.attacks[0]).stunning,false);
let surged=rules.encounterCommand(comboResult.state,{type:'use-class-ability',actorId:'adventurer',abilityId:'surge',expectedRevision:comboResult.state.revision});assert.equal(surged.ok,true);assert.equal(surged.state.turn.surgeActionAvailable,true);
let rage=rules.encounterCommand(comboFight(),{type:'use-class-ability',actorId:'adventurer',abilityId:'rage',expectedRevision:0});assert.equal(rage.ok,true);assert.equal(rage.state.actors[0].rage.damageBonus,2);assert.equal(attackVM.attackChoices(rage.state,rage.state.actors[0],comboActor.attacks[0]).smite.length,0);
console.log('PASS: attack rider packets, critical Sneak Attack and Smite, Topple, Stunning Strike, Action Surge and Rage');

const lightA={id:'dagger-a',weaponId:'dagger-a',kind:'melee',reach:5,bonus:8,damage:[{type:'piercing',count:1,sides:4,bonus:3}],light:true,abilityModifier:3};
const nick={...lightA,id:'dagger-b',weaponId:'dagger-b',mastery:'nick'};
const cleave={id:'axe',kind:'melee',reach:5,bonus:8,damage:[{type:'slashing',count:1,sides:8,bonus:3}],mastery:'cleave',abilityModifier:3};
function followFight(attacks){return rules.createEncounter({actors:[{...actor('adventurer','party',{x:1,y:1},20),attacks}, {...actor('target','enemy',{x:2,y:1},8),hp:50,maxHp:50},{...actor('second','enemy',{x:2,y:2},7),hp:50,maxHp:50}],grid:{width:8,height:8}});}
function followAttack(s,type,profileId,targetId,options={}){const actor=s.actors[0],profile=actor.attacks.find(a=>a.id===profileId),target=s.actors.find(a=>a.id===targetId);const p=attackVM.attackPacket(s,actor,profile,target,options);const result=rules.encounterCommand(s,{type,actorId:actor.id,expectedRevision:s.revision,...p.command},p.dice);assert.equal(result.ok,true,JSON.stringify(result));return result.state;}
attackVM.die=s=>s===20?18:Math.min(s,4);
let follow=followAttack(followFight([lightA,nick]),'attack','dagger-a','target');
assert.equal(attackVM.attackChoices(follow,follow.actors[0],follow.actors[0].attacks[1]).light,true);
follow=followAttack(follow,'light-attack','dagger-b','target');
assert.equal(follow.turn.bonusActionAvailable,true,'Nick extra attack does not use bonus action');assert.equal(follow.turn.lightUsed,true);
follow=followAttack(followFight([cleave]),'attack','axe','target');
assert.equal(attackVM.attackChoices(follow,follow.actors[0],follow.actors[0].attacks[0]).cleave,true);
follow=followAttack(follow,'cleave-attack','axe','second');assert.equal(follow.turn.cleaveUsed,true);
assert.equal(follow.actors.find(a=>a.id==='second').hp,46);
const ragingActor=rage.state.actors[0],rageTarget=rage.state.actors.find(a=>a.id==='target');
const ragePacket=attackVM.attackPacket(rage.state,ragingActor,ragingActor.attacks[0],rageTarget,{useMastery:false,reckless:true});
const rageAttack=rules.encounterCommand(rage.state,{type:'attack',actorId:'adventurer',expectedRevision:rage.state.revision,...ragePacket.command},ragePacket.dice);
assert.equal(rageAttack.ok,true,JSON.stringify(rageAttack));
const rageEvent=rageAttack.events.find(e=>e.type==='attack-resolved');assert.equal(rageEvent.mode,'advantage');assert.equal(rageEvent.mastery.length,0);assert.equal(rageEvent.damage.reduce((n,p)=>n+p.amount,0),9);
console.log('PASS: Nick and Cleave follow-ups, mastery opt-out, Rage damage and Reckless advantage');

const tacticalCode=html.slice(html.indexOf('function tacticalChoices('),html.indexOf('function routeDrag('));
const tacticalVM={R:rules,die:s=>Math.min(s,4)};vm.runInNewContext(tacticalCode,tacticalVM);
function grappleFight(){return rules.createEncounter({actors:[{...actor('adventurer','party',{x:2,y:2},20),freeHands:1,abilityModifiers:{str:4},attacksPerAction:2}, {...actor('grapplee','enemy',{x:3,y:2},10),savingThrowBonuses:{str:0,dex:2},athleticsBonus:8,acrobaticsBonus:1},actor('other','enemy',{x:3,y:3},8)],grid:{width:8,height:8}});}
function tacticalApply(s,type,extra={},dice={}){const result=rules.encounterCommand(s,{type,actorId:s.order[s.index],expectedRevision:s.revision,...extra},dice);assert.equal(result.ok,true,JSON.stringify(result));return result.state;}
let grappling=grappleFight();let grappler=grappling.actors[0],victim=grappling.actors[1];
assert.equal(tacticalVM.tacticalChoices(grappling,grappler,victim).grapple,true);
const grapplePacket=tacticalVM.unarmedPacket(victim,'grapple',null);
assert.equal(grapplePacket.dice.targetAbility,'dex','defending creature chooses stronger save');
grappling=tacticalApply(grappling,'grapple',grapplePacket.command,grapplePacket.dice);
assert.ok(grappling.actors[1].conditions.includes('grappled'));assert.equal(grappling.turn.attacksRemaining,1);
assert.equal(tacticalVM.tacticalChoices(grappling,grappling.actors[0],grappling.actors[2]).grapple,false,'occupied free hand');
let drag=tacticalVM.dragPreview(grappling,grappling.actors[0],'grapplee',{x:1,y:2});
assert.equal(drag.ok,true);assert.equal(drag.cost,10);assert.equal(drag.drag.destination.x,2);assert.equal(drag.drag.destination.y,2);
grappling=tacticalApply(grappling,'move',{destination:{x:1,y:2},drag:drag.drag});
// A bystander can offer an opportunity attack; decline to resume movement.
while(grappling.pendingMovement){grappling=tacticalApply(grappling,'reaction-pass',{actorId:grappling.pendingMovement.candidates[0].actorId});}
assert.deepEqual(grappling.actors[0].position,{x:1,y:2});assert.deepEqual(grappling.actors[1].position,{x:2,y:2});assert.equal(grappling.turn.movementRemaining,20);
grappling=tacticalApply(grappling,'release-grapple',{targetId:'grapplee'});assert.ok(!grappling.actors[1].conditions.includes('grappled'));
assert.equal(tacticalVM.tacticalChoices(grappling,grappling.actors[0],grappling.actors[1]).grapple,true);
const shovePacket=tacticalVM.unarmedPacket(grappling.actors[1],'shove','prone');
grappling=tacticalApply(grappling,'shove',shovePacket.command,shovePacket.dice);assert.ok(grappling.actors[1].conditions.includes('prone'));
grappling=tacticalApply(grappling,'end-turn');assert.equal(grappling.order[grappling.index],'grapplee');
grappling=tacticalApply(grappling,'stand');assert.ok(!grappling.actors[1].conditions.includes('prone'));assert.equal(grappling.turn.movementRemaining,15);
let escape=grappleFight();escape=tacticalApply(escape,'grapple',grapplePacket.command,grapplePacket.dice);escape=tacticalApply(escape,'end-turn');
assert.equal(tacticalVM.tacticalChoices(escape,escape.actors[1],escape.actors[0]).escape,true);
escape=tacticalApply(escape,'escape-grapple',{targetId:'adventurer',skill:'athletics'},{d20:20,secondD20:20});assert.ok(!escape.actors[1].conditions.includes('grappled'));
console.log('PASS: tactical controls, defender save choice, grapple ownership, drag preview, release, shove, stand and escape');

const outcomeVM={R:rules};vm.runInNewContext(html.slice(html.indexOf('function encounterOutcome('),html.indexOf('function issue(')),outcomeVM);
const outcome=outcomeVM.encounterOutcome;
assert.equal(outcome({actors:[{team:'party',hp:0,deathSaveEnabled:true},{team:'enemy',hp:10}]}),null,'unstable character still gets death saves');
assert.equal(outcome({actors:[{team:'party',hp:0,deathSaveEnabled:true,stable:true},{team:'enemy',hp:10}]}),'defeat');
assert.equal(outcome({actors:[{team:'party',hp:10},{team:'enemy',hp:0}]}),'victory');
assert.equal(outcome({actors:[{team:'party',hp:0,dead:true},{team:'enemy',hp:0}]}),'draw');
assert.equal(outcome({actors:[{team:'party',hp:10},{team:'enemy',hp:0}],pendingZoneTriggers:[{}]}),null,'resolve pending effect before outcome');
console.log('PASS: encounter victory, defeat, draw and death-save continuation');

// Exploding Die uses one normalized die per damage component and never doubles.
const explosiveProfile=[{type:'fire',count:2,sides:6,bonus:2},{type:'cold',count:1,sides:4,bonus:-3}];
assert.deepEqual(rules.normalizeExplodingProfile(explosiveProfile),[{type:'fire',count:1,sides:12,bonus:2},{type:'cold',count:1,sides:4,bonus:-3}]);
for(const [count,sides,expected] of [[2,6,12],[3,8,24],[4,10,40],[1,8,8]])assert.equal(rules.normalizeExplodingProfile([{count,sides}])[0].sides,expected);
assert.deepEqual(rules.rollExplodingDamage(explosiveProfile,[12,4],[12,3,4,2]),{parts:[{type:'fire',amount:29},{type:'cold',amount:7}],explosionCount:4});
assert.deepEqual(rules.rollExplodingDamage([{type:'fire',count:2,sides:6,bonus:2}],[6],[]),{parts:[{type:'fire',amount:8}],explosionCount:0},'6 is not maximum on a normalized d12');
assert.deepEqual(rules.rollExplodingDamage([{type:'fire',count:0,sides:6,bonus:4}],[],[]),{parts:[{type:'fire',amount:4}],explosionCount:0});
assert.throws(()=>rules.rollExplodingDamage([{type:'fire',count:2,sides:6}],[12],[]));
assert.throws(()=>rules.rollExplodingDamage([{type:'fire',count:2,sides:6}],[3],[2]));
assert.throws(()=>rules.rollExplodingDamage([{type:'fire',count:2,sides:6}],[12],[13]));
assert.throws(()=>rules.rollExplodingDamage([{type:'fire',count:2,sides:6}],[6,6],[]),'reject two natural dice in normalized pool');
assert.throws(()=>rules.normalizeEncounterRules({criticalMode:'invalid'}));
assert.equal(rules.normalizeEncounterRules({criticalMode:'exploding-double'}).criticalMode,'exploding','old settings migrate rather than preserve removed rule');
assert.equal(rules.normalizeEncounterRules({criticalMode:'exploding-single'}).criticalMode,'exploding');
const blast={id:'blast',kind:'melee',reach:5,bonus:10,damage:explosiveProfile};
function criticalFight(mode,scope='all',id='adventurer',team='party',targetConditions=[]){
 return rules.createEncounter({actors:[{...actor(id,team,{x:1,y:1},20),attacks:[blast]},{...actor('victim',team==='party'?'enemy':'party',{x:2,y:1},10),hp:100,maxHp:100,conditions:targetConditions}],grid:{width:8,height:8},rules:{criticalMode:mode,criticalScope:scope}});
}
function criticalHit(s,d20=20,secondD20=20,explosions=[12,3,4,2]){
 const res=rules.encounterCommand(s,{type:'attack',actorId:s.actors[0].id,attackId:'blast',targetId:'victim',expectedRevision:s.revision,criticalMode:'exploding'},{d20,secondD20,damage:[6,2,4],criticalDamage:[6,2,3,4,4,1],normalizedDamage:[12,4],damageExplosions:explosions,concentrationD20:10});
 assert.equal(res.ok,true,JSON.stringify(res));return res;
}
let explosive=criticalHit(criticalFight('exploding'));
assert.equal(explosive.state.actors[1].hp,64);assert.equal(explosive.events.find(e=>e.type==='attack-resolved').explosionCount,4);
assert.deepEqual(explosive.events.find(e=>e.type==='attack-resolved').explodingDice,[{type:'fire',sides:12},{type:'cold',sides:4}]);
assert.deepEqual(explosive.state.rules,{criticalMode:'exploding',criticalScope:'all'});
assert.equal(criticalHit(criticalFight('standard')).state.actors[1].hp,81,'standard critical retains double original dice');
assert.equal(criticalHit(criticalFight('exploding','player','companion')).state.actors[1].hp,81);
assert.equal(criticalHit(criticalFight('exploding','party','foe','enemy')).state.actors[1].hp,81);
assert.equal(criticalHit(criticalFight('exploding','party','companion')).state.actors[1].hp,64);
assert.equal(criticalHit(criticalFight('exploding'),10,20).state.actors[1].hp,89,'noncritical uses original 2d6 pool');
assert.equal(criticalHit(criticalFight('exploding','all','adventurer','party',['restrained']),10,20).state.actors[1].hp,64);
assert.equal(criticalHit(criticalFight('exploding','all','adventurer','party',['paralyzed']),10,11).state.actors[1].hp,64);
let invalidExplosion=rules.encounterCommand(criticalFight('exploding'),{type:'attack',actorId:'adventurer',attackId:'blast',targetId:'victim',expectedRevision:0},{d20:20,secondD20:20,normalizedDamage:[12,4],damageExplosions:[3]});
assert.equal(invalidExplosion.ok,false);assert.equal(invalidExplosion.state.revision,0);
const source=comboFight(),comboExploding={...source,rules:{criticalMode:'exploding',criticalScope:'all'}};
let sideRolls={6:[3,6,6,2,4,4],8:[3,5],12:[12,5],16:[16,7]};
attackVM.die=s=>s===20?20:(sideRolls[s]?.shift()??Math.min(s-1,3));
const explodingCombo=attackVM.attackPacket(comboExploding,comboExploding.actors[0],comboExploding.actors[0].attacks[0],comboExploding.actors[2],{sneak:true,smite:'free:1'});
assert.equal(explodingCombo.dice.criticalDamage,undefined,'no doubled pool in exploding mode');
assert.equal(explodingCombo.dice.sneakDamageCritical,undefined);assert.equal(explodingCombo.dice.smiteDamageCritical,undefined);
assert.equal(explodingCombo.dice.sneakNormalizedDamage.length,1);assert.equal(explodingCombo.dice.smiteNormalizedDamage.length,1);
const explodingResult=rules.encounterCommand(comboExploding,{type:'attack',actorId:'adventurer',expectedRevision:0,...explodingCombo.command},explodingCombo.dice);
assert.equal(explodingResult.ok,true,JSON.stringify(explodingResult));const explosionEvent=explodingResult.events.find(e=>e.type==='attack-resolved');
assert.equal(explosionEvent.explosionCount,4);assert.equal(explosionEvent.divineSmite,true);assert.equal(explosionEvent.sneakAttack,true);
assert.equal(explodingResult.state.actors[2].hp,43);
console.log('PASS: single normalized damage dice, standard criticals, repeated explosions, typed damage, scope, rejection and rider packets');

const spellCritical={...spellFight(),rules:{criticalMode:'exploding',criticalScope:'all'}};
const spellCrit=rules.encounterCommand(spellCritical,{type:'cast-spell',actorId:'adventurer',spellId:'bolt',targetId:'enemy-a',expectedRevision:0},{d20:20,secondD20:20,damage:[10],normalizedDamage:[10],damageExplosions:[10,2],concentrationD20:10});
assert.equal(spellCrit.ok,true,JSON.stringify(spellCrit));const spellCritEvent=spellCrit.events.find(e=>e.type==='spell-attack-resolved');assert.equal(spellCritEvent.explosionCount,2);assert.equal(spellCritEvent.damage[0].amount,22);
let opportunity=rules.createEncounter({actors:[{...actor('adventurer','party',{x:1,y:1},10),attacks:[blast]},{...actor('victim','enemy',{x:2,y:1},20),hp:100,maxHp:100}],grid:{width:8,height:8},rules:{criticalMode:'exploding',criticalScope:'player'}});
let moveOut=rules.encounterCommand(opportunity,{type:'move',actorId:'victim',destination:{x:3,y:1},expectedRevision:0});
assert.equal(moveOut.ok,true);assert.ok(moveOut.state.pendingMovement);
const oppCrit=rules.encounterCommand(moveOut.state,{type:'opportunity-attack',actorId:'adventurer',attackId:'blast',expectedRevision:moveOut.state.revision},{d20:20,secondD20:20,damage:[6,2,4],normalizedDamage:[12,4],damageExplosions:[12,3,4,2],concentrationD20:10});
assert.equal(oppCrit.ok,true,JSON.stringify(oppCrit));assert.equal(oppCrit.events.find(e=>e.type==='opportunity-attack-resolved').explosionCount,4);assert.equal(oppCrit.state.actors[1].hp,64);
let defensive=criticalFight('exploding');defensive={...defensive,actors:defensive.actors.map(a=>a.id==='victim'?{...a,uncannyDodge:true}:a)};
const opened=criticalHit(defensive);assert.ok(opened.state.pendingDefense);assert.equal(opened.state.actors[1].hp,100);
const replay=rules.encounterCommand(opened.state,{type:'defense-reaction',actorId:'victim',choice:'uncanny-dodge',expectedRevision:opened.state.revision});assert.equal(replay.ok,true,JSON.stringify(replay));assert.equal(replay.state.actors[1].hp,82);
assert.equal(replay.events.find(e=>e.type==='attack-resolved').explosionCount,4);
console.log('PASS: normalized spell attacks, opportunity reactions and defense replay');

const emptyBow={...cleric,spells:[],inventory:{arrow:0},attacks:[{id:'bow',kind:'ranged',range:80,normalRange:80,longRange:320,ammunition:true,ammoKey:'arrow',damage:[{count:1,sides:6}]}]};
assert.equal(decide(emptyBow,{actionAvailable:true,movementRemaining:0})[0],'dodge','NPC cannot shoot unavailable ammunition');
const ragingNPC={...cleric,classAbilities:[{id:'rage',kind:'rage',resourceId:'rage'}],classResources:{rage:{remaining:1}}};
assert.equal(decide(ragingNPC,{actionAvailable:true,bonusActionAvailable:true,movementRemaining:0})[1].abilityId,'rage');
const surgingNPC={...cleric,classAbilities:[{id:'surge',kind:'action-surge',resourceId:'surge'}],classResources:{surge:{remaining:1}}};
assert.equal(decide(surgingNPC,{actionAvailable:false,movementRemaining:0})[1].abilityId,'surge');
assert.equal(decide(cleric,{actionAvailable:false,surgeActionAvailable:true,movementRemaining:0})[0],'attack');
const coveredNPC={...cleric,attacks:[{id:'bow',kind:'ranged',normalRange:80,longRange:320,damage:[{count:1,sides:6}]}]};
assert.equal(decide(coveredNPC,{actionAvailable:true,movementRemaining:0},[],[],{actors:[coveredNPC,{id:'enemy',team:'enemy',hp:10,maxHp:10,position:{x:4,y:1}}],grid:{width:8,height:8,blocked:[{x:2,y:1}],difficult:[]}})[0],'dodge','NPC does not attack through total cover');
function npcSneak(withAlly){
 const profile={id:'rapier',kind:'melee',reach:5,bonus:10,finesse:true,damage:[{type:'piercing',count:1,sides:8}]};
 const npc={...actor('rogue','party',{x:1,y:1},20),sneakAttackDice:2,attacks:[profile]};
 const enemy={...actor('enemy','enemy',{x:2,y:1},10),hp:30,maxHp:30};
 const state=rules.createEncounter({actors:[npc,enemy,...(withAlly?[actor('friend','party',{x:2,y:2},8)]:[])],grid:{width:8,height:8}});
 const issued=[],context={R:rules,state,activeActor:()=>state.actors[0],issue:(...args)=>issued.push(args),die:s=>s===20?18:Math.min(s,4),status:{},npcRole:()=> 'skirmisher',npcTeamPlan:()=>({}),npcRoleScore:()=>1,npcPositionScore:()=>0};
 vm.runInNewContext(attackCode+'\n'+diceCode+'\n'+npcSource+';npcDecision()',context);const [type,command,dice]=issued[0];assert.equal(type,'attack');
 const result=rules.encounterCommand(state,{type,actorId:'rogue',expectedRevision:0,...command},dice);assert.equal(result.ok,true,JSON.stringify(result));return result.events.find(e=>e.type==='attack-resolved').sneakAttack;
}
assert.equal(npcSneak(true),true);assert.equal(npcSneak(false),false,'invalid Sneak Attack does not waste the NPC turn');
console.log('PASS: NPC ammunition, cover, resource use and validated Sneak Attack');

const restPC={...actor('adventurer','party',{x:1,y:1},20),maxHp:18,hp:5,abilityModifiers:{con:2},hitDice:[{sides:6,max:1,remaining:1},{sides:10,max:2,remaining:1}],spellSlots:[0,1],spellSlotMaximums:[2,1],pactSlots:{level:2,remaining:0},pactSlotMaximum:2,classResources:{focus:{max:3,remaining:0,shortRest:1,longRest:'all'}},inventory:{arrow:2}};
const restEnemy={...actor('enemy','enemy',{x:2,y:1},10),hp:0};
let restState=rules.createEncounter({actors:[restPC,restEnemy],grid:{width:8,height:8},rules:{criticalMode:'exploding',criticalScope:'all'}});
restState={...restState,actors:restState.actors.map(a=>a.id==='adventurer'?{...a,spentAmmunition:{arrow:3}}:a)};
const recover=(s,type,extra={},dice={})=>{const result=rules.recoveryCommand(s,{type,expectedRevision:s.revision,...extra},dice);assert.equal(result.ok,true,JSON.stringify(result));return result.state;};
const restActor=s=>s.actors.find(a=>a.id==='adventurer');
assert.deepEqual(rules.classHitDice({fighter:2,wizard:1,sorcerer:2,rogue:0}),[{sides:6,max:3,remaining:3},{sides:10,max:2,remaining:2}]);
assert.equal(rules.encounterOutcome(restState),'victory');
assert.equal(rules.recoveryCommand(restState,{type:'long-rest',expectedRevision:999}).reason,'stale-revision');
const ammoState=recover(restState,'recover-ammunition');assert.equal(restActor(ammoState).inventory.arrow,3);
assert.equal(rules.recoveryCommand(ammoState,{type:'recover-ammunition'}).ok,false);
let rested=recover(ammoState,'begin-short-rest');
assert.equal(rules.recoveryCommand(rested,{type:'spend-hit-die',actorId:'adventurer',sides:6},{roll:7}).ok,false);
rested=recover(rested,'spend-hit-die',{actorId:'adventurer',sides:6},{roll:3});assert.equal(restActor(rested).hp,10);assert.equal(restActor(rested).hitDice[0].remaining,0);
rested=recover(rested,'spend-hit-die',{actorId:'adventurer',sides:10},{roll:1});assert.equal(restActor(rested).hp,13);
assert.equal(rules.recoveryCommand(rested,{type:'long-rest'}).ok,false);
rested=recover(rested,'finish-short-rest');assert.equal(restActor(rested).classResources.focus.remaining,1);assert.equal(restActor(rested).pactSlots.remaining,2);assert.deepEqual(restActor(rested).spellSlots,[0,1]);assert.equal(rested.campaign.elapsedMinutes,61);
assert.equal(restActor(restState).hp,5,'original state remains unchanged');
const nextEnemy={...restEnemy,hp:restEnemy.maxHp};
const next=rules.continueEncounter(rested,{actors:[nextEnemy],grid:{width:8,height:8}});
assert.equal(next.campaign.encounterNumber,2);assert.equal(next.campaign.elapsedMinutes,61);assert.equal(next.campaign.elapsedSeconds,3666);assert.equal(restActor(next).hp,13);assert.equal(restActor(next).classResources.focus.remaining,1);assert.equal(restActor(next).inventory.arrow,3);assert.deepEqual(restActor(next).hitDice,restActor(rested).hitDice);assert.deepEqual(next.rules,rested.rules);assert.equal(next.recovery.ammoRecovered,false);assert.equal(rules.recoveryCommand(next,{type:'long-rest'}).ok,false);
const longRest=recover(rested,'long-rest');assert.equal(restActor(longRest).hp,18);assert.deepEqual(restActor(longRest).spellSlots,[2,1]);assert.equal(restActor(longRest).classResources.focus.remaining,3);assert.ok(restActor(longRest).hitDice.every(p=>p.remaining===p.max));assert.equal(longRest.campaign.elapsedMinutes,541);assert.equal(rules.recoveryCommand(longRest,{type:'long-rest'}).ok,false);
console.log('PASS: post-combat recovery, multiclass hit dice, ammunition, rest resources and encounter continuity');

const casualty={...actor('ally','party',{x:1,y:2},15),hp:0,deathSaveEnabled:true};
let casualtyState=rules.createEncounter({actors:[restPC,casualty,restEnemy],grid:{width:8,height:8}});
assert.equal(rules.recoveryCommand(casualtyState,{type:'begin-short-rest'}).ok,false);
assert.throws(()=>rules.continueEncounter(casualtyState,{actors:[nextEnemy],grid:{width:8,height:8}}),/death saves/);
const deadBranch=recover(recover(casualtyState,'resolve-death-save',{actorId:'ally'},{d20:1}),'resolve-death-save',{actorId:'ally'},{d20:2});
const deadNext=rules.continueEncounter(deadBranch,{actors:[nextEnemy],grid:{width:8,height:8}});assert.equal(deadNext.actors.some(a=>a.id==='ally'),false);assert.equal(deadNext.campaign.fallen[0].id,'ally');
for(let i=0;i<3;i++)casualtyState=recover(casualtyState,'resolve-death-save',{actorId:'ally'},{d20:10});
assert.equal(casualtyState.actors[1].stable,true);
casualtyState=recover(casualtyState,'recover-stable',{actorId:'ally'},{d4:2});assert.equal(casualtyState.actors[1].hp,1);assert.equal(casualtyState.campaign.elapsedMinutes,120);
console.log('PASS: recovery death saves, stable recovery and permanent fallen roster');

const checkpoint=rules.createCampaignSave(rested,[{type:'short-rest-finished'}],[['adventurer','defender']]);
const restored=rules.readCampaignSave(JSON.stringify(checkpoint));assert.deepEqual(restored.state,rested);assert.deepEqual(restored.events,[{type:'short-rest-finished'}]);assert.deepEqual(restored.npcRoles,[['adventurer','defender']]);
assert.notEqual(restored.state,rested);assert.deepEqual(rules.continueEncounter(restored.state,{actors:[nextEnemy],grid:{width:8,height:8}}),next);
const restOpen=recover(ammoState,'begin-short-rest');const openSave=rules.createCampaignSave(restOpen);assert.equal(openSave.state.recovery.shortRestOpen,true);assert.deepEqual(recover(openSave.state,'finish-short-rest'),recover(restOpen,'finish-short-rest'));
const battle=spellFight(),used=castFixture(battle,'bolt','cantrip:0',['enemy-a']);const usedSave=rules.createCampaignSave(used.state,used.events);assert.deepEqual(usedSave.state,JSON.parse(JSON.stringify(used.state)));assert.equal(usedSave.state.turn.actionAvailable,false);
const grappleSave=rules.createCampaignSave(tacticalApply(grappleFight(),'grapple',grapplePacket.command,grapplePacket.dice));assert.ok(grappleSave.state.activeEffects.some(e=>e.grapple));
for(const bad of [
 {...checkpoint,version:2},
 {...checkpoint,state:{...rested,index:99}},
 {...checkpoint,state:{...rested,pendingDefense:{}}},
 {...checkpoint,state:{...rested,grid:{...rested.grid,width:500}}},
 {...checkpoint,state:{...rested,actors:rested.actors.map(a=>a.id==='adventurer'?{...a,hp:999}:a)}},
 {...checkpoint,state:{...rested,actors:rested.actors.map(a=>a.id==='adventurer'?{...a,spellSlots:[99,1]}:a)}},
 {...checkpoint,state:{...rested,activeEffects:[{kind:'condition',condition:'prone',casterId:'missing',targetId:'adventurer'}]}},
 {...checkpoint,npcRoles:[['adventurer','invalid']]},
])assert.throws(()=>rules.readCampaignSave(bad));
assert.throws(()=>rules.readCampaignSave('{"format":"AdventurerCampaign","version":1,"__proto__":{}}'));
assert.throws(()=>rules.createCampaignSave({...rested,pendingMovement:{}}));
assert.throws(()=>rules.createCampaignSave({...rested,pendingZoneTriggers:[{}]}));
assert.equal(rules.campaignCheckpointReady(rested),true);
const manyEvents=Array.from({length:1200},(_,i)=>({type:'test',i}));
assert.equal(rules.createCampaignSave(rested,manyEvents).events[0].i,200);
console.log('PASS: portable checkpoint round trip, open rests, action economy, grapples, bounded history and malformed save rejection');

assert.ok(checkpointRegressionCount>20);console.log('PASS: '+checkpointRegressionCount+' resolved campaign transitions round-trip as checkpoints');

const sampleDefinition=rules.readCampaignDefinition(html.match(/<script id="sample-campaign" type="application\/json">([\s\S]*?)<\/script>/)[1]);
assert.equal(sampleDefinition.scenes.length,2);
const storyPC={...restPC,hp:18,position:{x:1,y:1}};
const storyAlly={...actor('ally-support','party',{x:1,y:2},12),deathSaveEnabled:true};
let storyState=rules.startStoryCampaign({definition:sampleDefinition,party:[storyPC,storyAlly],rules:{criticalMode:'exploding',criticalScope:'player'}});
assert.equal(rules.storyProgress(storyState).index,0);assert.equal(rules.storyProgress(storyState).goldPieces,0);
assert.throws(()=>rules.advanceStoryCampaign(storyState),/not ready/);
assert.throws(()=>rules.continueEncounter(storyState,{actors:[nextEnemy],grid:{width:8,height:8}}),/story progression/);
const defeatEnemies=s=>({...s,actors:s.actors.map(a=>a.team==='enemy'?{...a,hp:0,dead:true}:a)});
storyState=defeatEnemies(storyState);storyState={...storyState,actors:storyState.actors.map(a=>a.id==='adventurer'?{...a,hp:7}:a.id==='ally-support'?{...a,hp:0,dead:true}:a)};
assert.throws(()=>rules.advanceStoryCampaign(storyState,99),/Stale/);
const storyAdvance=rules.advanceStoryCampaign(storyState);let storyNext=storyAdvance.state;
assert.equal(storyNext.campaign.encounterNumber,2);assert.equal(storyNext.campaign.elapsedMinutes,20);assert.equal(storyNext.campaign.elapsedSeconds,1206);
assert.equal(storyNext.actors.find(a=>a.id==='adventurer').hp,7);
assert.deepEqual(storyNext.actors.find(a=>a.id==='adventurer').spellSlots,[0,1]);
assert.equal(storyNext.actors.some(a=>a.id==='ally-support'),false);
assert.equal(rules.storyProgress(storyNext).xpByActor.adventurer,75);assert.equal(rules.storyProgress(storyNext).xpByActor['ally-support'],undefined);
assert.equal(rules.storyProgress(storyNext).goldPieces,12);
assert.throws(()=>rules.advanceStoryCampaign(storyNext),/not ready/);
const restoredStory=rules.readCampaignSave(rules.createCampaignSave(storyNext,storyAdvance.events));assert.deepEqual(restoredStory.state,JSON.parse(JSON.stringify(storyNext)));
storyNext=defeatEnemies(restoredStory.state);
const finishedStory=rules.advanceStoryCampaign(storyNext).state;
assert.equal(rules.storyProgress(finishedStory).finished,true);assert.equal(rules.storyProgress(finishedStory).xpByActor.adventurer,225);assert.equal(rules.storyProgress(finishedStory).goldPieces,42);
assert.throws(()=>rules.advanceStoryCampaign(finishedStory),/No unfinished/);
assert.equal(rules.recoveryCommand(finishedStory,{type:'long-rest'}).ok,false);
assert.equal(rules.readCampaignSave(rules.createCampaignSave(finishedStory)).state.campaign.story.finished,true);
const brokenDefinition=JSON.parse(JSON.stringify(sampleDefinition));brokenDefinition.scenes[1].enemies[0].position=brokenDefinition.scenes[1].placements.adventurer.position;
assert.throws(()=>rules.readCampaignDefinition(brokenDefinition),/occupied/);
const missingPlacement=JSON.parse(JSON.stringify(sampleDefinition));delete missingPlacement.scenes[1].placements['ally-support'];
assert.throws(()=>rules.startStoryCampaign({definition:missingPlacement,party:[storyPC,storyAlly]}),/No placement/);
const badReward=JSON.parse(JSON.stringify(sampleDefinition));badReward.scenes[0].reward.goldPieces=-1;assert.throws(()=>rules.readCampaignDefinition(badReward),/travel or reward/);
const badLedger=JSON.parse(JSON.stringify(finishedStory));badLedger.campaign.story.ledger[0].goldPieces=9999;assert.throws(()=>rules.createCampaignSave(badLedger),/reward ledger/);
console.log('PASS: JSON-defined story sequence, travel, surviving party rewards, duplicate prevention, persistence and malformed definitions');

const travelSpells=[
 {id:'longstrider',level:1,action:'action',target:'ally',kind:'modifier',range:5,durationRounds:600,modifiers:{speedDelta:10}},
 {id:'shield-of-faith',level:1,action:'bonusAction',target:'ally',kind:'ac-buff',range:60,durationRounds:100,acBonus:2,concentration:true},
 {id:'invisibility',level:2,action:'action',target:'ally',kind:'condition',range:5,durationRounds:600,condition:'invisible',concentration:true,breakOnOffense:true},
 {id:'extended-ward',level:1,action:'action',target:'ally',kind:'ac-buff',range:5,durationRounds:6000,acBonus:2,concentration:true},
 {id:'lasting-ward',level:1,action:'action',target:'ally',kind:'ac-buff',range:5,durationRounds:6000,acBonus:2}
];
const travelPC={...actor('adventurer','party',{x:1,y:1},20),spells:travelSpells,spellSlots:[3,2],attacks:[{id:'strike',kind:'melee',reach:5,bonus:8,damage:[{type:'slashing',count:1,sides:6}]}]};
const travelEnemy={...actor('enemy','enemy',{x:2,y:1},10),hp:18,maxHp:18};
const travelFight=()=>rules.createEncounter({actors:[travelPC,travelEnemy],grid:{width:8,height:8}});
let walk=castFixture(travelFight(),'longstrider','standard:1',['adventurer']).state;
assert.equal(rules.campaignTime(walk),0);assert.equal(rules.effectRemainingSeconds(walk,walk.activeEffects[0]),3600);
const nextRound={...walk,round:2};assert.equal(rules.campaignTime(nextRound),6);
const wonWalk=defeatEnemies(walk);assert.equal(rules.campaignTime(wonWalk),6);assert.equal(rules.effectRemainingSeconds(wonWalk,wonWalk.activeEffects[0]),3594);
const walked=rules.continueEncounter(wonWalk,{actors:[travelEnemy],grid:{width:8,height:8},placements:{adventurer:{position:{x:1,y:1},initiative:20}},travelMinutes:20});
assert.equal(rules.campaignTime(walked),1206);assert.equal(rules.effectRemainingSeconds(walked,walked.activeEffects[0]),2394);
assert.equal(rules.effectiveSpeed(walked,walked.actors[0]),40);assert.equal(walked.turn.movementRemaining,40);assert.equal(walked.activeEffects[0].expiresRound,400);
assert.equal(walked.actors[0].spellSlots[0],2);
assert.deepEqual(rules.readCampaignSave(rules.createCampaignSave(walked)).state,JSON.parse(JSON.stringify(walked)));
let shortWalk=recover(wonWalk,'begin-short-rest');assert.equal(rules.campaignTime(shortWalk),6);assert.equal(shortWalk.activeEffects.length,1);
shortWalk=recover(shortWalk,'finish-short-rest');assert.equal(rules.campaignTime(shortWalk),3606);assert.equal(shortWalk.activeEffects.length,0);assert.equal(rules.campaignTime(rules.continueEncounter(shortWalk,{actors:[travelEnemy],grid:{width:8,height:8}})),3606);
let shield=castFixture(travelFight(),'shield-of-faith','standard:1',['adventurer']).state;
assert.equal(shield.actors[0].concentration.spellId,'shield-of-faith');
const expiredShield=rules.continueEncounter(defeatEnemies(shield),{actors:[travelEnemy],grid:{width:8,height:8},placements:{adventurer:{position:{x:1,y:1},initiative:20}},travelMinutes:20});
assert.equal(expiredShield.activeEffects.length,0);assert.equal(expiredShield.actors[0].concentration,null);
let invisible=castFixture(travelFight(),'invisibility','standard:2',['adventurer']).state;
const hiddenTravel=rules.continueEncounter(defeatEnemies(invisible),{actors:[travelEnemy],grid:{width:8,height:8},placements:{adventurer:{position:{x:1,y:1},initiative:20}},travelMinutes:20});
assert.ok(hiddenTravel.actors[0].conditions.includes('invisible'));assert.equal(hiddenTravel.actors[0].concentration.spellId,'invisibility');
const strike=rules.encounterCommand(hiddenTravel,{type:'attack',actorId:'adventurer',targetId:'enemy',attackId:'strike'},{d20:18,secondD20:18,damage:[3]});
assert.equal(strike.ok,true,JSON.stringify(strike));assert.equal(strike.state.actors[0].conditions.includes('invisible'),false);assert.equal(strike.state.actors[0].concentration,null);
const extended=castFixture(travelFight(),'extended-ward','standard:1',['adventurer']).state;
const afterSleep=recover(defeatEnemies(extended),'long-rest');assert.equal(afterSleep.activeEffects.length,0);assert.equal(afterSleep.actors[0].concentration,null);assert.equal(rules.campaignTime(afterSleep),28806);assert.equal(rules.longRestWaitSeconds(afterSleep),57600);
const lasting=castFixture(travelFight(),'lasting-ward','standard:1',['adventurer']).state;
const afterLong=recover(defeatEnemies(lasting),'long-rest');assert.equal(afterLong.activeEffects.length,1);assert.equal(rules.effectRemainingSeconds(afterLong,afterLong.activeEffects[0]),7194);
const almost={...afterLong,campaign:{...afterLong.campaign,elapsedSeconds:afterLong.campaign.elapsedSeconds+57599,elapsedMinutes:Math.floor((afterLong.campaign.elapsedSeconds+57599)/60)}};
assert.equal(rules.longRestWaitSeconds(almost),1);assert.equal(rules.recoveryCommand(almost,{type:'long-rest'}).ok,false);
const eligible={...almost,campaign:{...almost.campaign,elapsedSeconds:almost.campaign.elapsedSeconds+1,elapsedMinutes:Math.floor((almost.campaign.elapsedSeconds+1)/60)}};
assert.equal(rules.longRestWaitSeconds(eligible),0);assert.equal(rules.recoveryCommand(eligible,{type:'long-rest'}).ok,true);
console.log('PASS: precise campaign seconds, one-time combat accounting, spell travel, expiration, concentration and rest cooldown');

const waited=recover(defeatEnemies(walk),'wait',{minutes:10});assert.equal(rules.campaignTime(waited),606);assert.equal(rules.effectRemainingSeconds(waited,waited.activeEffects[0]),2994);assert.deepEqual(waited.actors[0].spellSlots,[2,2]);
assert.equal(rules.recoveryCommand(waited,{type:'wait',minutes:961}).ok,false);
assert.equal(rules.recoveryCommand(waited,{type:'wait',minutes:0}).ok,false);
const preciseSave=rules.createCampaignSave(waited);assert.equal(preciseSave.clockSeconds,606);assert.throws(()=>rules.readCampaignSave({...preciseSave,clockSeconds:1}),/Invalid campaign clock/);
console.log('PASS: explicit downtime waits, no resource refill, and validated portable elapsed clock');

const xpTable=[0,300,900,2700,6500,14000,23000,34000,48000,64000,85000,100000,120000,140000,165000,195000,225000,265000,305000,355000];
for(const [i,xp] of xpTable.entries()){assert.equal(rules.xpThreshold(i+1),xp);assert.equal(rules.levelForXP(xp),i+1);if(i>0)assert.equal(rules.levelForXP(xp-1),i);}
assert.equal(rules.levelForXP(999999),20);assert.throws(()=>rules.xpThreshold(21));
function levelFixture(level,{name='Adventurer',species='Human',cls='wizard'}={}){
 const prof=level>=5?3:2,abilities=Object.fromEntries(['strength','dexterity','constitution','intelligence','wisdom','charisma'].map(n=>[n,{score:12,modifier:1,savingThrow:1}]));
 return {format:'AdventurerPlanner2024',schemaVersion:2,derived:{identity:{name,species,background:'Acolyte',lineage:'',size:'M',level},classLevels:{[cls]:level},progression:Array.from({length:level},(_,i)=>({classId:cls,subclass:i>=2?'Test Subclass':null})),proficiencyBonus:prof,abilities,completeness:{hasClass:true,hasSpecies:true,hasBackground:true,hasUnresolvedWarnings:false},consistency:{passed:true},combat:{maxHitPoints:level===4?24:30,armorClass:13,speed:30,attacksPerAction:cls==='fighter'&&level>=5?2:1},resources:[{id:'test:pool',classId:cls,name:'Test pool',maximum:level===4?2:3,recovery:{shortRest:{mode:'none'},longRest:{mode:'all'}}}],features:[],attacks:[],spellcasting:{spellEntries:[],slotPools:{standard:level===4?[{spellLevel:1,maximum:4},{spellLevel:2,maximum:3}]:[{spellLevel:1,maximum:4},{spellLevel:2,maximum:3},{spellLevel:3,maximum:2}]}},equipment:{equipped:{armor:'',main:'',offhand:''},items:{starting:[],purchased:[{name:'Dagger',quantity:1}]}}}};
}
const lev4=levelFixture(4),lev5=levelFixture(5);
const xpDef=JSON.parse(JSON.stringify(sampleDefinition));xpDef.scenes[0].reward.xpPerCharacter=3800;
const xpPC=rules.importCharacter(lev4,{id:'adventurer',position:{x:1,y:1},initiative:20}).actor;
let xpState=rules.startStoryCampaign({definition:xpDef,party:[xpPC]});
assert.equal(rules.characterProgress(xpState).totalXP,2700);assert.equal(rules.characterProgress(xpState).xpToNext,3800);
assert.throws(()=>rules.levelUpFromPlanner(xpState,{snapshot:lev5}),/not ready/);
xpState=defeatEnemies(xpState);xpState={...xpState,actors:xpState.actors.map(a=>a.id==='adventurer'?{...a,hp:7,temporaryHp:2,spellSlots:[1,0,0,0,0,0,0,0,0],hitDice:[{sides:6,max:4,remaining:1}],classResources:{'test:pool':{max:2,remaining:0,shortRest:0,longRest:'all'}},inventory:{dagger:0}}:a)};
assert.throws(()=>rules.levelUpFromPlanner(xpState,{snapshot:lev5}),/not eligible/);
const rewardClaim=rules.claimStoryReward(xpState),earned=rewardClaim.state;assert.equal(rules.storyProgress(earned).rewardClaimed,true);assert.equal(rules.characterProgress(earned).totalXP,6500);assert.equal(rules.characterProgress(earned).eligible,true);assert.throws(()=>rules.claimStoryReward(earned),/No unclaimed/);
assert.throws(()=>rules.levelUpFromPlanner(earned,{snapshot:lev5,expectedRevision:99}),/Stale/);
assert.throws(()=>rules.levelUpFromPlanner(earned,{snapshot:levelFixture(5,{name:'Different'})}),/origin/);
assert.throws(()=>rules.levelUpFromPlanner(earned,{snapshot:levelFixture(5,{species:'Elf'})}),/origin/);
assert.throws(()=>rules.levelUpFromPlanner(earned,{snapshot:levelFixture(5,{cls:'fighter'})}),/Existing class levels/);
assert.throws(()=>rules.levelUpFromPlanner(earned,{snapshot:levelFixture(6)}),/exactly/);
const changedGear=JSON.parse(JSON.stringify(lev5));changedGear.derived.equipment.equipped.armor='Plate';assert.throws(()=>rules.levelUpFromPlanner(earned,{snapshot:changedGear}),/equipped items/);
const changedSub=JSON.parse(JSON.stringify(lev5));changedSub.derived.progression[2].subclass='Changed Subclass';assert.throws(()=>rules.levelUpFromPlanner(earned,{snapshot:changedSub}),/subclass history/);
const upgraded=rules.levelUpFromPlanner(earned,{snapshot:lev5}).state,promoted=upgraded.actors.find(a=>a.id==='adventurer');
assert.equal(promoted.progression.level,5);assert.equal(promoted.proficiencyBonus,3);assert.equal(promoted.maxHp,30);assert.equal(promoted.hp,7);assert.equal(promoted.temporaryHp,2);assert.deepEqual(promoted.inventory,{dagger:0});assert.deepEqual(promoted.spellSlots,[1,0,2,0,0,0,0,0,0]);assert.deepEqual(promoted.hitDice,[{sides:6,max:5,remaining:2}]);assert.equal(promoted.classResources['test:pool'].remaining,1);
assert.equal(rules.characterProgress(upgraded).totalXP,6500);assert.equal(rules.characterProgress(upgraded).xpToNext,7500);
assert.throws(()=>rules.levelUpFromPlanner(upgraded,{snapshot:lev5}),/not eligible/);
const savedUpgrade=rules.readCampaignSave(rules.createCampaignSave(upgraded)).state;assert.equal(savedUpgrade.actors[0].progression.level,5);
const afterClaim=rules.advanceStoryCampaign(savedUpgrade);assert.equal(afterClaim.events.some(e=>e.type==='story-reward'),false);assert.equal(rules.characterProgress(afterClaim.state).earnedXP,3800);assert.equal(afterClaim.state.actors[0].hp,7);
console.log('PASS: 20 XP thresholds, independent reward claiming, Planner advancement, identity/class history validation and preserved resource deficits');
