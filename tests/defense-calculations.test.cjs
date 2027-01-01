// Execute the real armor class calculator against representative character configurations.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
// Compile every inline browser script before running rules tests. A malformed
// brace in a render function previously left the whole planner blank despite
// isolated rule tests passing.
const inlineScripts=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)];
assert.ok(inlineScripts.length>=4,'Expected planner inline scripts');
for(const [index,match] of inlineScripts.entries()){
 assert.doesNotThrow(()=>new vm.Script(match[1],{filename:'index.html inline script '+(index+1)}),'Browser script '+(index+1)+' must parse');
}
console.log('PASS: all '+inlineScripts.length+' inline browser scripts compile');

const speciesStart=html.indexOf('window.PLANNER_DATA = ')+'window.PLANNER_DATA = '.length;
const speciesData=JSON.parse(html.slice(speciesStart,html.indexOf(';\n',speciesStart))).species;
const begin=html.indexOf('function equipmentAC('),end=html.indexOf('\nfunction ironMindAlternativeRequired()',begin);
assert.ok(begin>=0&&end>begin,'Equipment AC function not found');
const code=html.slice(begin,end);
const armorBegin=html.indexOf('const ARMOR_AC='),armorEnd=html.indexOf(';',armorBegin);
assert.ok(armorBegin>=0&&armorEnd>armorBegin,'Armor metadata missing');
const ARMOR_AC=vm.runInNewContext(html.slice(armorBegin,armorEnd)+';ARMOR_AC');
function calculate({armor='',offhand='',plan=['fighter'],subclasses={},mageArmor=false,barkskin=false,spells=[],feats=[]}={},m={dex:2,wis:3,con:3,cha:3}){
 const state={gearSlots:{armor,offhand},plan,mageArmor,barkskin};
 const context=vm.createContext({state,ARMOR_AC,armorProficienciesAtLevel:()=>new Set(plan.includes('monk')?[]:['shield']),levelCount:()=>Object.fromEntries(plan.map(x=>[x,3])),subOf:id=>subclasses[id]?{id:subclasses[id]}:null,hasMageArmor:()=>spells.includes('Mage Armor'),hasBarkskin:()=>spells.includes('Barkskin'),selectedFeats:()=>feats.map(name=>({feat:{name}}))});
 vm.runInContext(code,context);return context.equipmentAC(m);
}
assert.equal(calculate().ac,12,'Unarmored base AC');
assert.equal(calculate({armor:'Leather Armor'}).ac,13,'Light armor adds full Dexterity');
assert.equal(calculate({armor:'Half Plate Armor'}, {dex:4,wis:0,con:0,cha:0}).ac,17,'Medium armor caps Dexterity at +2');
assert.equal(calculate({armor:'Plate Armor'}, {dex:4,wis:0,con:0,cha:0}).ac,18,'Heavy armor ignores Dexterity');
assert.equal(calculate({armor:'Plate Armor',offhand:'Shield'}).ac,20,'Shield adds 2 AC');
assert.equal(calculate({armor:'Plate Armor',feats:['Defense']}).ac,19,'Defense style adds 1 AC while armored');
assert.equal(calculate({feats:['Defense']}).ac,12,'Defense style does not work unarmored');
assert.equal(calculate({plan:['monk']}).ac,15,'Monk Unarmored Defense uses Wisdom');
assert.equal(calculate({plan:['monk'],offhand:'Shield'}).ac,12,'Untrained shield disables Monk defense without granting AC');
assert.equal(calculate({plan:['barbarian']}).ac,15,'Barbarian Unarmored Defense uses Constitution');
assert.equal(calculate({plan:['barbarian'],offhand:'Shield'}).ac,17,'Barbarian defense permits shields');
assert.equal(calculate({plan:['sorcerer'],subclasses:{sorcerer:'Draconic'}}).ac,15,'Draconic Resilience uses Charisma');
assert.equal(calculate({mageArmor:true,spells:['Mage Armor']}).ac,15,'Mage Armor can replace unarmored base');
assert.equal(calculate({mageArmor:true}).ac,12,'Unavailable Mage Armor cannot be applied');
assert.equal(calculate({barkskin:true,spells:['Barkskin']}).ac,17,'Barkskin imposes minimum 17 AC');
assert.equal(calculate({armor:'Plate Armor',barkskin:true,spells:['Barkskin']}).ac,18,'Barkskin does not reduce stronger armor');
console.log('PASS: equipment AC, shields, class defenses, Mage Armor and Barkskin');

const skillBegin=html.indexOf('function skillCheckModifier('),skillEnd=html.indexOf('\nfunction baseProfSkills()',skillBegin);
assert.ok(skillBegin>=0&&skillEnd>skillBegin,'Skill modifier function missing');
const skillCtx=vm.createContext({SKILLS:{deception:'cha',performance:'cha',persuasion:'cha',intimidation:'cha',perception:'wis',investigation:'int',insight:'wis'},otherworldlyGlamourBonus:()=>3});
vm.runInContext(html.slice(skillBegin,skillEnd),skillCtx);
const skillStats={m:{cha:2,wis:1,int:3},skills:['deception','perception','investigation'],prof:3};
assert.equal(skillCtx.skillCheckModifier('deception',skillStats),8,'Fey Wanderer social skill bonus stacks with proficiency');
assert.equal(skillCtx.skillCheckModifier('deception',skillStats,true),11,'Expertise and Fey Wanderer bonus stack');
assert.equal(skillCtx.skillCheckModifier('perception',skillStats,false),4,'Ordinary proficiency applies once');
assert.equal(skillCtx.skillCheckModifier('intimidation',{...skillStats,m:{...skillStats.m,cha:-1}}),2,'Minimum +1 Glamour bonus applies with negative Wisdom-independent Charisma modifier');
assert.equal(skillCtx.skillCheckModifier('performance',skillStats),5,'Fey Wanderer social bonus applies without proficiency');
assert.equal(skillCtx.skillCheckModifier('persuasion',skillStats),5,'Fey Wanderer social bonus includes Persuasion');
assert.equal(skillCtx.skillCheckModifier('intimidation',skillStats),5,'Fey Wanderer applies to every Charisma check, including Intimidation');
assert.equal(skillCtx.skillCheckModifier('perception',skillStats,true),7,'Expertise doubles Perception proficiency');
assert.equal(10+skillCtx.skillCheckModifier('perception',skillStats,true),17,'Passive Perception follows expertise modifier');
assert.equal(10+skillCtx.skillCheckModifier('investigation',skillStats,false),16,'Passive Investigation includes proficiency');
assert.equal(10+skillCtx.skillCheckModifier('investigation',skillStats,true),19,'Passive Investigation includes expertise');
assert.equal(10+skillCtx.skillCheckModifier('insight',skillStats,false),11,'Passive Insight uses Wisdom when untrained');
assert.equal(10+skillCtx.skillCheckModifier('insight',{...skillStats,skills:[...skillStats.skills,'insight']},false),14,'Passive Insight includes proficiency');
for(const prof of [2,3,4,5,6]){
 const bard={...skillStats,prof,counts:{bard:2}};
 assert.equal(skillCtx.skillCheckModifier('insight',bard),1+Math.floor(prof/2),'Jack of All Trades rounds down');
 assert.equal(skillCtx.skillCheckModifier('perception',bard),1+prof,'Jack of All Trades does not stack with proficiency');
 assert.equal(skillCtx.skillCheckModifier('perception',bard,true),1+2*prof,'Jack of All Trades does not stack with expertise');
}
assert.equal(skillCtx.skillCheckModifier('insight',{...skillStats,counts:{bard:1}}),1,'Jack of All Trades requires Bard 2');
assert.equal(skillCtx.skillCheckModifier('insight',{...skillStats,counts:{bard:2}},true),2,'Untrained skill cannot receive stale expertise');
console.log('PASS: Fey Wanderer skill scope, expertise and passive Perception');


 // Exercise the actual derived character statistics with controlled inputs.
