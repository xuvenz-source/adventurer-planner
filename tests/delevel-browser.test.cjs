const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');

(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:8765/start-game.html');
  await page.locator('#start-critical-rule').selectOption('exploding');
  await page.locator('#start-critical-scope').selectOption('party');
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('adventurer.rules.preferences.v1'))),{criticalMode:'exploding',criticalScope:'party'});
  await page.reload();
  assert.equal(await page.locator('#start-critical-rule').inputValue(),'exploding');
  assert.equal(await page.locator('#start-critical-scope').inputValue(),'party');
  console.log('PASS: Start Game critical rules persist across reload');
  assert.equal(await page.locator('[data-create-panel="0"]').isVisible(),true);
  assert.equal(await page.locator('[data-create-panel="1"]').isVisible(),false);
  await page.locator('#create-begin').click();
  assert.equal(await page.locator('[data-create-panel="1"]').isVisible(),true);
  assert.equal(await page.locator('#save-embedded').isVisible(),false);
  await page.locator('[data-create-step="5"]').click();
  await page.locator('#create-review-button').click();
  assert.match(await page.locator('#notice').innerText(),/Cannot review character:|Choose|Level 1/);
  assert.equal(await page.locator('[data-create-panel="2"]').isVisible(),false);
  await page.locator('[data-create-step="5"]').click();
  assert.equal(await page.locator('[data-create-panel="5"]').isVisible(),true);
  console.log('PASS: character creation wizard introduction, review, and back navigation');
  assert.match(await page.locator('#wizard-next-spells').innerText(),/Review Level 1 Character/);
  assert.match(await page.locator('[data-create-panel="5"]').innerText(),/Optional advanced editor/);
  console.log('PASS: guided wizard offers direct Review & Save and labels full Planner optional');
  // Start Game must launch the selected character, not the sandbox demo.
  const fixturePage=await browser.newPage();
  await fixturePage.goto('http://127.0.0.1:8765/start-game.html');
  await fixturePage.waitForFunction(()=>document.querySelector('#planner')?.contentWindow?.AdventurerPlanner?.wizardSelect);
  const launchSheet=await fixturePage.evaluate(()=>{
   const p=document.querySelector('#planner').contentWindow.AdventurerPlanner;
   p.wizardSelect('class','fighter');
   p.wizardSelect('species','Human');
   p.wizardSelect('size','M');
   p.wizardSelect('background','Soldier');
   p.wizardIdentity('Launch Test Hero');
   return p.exportAtLevel(1);
  });
  await fixturePage.close();
  const launchPage=await browser.newPage();
  await launchPage.goto('http://127.0.0.1:8765/start-game.html');
  await launchPage.evaluate(sheet=>sessionStorage.setItem('adventurer.launch-character.v1',JSON.stringify(sheet)),launchSheet);
  await launchPage.goto('http://127.0.0.1:8765/combat-sandbox.html?start=1');
  assert.match(await launchPage.locator('#status').innerText(),/Imported Launch Test Hero/);
  assert.equal(await launchPage.evaluate(()=>state.actors.find(a=>a.id==='adventurer').name),'Launch Test Hero');
  assert.equal(await launchPage.evaluate(()=>state.actors.find(a=>a.id==='adventurer').progression.level),1);
  assert.equal(await launchPage.evaluate(()=>state.rules.criticalMode),'standard');
  assert.equal(await launchPage.locator('#board .token-name').count(),launchSheet.derived.identity.level>0?await launchPage.evaluate(()=>state.actors.length):0);
  assert.equal(await launchPage.locator('#board .token-name').first().isVisible(),true);
  const tokenGeometry=await launchPage.locator('#board .cell.occupied .token-symbol').first().boundingBox();
  assert.ok(tokenGeometry&&Math.abs(tokenGeometry.width-tokenGeometry.height)<2,'Creature token must remain circular, not stretched into an oval');
  const tokenCell=await launchPage.locator('#board .cell.occupied').first();
  const hpBox=await tokenCell.locator('.token-hp').boundingBox();
  const portraitBox=await tokenCell.locator('.token-symbol').boundingBox();
  const nameBox=await tokenCell.locator('.token-name').boundingBox();
  assert.ok(hpBox&&portraitBox&&nameBox&&hpBox.y<portraitBox.y&&nameBox.y>portraitBox.y,'HP bar, portrait and name must be ordered top to bottom');

  console.log('PASS: token names visible in combat grid');

  await launchPage.close();
  console.log('PASS: selected Level 1 character launches instead of default sandbox Adventurer');


  await page.locator('[data-create-step="5"]').click();
  await page.locator('#create-review-button').click();
  assert.equal(await page.locator('[data-create-panel="2"]').isVisible(),false);
  assert.match(await page.locator('#notice').innerText(),/Cannot review character:/);
  assert.equal(await page.locator('[data-create-panel="5"]').isVisible(),true);
  console.log('PASS: incomplete Level 1 character cannot be confirmed');
  await page.waitForFunction(()=>document.querySelector('#planner')?.contentWindow?.AdventurerPlanner?.wizardCatalog);
  const wizard=await page.evaluate(()=>{
   const p=document.querySelector('#planner').contentWindow.AdventurerPlanner;
   const catalog=p.wizardCatalog();
   p.wizardSelect('species','Human');
   p.wizardSelect('class','fighter');
   p.wizardSelect('background',catalog.backgrounds[0].name);
   p.wizardIdentity('Guided Fighter');
   const rules=p.wizardProficiencyRules(),equipment=p.wizardEquipmentRules();
   return {species:p.getState().species,cls:p.getState().plan[0],name:p.getState().name,skillCount:rules.classSkills.count,hasEquipment:equipment.class.options.length>0};
  });
  assert.equal(wizard.species,'Human');
  assert.equal(wizard.cls,'fighter');
  assert.equal(wizard.name,'Guided Fighter');
  assert.equal(wizard.hasEquipment,true);
  console.log('PASS: guided wizard updates live planner species, class, background, identity and equipment options');

  const classChoices=await page.evaluate(()=>{
   const p=document.querySelector('#planner').contentWindow.AdventurerPlanner;
   const fighterChoices=p.wizardClassChoices();
   p.wizardSelect('class','cleric');
   const clericChoices=p.wizardClassChoices();
   p.wizardSelect('class','druid');
   const druidChoices=p.wizardClassChoices();
   return {fighterChoices,clericChoices,druidChoices};
  });
  assert.ok(Array.isArray(classChoices.fighterChoices));
  assert.ok(Array.isArray(classChoices.clericChoices));
  assert.ok(Array.isArray(classChoices.druidChoices));
  const orderAudit=await page.evaluate(()=>{
   const p=document.querySelector('#planner').contentWindow.AdventurerPlanner;
   p.wizardSelect('class','cleric');
   const cleric=p.wizardClassOrders();
   p.wizardClassOrder('cleric','Thaumaturge');
   const clericSelected=p.wizardClassOrders()[0].selected;
   p.wizardSelect('class','druid');
   const druid=p.wizardClassOrders();
   p.wizardClassOrder('druid','Warden');
   const druidSelected=p.wizardClassOrders()[0].selected;
   return {cleric,clericSelected,druid,druidSelected};
  });
  assert.equal(orderAudit.cleric[0].label,'Divine Order');
  assert.equal(orderAudit.clericSelected,'Thaumaturge');
  assert.equal(orderAudit.druid[0].label,'Primal Order');
  assert.equal(orderAudit.druidSelected,'Warden');
  console.log('PASS: guided Level 1 Cleric Divine Order and Druid Primal Order choices');
  const masteryAudit=await page.evaluate(()=>{
   const p=document.querySelector('#planner').contentWindow.AdventurerPlanner;
   p.wizardSelect('class','fighter');
   const group=p.wizardMasteryRules().find(x=>x.id==='fighter');
   p.wizardMasterySelect('fighter',0,group.eligible[0]);
   const selected=p.wizardMasteryRules().find(x=>x.id==='fighter').picked[0];
   p.wizardSelect('class','rogue');
   const expertise=p.wizardExpertiseRules();
   return {limit:group.limit,selected,expected:group.eligible[0],expertiseTotal:expertise.total};
  });
  assert.equal(masteryAudit.limit>0,true);
  assert.equal(masteryAudit.selected,masteryAudit.expected);
  assert.equal(masteryAudit.expertiseTotal>=2,true);
  console.log('PASS: guided Fighter Weapon Mastery and Rogue Expertise availability');
  const fightingStyle=await page.evaluate(()=>{
   const p=document.querySelector('#planner').contentWindow.AdventurerPlanner;
   p.wizardSelect('class','fighter');
   const style=p.wizardFightingStyles()[0];
   if(!style)return {present:false};
   p.wizardFightingStyleSelect(style.key,style.options[0]);
   return {present:true,selected:p.wizardFightingStyles()[0].selected,expected:style.options[0]};
  });
  assert.equal(fightingStyle.present,true);
  assert.equal(fightingStyle.selected,fightingStyle.expected);
  console.log('PASS: guided Fighter Level 1 Fighting Style selection persists');
  const warlockInvocations=await page.evaluate(()=>{
   const p=document.querySelector('#planner').contentWindow.AdventurerPlanner;
   p.wizardSelect('class','warlock');
   const before=p.wizardInvocations();
   const choice=before.options.find(o=>!o.requiresCantrip)||before.options[0];
   if(!choice)return {limit:before.limit,available:false};
   p.wizardInvocationSelect(choice.name,true);
   const after=p.wizardInvocations();
   const recorded=p.getState().invocationLevels;
   p.wizardInvocationSelect(choice.name,false);
   return {limit:before.limit,available:true,selected:after.selected.includes(choice.name),level:recorded[0],removed:!p.wizardInvocations().selected.includes(choice.name)};
  });
  assert.equal(warlockInvocations.limit>0,true);
  assert.equal(warlockInvocations.available,true);
  assert.equal(warlockInvocations.selected,true);
  assert.equal(warlockInvocations.level,1);
  assert.equal(warlockInvocations.removed,true);
  console.log('PASS: guided Warlock Eldritch Invocation selection, acquisition level and removal');




  await page.locator('[data-create-step="9"]').click();
  assert.equal(await page.locator('[data-create-panel="9"]').isVisible(),true);
  assert.equal(await page.locator('#wizard-name').inputValue(),'Guided Fighter');
  await page.locator('[data-create-step="8"]').click();
  assert.equal(await page.locator('[data-create-panel="8"]').isVisible(),true);
  await page.locator('[data-create-step="7"]').click();
  assert.equal(await page.locator('[data-create-panel="7"]').isVisible(),true);
  console.log('PASS: guided equipment, skills and class-feature stages render without page errors');
  const shopAudit=await page.evaluate(()=>{
   const p=document.querySelector('#planner').contentWindow.AdventurerPlanner;
   const initial=p.wizardShopCatalog(),product=initial.items.find(x=>x.cp>0&&x.cp<=initial.remaining);
   if(!product)return {available:false,budget:initial.budget};
   const bought=p.wizardShopBuy(product.key,1);
   let overBudgetRejected=false;
   try{p.wizardShopBuy(product.key,99);}catch(e){overBudgetRejected=true;}
   const removed=p.wizardShopRemove(product.key);
   return {available:true,spent:bought.spent,remaining:bought.remaining,overBudgetRejected,removed:!removed.purchases.some(x=>x.item===product.key)};
  });
  assert.equal(shopAudit.available,true);
  assert.equal(shopAudit.spent>0,true);
  assert.equal(shopAudit.remaining>=0,true);
  assert.equal(shopAudit.overBudgetRejected,true);
  assert.equal(shopAudit.removed,true);
  console.log('PASS: guided starting shop purchase, gold budget and removal');


  await page.locator('[data-create-step="10"]').click();
  assert.equal(await page.locator('[data-create-panel="10"]').isVisible(),true);
  const spellAudit=await page.evaluate(()=>{
   const p=document.querySelector('#planner').contentWindow.AdventurerPlanner;
   const classes=['barbarian','bard','cleric','druid','fighter','monk','paladin','ranger','rogue','sorcerer','warlock','wizard'];
   const results=[];
   for(const cls of classes){
    p.wizardSelect('class',cls);
    const sources=p.wizardSpellCatalog();
    results.push({cls,count:sources.length,sourceIds:sources.map(s=>s.id)});
   }
   p.wizardSelect('class','cleric');
   const source=p.wizardSpellCatalog().find(s=>s.id==='cleric');
   const cantrip=source?.spells.find(s=>s.level===0);
   if(cantrip)p.wizardSpellToggle('cleric',cantrip.name);
   const selected=p.wizardSpellCatalog().find(s=>s.id==='cleric')?.selected.includes(cantrip?.name);
   if(cantrip)p.wizardSpellToggle('cleric',cantrip.name);
   return {results,selected,cantrip:!!cantrip};
  });
  assert.equal(spellAudit.results.length,12);
  assert.equal(spellAudit.results.find(x=>x.cls==='barbarian').sourceIds.includes('barbarian'),false);
  assert.equal(spellAudit.results.find(x=>x.cls==='fighter').sourceIds.includes('fighter'),false);
  assert.equal(spellAudit.results.find(x=>x.cls==='cleric').count>0,true);
  assert.equal(spellAudit.cantrip,true);
  assert.equal(spellAudit.selected,true);
  console.log('PASS: spell catalog checks across twelve classes and Cleric cantrip selection round trip');

  const specialized=await page.evaluate(()=>{
   const p=document.querySelector('#planner').contentWindow.AdventurerPlanner;
   p.wizardSelect('class','wizard');
   const wizard=p.wizardSpellCatalog();
   const book=wizard.find(s=>s.id==='wizard'),prepared=wizard.find(s=>s.id==='wizard-prepared');
   const first=book.spells.find(sp=>sp.level===1);
   p.wizardSpellToggle('wizard',first.name);
   const preparedAfter=p.wizardSpellCatalog().find(s=>s.id==='wizard-prepared');
   const legal=preparedAfter.spells.some(sp=>sp.name===first.name);
   p.wizardSpellToggle('wizard-prepared',first.name);
   const chosen=p.wizardSpellCatalog().find(s=>s.id==='wizard-prepared').selected.includes(first.name);
   p.wizardSpellToggle('wizard-prepared',first.name);
   p.wizardSpellToggle('wizard',first.name);
   return {hasPrepared:!!prepared,legal,chosen};
  });
  assert.equal(specialized.hasPrepared,true);
  assert.equal(specialized.legal,true);
  assert.equal(specialized.chosen,true);
  console.log('PASS: guided Wizard spellbook and prepared-spell selections share legal spell eligibility');




  await page.locator('[data-create-step="5"]').click();


  const frame=page.frameLocator('#planner');
  await frame.locator('body').waitFor();
  await page.waitForFunction(()=>document.querySelector('#planner')?.contentWindow?.AdventurerPlanner?.exportAtLevel);
  const result=await page.evaluate(()=>{
   const w=document.querySelector('#planner').contentWindow;
   const base=w.AdventurerPlanner.getState();
   const future={...base,name:'Future Hero',plan:['fighter','fighter','fighter','fighter'],purchases:[{item:'iron spike',qty:1}],gearSlots:{armor:'Plate Armor',main:'Longsword',offhand:'Shield'},ac:'25',hp:'90',spells:{extra:['Fireball']},feats:{'4:fighter:ASI':{name:'Tough'}}};
   w.localStorage.setItem('adventurer-planner-2024-v1',JSON.stringify(future));
   return true;
  });
  await frame.locator('body').evaluate(()=>location.reload());
  await page.waitForFunction(()=>document.querySelector('#planner')?.contentWindow?.AdventurerPlanner?.getState()?.plan?.length===4);
  const data=await page.evaluate(()=>{
   const w=document.querySelector('#planner').contentWindow,p=w.AdventurerPlanner;
   const before=p.getState(),one=p.exportAtLevel(1),after=p.getState();
   return {before,one,after};
  });
  assert.deepEqual(data.after,data.before,'export must not mutate planned build');
  assert.equal(data.one.derived.identity.level,1);
  assert.deepEqual(data.one.plan,['fighter']);
  assert.equal(data.one.derived.classLevels.fighter,1);
  assert.equal(data.one.derived.combat.maxHitPoints<90,true);
  assert.equal(data.one.derived.combat.armorClass<25,true);
  assert.equal(data.one.derived.equipment.purchases.length,1);
  assert.equal(data.one.derived.equipment.items.purchased.length,1);
  assert.equal(data.one.derived.equipment.items.equipped.length,0,'invalid equipment assignments must not become active');
  assert.equal(data.one.derived.spellcasting.spellEntries.some(e=>e.name==='Fireball'),false);
  assert.equal(data.one.derived.feats.some(e=>e.name==='Tough'),false);
  assert.equal(data.one.plannedAdvancement.targetLevel,4);
  assert.equal(data.one.plannedAdvancement.plannerState.plan.length,4);
  assert.equal(data.one.plannedAdvancement.plannerState.purchases.length,1);
  // Compare all twelve classes against their genuine Level 1 calculations.
  // The higher-level plan must not change the active derived rules at Level 1.
  const classes=['barbarian','bard','cleric','druid','fighter','monk','paladin','ranger','rogue','sorcerer','warlock','wizard'];
  for(const cls of classes){
   const compared=await page.evaluate(cls=>{
    const w=document.querySelector('#planner').contentWindow,p=w.AdventurerPlanner;
    const base=p.getState();
    const create=(plan)=>({...base,plan,spells:{},feats:{},purchases:[],gearSlots:{armor:'',main:'',offhand:''},hp:'',ac:''});
    const key='adventurer-planner-2024-v1';
    w.localStorage.setItem(key,JSON.stringify(create([cls])));
    w.location.reload();
    return null;
   },cls);
   await page.waitForFunction(cls=>document.querySelector('#planner')?.contentWindow?.AdventurerPlanner?.getState()?.plan?.[0]===cls,cls);
   const baseline=await page.evaluate(()=>document.querySelector('#planner').contentWindow.AdventurerPlanner.exportCharacter());
   await page.evaluate(cls=>{
    const w=document.querySelector('#planner').contentWindow,p=w.AdventurerPlanner;
    const current=p.getState();
    w.localStorage.setItem('adventurer-planner-2024-v1',JSON.stringify({...current,plan:Array(12).fill(cls)}));
    w.location.reload();
   },cls);
   await page.waitForFunction(cls=>document.querySelector('#planner')?.contentWindow?.AdventurerPlanner?.getState()?.plan?.length===12&&document.querySelector('#planner').contentWindow.AdventurerPlanner.getState().plan[0]===cls,cls);
   const reduced=await page.evaluate(()=>document.querySelector('#planner').contentWindow.AdventurerPlanner.exportAtLevel(1));
   for(const field of ['abilities','skills','proficiencyBonus','combat','classLevels','resources','features','feats','proficiencies','weaponMasteries']){
    assert.deepEqual(reduced.derived[field],baseline.derived[field],cls+' Level 1 '+field+' differs from a native Level 1 character');
   }
   assert.equal(reduced.derived.identity.level,1);
   assert.equal(reduced.plannedAdvancement.targetLevel,12);
  }
  console.log('PASS: all 12 classes produce native-equivalent Level 1 derived stats from Level 12 plans');
  // Multiclass plans must preserve only the first class at Level 1.
  for(const [first,second] of [['fighter','wizard'],['cleric','rogue'],['warlock','paladin'],['druid','monk']]){
   await page.evaluate(([first,second])=>{
    const w=document.querySelector('#planner').contentWindow,p=w.AdventurerPlanner;
    const base=p.getState();
    w.localStorage.setItem('adventurer-planner-2024-v1',JSON.stringify({...base,plan:[first],spells:{},feats:{},purchases:[],gearSlots:{armor:'',main:'',offhand:''},hp:'',ac:''}));
    w.location.reload();
   },[first,second]);
   await page.waitForFunction(first=>document.querySelector('#planner')?.contentWindow?.AdventurerPlanner?.getState()?.plan?.length===1&&document.querySelector('#planner').contentWindow.AdventurerPlanner.getState().plan[0]===first,first);
   const native=await page.evaluate(()=>document.querySelector('#planner').contentWindow.AdventurerPlanner.exportCharacter());
   await page.evaluate(([first,second])=>{
    const w=document.querySelector('#planner').contentWindow,p=w.AdventurerPlanner;
    w.localStorage.setItem('adventurer-planner-2024-v1',JSON.stringify({...p.getState(),plan:[first,second,second,first,second,first]}));
    w.location.reload();
   },[first,second]);
   await page.waitForFunction(()=>document.querySelector('#planner')?.contentWindow?.AdventurerPlanner?.getState()?.plan?.length===6);
   const reduced=await page.evaluate(()=>document.querySelector('#planner').contentWindow.AdventurerPlanner.exportAtLevel(1));
   for(const field of ['abilities','skills','proficiencyBonus','combat','classLevels','resources','features','feats']){
    assert.deepEqual(reduced.derived[field],native.derived[field],first+'/'+second+' multiclass leak in '+field);
   }
   assert.deepEqual(reduced.plan,[first]);
   assert.equal(reduced.plannedAdvancement.plannerState.plan.length,6);
  }
  console.log('PASS: four multiclass progression patterns preserve native Level 1 mechanics');
  // Exporting at every planned level must preserve the full plan without
  // accidentally activating choices from levels that have not been reached.
  await page.evaluate(()=>{
   const w=document.querySelector('#planner').contentWindow,p=w.AdventurerPlanner;
   w.localStorage.setItem('adventurer-planner-2024-v1',JSON.stringify({...p.getState(),plan:['fighter','fighter','fighter','fighter','wizard','wizard'],feats:{},spells:{},purchases:[],gearSlots:{armor:'',main:'',offhand:''},ac:'',hp:''}));
  });
  await frame.locator('body').evaluate(()=>location.reload());
  await page.waitForFunction(()=>{const p=document.querySelector('#planner')?.contentWindow?.AdventurerPlanner;return typeof p?.exportAtLevel==='function'&&p.getState()?.plan?.length===6;});
  const advancement=await frame.locator('body').evaluate(()=>{
   const p=window.AdventurerPlanner;
   const before=p.getState(),exports=Array.from({length:6},(_,i)=>p.exportAtLevel(i+1)),after=p.getState();
   return {before,exports,after};
  });
  assert.deepEqual(advancement.before,advancement.after,'repeated exports must not alter the planner');
  for(let i=0;i<advancement.exports.length;i++){
   const snapshot=advancement.exports[i],level=i+1;
   assert.equal(snapshot.derived.identity.level,level);
   assert.equal(snapshot.plan.length,level);
   assert.equal(Object.values(snapshot.derived.classLevels).reduce((a,b)=>a+b,0),level);
   if(level<6){
    assert.equal(snapshot.plannedAdvancement.targetLevel,6);
    assert.equal(snapshot.plannedAdvancement.activeLevel,level);
    assert.equal(snapshot.plannedAdvancement.futureLevels.length,6-level);
    assert.equal(snapshot.plannedAdvancement.plannerState.plan.length,6);
   }
  }
  console.log('PASS: all six advancement snapshots retain correct levels and planned progression');


  console.log('PASS: de-level snapshot isolates future feats, spells and overrides, retains starting purchases and full plan');
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
