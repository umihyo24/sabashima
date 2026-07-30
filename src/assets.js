"use strict";
const IMAGE_PATHS={"cards.tool":"assets/cards/cards_tool_global_knife.png","cards.resource":"assets/cards/cards_resource_forest_vine.png","cards.guide":"assets/cards/cards_guide_global_rope.png","monster.crab":"assets/monsters/monster_nature_beach_idle.png","monster.snake":"assets/monsters/monster_poison_swamp_idle.png","monster.boar":"assets/monsters/monster_nature_forest_idle.png"};
function createImage(key){const path=IMAGE_PATHS[key];if(path===undefined)return null;const image=new Image();image.src=path;return image;}
const IMAGE_REGISTRY={};Object.keys(IMAGE_PATHS).forEach(key=>{IMAGE_REGISTRY[key]=createImage(key);});
function canDrawImage(image){return image!==null&&image!==undefined&&image.complete===true&&image.naturalWidth>0&&image.naturalHeight>0;}
