"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const noop=()=>{};
const gradient={addColorStop:noop};
const context=new Proxy({createRadialGradient:()=>gradient,measureText:()=>({width:0})},{get:(target,key)=>target[key]??noop,set:(target,key,value)=>{target[key]=value;return true;}});
const canvas={getContext:()=>context,addEventListener:noop};
const sandbox={console,Math,Object,Array,JSON,Image:function(){this.complete=false;this.naturalWidth=0;},document:{getElementById:()=>canvas},addEventListener:noop,requestAnimationFrame:noop};
vm.createContext(sandbox);
for(const file of ["src/config.js","src/data.js","src/assets.js","src/game.js"]){vm.runInContext(fs.readFileSync(file,"utf8"),sandbox,{filename:file});}
const evaluate=source=>vm.runInContext(source,sandbox);
const areas=JSON.parse(evaluate("JSON.stringify(AREA_DEFS)"));
const pair=(a,b)=>[a,b].sort().join("|");
const expected=new Set([["seaA","forestA"],["forestA","forestB"],["forestA","mountainPath"],["forestB","denseForest"],["forestB","ruins"],["denseForest","river"],["denseForest","wetland"],["river","seaB"],["mountainPath","cave"],["mountainPath","highMountain"],["cave","highMountain"],["highMountain","lighthouse"]].map(([a,b])=>pair(a,b)));
const actual=new Set();
for(const [id,area] of Object.entries(areas)){
 assert.ok(area.width>960&&area.height>600,`${id} is enlarged`);
 for(const key of ["spawns","exits","terrain","collisions","resources","interactions","enemies","landmarks","terrainZones"])assert.ok(area[key]!==undefined,`${id}.${key}`);
 for(const exit of area.exits){
  assert.ok(["north","south","east","west","doorway","caveEntrance","ropeRoute","mountainPass"].includes(exit.direction));
  assert.ok(areas[exit.destination].spawns[exit.destinationSpawn]!==undefined,`${id}/${exit.id} named spawn`);
  actual.add([id,exit.destination].sort().join("|"));
 }
}
assert.deepEqual([...actual].sort(),[...expected].sort(),"exact island topology");
for(const connection of expected){const [a,b]=connection.split("|");assert.ok(areas[a].exits.some(exit=>exit.destination===b));assert.ok(areas[b].exits.some(exit=>exit.destination===a));}
assert.equal(evaluate("Object.values(gameState.survivalBook.chapters).flatMap(c=>Object.values(c.pages)).every(Boolean)"),false,"collectible book pages begin undiscovered");
evaluate("gameState.phase='playing'; gameState.player.x=99999; gameState.player.y=99999; resetCamera()");
assert.ok(evaluate("gameState.camera.x<=currentDef().width-CONFIG.canvas.width"));
assert.ok(evaluate("gameState.camera.y<=currentDef().height-(CONFIG.canvas.height-CONFIG.canvas.hud)"));
const before=evaluate("JSON.stringify(gameState)");evaluate("render()");assert.equal(evaluate("JSON.stringify(gameState)"),before,"render is state-pure");
evaluate("gameState=freshState(); gameState.phase='playing'; Object.keys(gameState.worldChanges).forEach(k=>gameState.worldChanges[k]=true)");
for(const destination of ["forestA","mountainPath","highMountain","lighthouse"]){
 evaluate(`changeArea(currentDef().exits.find(exit=>exit.destination==='${destination}'))`);
 assert.equal(evaluate("gameState.currentAreaId"),destination,`start-to-escape route reaches ${destination}`);
}
evaluate("gameState.player.x=940; gameState.player.y=500; handleInteraction(); gameState.time.sosTimer=3.49; update(.05)");
assert.equal(evaluate("gameState.gameResult?.type"),"victory","powered and repaired lighthouse completes SOS escape");
console.log(`validated ${Object.keys(areas).length} areas, ${actual.size} bidirectional connections, camera bounds, book state, and pure rendering`);

const slice=["forestB","river","seaB"].map(id=>areas[id]);
for(const area of slice){
 assert.ok(area.events.length>=3,`${area.id} has authored events`);
 assert.ok(area.futureTargets.length>=2,`${area.id} has visible future goals`);
 assert.ok(Object.keys(area.locationStates).length>=2,`${area.id} has data-driven revisit states`);
}
assert.equal(areas.forestB.resources.find(resource=>resource.type==="vine").site,"巨木のつる棚","vine has a memorable source");
assert.ok(areas.forestB.enemies.find(enemy=>enemy.type==="boar").role.includes("突進"),"boar owns the clearing and obstacle tactic");
assert.ok(areas.river.interactions.some(entry=>entry.type==="toolResource"&&entry.tool==="spear"),"fish uses a spear interaction");
assert.ok(areas.river.terrainZones.some(zone=>zone.id==="rapid"&&zone.type==="hazard"),"river offers a dangerous crossing");
const wreck=areas.seaB.interactions;
assert.equal(wreck.filter(entry=>entry.type==="investigation").length,3,"wreck has multiple investigation points");
assert.deepEqual(wreck.find(entry=>entry.type==="wreckCase").requiresFlags,["bow","cargo","tide"],"case requires full investigation");
evaluate("gameState=freshState();gameState.phase='playing';gameState.currentAreaId='seaB';gameState.player.x=1190;gameState.player.y=560");
evaluate("gameState.discoveries={bow:true,cargo:true,tide:true};handleInteraction()");
assert.equal(evaluate("gameState.worldChanges.wreckCaseRecovered"),true,"waterproof case permanently recovered");
assert.equal(evaluate("gameState.worldChanges.lighthouseObjectiveKnown"),true,"wreck reveals lighthouse objective");
assert.equal(evaluate("gameState.inventory.scrapMetal"),2,"case grants radio metal");
