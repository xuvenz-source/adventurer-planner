const { chromium }=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox']});
 try{
 const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{const original=window.setTimeout;window.setTimeout=(fn,ms,...args)=>original(fn,ms===300?25:ms,...args);});
 await page.goto(pathToFileURL(path.join(__dirname,'../combat-sandbox.html')).href);
 assert.equal(await page.locator('#board .cell').count(),144);
 assert.equal(await page.evaluate(()=>state.actors.length),9);
 assert.equal(await page.locator('#end').isEnabled(),true);
 await page.evaluate(()=>{die=s=>Math.min(s,10);});
 await page.locator('#end').click();
 await page.waitForFunction(()=>state.round>=2&&state.order[state.index]==='adventurer'||!!state.pendingDefense||state.pendingMovement?.candidates[0]?.actorId==='adventurer',{}, {timeout:25000});
 for(let i=0;i<250;i++){
  const done=await page.evaluate(()=>state.round>=2&&state.order[state.index]==='adventurer');if(done)break;
  if(await page.locator('#pass-reaction').isVisible())await page.locator('#pass-reaction').click();
  await page.waitForTimeout(100);
 }
 assert.ok(await page.evaluate(()=>state.round>=2&&state.order[state.index]==='adventurer'),'full round must return control');
 assert.ok(await page.evaluate(()=>history.some(e=>e.type==='attack-resolved')),'NPCs attacked');
 console.log('PASS: live full nine-actor round and return of player control');
 // Prepare isolated combat state using the real engine and the UI's own render.
 await page.evaluate(()=>{if(npcTimer!==null)clearTimeout(npcTimer);npcTimer=null;die=()=>10;
 const player={...makeActor('adventurer','party',{x:1,y:1},20),hp:0,deathSaveEnabled:true};
 const enemy=makeActor('enemy','enemy',{x:6,y:6},1);
 state=R.createEncounter({actors:[player,enemy],grid:{width:8,height:8}});history=[];render();});
 assert.equal(await page.locator('#death-save').isVisible(),true);
 assert.equal(await page.locator('#end').isDisabled(),true);
 assert.equal(await page.locator('#attack').isDisabled(),true);
 await page.locator('#death-save').click();
 assert.equal(await page.evaluate(()=>state.actors[0].deathSuccesses),1);
 assert.equal(await page.locator('#death-save').isVisible(),false);
 assert.equal(await page.locator('#end').isEnabled(),true);
 console.log('PASS: live death save control and turn gate');
 await page.evaluate(()=>{if(npcTimer!==null)clearTimeout(npcTimer);npcTimer=null;die=s=>Math.min(s,4);
 const player=makeActor('adventurer','party',{x:1,y:1},20),enemy=makeActor('enemy','enemy',{x:6,y:6},1);
 state=R.createEncounter({actors:[player,enemy],grid:{width:8,height:8}});
 state={...state,round:2,activeEffects:[{kind:'ongoing-damage',targetId:'adventurer',casterId:'enemy',spellId:'burn',createdRound:1,createdIndex:0,expiresRound:5,damage:[{type:'fire',count:2,sides:4,bonus:0}]}]};history=[];render();scheduleNpc();});
 await page.waitForFunction(()=>state.turn.startEffectsResolved===true);
 assert.equal(await page.evaluate(()=>state.actors[0].hp),10);
 assert.ok(await page.locator('#log').innerText().then(s=>s.includes('8 fire')));
 console.log('PASS: live ongoing damage and journal');
 await page.evaluate(()=>{if(npcTimer!==null)clearTimeout(npcTimer);npcTimer=null;die=s=>Math.min(s,4);
 const player=makeActor('adventurer','party',{x:1,y:1},20),enemy=makeActor('enemy','enemy',{x:6,y:6},1);
 state=R.createEncounter({actors:[player,enemy],grid:{width:8,height:8}});
 const zone={kind:'zone',zoneId:'hazard',casterId:'enemy',spellId:'hazard',target:'enemy',origin:{x:1,y:1},area:{shape:'sphere',radius:10},triggers:['end'],damage:[{type:'fire',count:1,sides:4,bonus:0}],expiresRound:5,triggered:[]};
 state={...state,activeEffects:[zone],pendingZoneTriggers:[{zoneId:'hazard',targetId:'adventurer',trigger:'end',key:'1:0',position:{x:1,y:1}}],turn:{...state.turn,zoneEndResolved:true}};history=[];render();scheduleNpc();});
 await page.waitForFunction(()=>history.some(e=>e.type==='zone-damage')&&history.some(e=>e.type==='turn-ended'));
 assert.equal(await page.evaluate(()=>history.find(e=>e.type==='zone-damage').hpAfter),14);
 assert.ok(await page.locator('#log').innerText().then(s=>s.includes('4 fire')));
 console.log('PASS: live zone damage, automatic end continuation and journal');
 assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
