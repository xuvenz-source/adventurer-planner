const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const html=fs.readFileSync(require('node:path').join(__dirname,'..','index.html'),'utf8');
const start=html.indexOf('function exportItemDescriptor(');
const end=html.indexOf('\nfunction exportBuild()',start);
assert.ok(start>=0&&end>start,'Versioned export function exists');
const code=html.slice(start,end);
const state={name:'Test',player:'',species:'Human',variant:'',background:'',alignment:'',size:'M',plan:['rogue'],spells:{rogue:['Mage Hand']},gearSlots:{armor:'',offhand:''},purchases:[]};
const d={score:{str:10,dex:18,con:12,int:10,wis:10,cha:10},m:{str:0,dex:4,con:1,int:0,wis:0,cha:0},saves:['dex'],skills:['stealth'],prof:2,ac:15,initiative:4,initiativeAdvantage:false,hp:9,speed:30,speeds:{walk:30},counts:{rogue:1}};
let castingRows=[],spellSlots={slots:[]};
const ctx=vm.createContext({BUNDLED_REFERENCE_ENTRIES:{'spell:mage hand':['Spectral hand appears.'],'feature:sneak attack':['Deal extra damage.']},flattenEntry:x=>x.join(' '),refKey:(_type,name)=>name,D:{spells:[{name:'Mage Hand',level:0,school:'C'}]},ITEM_PREVIEW_METADATA:{'dagger':{name:'Dagger',category:'Melee weapon',weight:1,value:200,damageDice:'1d4',dmg1:'1d4',dmgType:'P',page:215}},START_PACKAGES:{items:{}},selectedPackage:()=>['Dagger'],subclassGrantedItems:()=>[],state,A:Object.keys(d.score),SKILLS:{stealth:'dex'},derived:()=>d,expertiseAllocation:()=>({applied:['stealth']}),savingThrowModifier:(key)=>d.m[key]+(key==='dex'?2:0),skillCheckModifier:()=>8,spellSaveDCs:()=>castingRows,slotTotals:()=>spellSlots,autoGrants:()=>[],equipmentTraining:()=>({armor:new Set(),martial:false}),carryingWeight:()=>({}),masteryGroups:()=>[],warnings:()=>[],attackActionCount:()=>1,timeline:()=>[{i:1,id:state.plan[0],l:1,sub:null,features:state.plan[0]==='rogue'?['Sneak Attack']:[]}],selectedFeats:()=>[],effectiveDarkvision:()=>0,knownLanguages:()=>['Common','Elvish'],automaticLanguages:()=>['Common'],classLanguageRows:()=>[],reviewAttackRows:()=>[{name:'Dagger',hand:'Main',kind:'melee',mode:'One-handed',range:'5 ft',hit:6,damage:'1d4+4',mastery:'Nick',extra:false,info:['Proficient']}],effectiveToolProficiencies:()=>[]});
vm.runInContext(code,ctx);
const output=JSON.parse(JSON.stringify(ctx.characterExportV2()));
assert.equal(output.schemaVersion,2);
assert.equal(output.derived.sourceInfo.derivedValuesAreSnapshots,true);
assert.equal(output.derived.completeness.hasClass,true);
assert.equal(output.derived.spellcasting.knownSpellEntries[0].level,0);
assert.equal(output.derived.spellcasting.knownSpellEntries[0].rules.available,true);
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
