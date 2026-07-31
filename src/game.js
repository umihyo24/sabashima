"use strict";
const canvas=document.getElementById("game"),ctx=canvas.getContext("2d");
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));

function freshState(){
 const areas={};
 Object.entries(AREA_DEFS).forEach(([id,definition])=>{
  areas[id]={
   resources:(definition.resources||[]).map(resource=>({...resource,collected:false,lastCollected:-999})),
   enemies:(definition.enemies||[]).map((enemy,index)=>({...enemy,id:`${id}-${index}`,health:ENEMY_DEFS[enemy.type]?.health??1,alive:true,vx:1,vy:0,timer:CONFIG.enemy.thinkTime,flash:0,stunned:0}))
  };
 });
 const chapters={};
 Object.entries(SURVIVAL_BOOK_DEFS).forEach(([chapterId,chapter])=>{
  const pages={};
  Object.keys(chapter.pages||{}).forEach(pageId=>{pages[pageId]=false;});
  chapters[chapterId]={discovered:true,pages};
 });
 const first=AREA_DEFS.seaA.spawns.start;
 return {
  phase:"start",gameResult:null,currentAreaId:"seaA",
  camera:{x:0,y:0,targetX:0,targetY:0},
  player:{x:first.x,y:first.y,direction:"right",health:CONFIG.player.maxHealth,hunger:CONFIG.player.maxHunger,thirst:CONFIG.player.maxThirst,equipped:null,attackCooldown:0,attackTimer:0,attackHits:[],invulnerable:0,poisonTimer:0,damageFlash:0,dehydrationNotified:false},
  inventory:{},equipment:{},
  worldChanges:{forestTreeBridge:false,cliffRopeInstalled:false,caveLit:false,mountainRocksCleared:false,ruinsGateOpened:false,lighthousePowered:false,radioRepaired:false,seaBWreckDrained:false,wreckCaseRecovered:false,lighthouseObjectiveKnown:false},
  locationStates:{forestB:{treeRoute:"blocked",boarClearing:"warned"},river:{crossing:"unknown",fishShallows:"shadowSeen"},seaB:{wreckage:"seenFromRiver",lighthouseObjective:"glimpse"}},interactionStates:{},eventStates:{},discoveries:{},
  survivalBook:{selectedChapterId:"water",selectedPageIndex:0,chapters,reminders:{}},
  areas,effects:[],input:{held:{},actions:[]},ui:{overlay:null,selection:0,messages:[{text:"『生存の書』の章題だけが残り、頁は島に散らばっている。",time:CONFIG.interaction.messageTime}],prompt:""},
  time:{elapsed:0,areaTransitions:0,sosTimer:0,lastFrame:null,exitCooldown:0,hazardClock:0}
 };
}
let gameState=freshState();

function currentDef(){return AREA_DEFS[gameState.currentAreaId]??AREA_DEFS.seaA;}
function currentRuntime(){return gameState.areas[gameState.currentAreaId]??{resources:[],enemies:[]};}
function worldToScreenX(x){return x-gameState.camera.x;}
function worldToScreenY(y){return y-gameState.camera.y+CONFIG.canvas.hud;}
function isWorldObjectVisible(x,y,width=0,height=0){
 const sx=worldToScreenX(x),sy=worldToScreenY(y),margin=CONFIG.map.cullMargin;
 return sx+width>=-margin&&sx<=CONFIG.canvas.width+margin&&sy+height>=CONFIG.canvas.hud-margin&&sy<=CONFIG.canvas.height+margin;
}
function cameraTarget(){
 const definition=currentDef(),viewportHeight=CONFIG.canvas.height-CONFIG.canvas.hud,p=gameState.player;
 const lookX=p.direction==="right"?CONFIG.camera.lookAhead:p.direction==="left"?-CONFIG.camera.lookAhead:0;
 const lookY=p.direction==="down"?CONFIG.camera.lookAhead:p.direction==="up"?-CONFIG.camera.lookAhead:0;
 return {x:clamp(p.x-CONFIG.canvas.width/2+lookX,0,Math.max(0,definition.width-CONFIG.canvas.width)),y:clamp(p.y-viewportHeight/2+lookY,0,Math.max(0,definition.height-viewportHeight))};
}
function resetCamera(){const target=cameraTarget();gameState.camera.x=target.x;gameState.camera.y=target.y;gameState.camera.targetX=target.x;gameState.camera.targetY=target.y;}
function updateCamera(dt){
 const target=cameraTarget(),amount=1-Math.exp(-CONFIG.camera.follow*dt),camera=gameState.camera;
 camera.targetX=target.x;camera.targetY=target.y;
 camera.x=Math.abs(camera.x-target.x)<CONFIG.camera.snapThreshold?target.x:camera.x+(target.x-camera.x)*amount;
 camera.y=Math.abs(camera.y-target.y)<CONFIG.camera.snapThreshold?target.y:camera.y+(target.y-camera.y)*amount;
}

