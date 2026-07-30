"use strict";
const CONFIG=Object.freeze({
 canvas:{width:960,height:600,hud:72},
 player:{size:24,speed:175,maxHealth:100,maxHunger:100,maxThirst:100,startX:150,startY:390,invulnerability:1,herbHeal:18,foodGain:34,waterGain:45},
 survival:{hungerDrain:.55,thirstDrain:.8,starveDamage:3,poisonDamage:3,poisonDuration:10,bedHeal:25,masteryBedHeal:40,dehydrationWarning:24,foodGain:34,cookedFoodGain:52,preservedFoodGain:45,rawFoodDamage:7,boiledWaterGain:55},
 combat:{attackDuration:.18,flash:.16,tools:{stoneKnife:{damage:18,range:35,cooldown:.42},axe:{damage:26,range:43,cooldown:.65},spear:{damage:22,range:65,cooldown:.55},pickaxe:{damage:38,range:40,cooldown:.9},torch:{damage:10,range:40,cooldown:.5}}},
 dayNight:{dayLength:150,nightStart:.7,nightEnd:.18,baseRadius:125,torchRadius:225,morning:.23},
 interaction:{range:52,messageTime:4,renewableTransitions:4,exitMargin:18},
 enemy:{contactDamage:10,detection:170,crabSpeed:48,snakeSpeed:62,boarSpeed:150,thinkTime:1.3},
 colors:{sand:"#d8c47c",forest:"#587b45",water:"#397b88",rock:"#6c7067",cave:"#292a27",wetland:"#486d58",ruins:"#797a58",path:"#7d7656",facility:"#6c777b",lighthouse:"#477e86",ink:"#102019",cream:"#f4e8bc",danger:"#d4553f",good:"#65c77a"}
});