const db=html.indexOf('function derived()'),de=html.indexOf('\nfunction castingSources()',db);
assert.ok(db>=0&&de>db);
function stats(plan, speciesName='Human', feats=[], subclass={}, con=14, armor='', offhand='', wis=10, str=10, variant=''){
 const state={plan,species:speciesName,variant,ac:'',hp:'',gearSlots:{armor,offhand}};
 const dice={fighter:10,wizard:6,barbarian:12,sorcerer:6,rogue:8,monk:8,ranger:10};
 const counts=Object.fromEntries([...new Set(plan)].map(id=>[id,plan.filter(x=>x===id).length]));
 const ctx=vm.createContext({state,ARMOR_AC,A:['str','dex','con','int','wis','cha'],abilityTotals:()=>({str,dex:14,con,int:10,wis,cha:10}),mod:n=>Math.floor((n-10)/2),cl:id=>dice[id]?{hitDie:dice[id]}:null,levelCount:()=>counts,subOf:(id,l)=>l>=3&&subclass[id]?{id:subclass[id]}:null,hasFeat:n=>feats.includes(n),species:()=>speciesData.find(x=>x.name===speciesName),equipmentAC:()=>({ac:12}),pb:()=>2+Math.floor((plan.length-1)/4),profSkills:()=>[],effectiveSavingThrows:()=>[]});
 vm.runInContext(html.slice(db,de),ctx);return ctx.derived();
}
for(const sp of speciesData){
 const expected=sp.name==='Goliath'?35:30;
 assert.equal(stats(['fighter'],sp.name).speed,expected,'Species base walking speed: '+sp.name);
}
assert.equal(stats(['fighter'],'Elf',[],{},14,'','',10,10,'Wood Elf Lineage').speed,35,'Wood Elf Lineage grants 35 ft');
assert.equal(stats(['fighter'],'Elf',[],{},14,'','',10,10,'Drow Lineage').speed,30,'Drow Lineage keeps 30 ft');
assert.equal(stats(['fighter'],'Elf',[],{},14,'','',10,10,'High Elf Lineage').speed,30,'High Elf Lineage keeps 30 ft');
assert.equal(stats(Array(6).fill('ranger'),'Goliath').speeds.swim,45,'Goliath base speed and Roving stack');
assert.equal(stats(['fighter']).hp,12);
assert.equal(stats(['fighter','wizard']).hp,18);
assert.equal(stats(['wizard','fighter']).hp,16);
assert.equal(stats(['fighter','fighter'],'Dwarf',['Tough']).hp,26);
assert.equal(stats(['sorcerer','sorcerer','sorcerer'],'Human',[],{sorcerer:'Draconic'}).hp,23);
assert.equal(stats(['wizard','wizard'],'Human',[],{},2).hp,3,'Minimum one HP per level');
assert.equal(stats(['fighter'],'Human',['Alert']).initiative,4);
assert.equal(stats(Array(5).fill('fighter')).prof,3);
assert.equal(stats(Array(5).fill('barbarian')).speed,40,'Barbarian Fast Movement');
assert.equal(stats(Array(5).fill('ranger')).speed,30,'Roving not acquired before Ranger 6');
assert.equal(stats(Array(6).fill('ranger')).speed,40,'Roving acquired at Ranger 6');
assert.equal(stats(Array(6).fill('ranger')).speeds.climb,40,'Roving climb speed matches walking speed');
assert.equal(stats(Array(6).fill('ranger')).speeds.swim,40,'Roving swim speed matches walking speed');
assert.equal(stats(Array(5).fill('ranger')).speeds.climb,undefined,'No Roving climb speed before Ranger 6');
assert.equal(stats(Array(6).fill('ranger'),'Human',[],{},14,'Plate Armor','',10,15).speeds.swim,undefined,'Heavy armor suppresses Roving swim speed');
assert.equal(stats(Array(6).fill('ranger'),'Human',['Speedy']).speeds.climb,50,'Roving climb speed tracks modified walking speed');
assert.equal(stats(Array(6).fill('ranger'),'Human',[],{},14,'Half Plate Armor').speed,40,'Roving works in medium armor');
assert.equal(stats(Array(6).fill('ranger'),'Human',[],{},14,'Plate Armor','',10,15).speed,30,'Heavy armor disables Roving');
assert.equal(stats([...Array(6).fill('ranger'),...Array(5).fill('barbarian')],'Human',['Speedy']).speed,60,'Roving, Fast Movement and Speedy stack');
for(const armor of ['Ring Mail','Chain Mail','Splint Armor','Plate Armor'])assert.equal(stats(Array(5).fill('barbarian'),'Human',[],{},14,armor,'',10,15).speed,30,'Heavy armor disables Barbarian movement: '+armor);
for(const armor of ['Leather Armor','Half Plate Armor'])assert.equal(stats(Array(5).fill('barbarian'),'Human',[],{},14,armor).speed,40,'Non-heavy armor permits Barbarian movement: '+armor);
assert.equal(stats(Array(2).fill('monk'),'Human',[],{},14,'Leather Armor').speed,30,'Monk movement disabled by armor');
assert.equal(stats(Array(2).fill('monk'),'Human',[],{},14,'','Shield').speed,30,'Monk movement disabled by shield');
for(const [armor,required] of [['Chain Mail',13],['Splint Armor',15],['Plate Armor',15]]){
 assert.equal(stats(['fighter'],'Human',[],{},14,armor,'',10,required-1).speed,20,'Insufficient Strength: '+armor);
 assert.equal(stats(['fighter'],'Human',[],{},14,armor,'',10,required).speed,30,'Sufficient Strength: '+armor);
}
assert.equal(stats(['fighter'],'Human',[],{},14,'Ring Mail').speed,30,'Ring Mail has no Strength requirement');
assert.equal(stats(Array(5).fill('barbarian'),'Human',['Speedy'],{},14,'Plate Armor').speed,30,'Heavy armor penalty stacks with Speedy but disables Fast Movement');
assert.equal(stats(['monk','monk','barbarian','barbarian','barbarian','barbarian','barbarian']).speed,50,'Monk and Barbarian movement stack when unarmored');
assert.equal(stats(Array(2).fill('monk')).speed,40,'Monk movement at level 2');
assert.equal(stats(Array(6).fill('monk')).speed,45,'Monk movement at level 6');
for(const [level,expected] of [[1,30],[2,40],[5,40],[6,45],[10,50],[14,55],[18,60],[20,60]])assert.equal(stats(Array(level).fill('monk')).speed,expected,'Monk speed progression at level '+level);
assert.equal(stats(['fighter'],'Human',['Speedy']).speed,40,'Speedy movement bonus');
assert.equal(stats(['fighter'],'Human',['Boon of Speed','Speedy']).speed,70,'Speed bonuses stack');
assert.equal(stats(Array(3).fill('rogue'),'Human',[],{rogue:'Assassin'}).initiativeAdvantage,true,'Assassin initiative advantage');
assert.equal(stats(Array(3).fill('fighter'),'Human',[],{fighter:'Champion'}).initiativeAdvantage,true,'Champion initiative advantage');
assert.equal(stats(Array(6).fill('barbarian')).initiativeAdvantage,false,'Feral Instinct not acquired before level 7');
assert.equal(stats(Array(7).fill('barbarian')).initiativeAdvantage,true,'Feral Instinct at level 7');
assert.equal(stats(Array(2).fill('ranger'),'Human',[],{ranger:'Gloom Stalker'},14,'','',16).initiative,2);
assert.equal(stats(Array(3).fill('ranger'),'Human',[],{ranger:'Gloom Stalker'},14,'','',16).initiative,5);
assert.equal(stats(Array(3).fill('ranger'),'Human',[],{ranger:'Gloom Stalker'},14,'','',8).initiative,1);
const ambusher=stats(['ranger','ranger','ranger','rogue','rogue','rogue'],'Human',['Alert'],{ranger:'Gloom Stalker',rogue:'Assassin'},14,'','',16);
assert.equal(ambusher.initiative,8,'Alert and Dread Ambusher stack using total character proficiency');
assert.equal(ambusher.initiativeAdvantage,true,'Assassinate stacks with initiative modifiers');
console.log('PASS: HP, multiclass hit dice, Tough, Dwarf, Draconic and initiative calculations');

const sb=html.indexOf('function ironMindAlternativeRequired()'),se=html.indexOf('\nfunction derived()',sb);
assert.ok(sb>=0&&se>sb);
function saves(first,levels,subclass={},alternative='',feats=[],plan=[first]){
 const ctx=vm.createContext({state:{plan,ironMindSave:alternative},A:['str','dex','con','int','wis','cha'],selectedFeats:(max=20)=>feats.filter(([, ,i=4])=>i<=max).map(([name,a])=>({feat:{name},entry:{a}})),cl:id=>({saves:({fighter:['str','con'],rogue:['dex','int'],cleric:['wis','cha'],ranger:['str','dex']})[id]}),levelCount:()=>levels,subOf:id=>subclass[id]?{id:subclass[id]}:null});
 vm.runInContext(html.slice(sb,se),ctx);return Array.from(ctx.effectiveSavingThrows());
}
assert.deepEqual(saves('fighter',{fighter:1,rogue:1}),['str','con'],'Multiclass does not grant additional starting saves');
assert.deepEqual(saves('rogue',{rogue:15}),['dex','int','wis','cha'],'Slippery Mind');
assert.deepEqual(saves('ranger',{ranger:7},{ranger:'Gloom Stalker'}),['str','dex','wis'],'Iron Mind grants Wisdom');
assert.deepEqual(saves('cleric',{cleric:1,ranger:7},{ranger:'Gloom Stalker'},'int'),['wis','cha','int'],'Iron Mind alternative when Wisdom already proficient');
assert.deepEqual(saves('ranger',{ranger:8},{ranger:'Gloom Stalker'},'int',[['Resilient','wis',4]],Array(8).fill('ranger')),['str','dex','wis','int'],'Earlier Resilient enables Iron Mind alternative');
assert.deepEqual(saves('ranger',{ranger:8},{ranger:'Gloom Stalker'},'int',[['Resilient','wis',8]],Array(8).fill('ranger')),['str','dex','wis'],'Later Resilient does not retroactively enable alternative');
assert.deepEqual(saves('fighter',{fighter:4},{},'',[['Resilient','wis']]),['str','con','wis'],'Resilient grants chosen save');
assert.deepEqual(saves('fighter',{fighter:4},{},'',[['Resilient','invalid']]),['str','con'],'Invalid Resilient choice grants no save');
console.log('PASS: starting class, subclass and feat saving throw proficiencies');

 // Tool grants from all sources must participate in duplicate checks.
const tb=html.indexOf('function effectiveToolProficiencies()'),te=html.indexOf('\nfunction existingSkillProficiencies()',tb);
const cb=html.indexOf('function toolProficiencyTaken('),ce=html.indexOf('\nfunction loreBonusSkills()',cb);
assert.ok(tb>=0&&te>tb&&cb>=0&&ce>cb);
const toolsContext=vm.createContext({hasFeat:()=>false,uniq:a=>[...new Set(a)],baseToolProficiencies:()=>["Smith's Tools","Thieves' Tools"],subclassToolProficiencies:()=>["Disguise Kit"],studentOfWarTools:()=>["Carpenter's Tools"],skilledGrants:()=>[{value:"tool:Smith's Tools"},{value:"tool:Herbalism Kit"},{value:"skill:arcana"}]});
vm.runInContext(html.slice(tb,te)+'\n'+html.slice(cb,ce),toolsContext);
assert.deepEqual(Array.from(toolsContext.effectiveToolProficiencies()),["Smith's Tools","Thieves' Tools","Disguise Kit","Carpenter's Tools","Herbalism Kit"]);
for(const tool of toolsContext.effectiveToolProficiencies())assert.ok(toolsContext.toolProficiencyTaken(tool),'Duplicate guard missing '+tool);
assert.equal(toolsContext.toolProficiencyTaken('Lute'),false);
console.log('PASS: tool proficiency aggregation and duplicate prevention');

const gb=html.indexOf('function ownedGearCounts()'),ge=html.indexOf('\nfunction equippedWeaponProperties(',gb);
const wb=html.indexOf('function weightAdjustment('),we=html.indexOf('\nfunction weightSummary(',wb);
assert.ok(gb>=0&&ge>gb&&wb>=0&&we>wb);
function inventory({gearSlots={armor:'',main:'',offhand:''},purchases=[],granted=[],mageArmor=false,barkskin=false,spells=[],speciesName='Human',size='M',adjustment=0,money=0}={}){
 const state={gearSlots,purchases,mageArmor,barkskin,species:speciesName,size,weightAdjustment:adjustment};
 const metadata={dagger:{weight:1},shield:{weight:6},greatsword:{weight:6},'leather armor':{weight:10},horse:{weight:1000,category:'Mount'}};
 const ctx=vm.createContext({state,selectedPackage:k=>k==='class'?granted:[],subclassGrantedItems:()=>[],MASTERY_WEAPONS:{Greatsword:{props:['2H']},Dagger:{props:['L']}},GEAR_OPTIONS:{armor:['','Leather Armor'],main:['','Dagger','Greatsword'],offhand:['','Dagger','Shield']},hasMageArmor:()=>spells.includes('Mage Armor'),hasBarkskin:()=>spells.includes('Barkskin'),abilityTotals:()=>({str:10}),species:()=>({size:['M']}),ITEM_PREVIEW_METADATA:metadata,START_PACKAGES:{items:{}},startingMoney:()=>money,purchaseTotal:()=>0,uniq:a=>[...new Set(a)]});
 vm.runInContext(html.slice(gb,ge)+'\n'+html.slice(wb,we),ctx);return {state,ctx};
}
let inv=inventory({gearSlots:{armor:'Leather Armor',main:'Greatsword',offhand:'Shield'},granted:['Shield'],mageArmor:true,spells:['Mage Armor']});
inv.ctx.reconcileOwnedGear();assert.equal(inv.state.gearSlots.main,'');assert.equal(inv.state.gearSlots.offhand,'Shield');assert.equal(inv.state.mageArmor,true);
inv=inventory({gearSlots:{armor:'',main:'Greatsword',offhand:'Shield'},granted:['Greatsword','Shield']});inv.ctx.reconcileOwnedGear();assert.equal(inv.state.gearSlots.offhand,'');
inv=inventory({gearSlots:{armor:'',main:'Dagger',offhand:'Dagger'},granted:['Dagger']});inv.ctx.reconcileOwnedGear();assert.equal(inv.state.gearSlots.offhand,'');
inv=inventory({gearSlots:{armor:'',main:'Dagger',offhand:'Dagger'},purchases:[{item:'Dagger',qty:2}]});inv.ctx.reconcileOwnedGear();assert.equal(inv.state.gearSlots.offhand,'Dagger');assert.equal(inv.ctx.carryingWeight().total,2);
inv=inventory({granted:['Shield','Horse'],money:5000});assert.equal(inv.ctx.carryingWeight().total,7);
for(const [adjustment,status] of [[50,'Unencumbered'],[51,'Encumbered'],[101,'Heavily encumbered'],[151,'Over carrying capacity']])assert.equal(inventory({adjustment}).ctx.carryingWeight().status,status);
assert.equal(inventory({speciesName:'Goliath'}).ctx.carryingWeight().capacity,300);
assert.equal(inventory({size:'L'}).ctx.carryingWeight().capacity,300);
console.log('PASS: inventory ownership, duplicate equipment, defensive spell reconciliation and carrying weight');

 // Feat prerequisite alternatives and expertise allocation.