function queueAction(type){gameState.input.actions.push(type);}
addEventListener("keydown",event=>{const key=event.key.toLowerCase();if(["arrowup","arrowdown","arrowleft","arrowright"," "].includes(key))event.preventDefault();gameState.input.held[key]=true;if(!event.repeat){const map={e:"interact"," ":"attack",c:"craft",i:"inventory",g:"guide",escape:"escape",enter:"confirm",arrowup:"up",arrowdown:"down",arrowleft:"left",arrowright:"right",w:"up",s:"down"};if(map[key]!==undefined)queueAction(map[key]);}});
addEventListener("keyup",event=>{gameState.input.held[event.key.toLowerCase()]=false;});
canvas.addEventListener("pointerdown",()=>queueAction(gameState.phase==="playing"?"interact":"confirm"));

function message(value){gameState.ui.messages.unshift({text:value,time:CONFIG.interaction.messageTime});gameState.ui.messages=gameState.ui.messages.slice(0,4);}
function itemCount(id){const count=gameState.inventory[id];return typeof count==="number"?Math.max(0,count):0;}
function addItem(id,count=1){if(ITEMS[id]===undefined)return false;gameState.inventory[id]=itemCount(id)+count;message(`${ITEMS[id]} ×${count} を入手`);return true;}
function near(a,b,range=CONFIG.interaction.range){return Math.hypot(a.x-b.x,a.y-b.y)<=range;}
function bookPageEntry(pageId){for(const [chapterId,chapter] of Object.entries(SURVIVAL_BOOK_DEFS)){const page=chapter.pages?.[pageId];if(page!==undefined)return {chapterId,page};}return null;}
function hasBookPage(pageId){const entry=bookPageEntry(pageId);return entry!==null&&gameState.survivalBook.chapters[entry.chapterId]?.pages?.[pageId]===true;}
function discoverBookPage(pageId){const entry=bookPageEntry(pageId);if(entry===null)return false;const chapter=gameState.survivalBook.chapters[entry.chapterId];if(chapter===undefined||chapter.pages[pageId]===true)return false;chapter.pages[pageId]=true;message(`『生存の書』「${entry.page.title}」を発見！`);return true;}
function removeIngredients(parts){Object.entries(parts).forEach(([id,count])=>{gameState.inventory[id]=Math.max(0,itemCount(id)-count);});}
function craft(id){
 const recipe=RECIPES[id];if(recipe===undefined){message("そのレシピは存在しない");return false;}
 if(recipe.bookPage!==undefined&&!hasBookPage(recipe.bookPage)){message("対応する『生存の書』の頁が必要だ");return false;}
 if(recipe.workbench===true&&itemCount("workbench")<1){message("作業台が必要だ");return false;}
 if(recipe.effect!==undefined&&gameState.worldChanges[recipe.effect]===true){message("すでに修理済みだ");return false;}
 for(const [item,count] of Object.entries(recipe.ingredients||{})){if(itemCount(item)<count){message(`${ITEMS[item]}が足りない`);return false;}}
 removeIngredients(recipe.ingredients||{});if(recipe.output!==undefined)addItem(recipe.output);if(recipe.effect!==undefined){gameState.worldChanges[recipe.effect]=true;message(`${recipe.name} 完了！`);}return true;
}
function useOrEquip(id){
 if(CONFIG.combat.tools[id]!==undefined&&itemCount(id)>0){gameState.player.equipped=id;message(`${ITEMS[id]}を装備した`);return;}
 if(itemCount(id)<1)return;const player=gameState.player;
 if(id==="herb"){gameState.inventory[id]--;player.poisonTimer=0;player.health=Math.min(CONFIG.player.maxHealth,player.health+CONFIG.player.herbHeal);message("薬草で手当てした");}
 else if(["fish","meat","cookedFish","cookedMeat","preservedFood"].includes(id)){gameState.inventory[id]--;const safe=id.startsWith("cooked")||id==="preservedFood";player.hunger=Math.min(CONFIG.player.maxHunger,player.hunger+(safe?CONFIG.survival.cookedFoodGain:CONFIG.survival.foodGain));if(!safe)player.health=Math.max(0,player.health-CONFIG.survival.rawFoodDamage);message(safe?"安全に食べた":"生の食料で腹を満たした");}
 else if(id==="boiledWater"){gameState.inventory[id]--;player.thirst=Math.min(CONFIG.player.maxThirst,player.thirst+CONFIG.survival.boiledWaterGain);message("煮沸した水を飲んだ");}
}
function entityTarget(){
 const runtime=currentRuntime(),definition=currentDef();
 const entities=[...(runtime.resources||[]).filter(entry=>!entry.collected).map(entry=>({...entry,kind:"resource"})),...(definition.interactions||[]).map(entry=>({...entry,kind:"interaction"}))];
 return entities.filter(entry=>near(gameState.player,entry)).sort((a,b)=>Math.hypot(gameState.player.x-a.x,gameState.player.y-a.y)-Math.hypot(gameState.player.x-b.x,gameState.player.y-b.y))[0];
}
function interactionState(id){return gameState.interactionStates[id]??{flags:{},completed:false};}
function saveInteractionState(id,state){gameState.interactionStates[id]=state;}
function grantRewards(reward){Object.entries(reward||{}).forEach(([id,count])=>addItem(id,count));}
function handleAuthoredInteraction(target){
 const state=interactionState(target.id);
 if(target.type==="clue"){message(target.text??"周囲の手掛かりを見つけた");gameState.discoveries[target.id]=true;return true;}
 if(target.type==="toolResource"){if(state.completed){message("魚影が戻るまで待とう");return true;}if(gameState.player.equipped!==target.tool){message(target.retry??`${ITEMS[target.tool]}が必要だ`);return true;}grantRewards({[target.resource]:target.amount??1});state.completed=true;saveInteractionState(target.id,state);gameState.locationStates.river.fishShallows="speared";message(target.success??"採取した");return true;}
 if(target.type==="investigation"){if(state.completed){message(target.text??"調査済みだ");return true;}if(target.tool!==undefined&&gameState.player.equipped!==target.tool){message(`${ITEMS[target.tool]}を装備すれば障害を除けそうだ`);return true;}state.completed=true;saveInteractionState(target.id,state);gameState.discoveries[target.flag]=true;grantRewards(target.reward);if(target.worldChange!==undefined)gameState.worldChanges[target.worldChange]=true;gameState.locationStates.seaB.wreckage=target.flag==="tide"?"drained":"investigating";message(target.text);return true;}
 if(target.type==="wreckCase"){if(gameState.worldChanges.wreckCaseRecovered){message("空のケースには灯台への海図が残っている。帰路は森の倒木橋が速い。");return true;}const missing=(target.requiresFlags||[]).filter(flag=>gameState.discoveries[flag]!==true);if(missing.length>0){message(`wreckage をさらに ${missing.length} か所調べる必要がある`);return true;}gameState.worldChanges.wreckCaseRecovered=true;gameState.worldChanges.lighthouseObjectiveKnown=true;gameState.locationStates.seaB.wreckage="caseRecovered";gameState.locationStates.seaB.lighthouseObjective="chartFound";grantRewards({scrapMetal:2,cloth:1});message("防水ケースを回収！ 無線修理材、布、航海日誌、灯台への海図を発見した。");return true;}
 return false;
}
function handleInteraction(){
 const target=entityTarget();if(target===undefined){message("近くに調べられるものはない");return;}
 if(target.kind==="resource"){const resource=currentRuntime().resources.find(entry=>entry.id===target.id);if(resource===undefined||resource.collected)return;resource.collected=true;resource.lastCollected=gameState.time.areaTransitions;if(resource.site)message(`${resource.site}で見つけた`);addItem(resource.type,resource.amount);return;}
 const player=gameState.player,world=gameState.worldChanges;if(handleAuthoredInteraction(target))return;
 if(target.type==="bookPage")discoverBookPage(target.pageId);
 else if(target.type==="water"){player.thirst=CONFIG.player.maxThirst;message("水を汲み、渇きを癒した");}
 else if(target.type==="camp")message("ここでは空腹と渇きが進まない");
 else if(target.type==="bed"){if(itemCount("bed")<1)message("寝床を作れば休める");else{player.health=Math.min(CONFIG.player.maxHealth,player.health+CONFIG.survival.bedHeal);message("朝まで休んだ");}}
 else if(target.type==="tree"){if(world.forestTreeBridge)message("倒木橋は恒久的な近道になっている");else if(player.equipped!=="axe")message("斧を装備すれば倒木橋を作れる");else{world.forestTreeBridge=true;gameState.locationStates.forestB.treeRoute="shortcut";message("巨木を谷へ倒し、恒久的な帰還橋を開いた！ 川からの帰路が短くなった。");}}
 else if(target.type==="rocks"){if(world.mountainRocksCleared)message("岩は撤去済みだ");else if(player.equipped!=="pickaxe")message("つるはしを装備して岩を砕こう");else{world.mountainRocksCleared=true;message("大岩を砕き、高山への道を開いた！");}}
 else if(target.type==="caveLight"){if(world.caveLit)message("火皿が洞窟を恒久的に照らしている");else if(player.equipped!=="torch")message("松明を装備して火皿へ点火しよう");else{world.caveLit=true;message("洞窟に恒久照明と帰還路が開いた！");}}
 else if(target.type==="gateLever"){world.ruinsGateOpened=true;message("遺跡の内門を開き、帰路を短縮した！");}
 else if(target.type==="generator")craft("lighthouseRepair");
 else if(target.type==="radio"){if(!world.radioRepaired)craft("radioRepair");else if(!world.lighthousePowered)message("灯台の電力が必要だ");else{gameState.time.sosTimer=.01;gameState.ui.overlay=null;message("SOSを送信した！");}}
}

