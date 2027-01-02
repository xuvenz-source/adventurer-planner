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
 // UI-driven spellcasting: use a controlled fixture but ordinary DOM controls.
 const installCaster=async()=>page.evaluate(()=>{
  if(npcTimer!==null)clearTimeout(npcTimer);npcTimer=null;die=s=>s===20?18:Math.min(s,4);resetSpellAim();
  const player={...makeActor('adventurer','party',{x:1,y:1},20),spellSlots:[2,1],pactSlots:{level:2,remaining:1},spells:[
   {id:'bolt',level:0,action:'action',target:'enemy',kind:'attack',range:60,attackKind:'ranged',attackBonus:10,damage:[{type:'fire',count:1,sides:10}]},
   {id:'heal',level:1,action:'bonusAction',target:'ally',kind:'heal',range:60,healing:{count:2,sides:4,bonus:3,upcastDice:2}},
   {id:'burst',level:1,action:'action',target:'enemy',kind:'save',range:60,ability:'dex',dc:15,onSuccess:'half',area:{shape:'sphere',origin:'point',size:10},damage:[{type:'fire',count:2,sides:6,upcastDice:1}]}
  ]};
  const ally={...makeActor('ally','party',{x:2,y:1},10),hp:1};
  const enemy=makeActor('enemy-a','enemy',{x:4,y:4},8),other=makeActor('enemy-b','enemy',{x:5,y:4},7);
  state=R.createEncounter({actors:[player,ally,enemy,other],grid:{width:8,height:8}});history=[];selectedTarget=null;render();
 });
 await installCaster();
 const book=page.locator('summary[aria-label="Spellbook"]');
 if(!await page.locator('#spell-choice').isVisible())await book.click();
 await page.locator('#spell-choice').selectOption('bolt');
 await page.locator('#spell-aim').click();
 await page.locator('#board .cell').nth(4*8+4).click();
 assert.equal(await page.locator('#spell-cast').isEnabled(),true);
 await page.locator('#spell-cast').click();
 assert.equal(await page.evaluate(()=>state.actors.find(a=>a.id==='enemy-a').hp),14);
 assert.equal(await page.evaluate(()=>state.actors[0].spellSlots[0]),2);
 console.log('PASS: live cantrip targeting and spell attack');
 await installCaster();
 await page.locator('#spell-choice').selectOption('heal');
 await page.locator('#spell-slot').selectOption('standard:2');
 await page.locator('#spell-aim').click();
 await page.locator('#board .cell').nth(1*8+2).click();
 await page.locator('#spell-cast').click();
 assert.equal(await page.evaluate(()=>state.actors.find(a=>a.id==='ally').hp),18);
 assert.equal(await page.evaluate(()=>state.actors[0].spellSlots[1]),0);
 assert.equal(await page.evaluate(()=>state.turn.bonusActionAvailable),false);
 console.log('PASS: live bonus-action healing and upcasting');
 await installCaster();
 await page.locator('#spell-choice').selectOption('burst');
 await page.locator('#spell-slot').selectOption('pact:2');
 await page.locator('#spell-aim').click();
 await page.locator('#board .cell').nth(4*8+4).click();
 assert.ok(await page.locator('#board .spell-area').count()>0);
 await page.locator('#spell-cast').click();
 assert.equal(await page.evaluate(()=>state.actors[0].pactSlots.remaining),0);
 assert.equal(await page.evaluate(()=>history.filter(e=>e.type==='spell-resolved').length),2);
 console.log('PASS: live area preview and Pact Magic casting');
 // Class mechanics through the actual weapon picker and action buttons.
 await page.evaluate(()=>{
  if(npcTimer!==null)clearTimeout(npcTimer);npcTimer=null;die=s=>s===20?20:Math.min(s,4);resetSpellAim();
  const player={...makeActor('adventurer','party',{x:1,y:1},20),sneakAttackDice:2,spellSlots:[2],classResources:{smite:{max:1,remaining:1},focus:{max:2,remaining:2},surge:{max:1,remaining:1}},classAbilities:[{id:'smite',kind:'divine-smite',resourceId:'smite'},{id:'stun',kind:'stunning-strike',resourceId:'focus',dc:14},{id:'surge',kind:'action-surge',resourceId:'surge'}],attacks:[{id:'combo',kind:'melee',reach:5,bonus:8,damage:[{type:'piercing',count:1,sides:6,bonus:3}],mastery:'topple',ability:'str',abilityModifier:3,finesse:true,monkWeapon:true}]};
  const ally=makeActor('ally','party',{x:2,y:2},10),enemy={...makeActor('enemy','enemy',{x:2,y:1},8),hp:100,maxHp:100};
  state=R.createEncounter({actors:[player,ally,enemy],grid:{width:8,height:8}});history=[];selectedTarget=null;render();
 });
 if(await page.locator('#spell-choice').isVisible())await book.click();
 await page.locator('#board .cell').nth(1*8+2).click();
 const weaponPicker=page.locator('summary[aria-label="Weapon and unarmed attacks"]');
 if(!await page.locator('#attack-profile').isVisible())await weaponPicker.click();
 await page.locator('#sneak-attack').check();
 await page.locator('#stunning-strike').check();
 await page.locator('#smite-source').selectOption('free:1');
 await page.locator('#attack').click();
 assert.equal(await page.evaluate(()=>state.actors.find(a=>a.id==='enemy').hp),57);
 assert.equal(await page.evaluate(()=>state.actors[0].classResources.smite.remaining),0);
 assert.equal(await page.evaluate(()=>state.actors[0].classResources.focus.remaining),1);
 assert.ok(await page.locator('#log').innerText().then(s=>s.includes('Sneak Attack')&&s.includes('Divine Smite')&&s.includes('Stunning Strike')));
 console.log('PASS: live critical Sneak Attack, Divine Smite, Topple and Stunning Strike');
 if(await page.locator('#attack-profile').isVisible())await weaponPicker.click();
 await page.getByText('Free Action',{exact:true}).click();
 await page.getByRole('button',{name:'Action Surge',exact:true}).click();
 assert.equal(await page.evaluate(()=>state.turn.surgeActionAvailable),true);
 assert.equal(await page.locator('#attack').isEnabled(),true);
 await page.locator('#attack').click();
 assert.equal(await page.evaluate(()=>state.turn.surgeActionAvailable),false);
 console.log('PASS: live Action Surge and additional attack');
 // The bonus strike must remain accessible after Flurry spends the bonus action.
 await page.evaluate(()=>{
  if(npcTimer!==null)clearTimeout(npcTimer);npcTimer=null;die=s=>s===20?18:Math.min(s,4);resetSpellAim();
  const player={...makeActor('adventurer','party',{x:1,y:1},20),classResources:{focus:{max:2,remaining:2}},classAbilities:[{id:'flurry',kind:'flurry-of-blows',resourceId:'focus',attacks:2}],attacks:[{id:'fist',kind:'melee',reach:5,bonus:8,damage:[{type:'bludgeoning',count:1,sides:6,bonus:3}],unarmed:true,monkWeapon:true,weaponAttack:false}]};
  const enemy={...makeActor('enemy','enemy',{x:2,y:1},8),hp:100,maxHp:100};
  state=R.createEncounter({actors:[player,enemy],grid:{width:8,height:8}});history=[];selectedTarget=null;render();
 });
 await page.locator('#board .cell').nth(1*8+2).click();
 if(!await page.getByRole('button',{name:'flurry of blows',exact:true}).isVisible())await page.getByText('Bonus Action',{exact:true}).click();
 await page.getByRole('button',{name:'flurry of blows',exact:true}).click();
 assert.equal(await page.evaluate(()=>state.turn.bonusActionAvailable),false);
 await page.getByRole('button',{name:'Bonus unarmed strike (2 left)',exact:true}).click();
 await page.getByRole('button',{name:'Bonus unarmed strike (1 left)',exact:true}).click();
 assert.equal(await page.evaluate(()=>state.turn.unarmedBonusRemaining),0);
 assert.equal(await page.evaluate(()=>state.actors.find(a=>a.id==='enemy').hp),86);
 console.log('PASS: live Flurry of Blows bonus strike sequencing');
 // Tactical controls and drag preview through ordinary browser interactions.
 await page.evaluate(()=>{
  if(npcTimer!==null)clearTimeout(npcTimer);npcTimer=null;die=s=>Math.min(s,4);resetSpellAim();dragTargetId=null;
  const player={...makeActor('adventurer','party',{x:2,y:2},20),freeHands:1,abilityModifiers:{str:4},attacksPerAction:2},enemy={...makeActor('grapplee','enemy',{x:3,y:2},8),savingThrowBonuses:{str:0,dex:2}};
  state=R.createEncounter({actors:[player,enemy],grid:{width:8,height:8}});history=[];selectedTarget=null;render();
 });
 await page.locator('#board .cell').nth(2*8+3).click();
 const tactics=page.locator('summary[aria-label="Tactical actions"]');
 await tactics.click();
 await page.getByRole('button',{name:'Grapple',exact:true}).click();
 assert.ok(await page.evaluate(()=>state.actors[1].conditions.includes('grappled')));
 assert.ok(await page.locator('#board .condition-count').count()>0);
 await tactics.click();
 if(!await page.getByRole('button',{name:'Drag grapplee',exact:true}).isVisible())await page.getByText('Free Action',{exact:true}).click();
 await page.getByRole('button',{name:'Drag grapplee',exact:true}).click();
 await page.locator('#board .cell').nth(2*8+1).click();
 assert.equal(await page.locator('#board .drag-destination').count(),1);
 await page.locator('#board .cell').nth(2*8+1).click();
 assert.deepEqual(await page.evaluate(()=>state.actors[1].position),{x:2,y:2});
 assert.equal(await page.evaluate(()=>state.turn.movementRemaining),20);
 await page.getByRole('button',{name:'Release grapplee',exact:true}).click();
 assert.ok(!await page.evaluate(()=>state.actors[1].conditions.includes('grappled')));
 await tactics.click();
 await page.getByRole('button',{name:'Shove prone',exact:true}).click();
 assert.ok(await page.evaluate(()=>state.actors[1].conditions.includes('prone')));
 await tactics.click();
 await page.locator('#combatant-details summary').click();
 assert.ok(await page.locator('#combatant-status').innerText().then(s=>s.includes('prone')));
 console.log('PASS: live grapple, drag preview, release, shove and condition panel');
 await page.evaluate(()=>{
  if(npcTimer!==null)clearTimeout(npcTimer);npcTimer=null;die=s=>s===20?18:Math.min(s,4);resetSpellAim();dragTargetId=null;
  const player=makeActor('adventurer','party',{x:1,y:1},20),enemy={...makeActor('enemy','enemy',{x:2,y:1},8),hp:1};
  state=R.createEncounter({actors:[player,enemy],grid:{width:8,height:8}});history=[];selectedTarget=null;render();
 });
 await page.locator('#board .cell').nth(1*8+2).click();
 await page.locator('#attack').click();
 assert.ok(await page.locator('#encounter-outcome').innerText().then(s=>s.includes('Victory')));
 assert.equal(await page.locator('#end').isDisabled(),true);
 assert.equal(await page.locator('#attack').isDisabled(),true);
 console.log('PASS: live victory and stopped combat controls');
 // Campaign setup persists optional critical rules on reset; standard is default.
 await page.locator('summary[aria-label="System settings"]').click();
 await page.locator('#critical-rule').selectOption('exploding');
 await page.locator('#critical-scope').selectOption('player');
 await page.locator('#demo').click();
 assert.deepEqual(await page.evaluate(()=>state.rules),{criticalMode:'exploding',criticalScope:'player'});
 await page.locator('summary[aria-label="System settings"]').click();
 await page.evaluate(()=>{
  if(npcTimer!==null)clearTimeout(npcTimer);npcTimer=null;resetSpellAim();dragTargetId=null;
  let d12=[12,12,3];die=s=>s===20?20:s===12?(d12.shift()??2):Math.min(s,3);
  const player={...makeActor('adventurer','party',{x:1,y:1},20),attacks:[{id:'explosive',kind:'melee',reach:5,bonus:8,damage:[{type:'slashing',count:2,sides:6,bonus:2}]}]},enemy={...makeActor('enemy','enemy',{x:2,y:1},8),hp:50,maxHp:50};
  state=R.createEncounter({actors:[player,enemy],grid:{width:8,height:8},rules:state.rules});history=[];selectedTarget=null;render();
 });
 await page.locator('#board .cell').nth(1*8+2).click();
 await page.locator('#attack').click();
 assert.equal(await page.evaluate(()=>state.actors[1].hp),21);
 const crit=await page.evaluate(()=>history.find(e=>e.type==='attack-resolved'));
 assert.equal(crit.explosionCount,2);assert.equal(crit.criticalRule,'exploding');assert.deepEqual(crit.explodingDice,[{type:'slashing',sides:12}]);
 assert.ok(await page.locator('#log').innerText().then(s=>s.includes('Exploding Dice')&&s.includes('2 extra dice')));
 console.log('PASS: live campaign critical-rule selection, normalized 2d6 → 1d12, chained explosions and journal');
 // Post-combat recovery through the real controls, then carry state forward.
 await page.evaluate(()=>{
  if(npcTimer!==null)clearTimeout(npcTimer);npcTimer=null;die=s=>Math.min(s,4);resetSpellAim();dragTargetId=null;
  const player={...makeActor('adventurer','party',{x:1,y:1},20),hp:3,maxHp:18,abilityModifiers:{con:2},hitDice:[{sides:10,max:2,remaining:2}],spellSlots:[0],spellSlotMaximums:[2],inventory:{arrow:2}};
  const enemy={...makeActor('enemy','enemy',{x:2,y:1},8),hp:0};
  state=R.createEncounter({actors:[player,enemy],grid:{width:8,height:8},rules:{criticalMode:'exploding',criticalScope:'player'}});state={...state,actors:state.actors.map(a=>a.id==='adventurer'?{...a,spentAmmunition:{arrow:4}}:a)};history=[];selectedTarget=null;render();
 });
 assert.equal(await page.locator('#recovery-panel').isVisible(),true);
 await page.getByRole('button',{name:'Recover ammunition',exact:true}).click();
 assert.equal(await page.evaluate(()=>state.actors[0].inventory.arrow),4);
 assert.equal(await page.getByRole('button',{name:'Recover ammunition',exact:true}).isDisabled(),true);
 await page.getByRole('button',{name:'Begin short rest',exact:true}).click();
 await page.getByRole('button',{name:/Spend d10/}).click();
 assert.equal(await page.evaluate(()=>state.actors[0].hp),9);
 await page.getByRole('button',{name:'Finish short rest',exact:true}).click();
 assert.equal(await page.evaluate(()=>state.campaign.elapsedMinutes),61);
 await page.getByRole('button',{name:'Continue training encounter',exact:true}).click();
 assert.equal(await page.evaluate(()=>state.campaign.encounterNumber),2);
 assert.equal(await page.evaluate(()=>state.actors.find(a=>a.id==='adventurer').hp),9);
 assert.deepEqual(await page.evaluate(()=>state.actors.find(a=>a.id==='adventurer').spellSlots),[0]);
 assert.equal(await page.evaluate(()=>state.actors.find(a=>a.id==='adventurer').hitDice[0].remaining),1);
 assert.deepEqual(await page.evaluate(()=>state.rules),{criticalMode:'exploding',criticalScope:'player'});
 assert.equal(await page.locator('#recovery-panel').isVisible(),false);
 console.log('PASS: live ammunition recovery, short rest and next encounter with preserved resources');
 // A real browser reload must resume the exact resolved campaign checkpoint.
 const savedState=await page.evaluate(()=>JSON.parse(JSON.stringify(state)));
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem(CAMPAIGN_KEY)).current.state.campaign.encounterNumber),2);
 await page.reload();
 assert.deepEqual(await page.evaluate(()=>state),savedState);
 assert.equal(await page.evaluate(()=>state.rules.criticalMode),'exploding');
 await page.locator('summary[aria-label="System settings"]').click();
 await page.locator('#campaign-storage summary').click();
 const portable=await page.evaluate(()=>currentCampaignSave());
 const downloadPromise=page.waitForEvent('download');await page.locator('#campaign-export').click();const download=await downloadPromise;assert.equal(download.suggestedFilename(),'adventurer-campaign.json');
 await page.locator('#campaign-backup').click();
 assert.equal(await page.evaluate(()=>state.campaign.encounterNumber),1);
 assert.equal(await page.evaluate(()=>R.encounterOutcome(state)),'victory');
 await page.locator('#campaign-file').setInputFiles({name:'campaign.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(portable))});
 await page.waitForFunction(()=>state.campaign.encounterNumber===2);
 assert.deepEqual(await page.evaluate(()=>state),savedState);
 await page.locator('#campaign-file').setInputFiles({name:'broken.json',mimeType:'application/json',buffer:Buffer.from('{"format":"AdventurerCampaign","version":99}')});
 await page.waitForFunction(()=>document.getElementById('campaign-save-status').textContent.includes('Import rejected'));
 assert.deepEqual(await page.evaluate(()=>state),savedState);
 // A stale tab must not silently replace a newer checkpoint.
 await page.evaluate(()=>{const raw=JSON.parse(localStorage.getItem(CAMPAIGN_KEY));raw.current.events.push({type:'external-tab-marker'});localStorage.setItem(CAMPAIGN_KEY,JSON.stringify(raw));});
 assert.equal(await page.evaluate(()=>saveCheckpoint()),false);
 assert.ok(await page.locator('#campaign-save-status').innerText().then(s=>s.includes('Another tab')));
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem(CAMPAIGN_KEY)).current.events.at(-1).type),'external-tab-marker');
 await page.locator('#campaign-resume').click();
 assert.equal(await page.evaluate(()=>history.at(-1).type),'external-tab-marker');
 console.log('PASS: browser autosave, reload, prior checkpoint, portable download/import, invalid save and cross-tab conflict protection');
 assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
