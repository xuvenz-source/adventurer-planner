const assert=require('node:assert/strict');
const fs=require('node:fs');
const rules=require('../adventurer-rules.js');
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
assert.match(html,/issue\('opportunity-attack',\{actorId:reactor\.id,attackId:legal\[0\]\.id\},attackDice\(legal\[0\]\)\)/);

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
assert.match(html,/moving=false;render\(\);scheduleNpc\(\)/);
assert.match(html,/else routeTo\(\{x,y\}\)/);
assert.match(html,/n\.diagonal%2===1\?10:5/);
assert.match(html,/state\.pendingDefense\|\|state\.pendingMovement/);
assert.match(html,/function scheduleNpc\(\)/);
assert.match(html,/npcTimer=setTimeout/);
assert.match(html,/issue\('attack',\{attackId:profile.id,targetId:selectedTarget\}/);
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
 const diceSource=html.slice(html.indexOf('function attackDice(profile)'),html.indexOf("document.getElementById('attack').onclick"));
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
const endZone={...zone,casterId:'enemy',spellId:'hazard',target:'enemy',origin:{x:1,y:1},area:{shape:'sphere',radius:10},triggers:['end'],damage:[{type:'fire',count:1,sides:4,bonus:0}],expiresRound:5,triggered:[]};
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