function terrainActive(entry){return entry.requiresWorldChange===undefined||gameState.worldChanges[entry.requiresWorldChange]===entry.activeWhen;}
function blockingTerrain(entry){return ["wall","water","cliff","tree","denseVegetation"].includes(entry.type);}
function collides(x,y){
 const definition=currentDef(),radius=CONFIG.player.size/2;
 if(x-radius<CONFIG.map.edgePadding||y-radius<CONFIG.map.edgePadding||x+radius>definition.width-CONFIG.map.edgePadding||y+radius>definition.height-CONFIG.map.edgePadding)return true;
 return [...(definition.terrain||[]),...(definition.collisions||[])].some(entry=>terrainActive(entry)&&blockingTerrain(entry)&&x+radius>entry.x&&x-radius<entry.x+entry.width&&y+radius>entry.y&&y-radius<entry.y+entry.height);
}
function zoneAt(player,type){return (currentDef().terrainZones||[]).find(zone=>zone.type===type&&player.x>zone.x&&player.x<zone.x+zone.width&&player.y>zone.y&&player.y<zone.y+zone.height);}
function changeArea(exitDefinition){
 const destination=AREA_DEFS[exitDefinition.destination];if(destination===undefined){message("行き先が見つからない");return false;}
 if(exitDefinition.gate!==undefined&&gameState.worldChanges[exitDefinition.gate]!==true){message("恒久的な道を開く必要がある");gameState.time.exitCooldown=CONFIG.interaction.exitCooldown;return false;}
 const destinationSpawn=destination.spawns?.[exitDefinition.destinationSpawn];if(destinationSpawn===undefined){message("到着地点が見つからない");return false;}
 gameState.currentAreaId=destination.id;gameState.player.x=destinationSpawn.x;gameState.player.y=destinationSpawn.y;gameState.time.areaTransitions++;gameState.time.exitCooldown=CONFIG.interaction.exitCooldown;
 (currentRuntime().resources||[]).forEach(resource=>{if(resource.renewable&&resource.collected&&gameState.time.areaTransitions-resource.lastCollected>=CONFIG.interaction.renewableTransitions)resource.collected=false;});
 if(destination.id==="forestB"&&gameState.worldChanges.forestTreeBridge)gameState.locationStates.forestB.treeRoute="returnRoute";
 resetCamera();message(`${destination.name}へ移動`);return true;
}
function beginAttack(){const player=gameState.player,tool=CONFIG.combat.tools[player.equipped];if(tool===undefined||player.attackCooldown>0)return;if(tool===undefined){message("道具を装備していない");return;}player.attackCooldown=tool.cooldown;player.attackTimer=CONFIG.combat.attackDuration;player.attackHits=[];}
function attackPoint(){const player=gameState.player,tool=CONFIG.combat.tools[player.equipped];if(tool===undefined)return null;const direction={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]}[player.direction]??[1,0];return{x:player.x+direction[0]*tool.range,y:player.y+direction[1]*tool.range,range:tool.range};}
function damageEnemies(){const hit=attackPoint(),tool=CONFIG.combat.tools[gameState.player.equipped];if(hit===null||tool===undefined)return;(currentRuntime().enemies||[]).forEach(enemy=>{if(!enemy.alive||gameState.player.attackHits.includes(enemy.id)||!near(hit,enemy,tool.range*.7))return;gameState.player.attackHits.push(enemy.id);enemy.health-=tool.damage;enemy.flash=CONFIG.combat.flash;if(enemy.health<=0){enemy.alive=false;Object.entries(ENEMY_DEFS[enemy.type]?.drop||{}).forEach(([id,count])=>addItem(id,count));}});}
function updatePlayer(dt){
 const player=gameState.player,held=gameState.input.held;let dx=(held.d||held.arrowright?1:0)-(held.a||held.arrowleft?1:0),dy=(held.s||held.arrowdown?1:0)-(held.w||held.arrowup?1:0);
 if(dx||dy){const length=Math.hypot(dx,dy);dx/=length;dy/=length;player.direction=Math.abs(dx)>Math.abs(dy)?(dx>0?"right":"left"):(dy>0?"down":"up");const speed=CONFIG.player.speed*(zoneAt(player,"slow")===undefined?1:CONFIG.environment.slowFactor);const nx=player.x+dx*speed*dt,ny=player.y+dy*speed*dt;if(!collides(nx,player.y))player.x=nx;if(!collides(player.x,ny))player.y=ny;}
 const safe=gameState.currentAreaId==="seaA"&&near(player,{x:210,y:470},100);if(!safe){player.hunger=Math.max(0,player.hunger-CONFIG.survival.hungerDrain*dt);player.thirst=Math.max(0,player.thirst-CONFIG.survival.thirstDrain*dt);}if(player.hunger<=0||player.thirst<=0)player.health-=CONFIG.survival.starveDamage*dt;gameState.time.hazardClock=zoneAt(player,"hazard")===undefined?0:gameState.time.hazardClock+dt;if(gameState.time.hazardClock>=CONFIG.environment.hazardInterval){player.health-=CONFIG.environment.hazardDamage;gameState.time.hazardClock=0;message("危険な地形で消耗した！");}
 player.attackCooldown=Math.max(0,player.attackCooldown-dt);player.invulnerable=Math.max(0,player.invulnerable-dt);player.damageFlash=Math.max(0,player.damageFlash-dt);player.poisonTimer=Math.max(0,player.poisonTimer-dt);if(player.poisonTimer>0)player.health-=CONFIG.survival.poisonDamage*dt;if(player.attackTimer>0){player.attackTimer=Math.max(0,player.attackTimer-dt);damageEnemies();}
 gameState.time.exitCooldown=Math.max(0,gameState.time.exitCooldown-dt);if(gameState.time.exitCooldown===0){for(const exitDefinition of currentDef().exits||[]){if(player.x+12>exitDefinition.x&&player.x-12<exitDefinition.x+exitDefinition.width&&player.y+12>exitDefinition.y&&player.y-12<exitDefinition.y+exitDefinition.height){changeArea(exitDefinition);break;}}}
}
function updateAuthoredEvents(){
 for(const eventDefinition of currentDef().events||[]){const key=`${gameState.currentAreaId}:${eventDefinition.id}`;if(gameState.eventStates[key]===true||!near(gameState.player,eventDefinition,CONFIG.interaction.eventRange))continue;gameState.eventStates[key]=true;message(eventDefinition.text);}
}
function updateEnemies(dt){const player=gameState.player;(currentRuntime().enemies||[]).forEach(enemy=>{if(!enemy.alive)return;enemy.flash=Math.max(0,enemy.flash-dt);enemy.stunned=Math.max(0,(enemy.stunned??0)-dt);enemy.timer-=dt;const home=enemy.home??{x:enemy.x,y:enemy.y,radius:CONFIG.enemy.homeRadius},fromHome=Math.hypot(enemy.x-home.x,enemy.y-home.y),lit=player.equipped==="torch",detection=CONFIG.enemy.detection+(enemy.type==="snake"&&lit?CONFIG.enemy.lightDetectionBonus:0);let target=near(enemy,player,detection)&&fromHome<(home.radius??CONFIG.enemy.homeRadius)?player:home;if(enemy.stunned>0)target=null;if(target!==null){const angle=Math.atan2(target.y-enemy.y,target.x-enemy.x),speed=target===home?CONFIG.enemy.returnSpeed:(CONFIG.enemy[`${enemy.type}Speed`]??CONFIG.enemy.snakeSpeed),nx=enemy.x+Math.cos(angle)*speed*dt,ny=enemy.y+Math.sin(angle)*speed*dt,blockedX=collides(nx,enemy.y),blockedY=collides(enemy.x,ny);if(!blockedX)enemy.x=nx;if(!blockedY)enemy.y=ny;if(enemy.type==="boar"&&(blockedX||blockedY)&&target===player){enemy.stunned=CONFIG.enemy.boarStun;message("イノシシが障害物へ突進し、隙を見せた！");}}if(enemy.stunned<=0&&near(enemy,player,25)&&player.invulnerable<=0){player.health-=CONFIG.enemy.contactDamage;player.invulnerable=CONFIG.player.invulnerability;player.damageFlash=CONFIG.combat.flash;if(enemy.type==="snake")player.poisonTimer=CONFIG.survival.poisonDuration;message("敵の攻撃を受けた！");}});}
function overlayItems(){if(gameState.ui.overlay==="craft")return Object.keys(RECIPES);if(gameState.ui.overlay==="inventory")return Object.keys(gameState.inventory).filter(id=>itemCount(id)>0);if(gameState.ui.overlay==="guide")return Object.keys(SURVIVAL_BOOK_DEFS[gameState.survivalBook.selectedChapterId]?.pages||{});return [];}
function processActions(){const actions=gameState.input.actions.splice(0);for(const action of actions){if(gameState.phase!=="playing"){if(action==="confirm"||action==="interact"){gameState=freshState();gameState.phase="playing";resetCamera();}continue;}if(action==="escape"){gameState.ui.overlay=null;continue;}if(["craft","inventory","guide"].includes(action)){gameState.ui.overlay=gameState.ui.overlay===action?null:action;gameState.ui.selection=0;continue;}if(gameState.ui.overlay!==null){const list=overlayItems();if(action==="up")gameState.ui.selection=Math.max(0,gameState.ui.selection-1);if(action==="down")gameState.ui.selection=Math.min(Math.max(0,list.length-1),gameState.ui.selection+1);if(gameState.ui.overlay==="guide"&&(action==="left"||action==="right")){const chapters=Object.keys(SURVIVAL_BOOK_DEFS),index=chapters.indexOf(gameState.survivalBook.selectedChapterId),delta=action==="left"?-1:1;gameState.survivalBook.selectedChapterId=chapters[(index+delta+chapters.length)%chapters.length];gameState.ui.selection=0;}else if(action==="confirm"||action==="interact"){const id=list[gameState.ui.selection];if(id!==undefined){if(gameState.ui.overlay==="craft")craft(id);else if(gameState.ui.overlay==="inventory")useOrEquip(id);}}continue;}if(action==="interact")handleInteraction();if(action==="attack")beginAttack();}}
function update(dt){
 processActions();if(gameState.phase!=="playing")return;const safeDt=Math.min(dt,.05);if(gameState.ui.overlay===null){updatePlayer(safeDt);updateEnemies(safeDt);updateAuthoredEvents();gameState.time.elapsed+=safeDt;updateCamera(safeDt);}gameState.ui.prompt=entityTarget()?.label??"";gameState.ui.messages.forEach(entry=>{entry.time-=safeDt;});gameState.ui.messages=gameState.ui.messages.filter(entry=>entry!==undefined&&entry.time>0);gameState.effects=(gameState.effects||[]).filter(entry=>entry!==undefined&&entry.life>0);
 if(gameState.time.sosTimer>0){gameState.time.sosTimer+=safeDt;if(gameState.time.sosTimer>3.5){gameState.phase="gameover";gameState.gameResult={type:"victory",message:"SOSが届いた！ 救助船で灯台島を脱出した。"};}}if(gameState.player.health<=0){gameState.player.health=0;gameState.phase="gameover";gameState.gameResult={type:"defeat",message:"力尽きてしまった。"};}
}