const fb=html.indexOf('function checkFeatPrereq('),fe=html.indexOf('\n// Evaluate prerequisites',fb);
assert.ok(fb>=0&&fe>fb);
const fc=vm.createContext({A:['str','dex','con','int','wis','cha'],timeline:()=>[{i:1,c:{},features:['Weapon Mastery']},{i:3,c:{caster:'full'},features:['Spellcasting']}]});
vm.runInContext(html.slice(fb,fe),fc);
const scores={str:14,dex:12,con:10,int:10,wis:10,cha:10};
const check=(prerequisite,at=4,armor=null)=>fc.checkFeatPrereq({prerequisite},at,scores,armor);
assert.equal(check([{level:4}],3),false);
assert.equal(check([{level:4}],4),true);
assert.equal(check([{ability:[{str:13},{dex:13}]}]),true);
assert.equal(check([{ability:[{str:15},{dex:13}]}]),false);
assert.equal(check([{feature:['Weapon Mastery']}]),true);
assert.equal(check([{spellcasting:true}],2),false);
assert.equal(check([{spellcasting:true}],3),true);
assert.equal(check([{proficiency:[{armor:'medium'}]}],4,new Set(['light'])),false);
assert.equal(check([{proficiency:[{armor:'medium'}]}],4,new Set(['medium'])),true);
const eb=html.indexOf('function expertiseAllocation('),ee=html.indexOf('\nfunction expertiseDisplay(',eb);
assert.ok(eb>=0&&ee>eb);
const ec=vm.createContext({state:{expertise:['arcana','stealth']},expertiseSources:()=>[{label:'Rogue',count:2,eligible:null},{label:'Scholar',count:1,eligible:['arcana','history']}],conditionalFeatSkills:()=>({expert:['perception'],grants:[{kind:'expertise',skill:'perception'}]}),profSkills:()=>['arcana','history','stealth','perception','athletics'],uniq:a=>[...new Set(a)],title:x=>x});
vm.runInContext(html.slice(eb,ee),ec);
let allocation=ec.expertiseAllocation(['arcana','stealth','athletics','invalid']);
assert.equal(allocation.total,4);assert.equal(allocation.used,4);
assert.deepEqual(Array.from(allocation.invalid),['invalid']);
assert.deepEqual(Array.from(allocation.sources[1].assigned),['arcana']);
assert.equal(ec.canAssignExpertise('athletics'),true);
assert.equal(ec.canAssignExpertise('perception'),false);
assert.equal(ec.canAssignExpertise('invalid'),false);
console.log('PASS: feat prerequisites and constrained expertise allocation');

{
const sb=html.indexOf('function magicInitiateSources()'),se=html.indexOf('\nfunction wizardBookNames()',sb);
assert.ok(sb>=0&&se>sb);
const sc=vm.createContext({state:{species:'Human',humanFeat:'Magic Initiate',magicInitiate:{'mi-human':{list:'Druid',ability:'wis'},'mi-background':{list:'Wizard',ability:'int'}},options:{EI:['Pact of the Tome']}},background:()=>({name:'Acolyte',feats:[{'magic initiate; cleric|PHB':true}]}),title:s=>s[0].toUpperCase()+s.slice(1),selectedFeats:()=>[{slot:{key:'r',i:4},feat:{name:'Ritual Caster'},entry:{a:'int'}},{slot:{key:'p',id:'paladin',l:2},feat:{name:'Blessed Warrior'}},{slot:{key:'d',id:'ranger',l:2},feat:{name:'Druidic Warrior'}},{slot:{key:'f',i:4},feat:{name:'Fey-Touched'},entry:{a:'cha'}}],getLevel:()=>8,pb:()=>3,levelCount:()=>({warlock:2,wizard:7,bard:6}),subOf:id=>({name:id==='wizard'?'Evoker':'College of Lore'})});
vm.runInContext(html.slice(sb,se),sc);
const mi=sc.magicInitiateSources();assert.equal(mi.length,2);assert.equal(mi[0].list,'Cleric');assert.equal(mi[1].list,'Druid');assert.equal(mi[1].ability,'wis');assert.equal(mi[0].cantrips,2);assert.equal(mi[0].prepared,1);
assert.equal(sc.ritualCasterSources()[0].prepared,3);
assert.deepEqual(Array.from(sc.warriorCantripSources(),x=>x.list),['Cleric','Druid']);
assert.deepEqual(Array.from(sc.touchedSpellSources()[0].schools),['E','D']);
assert.equal(sc.tomeSpellSources()[0].cantrips,3);assert.equal(sc.tomeSpellSources()[0].prepared,2);
assert.equal(sc.loreSpellSources()[0].max,3);
assert.deepEqual(Array.from(sc.savantSpellSources(),x=>x.prepared),[2,1,1]);
assert.deepEqual(Array.from(sc.savantSpellSources(),x=>x.max),[2,3,4]);
console.log('PASS: bonus spell source counts and class restrictions');

}

{
const b=html.indexOf('function isLegalSpell('),e=html.indexOf('\nfunction spellPicks(',b);
const c=vm.createContext({wizardBookNames:()=>['Shield','Magic Missile']});vm.runInContext(html.slice(b,e),c);
const spell=(level,classes,school='E',ritual=false,name='Test')=>({level,classes,school,ritual,name});
const legal=(sp,source)=>c.isLegalSpell(sp,source);
assert.equal(legal(spell(0,['Cleric']),{caster:'magic-initiate',list:'Cleric'}),true);
assert.equal(legal(spell(2,['Cleric']),{caster:'magic-initiate',list:'Cleric'}),false);
assert.equal(legal(spell(1,['Wizard']),{caster:'magic-initiate',list:'Cleric'}),false);
assert.equal(legal(spell(1,['Wizard'],'D',true),{caster:'ritual-caster'}),true);
assert.equal(legal(spell(2,['Wizard'],'D',true),{caster:'ritual-caster'}),false);
assert.equal(legal(spell(1,['Wizard'],'D'),{caster:'ritual-caster'}),false);
assert.equal(legal(spell(1,['Wizard'],'D'),{caster:'touched',schools:['E','D']}),true);
assert.equal(legal(spell(1,['Wizard'],'N'),{caster:'touched',schools:['E','D']}),false);
assert.equal(legal(spell(0,['Druid']),{caster:'warrior-cantrips',list:'Druid'}),true);
assert.equal(legal(spell(1,['Druid']),{caster:'warrior-cantrips',list:'Druid'}),false);
assert.equal(legal(spell(1,['Wizard'],'A',false,'Shield'),{caster:'wizard-prepared',max:2}),true);
assert.equal(legal(spell(1,['Wizard'],'A',false,'Mage Armor'),{caster:'wizard-prepared',max:2}),false);
console.log('PASS: spell source legality and wizard spellbook membership');
}

