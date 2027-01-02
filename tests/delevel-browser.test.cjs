const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--allow-file-access-from-files']});
 try{
  const page=await browser.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(path.resolve(__dirname,'../start-game.html')).href);
  const frame=page.frameLocator('#planner');
  await frame.locator('body').waitFor();
  await page.waitForFunction(()=>document.querySelector('#planner')?.contentWindow?.AdventurerPlanner?.exportAtLevel);
  const result=await page.evaluate(()=>{
   const w=document.querySelector('#planner').contentWindow;
   const base=w.AdventurerPlanner.getState();
   const future={...base,name:'Future Hero',plan:['fighter','fighter','fighter','fighter'],purchases:[{item:'Longsword',qty:1}],gearSlots:{armor:'Plate Armor',main:'Longsword',offhand:'Shield'},ac:'25',hp:'90',spells:{extra:['Fireball']},feats:{'4:fighter:ASI':{name:'Tough'}}};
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
  assert.equal(data.one.derived.equipment.purchases.length,0);
  assert.equal(data.one.derived.equipment.items.purchased.length,0);
  assert.equal(data.one.derived.equipment.items.equipped.length,0);
  assert.equal(data.one.derived.spellcasting.spellEntries.some(e=>e.name==='Fireball'),false);
  assert.equal(data.one.derived.feats.some(e=>e.name==='Tough'),false);
  assert.equal(data.one.plannedAdvancement.targetLevel,4);
  assert.equal(data.one.plannedAdvancement.plannerState.plan.length,4);
  assert.equal(data.one.plannedAdvancement.plannerState.purchases.length,1);
  console.log('PASS: de-level snapshot isolates future feats, spells, purchases, equipment and overrides while retaining plan');
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