function rect(x,y,width,height,color){ctx.fillStyle=color;ctx.fillRect(x,y,width,height);}
function text(value,x,y,size=18,color=CONFIG.colors.cream,align="left"){ctx.fillStyle=color;ctx.font=`bold ${size}px sans-serif`;ctx.textAlign=align;ctx.fillText(value,x,y);}
function terrainColor(type){return {floor:"#917f59",wall:"#323b35",water:"#286f86",cliff:"#555850",tree:"#24472c",denseVegetation:"#1e4129",bridge:"#9b7245",shallowWater:"#5c9aa0",doorway:"#d0bd76",hazard:"#9a6446"}[type]??"#6b7858";}
function drawWorldRect(entry,color){if(!isWorldObjectVisible(entry.x,entry.y,entry.width,entry.height))return;rect(worldToScreenX(entry.x),worldToScreenY(entry.y),entry.width,entry.height,color);}
function drawWorld(){
 const definition=currentDef();rect(0,CONFIG.canvas.hud,CONFIG.canvas.width,CONFIG.canvas.height-CONFIG.canvas.hud,CONFIG.colors[definition.background]??"#456");
 const tile=CONFIG.map.tileSize,startX=Math.floor(gameState.camera.x/tile)*tile,startY=Math.floor(gameState.camera.y/tile)*tile;ctx.globalAlpha=.08;for(let y=startY;y<gameState.camera.y+CONFIG.canvas.height;y+=tile)for(let x=startX;x<gameState.camera.x+CONFIG.canvas.width;x+=tile)drawWorldRect({x,y,width:tile,height:tile},(x/tile+y/tile)%2?"#fff":"#000");ctx.globalAlpha=1;
 (definition.terrain||[]).filter(terrainActive).forEach(entry=>drawWorldRect(entry,terrainColor(entry.type)));
 (definition.terrainZones||[]).forEach(zone=>{if(zone.type==="hazard")drawWorldRect(zone,"#b45b3540");});
 (definition.futureTargets||[]).filter(entry=>entry.visibleUntil===undefined||gameState.worldChanges[entry.visibleUntil]!==true).forEach(entry=>{if(!isWorldObjectVisible(entry.x-24,entry.y-24,48,48))return;const x=worldToScreenX(entry.x),y=worldToScreenY(entry.y),pulse=CONFIG.interaction.futurePulse;ctx.strokeStyle="#fff2a8";ctx.lineWidth=3;ctx.strokeRect(x-pulse,y-pulse,pulse*2,pulse*2);text("?",x,y+6,18,"#fff2a8","center");text(entry.label,x,y-20,13,"#fff","center");});
 (definition.landmarks||[]).forEach(landmark=>{if(!isWorldObjectVisible(landmark.x,landmark.y,landmark.width,landmark.height))return;const sx=worldToScreenX(landmark.x),sy=worldToScreenY(landmark.y);rect(sx,sy,landmark.width,landmark.height,"#d7bf7166");ctx.strokeStyle="#f5df9e";ctx.strokeRect(sx,sy,landmark.width,landmark.height);text(landmark.label,sx+landmark.width/2,sy+landmark.height/2,15,"#fff","center");});
 (definition.exits||[]).forEach(exitDefinition=>{if(!isWorldObjectVisible(exitDefinition.x,exitDefinition.y,exitDefinition.width,exitDefinition.height))return;const closed=exitDefinition.gate!==undefined&&gameState.worldChanges[exitDefinition.gate]!==true;drawWorldRect(exitDefinition,closed?"#6b4330":"#e1cf83");const arrows={north:"▲",south:"▼",east:"▶",west:"◀",doorway:"◆",caveEntrance:"洞",ropeRoute:"縄",mountainPass:"△"};text(arrows[exitDefinition.direction]??"◆",worldToScreenX(exitDefinition.x+exitDefinition.width/2),worldToScreenY(exitDefinition.y+exitDefinition.height/2)+7,22,"#18251e","center");text(exitDefinition.label,worldToScreenX(exitDefinition.x+exitDefinition.width/2),worldToScreenY(exitDefinition.y)-7,13,"#fff","center");});
 (currentRuntime().resources||[]).filter(resource=>!resource.collected&&isWorldObjectVisible(resource.x-15,resource.y-15,30,30)).forEach(resource=>{const x=worldToScreenX(resource.x),y=worldToScreenY(resource.y);ctx.fillStyle="#ead568";ctx.beginPath();ctx.arc(x,y,14,0,Math.PI*2);ctx.fill();text(ITEMS[resource.type]??"?",x,y-20,13,"#fff","center");});
 (definition.interactions||[]).filter(entry=>isWorldObjectVisible(entry.x-15,entry.y-15,30,30)).forEach(entry=>{const x=worldToScreenX(entry.x),y=worldToScreenY(entry.y),done=entry.type==="bookPage"&&hasBookPage(entry.pageId);rect(x-14,y-14,28,28,done?"#69b477":"#e6a955");text(entry.type==="bookPage"?"頁":entry.type==="radio"?"無":entry.type==="generator"?"灯":"◆",x,y+6,14,"#14241d","center");});
 (currentRuntime().enemies||[]).filter(enemy=>enemy.alive&&isWorldObjectVisible(enemy.x-20,enemy.y-20,40,40)).forEach(enemy=>{const x=worldToScreenX(enemy.x),y=worldToScreenY(enemy.y),image=IMAGE_REGISTRY[`monster.${enemy.type}`];if(canDrawImage(image))ctx.drawImage(image,x-18,y-18,36,36);else{ctx.fillStyle=enemy.flash>0?"#fff":enemy.type==="crab"?"#d65b3f":enemy.type==="snake"?"#438a45":"#584334";ctx.beginPath();ctx.arc(x,y,18,0,Math.PI*2);ctx.fill();text(enemy.type==="crab"?"蟹":enemy.type==="snake"?"蛇":"猪",x,y+6,14,"#fff","center");}});
 const player=gameState.player,px=worldToScreenX(player.x),py=worldToScreenY(player.y);ctx.fillStyle=player.damageFlash>0?"#fff":"#f1c36c";ctx.beginPath();ctx.arc(px,py,CONFIG.player.size/2,0,Math.PI*2);ctx.fill();text("漂",px,py+6,13,"#183026","center");const hit=player.attackTimer>0?attackPoint():null;if(hit!==null){ctx.strokeStyle="#fff6a5";ctx.lineWidth=4;ctx.beginPath();ctx.arc(worldToScreenX(hit.x),worldToScreenY(hit.y),12,0,Math.PI*2);ctx.stroke();}
}
function bar(label,value,max,x,y,color){text(label,x,y+15,14);rect(x+58,y,145,16,"#17231f");rect(x+58,y,145*Math.max(0,value/max),16,color);}
function drawHUD(){rect(0,0,960,82,"#14251f");bar("体力",gameState.player.health,100,18,9,"#d55b48");bar("空腹",gameState.player.hunger,100,18,32,"#d69a46");bar("渇き",gameState.player.thirst,100,18,55,"#4db2cc");text(currentDef().name,480,32,24,"#f5df9e","center");text(`道具: ${ITEMS[gameState.player.equipped]??"なし"}`,480,60,16,"#d8e6cc","center");text(`${Math.round(gameState.player.x)}, ${Math.round(gameState.player.y)}`,900,32,13,"#fff","center");if(gameState.ui.prompt)text(`E: ${gameState.ui.prompt}`,480,575,17,"#fff","center");gameState.ui.messages.forEach((entry,index)=>text(entry.text,28,535-index*25,16,"#fff"));}
function drawNight(){const phase=(gameState.time.elapsed%CONFIG.dayNight.dayLength)/CONFIG.dayNight.dayLength,dark=phase>CONFIG.dayNight.nightStart||phase<CONFIG.dayNight.nightEnd||gameState.currentAreaId==="cave"&&!gameState.worldChanges.caveLit;if(!dark)return;const player=gameState.player,x=worldToScreenX(player.x),y=worldToScreenY(player.y),radius=player.equipped==="torch"?CONFIG.dayNight.torchRadius:CONFIG.dayNight.baseRadius,gradient=ctx.createRadialGradient(x,y,radius*.3,x,y,radius);gradient.addColorStop(0,"#0000");gradient.addColorStop(1,"#07100de8");ctx.fillStyle=gradient;ctx.fillRect(0,CONFIG.canvas.hud,CONFIG.canvas.width,CONFIG.canvas.height-CONFIG.canvas.hud);if(gameState.worldChanges.lighthousePowered){ctx.save();ctx.translate(worldToScreenX(currentDef().width-160),worldToScreenY(100));ctx.rotate(gameState.time.elapsed*1.5);ctx.fillStyle="#fff7a744";ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-300,-45);ctx.lineTo(-300,45);ctx.fill();ctx.restore();}}
function drawOverlay(){const overlay=gameState.ui.overlay;if(overlay===null)return;rect(100,100,760,440,"#14251ff4");if(overlay==="guide"){const chapter=SURVIVAL_BOOK_DEFS[gameState.survivalBook.selectedChapterId],pageIds=Object.keys(chapter?.pages||{});text(`生存の書　${chapter?.name??""}`,480,145,28,"#f5df9e","center");(chapter?.opening||[]).forEach((line,index)=>text(line,145,185+index*25,15));pageIds.forEach((id,index)=>{const known=hasBookPage(id),page=chapter.pages[id];if(index===gameState.ui.selection)rect(130,240+index*55,700,42,"#5a774d");text(`${page.level}　${known?page.title:"未発見の頁"}`,155,268+index*55,17);});text("←→ 章　↑↓ 頁　Esc 閉じる",480,510,14,"#ddd","center");return;}const title=overlay==="craft"?"クラフト":"持ち物";text(title,480,145,28,"#f5df9e","center");overlayItems().forEach((id,index)=>{const y=185+index*30;if(y>500)return;if(index===gameState.ui.selection)rect(130,y-21,700,27,"#5a774d");text(overlay==="craft"?`${RECIPES[id].name}　${Object.entries(RECIPES[id].ingredients||{}).map(([key,count])=>`${ITEMS[key]}${count}`).join(" / ")}`:`${ITEMS[id]??id} ×${itemCount(id)}`,150,y,16);});}
function drawStart(){rect(0,0,960,600,"#17362e");text("灯台島からの脱出",480,190,48,"#f5df9e","center");text("海岸、森、湿地、洞窟、高山を自由に探索せよ",480,250,20,"#d3e2c4","center");text("クリック または Enter / E で開始",480,360,20,"#fff","center");}
function drawGameover(){rect(0,0,960,600,gameState.gameResult?.type==="victory"?"#285c61":"#351f22");text(gameState.gameResult?.type==="victory"?"脱出成功":"サバイバル失敗",480,205,48,"#fff","center");text(gameState.gameResult?.message??"冒険は終わった",480,280,20,"#fff","center");text("クリック または Enter / E でもう一度",480,430,18,"#ddd","center");}
function render(){ctx.clearRect(0,0,CONFIG.canvas.width,CONFIG.canvas.height);if(gameState.phase==="start"){drawStart();return;}if(gameState.phase==="gameover"){drawGameover();return;}drawWorld();drawNight();drawHUD();drawOverlay();if(gameState.time.sosTimer>0){rect(0,0,960,600,"#0a1b1b88");text("・・・ SOS 送信中 ・・・",480,285,36,"#fff3a4","center");}}
function frame(now){const previous=gameState.time.lastFrame;gameState.time.lastFrame=now;update(previous===null?0:(now-previous)/1000);render();requestAnimationFrame(frame);}
requestAnimationFrame(frame);