{
const prefix='window.PLANNER_DATA = ',at=html.indexOf(prefix)+prefix.length;
const data=JSON.parse(html.slice(at,html.indexOf(';\n',at)));
const p=html.indexOf('const pb='),pe=html.indexOf(';',p);
const dice={barbarian:12,bard:8,cleric:8,druid:8,fighter:10,monk:8,paladin:10,ranger:10,rogue:8,sorcerer:6,warlock:8,wizard:6};
for(const cls of data.classes)for(let level=1;level<=20;level++){
 const state={plan:Array(level).fill(cls.id),species:'Human',variant:'',ac:'',hp:''};
 const ctx=vm.createContext({state,ARMOR_AC,A:['str','dex','con','int','wis','cha'],abilityTotals:()=>({str:10,dex:14,con:14,int:10,wis:10,cha:10}),mod:n=>Math.floor((n-10)/2),cl:id=>data.classes.find(c=>c.id===id),levelCount:()=>({[cls.id]:level}),getLevel:()=>level,subOf:()=>null,hasFeat:()=>false,species:()=>({speed:30}),equipmentAC:()=>({ac:12}),profSkills:()=>[],selectedFeats:()=>[]});
 vm.runInContext(html.slice(p,pe+1)+'\n'+html.slice(sb,se)+'\n'+html.slice(db,de),ctx);
 const d=ctx.derived(),die=dice[cls.id];
 assert.equal(d.hp,die+2+(level-1)*(die/2+3),cls.name+' HP at '+level);
 assert.equal(d.prof,2+Math.floor((level-1)/4));
 assert.equal(d.initiative,2);
 const expected=[...cls.saves];if(cls.id==='rogue'&&level>=15)expected.push('wis','cha');if(cls.id==='monk'&&level>=14)expected.push('str','dex','con','int','wis','cha');
 assert.deepEqual(Array.from(d.saves),[...new Set(expected)]);
}
console.log('PASS: actual class data HP, saves, initiative and proficiency across 240 class-level scenarios');
}
// Run the application functions together, without starting browser storage or file handlers.
{
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
 const app=scripts.find(s=>s.includes('function renderCharacter()'));
 const context=vm.createContext({window:{addEventListener(){}},document:{addEventListener(){},querySelector:()=>({addEventListener(){}})},navigator:{},console,assert,localStorage:{getItem:()=>null}});
 vm.runInContext(scripts.find(s=>s.includes('window.PLANNER_DATA = ')),context);
 const source=app.slice(app.indexOf('const D=window.PLANNER_DATA'),app.indexOf("try{let raw=localStorage.getItem(STORAGE)"));
 vm.runInContext(source,context);
 vm.runInContext(String.raw`
 function build(plan,overrides={}){
  state=loadState({plan,species:'Human',scores:{str:14,dex:16,con:10,int:12,wis:16,cha:8},...overrides});
 }
 function equip(main,offhand='',armor=''){
  state.gearSlots={main,offhand,armor};
  return weaponRows(derived());
 }
 function style(name){state.feats={[featSlots().find(s=>s.cat.includes('FS')).key]:{name}};}
 build(['cleric','druid']);
 assert.equal(warnings().filter(x=>x.includes('Order under')).length,2);
 assert.match(renderAbilities(),/order:cleric/);
 assert.match(renderAbilities(),/order:druid/);
 state=loadState({...state,clericOrder:'Thaumaturge',druidOrder:'Magician'});
 assert.equal(castingSources().map(s=>s.cantrips).join(), '4,3');
 assert.equal(skillCheckModifier('arcana',derived()),7);
 for(const skill of ['religion','nature'])assert.equal(skillCheckModifier(skill,derived()),4);
 assert.equal(skillCheckModifier('history',derived()),1);
 state.scores.wis=8;
 assert.equal(skillCheckModifier('arcana',derived()),3);
 state.plan=['cleric'];
 assert.equal(skillCheckModifier('nature',derived()),1);
 assert.match(renderReview(),/Thaumaturge/);
 assert.doesNotMatch(renderOrders(derived(),true),/Magician/);
 state.clericOrder='Protector';
 assert.equal(castingSources()[0].cantrips,3);
 assert.equal(equip('Longsword')[0].hit,4);
 assert.ok(armorProficienciesAtLevel(1).has('heavy'));
 build(['wizard','druid'],{druidOrder:'Warden'});
 assert.ok(!armorProficienciesAtLevel(1).has('medium'));
 assert.ok(armorProficienciesAtLevel(2).has('medium'));
 assert.equal(equip('Longsword')[0].hit,4);
 build(['wizard'],{clericOrder:'Protector'});
 assert.equal(equip('Longsword','Shield')[0].hit,2);
 assert.equal(derived().ac,13);
 assert.ok(gearWarnings(derived()).some(s=>s.includes('Shield training')));
 equip('Dagger','','Plate Armor');
 assert.equal(gearWarnings(derived()).length,2);
 build(['bard','bard','bard'],{subclasses:{bard:'Valor'}});
 assert.equal(equip('Longsword','Shield')[0].hit,4);
 assert.equal(derived().ac,15);
 build(['rogue']);
 assert.equal(equip('Rapier')[0].hit,5);
 assert.equal(equip('Longsword')[0].hit,2);
 build(['monk']);
 assert.equal(equip('Dagger')[0].damage,'1d6+3 piercing');
 assert.equal(equip('Quarterstaff')[0].hit,5);
 assert.equal(equip('Quarterstaff','Shield')[0].hit,4);
 assert.equal(derived().ac,13);
 build(['fighter']);
 for(const n of GEAR_OPTIONS.main.filter(Boolean)){
  const rows=equip(n).filter(x=>x.name!=='Unarmed Strike');
  assert.ok(rows.length,n);
  for(const r of rows){
   assert.ok(Number.isFinite(r.hit),n);
   assert.match(r.damage,/^[0-9]+(d[0-9]+)?[+-][0-9]+ (piercing|bludgeoning|slashing)$/,n);
  }
 }
 assert.equal(equip('Longsword')[1].damage,'1d10+2 slashing');
 assert.equal(equip('Longsword','Shield').filter(x=>x.name!=='Unarmed Strike').length,1);
 style('Dueling');
 assert.equal(equip('Longsword','Shield')[0].damage,'1d8+4 slashing');
 assert.equal(equip('Longsword')[1].damage,'1d10+2 slashing');
 assert.equal(equip('Longsword','Dagger')[0].damage,'1d8+2 slashing');
 style('Archery');
 assert.equal(equip('Longbow')[0].hit,7);
 assert.equal(equip('Dagger')[1].hit,5);
 style('Thrown Weapon Fighting');
 assert.equal(equip('Javelin')[1].damage,'1d6+4 piercing');
 assert.equal(equip('Javelin')[0].damage,'1d6+2 piercing');
 assert.equal(equip('Dagger','Shortsword').find(r=>r.mode==='Light extra attack').damage,'1d4 piercing');
 style('Two-Weapon Fighting');
 assert.equal(equip('Dagger','Shortsword').find(r=>r.mode==='Light extra attack').damage,'1d4+3 piercing');
 state.feats={};state.scores.str=8;state.scores.dex=8;
 assert.equal(equip('Dagger','Shortsword').find(r=>r.mode==='Light extra attack').damage,'1d4-1 piercing');
 assert.match(equip('Longbow')[0].info.join(),/Disadvantage/);
 build(['fighter'],{purchases:[{item:'longsword',qty:1},{item:'shield',qty:1}]});
 equip('Longsword','Shield');
 reconcileOwnedGear();
 assert.ok(!renderCharacter().includes('Attacks per Attack Action'),'Character tab must not duplicate the Attacks card');
 assert.match(renderReview(),/1d8\+2 slashing/);
 assert.match(renderReview(),/\+4 to hit/);
 state.purchases=[];
 reconcileOwnedGear();
 assert.equal(weaponRows(derived()).filter(x=>x.name!=='Unarmed Strike').length,0);
 build(['rogue'],{speciesSkills:{Human:'perception',Elf:'survival'},expertise:['perception']});
 assert.ok(derived().skills.includes('perception'));
 assert.ok(expertiseAllocation().applied.includes('perception'));
 assert.equal(skillCheckModifier('perception',derived(),true),7);
 state.species='Elf';
 assert.ok(!derived().skills.includes('perception'));
 assert.ok(derived().skills.includes('survival'));
 assert.ok(!expertiseAllocation().applied.includes('perception'));
 state.classSkills=['survival'];
 state.extraSkills=['survival'];
 assert.ok(warnings().some(w=>w.includes('overlaps another proficiency')));
 state=loadState({...state,speciesSkills:{Elf:'arcana'},variant:'Infernal Legacy'});
 assert.equal(speciesSkills().length,0);
 assert.equal(state.variant,'');
 for(const [variant,first,third,fifth] of [
  ['Drow Lineage','Dancing Lights','Faerie Fire','Darkness'],
  ['High Elf Lineage','Prestidigitation','Detect Magic','Misty Step'],
  ['Wood Elf Lineage','Druidcraft','Longstrider','Pass without Trace'],
  ['Abyssal Legacy','Poison Spray','Ray of Sickness','Hold Person'],
  ['Chthonic Legacy','Chill Touch','False Life','Ray of Enfeeblement'],
  ['Infernal Legacy','Fire Bolt','Hellish Rebuke','Darkness'],
  ['Forest Gnome Lineage','Speak with Animals'],
  ['Rock Gnome Lineage','Mending']
 ]){
  for(const level of [1,2,3,4,5]){
   const species=variant.includes('Gnome')?'Gnome':variant.includes('Legacy')?'Tiefling':'Elf';
   build(Array(level).fill('fighter'),{species,variant});
   assert.ok(warnings().some(w=>w.includes('spellcasting ability for')),variant);
   state.speciesSpellAbilities[speciesSpellProfile().key]='wis';
   state=loadState(JSON.parse(JSON.stringify(state)));
   assert.equal(speciesSpellProfile().ability,'wis');
   const names=autoGrants().map(g=>g.name.toLowerCase());
   for(const [spell,at] of [[first,1],[third,3],[fifth,5]])if(spell)assert.equal(names.includes(spell.toLowerCase()),level>=at,variant+' '+spell+' '+level);
   assert.ok(renderReview().includes('Species spells'));
  }
 }
 for(const [level,dice] of [[1,1],[4,1],[5,2],[10,2],[11,3],[16,3],[17,4],[20,4]]){
  build(Array(level).fill('fighter'),{species:'Dragonborn',variant:'Blue'});
  const benefits=speciesBenefits(derived());
  assert.ok(benefits.includes(dice+'d10 lightning'));
  assert.ok(benefits.includes('DC '+(10+Math.floor((level-1)/4))));
 }
 console.log('PASS: species proficiency, expertise, spell progression, save reload and Breath Weapon');
 // Required choices must be level-gated, survive JSON reload and stop granting
 // benefits when the class is removed or reduced below the feature level.
 build(['barbarian','barbarian']);
 assert.equal(primalKnowledgeSkills().length,0);
 assert.ok(!warnings().some(w=>w.startsWith('Primal Knowledge:')));
 state.plan.push('barbarian');
 assert.ok(warnings().some(w=>w.startsWith('Primal Knowledge: choose')));
 assert.match(renderAbilities(),/primal-knowledge/);
 state.primalKnowledgeSkill='survival';
 assert.ok(derived().skills.includes('survival'));
 assert.match(renderReview(),/Survival \+5 · Primal Knowledge/);
 assert.ok(!warnings().some(w=>w.startsWith('Primal Knowledge:')));
 state=loadState(JSON.parse(JSON.stringify(state)));
 assert.ok(derived().skills.includes('survival'));
 state.classSkills=['survival'];
 assert.ok(warnings().some(w=>w.startsWith('Primal Knowledge: Survival duplicates')));
 state.classSkills=[];state.plan.pop();
 assert.ok(!derived().skills.includes('survival'));
 state=loadState({...state,primalKnowledgeSkill:'arcana'});
 assert.equal(state.primalKnowledgeSkill,'');
 for(const [id,key,label,choice] of [
  ['cleric','blessedStrikes','Blessed Strikes','Divine Strike'],
  ['druid','elementalFury','Elemental Fury','Primal Strike']
 ]){
  build(Array(6).fill(id),{[key]:choice});
  assert.ok(!classFeatureGroups().some(g=>g.key===key));
  state.plan.push(id);state[key]='';
  assert.ok(warnings().includes(label+': choose a feature option.'));
  assert.match(renderAbilities(),new RegExp('class-feature:'+key));
  state[key]=choice;
  assert.ok(!warnings().includes(label+': choose a feature option.'));
  assert.ok(renderReview().includes(label+' · '+choice));
  state=loadState(JSON.parse(JSON.stringify(state)));
  assert.equal(state[key],choice);
  state=loadState({...state,[key]:'Impossible'});
  assert.equal(state[key],'');
 }
 build(['rogue','ranger','druid','ranger'],{languageChoices:['Elvish','Orc'],classLanguages:{rogue:['Infernal'],ranger:['Giant','Celestial']}});
 assert.deepEqual(knownLanguages(),['Common','Thieves’ Cant','Druidic','Elvish','Orc','Infernal','Giant','Celestial']);
 assert.ok(renderReview().includes('Druidic'));
 assert.ok(renderReview().includes('Giant, Celestial'));
 assert.ok(!renderReview().includes('Deft Explorer · Giant, Celestial'));
 assert.ok(!warnings().some(w=>w.startsWith('Deft Explorer:')||w.startsWith('Thieves’ Cant:')));
 state=loadState(JSON.parse(JSON.stringify(state)));
 assert.ok(knownLanguages().includes('Infernal'));
 state.classLanguages.ranger=['Elvish','Infernal'];
 assert.ok(warnings().some(w=>w.startsWith('Deft Explorer: review duplicate')));
 assert.ok(warnings().some(w=>w.startsWith('Deft Explorer: choose')));
 state.plan.pop();
 assert.ok(!warnings().some(w=>w.startsWith('Deft Explorer:')));
 assert.ok(!renderClassChoices(true).includes('Deft Explorer'));
 state.languageChoices=['Elvish'];
 assert.ok(warnings().some(w=>w.includes('1/2 selected')));
 build(Array(3).fill('fighter'),{subclasses:{fighter:'Battle Master'},studentOfWar:{skill:'athletics',tool:"Carpenter's Tools"}});
 assert.ok(effectiveToolProficiencies().includes("Carpenter's Tools"));
 assert.ok(!warnings().some(w=>w.startsWith('Student of War: selected Artisan')));
 state.background='Farmer';
 assert.ok(warnings().some(w=>w.startsWith('Student of War: selected Artisan')));
 state.plan=['fighter'];
 assert.ok(!warnings().some(w=>w.startsWith('Student of War:')));
 build(['fighter'],{background:'Artisan',masteryChoices:{fighter:['Longsword','Dagger']}});
 assert.ok(warnings().some(w=>w.includes('Fighter Weapon Mastery: 2/3')));
 assert.ok(warnings().some(w=>w.startsWith('Background — Tool 1: choose')));
 state.masteryChoices.fighter.push('Greatsword');
 state.toolChoices['background:Artisan:0']="Carpenter's Tools";
 assert.ok(!warnings().some(w=>w.startsWith('Fighter Weapon Mastery:')||w.startsWith('Background — Tool 1:')));
 for(const l of [10,11,12,13,15,17,20]){
  build(Array(l).fill('warlock'));
  const required=l<11?0:Math.min(4,1+Math.floor((l-11)/2));
  assert.equal(warnings().filter(w=>w.startsWith('Mystic Arcanum: choose a level')).length,required);
  state.spells.arcanum=['Arcane Gate','Etherealness','Befuddlement','Foresight'].slice(0,required);
  assert.ok(!warnings().some(w=>w.startsWith('Mystic Arcanum:')));
 }
 build(['sorcerer','sorcerer'],{});
 state.options.MM=['Invalid','Invalid'];
 assert.ok(warnings().some(w=>w==='Metamagic: 0/2 selected.'));
 assert.ok(warnings().some(w=>w==='Metamagic: review duplicate or invalid choices.'));
 console.log('PASS: class feature choices, language grants, reload, level gating, mastery, tools and Mystic Arcanum validation');
 // Multiclass choices come from the actual class tables, are distinct,
 // and cease granting proficiency when the class is removed.
 build(['fighter','bard','ranger','rogue'],{classSkills:['athletics','perception'],multiclassSkills:{bard:'arcana',ranger:'survival',rogue:'stealth'},expertise:['stealth']});
 assert.deepEqual(multiclassSkillGrants(),['arcana','survival','stealth']);
 assert.ok(derived().skills.includes('stealth'));
 assert.ok(expertiseAllocation().applied.includes('stealth'));
 assert.match(renderReview(),/Stealth[^<]+Rogue multiclass/);
 assert.match(renderAbilities(),/multiclass-skill:ranger/);
 assert.ok(!warnings().some(w=>w.includes('multiclass: choose')));
 state=loadState(JSON.parse(JSON.stringify(state)));
 assert.deepEqual(multiclassSkillGrants(),['arcana','survival','stealth']);
 state.plan.pop();
 assert.ok(!derived().skills.includes('stealth'));
 assert.ok(!expertiseAllocation().applied.includes('stealth'));
 state.plan.push('rogue');
 state.multiclassSkills.rogue='athletics';
 assert.ok(warnings().some(w=>w.startsWith('Rogue multiclass: review')));
 state=loadState({...state,multiclassSkills:{ranger:'arcana',rogue:'medicine'}});
 assert.equal(Object.keys(state.multiclassSkills).length,0);
 build(['bard','fighter','bard'],{classSkills:['arcana','history','medicine'],multiclassSkills:{bard:'survival'}});
 assert.equal(multiclassSkillRows().length,0);
 assert.ok(!derived().skills.includes('survival'));
 build(['fighter'],{classSkills:['athletics','perception','survival']});
 assert.equal(startingClassSkills().length,2);
 assert.ok(!derived().skills.includes('survival'));
 assert.ok(warnings().some(w=>w.includes('starting class skills')));
 // Mercy proficiencies are automatic and independent of inventory.
 build(['monk','monk'],{subclasses:{monk:'Mercy'}});
 assert.ok(!derived().skills.includes('medicine'));
 state.plan.push('monk');
 assert.ok(derived().skills.includes('medicine')&&derived().skills.includes('insight'));
 assert.ok(effectiveToolProficiencies().includes('Herbalism Kit'));
 assert.ok(!subclassGrantedItems().includes('Herbalism Kit'));
 assert.ok(renderReview().includes('Implements of Mercy'));
 state.subclasses.monk='Shadow';
 assert.ok(!derived().skills.includes('medicine'));
 assert.ok(!effectiveToolProficiencies().includes('Herbalism Kit'));
 assert.equal(effectiveDarkvision(),60);
 state.species='Dwarf';
 assert.equal(effectiveDarkvision(),180);
 // Hunter and companion selections must not leak across subclasses.
 build(Array(7).fill('ranger'),{subclasses:{ranger:'Hunter'},hunterPrey:'Horde Breaker',hunterDefense:'Multiattack Defense',beastCompanion:'Beast of the Sky'});
 assert.ok(renderReview().includes("Hunter's Prey · Horde Breaker"));
 assert.ok(renderReview().includes('Defensive Tactics · Multiattack Defense'));
 assert.ok(!classFeatureGroups().some(g=>g.key==='beastCompanion'));
 state.subclasses.ranger='Beast Master';
 assert.ok(renderReview().includes('Primal Companion statistics')&&renderReview().includes('Beast of the Sky'));
 assert.ok(!renderReview().includes('Primal Companion · Beast of the Sky'));
 assert.ok(!classFeatureGroups().some(g=>g.key==='hunterPrey'));
 state.plan.length=2;
 assert.ok(!classFeatureGroups().some(g=>g.key==='beastCompanion'));
 // Wild Heart always-on aspect bonuses are applied to derived movement and sight.
 build(Array(6).fill('barbarian'),{subclasses:{barbarian:'Wild Heart'},wildAspect:'Panther'});
 assert.equal(derived().speeds.climb,40);
 state.wildAspect='Salmon';
 assert.equal(derived().speeds.swim,40);
 assert.equal(derived().speeds.climb,undefined);
 state.wildAspect='Owl';state.species='Elf';state.variant='Drow Lineage';
 assert.equal(effectiveDarkvision(),180);
 state.plan.pop();
 assert.equal(effectiveDarkvision(),120);
 state=loadState({...state,wildAspect:'invalid'});
 assert.equal(state.wildAspect,'');
 // Unarmed damage uses the actual Monk class level and valid equipment.
 for(const [l,die] of [[1,6],[5,8],[11,10],[17,12]]){
  build(Array(l).fill('monk'));
  assert.equal(equip('').find(r=>r.name==='Unarmed Strike').damage,'1d'+die+'+3 bludgeoning');
  assert.equal(equip('Hand Crossbow').find(r=>r.name==='Unarmed Strike').damage,'3 bludgeoning');
  assert.equal(equip('Quarterstaff','Shield').find(r=>r.name==='Unarmed Strike').damage,'3 bludgeoning');
 }
 console.log('PASS: multiclass proficiency choices, Mercy, Hunter, Beast Master, Wild Heart, Shadow senses and Monk unarmed previews');
 // Wild Shape is driven by Druid level, not the multiclass character level.
 build(['druid','druid',...Array(6).fill('fighter')]);
 assert.equal(wildShapeProfile().limit,4);
 assert.equal(wildShapeProfile().maxCR,0.25);
 assert.equal(wildShapeProfile().fly,false);
 state.wildShapeForms=normalizeWildForms([{preset:'Wolf'},{preset:'Wolf'},{preset:'Owl'},{preset:'custom',name:'Approved Beast',cr:0.25,fly:false}]);
 assert.ok(wildShapeWarnings().some(x=>x.includes('Duplicate form')));
 assert.ok(wildShapeWarnings().some(x=>x.includes('Flying forms require')));
 assert.ok(wildShapeWarnings().some(x=>x.includes('2/4')));
 assert.ok(renderAbilities().includes('Wild Shape forms'));
 state=loadState(JSON.parse(JSON.stringify(state)));
 assert.equal(state.wildShapeForms[3].name,'Approved Beast');
 build(Array(6).fill('druid'),{subclasses:{druid:'Moon'}});
 assert.equal(wildShapeProfile().maxCR,2);
 assert.equal(wildShapeProfile().limit,6);
 assert.equal(wildShapeProfile().tempHP,18);
 assert.equal(wildShapeProfile().minAC,16);
 state.plan.push('druid','druid');
 assert.equal(wildShapeProfile().fly,true);
 assert.equal(wildShapeProfile().limit,8);
 state.plan.length=1;
 assert.equal(wildShapeProfile(),null);
 // Companion HP is class-based while attack proficiency follows character level.
 build([...Array(3).fill('ranger'),...Array(6).fill('fighter')],{subclasses:{ranger:'Beast Master'},beastCompanion:'Beast of the Land'});
 assert.equal(companionProfile().hp,20);
 assert.equal(companionProfile().attack,7);
 assert.equal(companionProfile().ac,16);
 assert.equal(companionProfile().damage,'1d8+5');
 state.beastCompanion='Beast of the Sea';
 assert.equal(companionProfile().damage,'1d6+5');
 assert.equal(companionProfile().escapeDC,15);
 state.beastCompanion='Beast of the Sky';
 assert.equal(companionProfile().hp,16);
 assert.equal(companionProfile().damage,'1d4+6');
 assert.equal(companionProfile().hitDice,'3d6');
 state.plan=Array(11).fill('ranger');
 assert.equal(companionProfile().strikes,2);
 assert.ok(renderReview().includes('Primal Companion statistics'));
 state.subclasses.ranger='Hunter';
 assert.equal(companionProfile(),null);
 // Retained off-class spell selections must not count as known.
 build(['wizard'],{spells:{wizard:['Fire Bolt','Magic Missile'],cleric:['Bless']}});
 assert.ok(activeKnownSpells().includes('Magic Missile'));
 assert.ok(!activeKnownSpells().includes('Bless'));
 build(Array(3).fill('rogue'),{subclasses:{rogue:'Arcane Trickster'},spells:{rogue:['Mage Hand','Fire Bolt']}});
 assert.equal(spellCounts('rogue').can,1);
 build(Array(3).fill('cleric'),{subclasses:{cleric:'Life'}});
 const grant=autoGrants().find(g=>g.source==='Life Domain'&&g.kind==='prepared');
 assert.ok(grant,'Life Domain automatically prepared spell');
 state.spells.cleric=[grant.name];
 assert.equal(spellCounts('cleric').prep,0);
 assert.ok(activeKnownSpells().includes(grant.name));
 console.log('PASS: Wild Shape selection, companion scaling, fixed spell allowances and active known spells');
 // Persistent resistance selections are saved but never leak to inactive subclasses.
 build(Array(6).fill('sorcerer'),{species:'Dragonborn',variant:'Red',subclasses:{sorcerer:'Draconic'},draconicAffinity:'Fire'});
 assert.equal(defenseProfile().resistances.join(','),'Fire');
 assert.equal(defenseProfile().permanent.filter(x=>x.type==='Fire').length,2);
 state.draconicAffinity='Cold';
 assert.equal(defenseProfile().resistances.join(','),'Cold,Fire');
 assert.ok(renderReview().includes('Damage &amp; condition defenses'));
 state=loadState(JSON.parse(JSON.stringify(state)));
 assert.equal(state.draconicAffinity,'Cold');
 state.subclasses.sorcerer='Aberrant';
 assert.equal(defenseProfile().resistances.join(','),'Fire,Psychic');
 build(Array(10).fill('warlock'),{subclasses:{warlock:'Fiend'},fiendResistance:'Force'});
 assert.equal(state.fiendResistance,'');
 assert.ok(classChoiceWarnings().some(x=>x.includes('Fiendish Resilience')));
 state.fiendResistance='Thunder';
 assert.ok(defenseProfile().resistances.includes('Thunder'));
 state.plan.pop();assert.ok(!defenseProfile().resistances.includes('Thunder'));
 build(Array(10).fill('druid'),{subclasses:{druid:'Land'},subOptions:{druid:'Tropical Land'}});
 assert.equal(defenseProfile().resistances.join(','),'Poison');
 assert.ok(defenseProfile().immunities.some(x=>x.includes('Poisoned')));
 state.subOptions.druid='Polar Land';assert.equal(defenseProfile().resistances.join(','),'Cold');
 state.subclasses.druid='Sea';assert.equal(defenseProfile().resistances.length,0);
 assert.ok(defenseProfile().conditional.some(x=>x.source==='Stormborn'&&x.types.includes('Thunder')));
 assert.ok(!fixedClassSpell('druid','Find Familiar'));
 assert.ok(autoGrants().some(x=>x.name==='Find Familiar'&&x.source==='Wild Companion'));
 build(Array(19).fill('fighter'));
 const boon=featSlots().find(x=>x.cat.includes('EB')).key,normalHP=derived().hp;
 state.feats[boon]={name:'Boon of Fortitude'};
 assert.equal(derived().hp,normalHP+40);
 state.feats[boon]={name:'Boon of Energy Resistance'};
 state.energyResistances=['Fire','Fire','Force'];
 assert.ok(classChoiceWarnings().some(x=>x.includes('Boon of Energy Resistance')));
 state.energyResistances=['Fire','Cold'];assert.equal(defenseProfile().resistances.join(','),'Cold,Fire');
 state.feats[boon]={name:'Boon of Fortitude'};
 assert.equal(defenseProfile().resistances.length,0);
 // Class resource summaries use class-specific levels and separate psionic pools.
 build([...Array(3).fill('rogue'),...Array(5).fill('fighter')],{subclasses:{rogue:'Soulknife',fighter:'Psi Warrior'}});
 assert.equal(classResourceRows().find(x=>x.id==='rogue'&&x.label==='Psionic Energy Dice').value,'4d6');
 assert.equal(classResourceRows().find(x=>x.id==='fighter'&&x.label==='Psionic Energy Dice').value,'6d8');
 let blades=equip('').filter(x=>x.name==='Psychic Blade');
 assert.equal(blades.length,4);
 assert.equal(blades[0].hit,6);
 assert.equal(blades[0].damage,'1d6+3 psychic');
 assert.equal(blades[2].damage,'1d4+3 psychic');
 assert.ok(blades[0].info.includes('Vex (free mastery)'));
 assert.equal(equip('Dagger').filter(x=>x.name==='Psychic Blade').length,2);
 assert.equal(equip('Dagger','Shield').filter(x=>x.name==='Psychic Blade').length,0);
 state.subclasses.rogue='Assassin';assert.equal(equip('').filter(x=>x.name==='Psychic Blade').length,0);
 build(Array(5).fill('paladin'));
 assert.equal(classResourceRows().find(x=>x.label==='Lay on Hands HP pool').value,'25');
 assert.ok(renderReview().includes('Class resources'));
 console.log('PASS: subclass resistance selections, permanent and conditional defenses, epic boon effects, class resources and Psychic Blades');
 // All spellcasting source headings share typography, and ability labels are abbreviated.
 build(Array(4).fill('druid'),{species:'Elf',variant:'Wood Elf Lineage',background:'Sage',magicInitiate:{'mi-background':{list:'Wizard',ability:'wis'}},speciesSpellAbilities:{'Elf:Wood Elf Lineage':'wis'}});
 const spellPage=renderSpells();
 assert.ok(spellPage.includes(spellResourceHeading('Druid','druid')));
 assert.ok(spellPage.includes(spellResourceHeading('Magic Initiate · Wizard (Sage)','mi-background')));
 assert.ok(spellPage.includes(spellResourceHeading('Wood Elf Lineage')));
 assert.ok(spellPage.includes('Spellcasting ability: WIS'));
 const miCard=renderMagicInitiateCard(magicInitiateSources()[0]);
 assert.ok(miCard.includes('value="wis" selected>WIS'));
 assert.ok(miCard.includes('value="int">INT'));
 assert.ok(miCard.includes('value="cha">CHA'));
 assert.ok(!miCard.includes('>Wisdom<'));
 // Hide Warlock-only review for all non-Warlocks, even builds with retained invocations.
 assert.ok(!renderReview().includes('Eldritch Invocation acquisition'));
 state.options.EI=['Pact of the Tome'];
 assert.ok(!renderReview().includes('Eldritch Invocation acquisition'));
 state.plan.push('warlock');
 assert.ok(renderReview().includes('Eldritch Invocation acquisition'));
 build(['warlock']);
 assert.ok(!renderReview().includes('Eldritch Invocation acquisition'));
 state.options.EI=['Pact of the Tome'];assert.ok(renderReview().includes('Eldritch Invocation acquisition'));
 console.log('PASS: spellcasting resource headings, abbreviated abilities and Warlock-only acquisition review');
 // Late-class capstones, saves, aura and extra attack follow class levels rather than total level.
 build(Array(20).fill('barbarian'),{scores:{str:20,dex:16,con:20,int:12,wis:16,cha:8}});
 assert.equal(abilityTotals(19).str,20);
 assert.equal(derived().score.str,24);assert.equal(derived().score.con,24);
 assert.equal(derived().hp,12+7+19*(7+7));
 state.plan[19]='fighter';assert.equal(derived().score.str,20);
 build(Array(20).fill('monk'),{scores:{str:10,dex:23,con:14,int:10,wis:22,cha:10}});
 // Imported base values are bounded; capstones still grant four points up to 25.
 state.scores.dex=23;state.scores.wis=22;
 assert.equal(derived().score.dex,25);assert.equal(derived().score.wis,25);
 assert.equal(derived().saves.length,6);
 state.plan=Array(13).fill('monk');assert.equal(derived().saves.length,2);
 state.plan.push('fighter');assert.equal(derived().saves.length,2);
 state.plan[13]='monk';assert.equal(derived().saves.length,6);
 build(Array(6).fill('paladin'),{scores:{str:14,dex:12,con:14,int:10,wis:10,cha:16}});
 assert.equal(protectionAura().bonus,3);assert.equal(protectionAura().range,10);
 assert.equal(savingThrowModifier('str'),5);assert.equal(savingThrowModifier('wis'),6);
 assert.equal(savingThrowModifier('wis',derived(),false),3);
 assert.ok(renderReview().includes('Aura of Protection'));
 state.plan.length=5;assert.equal(protectionAura(),null);assert.equal(savingThrowModifier('str'),2);
 state.plan=Array(18).fill('paladin');state.subclasses.paladin='Glory';
 assert.equal(protectionAura().range,30);assert.equal(derived().speed,40);
 state.scores.cha=8;assert.equal(protectionAura().bonus,1);
 build([...Array(5).fill('fighter'),...Array(5).fill('ranger')]);
 assert.equal(attackActionCount(),2);
 state.plan=Array(11).fill('fighter');assert.equal(attackActionCount(),3);
 state.plan=Array(20).fill('fighter');assert.equal(attackActionCount(),4);
 // Reliable Talent requires Rogue 7 and the actual skill proficiency.
 build(Array(7).fill('rogue'),{classSkills:['stealth'],expertise:['stealth']});
 assert.equal(reliableTalentMinimum('stealth',derived(),true),19);
 assert.equal(reliableTalentMinimum('arcana'),null);
 assert.ok(renderReview().includes('Min 19'));
 state.plan.length=6;assert.equal(reliableTalentMinimum('stealth',derived(),true),null);
 // A conjured pact weapon is not an inventory item and scales with eligible invocations.
 build(Array(12).fill('warlock'),{scores:{str:10,dex:16,con:10,int:12,wis:16,cha:18},options:{EI:['Pact of the Blade','Thirsting Blade','Devouring Blade','Lifedrinker']},pactWeapon:'Greatsword',pactWeaponDamage:'Radiant'});
 assert.equal(pactWeaponProfile().hit,8);
 assert.equal(pactWeaponProfile().damage,'2d6+4 Radiant');
 assert.equal(pactWeaponProfile().attacks,3);
 assert.equal(pactWeaponProfile().heavy,true);
 assert.equal(pactWeaponProfile().lifedrinker,true);
 assert.ok(renderReview().includes('Conjured pact weapon')&&renderReview().includes('Pact weapon attacks'));
 assert.ok(!renderReview().includes('<h2>Pact of the Blade weapon</h2>'));
 assert.equal(state.gearSlots.main,'');
 state=loadState(JSON.parse(JSON.stringify(state)));
 assert.equal(state.pactWeapon,'Greatsword');assert.equal(state.pactWeaponDamage,'Radiant');
 state.pactWeapon='Rapier';state.pactWeaponAbility='normal';
 assert.equal(pactWeaponProfile().ability,'dex');assert.equal(pactWeaponProfile().hit,7);
 state.plan.length=5;assert.equal(pactWeaponProfile().attacks,2);assert.equal(pactWeaponProfile().lifedrinker,false);
 state.options.EI=['Pact of the Blade','Devouring Blade'];assert.equal(pactWeaponProfile().attacks,1);
 state.options.EI=[];assert.equal(pactWeaponProfile(),null);
 console.log('PASS: capstone ability increases, Monk saving throws, Paladin aura, Extra Attack, Reliable Talent and pact weapon planning');
 // A genuinely complete Rogue review must leave languages solely in Notes.
 build(['rogue'],{name:'Complete Rogue',species:'Halfling',background:'Criminal',method:'array',scores:{str:10,dex:15,con:14,int:13,wis:12,cha:8},bonuses:{dex:2,con:1},classSkills:['acrobatics','investigation','perception','persuasion'],expertise:['stealth','perception'],languageChoices:['Elvish','Dwarvish'],classLanguages:{rogue:['Undercommon']},masteryChoices:{rogue:['Dagger','Shortsword']}});
 assert.deepEqual(warnings(),[],'fixture must have no warnings');
 let review=renderReview();
 assert.ok(review.includes('class="review-page"'));
 assert.ok(review.indexOf('Character overview')<review.indexOf('class="review-columns"'));
 assert.equal(review.split('class="review-column"').length-1,2);
 for(const absent of ['<h2>Build warnings</h2>','<h2>Class feature choices</h2>','<h2>Chosen spells</h2>','<h2>All known spells by spell level</h2>','<h2>Eldritch Invocation acquisition</h2>','<h2>Rules coverage</h2>','<div class="label">Character concept</div>'])assert.ok(!review.includes(absent),absent);
 assert.equal(review.split('Undercommon').length-1,1);
 assert.ok(review.includes('Thieves&#39; Cant')&&review.includes('Languages'));
 assert.ok(renderAbilities().includes('class-language:rogue:0'));
 state.classLanguages.rogue=[];
 review=renderReview();assert.ok(review.includes('<h2>Build warnings</h2>')&&review.includes('Thieves’ Cant: choose'));
 state.classLanguages.rogue=['Undercommon'];state.notes='Meaningful character concept';
 assert.ok(renderReview().includes('Meaningful character concept'));
 build(['fighter'],{species:'Human',name:'Test'});
 assert.ok(!renderReview().includes('<h2>Weapon Mastery</h2>'));
 assert.ok(renderReview().includes('Fighter Weapon Mastery:'));
 build(Array(7).fill('ranger'),{subclasses:{ranger:'Hunter'},hunterPrey:'Horde Breaker'});
 assert.ok(renderReview().includes('<h2>Class feature choices</h2>'));
 assert.ok(renderReview().includes("Hunter's Prey · Horde Breaker"));
 console.log('PASS: responsive two-column review, complete-character warning suppression, unique language display, conditional sections and preserved choices');
 // General feat benefits, one active selection per non-repeatable feat, and distinct repeatable choices.
 build(Array(8).fill('fighter'),{species:'Human',humanFeat:'Tavern Brawler'});
 let general=featSlots().filter(x=>x.cat.includes('G')),firstFeat=general[0].key,secondFeat=general[1].key;
 state.feats[firstFeat]={name:'Athlete',a:'dex'};
 assert.equal(derived().speeds.climb,derived().speed);
 assert.equal(equip('').find(x=>x.name==='Unarmed Strike').damage,'1d4+2 bludgeoning');
 state.feats[secondFeat]={name:'Athlete',a:'dex'};
 assert.equal(selectedFeats().filter(x=>x.feat.name==='Athlete').length,1);
 assert.ok(classChoiceWarnings().some(x=>x.includes('duplicate Athlete')));
 assert.equal(lessonFeatAllowed(secondFeat,'Athlete'),false);
 state.feats[secondFeat]={name:'Chef',a:'wis'};
 assert.ok(effectiveToolProficiencies().includes("Cook's Utensils"));
 assert.ok(featEffectRows().some(x=>x.label==='Chef treats'&&x.value.includes('3 treats')));
 state.feats[firstFeat]={name:'Poisoner',a:'int'};
 assert.ok(effectiveToolProficiencies().includes("Poisoner's Kit"));
 assert.ok(featEffectRows().some(x=>x.label==='Brew Poison'&&x.value.includes('DC 12')));
 state.feats[firstFeat]={name:'Telekinetic',a:'wis'};
 assert.ok(autoGrants().some(g=>g.name==='Mage Hand'&&g.ability==='wis'));
 assert.ok(featEffectRows().some(x=>x.label==='Telekinetic Shove'&&x.value.includes('DC 15')));
 state.feats[secondFeat]={name:'Telepathic',a:'int'};
 assert.ok(autoGrants().some(g=>g.name==='Detect Thoughts'&&g.kind==='prepared'&&g.ability==='int'));
 assert.ok(renderSpells().includes('Detect Thoughts'));
 assert.ok(renderReview().includes('Telekinetic Shove'));
 state.feats[firstFeat]={name:'Weapon Master',a:'dex',masteryWeapon:'Longsword'};
 state.masteryChoices.fighter=['Dagger','Shortsword','Longbow'];
 let featMastery=masteryGroups().find(g=>g.featKey===firstFeat);
 assert.equal(featMastery.picked[0],'Longsword');
 assert.ok(!featMastery.eligible.includes('Dagger'));
 assert.match(renderAbilities(),/feat-mastery:/);
 state=loadState(JSON.parse(JSON.stringify(state)));
 assert.equal(masteryGroups().find(g=>g.featKey===firstFeat).picked[0],'Longsword');
 build(Array(4).fill('wizard'));
 let wizardFeat=featSlots().find(x=>x.cat.includes('G')).key;
 state.feats[wizardFeat]={name:'Weapon Master',a:'dex',masteryWeapon:'Longsword'};
 assert.equal(masteryGroups().find(g=>g.featKey===wizardFeat).picked.length,0);
 assert.ok(masteryGroups().find(g=>g.featKey===wizardFeat).eligible.includes('Dagger'));
 build(Array(8).fill('wizard'));
 general=featSlots().filter(x=>x.cat.includes('G'));firstFeat=general[0].key;secondFeat=general[1].key;
 state.feats[firstFeat]={name:'Elemental Adept',a:'int',damageType:'Fire'};
 state.feats[secondFeat]={name:'Elemental Adept',a:'int',damageType:'Fire'};
 assert.equal(elementalAdeptRows().filter(x=>x.active).length,1);
 assert.ok(classChoiceWarnings().some(x=>x.includes('distinct damage type')));
 state.feats[secondFeat].damageType='Cold';
 assert.equal(elementalAdeptRows().filter(x=>x.active).length,2);
 assert.ok(renderReview().includes('Elemental Adept · Cold'));
 build(['fighter']);style('Unarmed Fighting');
 assert.equal(equip('').find(x=>x.name==='Unarmed Strike').damage,'1d8+2 bludgeoning');
 assert.equal(equip('Longsword','Shield').find(x=>x.name==='Unarmed Strike').damage,'1d6+2 bludgeoning');
 style('Blind Fighting');assert.ok(featEffectRows().some(x=>x.label==='Blindsight'&&x.value==='10 ft.'));
 build(Array(19).fill('fighter'),{species:'Goliath',variant:'Stone Giant Ancestry'});
 state.feats[featSlots().find(x=>x.cat.includes('EB')).key]={name:'Boon of Truesight',a:'wis'};
 assert.ok(featEffectRows().some(x=>x.label==='Truesight'&&x.value==='60 ft.'));
 assert.ok(renderReview().includes('Large Form'));
 build(['fighter'],{background:'Criminal',humanFeat:'Alert'});
 assert.equal(humanOriginAllowed('Alert'),false);
 assert.ok(classChoiceWarnings().some(x=>x.includes('Human origin feat duplicates')));
 console.log('PASS: duplicate feat prevention, feat mastery and damage choices, automatic feat spells, tool grants, unarmed options and species benefits');
 // Review consolidates attack count, masteries and melee/ranged modes, without losing known masteries.
 build(Array(5).fill('fighter'),{masteryChoices:{fighter:['Dagger','Quarterstaff','Longbow','Whip']}});
 equip('Dagger','Shortsword');
 let attacks=reviewAttackRows(derived()),page=renderReviewAttacks(derived());
 assert.equal(attacks.filter(x=>x.name==='Dagger'&&x.kind==='melee').length,2);
 assert.equal(attacks.filter(x=>x.name==='Dagger'&&x.kind==='ranged').length,2);
 assert.ok(attacks.filter(x=>x.name==='Dagger').every(x=>x.mastery==='Nick'));
 assert.ok(attacks.filter(x=>x.name==='Shortsword').every(x=>!x.mastery));
 assert.ok(attacks.some(x=>x.name==='Dagger'&&x.kind==='ranged'&&x.range==='20/60 ft.'));
 assert.ok(page.includes('data-attack-group="melee"')&&page.includes('data-attack-group="ranged"'));
 assert.ok(page.includes('Attacks per Attack Action</div><strong>2'));
 assert.ok(page.includes('Nick: can be part of Attack action, once per turn'));
 assert.ok(page.includes('Other trained weapon masteries')&&page.includes('Quarterstaff'));
 assert.ok(!renderReview().includes('<h2>Weapon Mastery</h2>'));
 assert.equal(renderReview().split('Attacks per Attack Action').length-1,1);
 assert.ok(!renderReview().includes('Attacks per Attack action (ordinary weapon)'));
 equip('Staff');attacks=reviewAttackRows(derived());
 assert.ok(attacks.filter(x=>x.name==='Staff').every(x=>x.mastery==='Topple'&&x.kind==='melee'));
 assert.ok(!renderReviewAttacks(derived()).includes('data-attack-group="ranged"'));
 equip('Longbow');attacks=reviewAttackRows(derived());
 assert.ok(attacks.some(x=>x.name==='Longbow'&&x.kind==='ranged'&&x.range==='150/600 ft.'&&x.mastery==='Slow'));
 assert.ok(!attacks.some(x=>x.name==='Longbow'&&x.kind==='melee'));
 equip('Whip');assert.ok(reviewAttackRows(derived()).some(x=>x.name==='Whip'&&x.range==='10 ft.'));
 build(Array(3).fill('rogue'),{subclasses:{rogue:'Soulknife'}});
 attacks=reviewAttackRows(derived());assert.ok(attacks.filter(x=>x.name==='Psychic Blade').every(x=>x.mastery==='Vex'));
 assert.ok(renderReviewAttacks(derived()).includes('(intrinsic)'));
 build(Array(12).fill('warlock'),{options:{EI:['Pact of the Blade','Thirsting Blade','Devouring Blade']},pactWeapon:'Javelin'});
 page=renderReviewAttacks(derived());assert.ok(page.includes('Pact weapon attacks</div><strong>3'));
 assert.ok(page.includes('Conjured pact weapon — not equipped'));
 assert.ok(page.includes('Pact weapon · Thrown')&&page.includes('data-attack-group="ranged"'));
 assert.ok(!renderReview().includes('<h2>Pact of the Blade weapon</h2>'));
 console.log('PASS: unified attack review, explicit melee/ranged groups, mastery access, thrown/ranged options, intrinsic Vex and pact attack counts');
 // Each attack group presents a single weapon at a time; selection is view-only.
 build(Array(5).fill('fighter'),{masteryChoices:{fighter:['Dagger','Light Hammer','Longsword','Longbow']}});
 reviewAttackView={melee:'',ranged:''};
 equip('Dagger','Light Hammer');
 const filterRows=reviewAttackRows(derived());
 assert.equal(reviewAttackWeapons(filterRows,'melee').length,3);
 assert.equal(reviewAttackWeapons(filterRows,'ranged').length,2);
 let filteredPage=renderReviewAttacks(derived());
 assert.ok(filteredPage.includes('data-change="review-attack:melee"')&&filteredPage.includes('data-change="review-attack:ranged"'));
 assert.equal(filteredPage.split('data-attack-weapon="Main:Dagger">').length-1,2);
 assert.equal(filteredPage.split('data-attack-weapon="Off:Light Hammer" hidden').length-1,2);
 const stateBefore=JSON.stringify(state);
 assert.equal(selectReviewAttackWeapon('melee','Off:Light Hammer',filterRows),true);
 assert.equal(selectReviewAttackWeapon('ranged','Main:Dagger',filterRows),true);
 assert.equal(selectReviewAttackWeapon('ranged','Unarmed:Unarmed Strike',filterRows),false);
 assert.equal(JSON.stringify(state),stateBefore,'UI filter must not alter character state');
 filteredPage=renderReviewAttacks(derived());
 const meleePanel=filteredPage.split('data-attack-group="melee"')[1].split('data-attack-group="ranged"')[0];
 const rangedPanel=filteredPage.split('data-attack-group="ranged"')[1];
 assert.ok(meleePanel.includes('data-attack-weapon="Off:Light Hammer">')&&meleePanel.includes('data-attack-weapon="Main:Dagger" hidden'));
 assert.ok(rangedPanel.includes('data-attack-weapon="Main:Dagger">')&&rangedPanel.includes('data-attack-weapon="Off:Light Hammer" hidden'));
 const mockPanels=[{dataset:{attackWeapon:'Main:Dagger'},hidden:false},{dataset:{attackWeapon:'Off:Light Hammer'},hidden:true}];
 updateReviewAttackPanels({querySelectorAll:()=>mockPanels},'Off:Light Hammer');
 assert.equal(mockPanels[0].hidden,true);assert.equal(mockPanels[1].hidden,false);
 equip('Longsword');filteredPage=renderReviewAttacks(derived());
 assert.ok(filteredPage.includes('data-attack-weapon="Main:Longsword">'));
 assert.ok(!filteredPage.includes('data-change="review-attack:ranged"'));
 assert.equal(reviewAttackView.ranged,'');
 equip('');renderReviewAttacks(derived());equip('Longsword');
 assert.equal(activeReviewAttackWeapon('melee',reviewAttackWeapons(reviewAttackRows(derived()),'melee')).key,'Main:Longsword','automatic unarmed fallback must not stick after equipping a weapon');
 equip('Dagger','Dagger');
 const sameName=reviewAttackWeapons(reviewAttackRows(derived()),'melee');
 assert.equal(sameName.filter(x=>x.rows[0].name==='Dagger').length,2);
 assert.notEqual(sameName[0].key,sameName[1].key);
 console.log('PASS: independent attack-weapon selectors, hidden panels, fallback and view-only state');
 // Release-readiness matrix: every class/subclass at key progression thresholds.
 // The level-1 and level-2 cases intentionally retain a future subclass choice:
 // it must not grant level-3 subclass features prematurely.
 assert.equal(D.classes.length,12,'The 2024 PHB should expose all twelve classes');
 const subclassCount=D.classes.reduce((n,c)=>n+c.subclasses.length,0);
 assert.equal(subclassCount,48,'The 2024 PHB should expose all forty-eight subclasses');
 const cases=[1,2,3,5,11,20];
 let audited=0;
 for(const c of D.classes){
  assert.equal(c.subclasses.length,4,c.id+' must expose four subclasses');
  assert.equal(new Set(c.subclasses.map(sub=>sub.id)).size,4,c.id+' duplicate subclass IDs');
  for(const sub of c.subclasses)for(const level of cases){
   const label=c.id+' / '+sub.id+' / level '+level;
   build(Array(level).fill(c.id),{subclasses:{[c.id]:sub.id}});
   const d=derived(),t=timeline(),w=warnings();
   assert.equal(getLevel(),level,label+' character level');
   assert.equal(t.length,level,label+' timeline length');
   assert.equal(t[t.length-1].l,level,label+' class progression');
   assert.ok(Number.isFinite(d.hp)&&d.hp>0,label+' HP');
   assert.ok(Number.isFinite(d.ac)&&d.ac>=0,label+' AC');
   assert.ok(Number.isFinite(d.prof)&&d.prof>=2,label+' proficiency');
   assert.ok(Array.isArray(w),label+' warnings');
   for(const fn of [renderCharacter,renderAbilities,renderReview]){
    const page=fn();
    assert.ok(typeof page==='string'&&page.length>500,label+' '+fn.name+' output');
    assert.ok(!page.includes('undefined to hit')&&!page.includes('NaN to hit'),label+' invalid attack preview');
   }
   const review=renderReview();
   assert.ok(review.includes('Character overview'),label+' overview');
   assert.ok(review.includes('class="review-columns"'),label+' responsive columns');
   if(level>=3){
    assert.equal(subOf(c.id,level)?.id,sub.id,label+' active subclass');
    assert.ok(t.some(row=>row.features.includes(sub.name)),label+' subclass acquisition in timeline');
   }else{
    assert.ok(!t.some(row=>row.features.includes(sub.name)),label+' premature subclass acquisition');
   }
   const sheet=JSON.parse(JSON.stringify(characterExportV2()));
   assert.equal(sheet.schemaVersion,2,label+' export version');
   assert.equal(sheet.derived.identity.level,level,label+' exported level');
   assert.equal(sheet.derived.classLevels[c.id],level,label+' exported class level');
   assert.equal(Object.keys(sheet.derived.abilities).length,6,label+' exported abilities');
   assert.equal(Object.keys(sheet.derived.skills).length,18,label+' exported skills');
   assert.equal(sheet.derived.combat.maxHitPoints,d.hp,label+' exported HP');
   assert.equal(sheet.derived.consistency.passed,true,label+' export consistency '+sheet.derived.consistency.failed.join(','));
   assert.ok(Array.isArray(sheet.derived.resources),label+' structured resources');
   assert.ok(Array.isArray(sheet.derived.defenses.resistances),label+' structured resistance');
   assert.ok(Array.isArray(sheet.derived.spellcasting.activeKnownSpellNames),label+' active known spell names');
   assert.ok(sheet.derived.spellcasting.mysticArcanum.entries.length===(c.id==='warlock'&&level>=11?Math.min(4,1+Math.floor((level-11)/2)):0),label+' Arcanum level gate');
   assert.ok(Number.isInteger(sheet.derived.equipment.currency.remainingCopper),label+' currency in copper');
   const saved=loadState(sheet);
   assert.equal(saved.plan.length,level,label+' JSON save/restore levels');
   assert.equal(saved.subclasses[c.id],sub.id,label+' JSON save/restore subclass');
   audited++;
  }
 }

 // End-to-end character workflow fixtures: level planning, subclass choice,
 // purchased equipment, equipped attacks, feat selection, spell UI and JSON reload.
 let completeWorkflows=0;
 for(const c of D.classes){
  for(const sub of c.subclasses){
   const label=c.id+' / '+sub.id+' / complete workflow';
   build(Array(5).fill(c.id),{
    name:'QA '+c.name+' '+sub.name,
    background:'Sage',
    subclasses:{[c.id]:sub.id},
    purchases:[{item:'dagger',qty:2},{item:'leather armor',qty:1}],
    gearSlots:{main:'Dagger',offhand:'Dagger',armor:'Leather Armor'}
   });
   const slot=featSlots().find(x=>x.cat.includes('G'));
   if(slot)state.feats[slot.key]={name:'Ability Score Improvement',a:'dex',b:'wis'};
   const pages=[renderCharacter(),renderLevels(),renderAbilities(),renderGear(),renderSpells(),renderReview()];
   for(const [i,page] of pages.entries()){
    assert.ok(typeof page==='string'&&page.length>500,label+' page '+i+' renders');
    assert.ok(!page.includes('NaN to hit'),label+' page '+i+' invalid combat output');
   }
   assert.ok(renderReview().includes('Dagger'),label+' equipped attack summary');
   assert.ok(!renderCharacter().includes('Attacks per Attack Action'),label+' no duplicate Character attack card');
   assert.ok(Array.isArray(warnings()),label+' validation');
   assert.ok(Array.isArray(castingSources()),label+' spellcasting sources');
   const exported=JSON.parse(JSON.stringify(characterExportV2()));
   assert.equal(exported.derived.equipment.items.equipped.find(x=>x.slot==='main').name,'Dagger',label+' exported main hand');
   assert.ok(exported.derived.attacks.some(x=>x.name==='Dagger'),label+' exported attack');
   assert.ok(exported.derived.equipment.items.purchased.some(x=>x.name==='Dagger'&&x.quantity===2),label+' exported purchased quantity');
   assert.ok(exported.derived.consistency.passed,label+' export consistency');
   const restored=loadState(exported);
   assert.equal(restored.name,state.name,label+' name persists');
   assert.equal(restored.subclasses[c.id],sub.id,label+' subclass persists');
   assert.equal(restored.gearSlots.main,'Dagger',label+' equipment persists');
   assert.ok(restored.purchases.some(p=>p.item==='dagger'),label+' purchases persist');
   if(slot)assert.equal(restored.feats[slot.key]?.name,'Ability Score Improvement',label+' feat persists');
   completeWorkflows++;
  }
 }
 assert.equal(completeWorkflows,48,'All subclass end-to-end workflows');
 console.log('PASS: 48 full character workflows with equipment, attacks, feats, spells and JSON reload');
 assert.equal(audited,288,'All 48 subclasses at six level boundaries');
 console.log('PASS: 288 class/subclass progression scenarios, derived stats, rendering, subclass gates, real v2 character-sheet export round trips');
 console.log('PASS: class orders, training, equipment, all weapon options, Fighting Styles and subclass page rendering');
 `,context);
}
