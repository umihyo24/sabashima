"use strict";
const CONFIG=Object.freeze({
 canvas:{width:960,height:600,hud:82},map:{tileSize:48,cullMargin:72,edgePadding:22},
 camera:{follow:7,lookAhead:90,snapThreshold:.25},
 player:{size:24,speed:230,maxHealth:100,maxHunger:100,maxThirst:100,invulnerability:1,herbHeal:18,knockback:105},
 survival:{hungerDrain:.16,thirstDrain:.24,starveDamage:3,poisonDamage:3,poisonDuration:10,bedHeal:25,masteryBedHeal:40,dehydrationWarning:24,foodGain:34,cookedFoodGain:52,preservedFoodGain:45,rawFoodDamage:7,boiledWaterGain:55},
 combat:{attackDuration:.18,flash:.16,tools:{stoneKnife:{damage:18,range:35,cooldown:.42},axe:{damage:26,range:43,cooldown:.65},spear:{damage:22,range:65,cooldown:.55},pickaxe:{damage:38,range:40,cooldown:.9},torch:{damage:10,range:40,cooldown:.5}}},
 dayNight:{dayLength:180,nightStart:.7,nightEnd:.18,baseRadius:125,torchRadius:225,morning:.23},
 interaction:{range:58,messageTime:4,renewableTransitions:4,exitCooldown:.65,eventRange:145,futurePulse:12},
 environment:{hazardDamage:4,hazardInterval:1,slowFactor:.55},
 enemy:{contactDamage:10,detection:190,crabSpeed:70,snakeSpeed:62,thinkTime:1.3,contactRange:25,
  crabFleeRange:145,snakeNoticeRange:130,snakeBiteRange:24,
  boar:{sightRange:300,proximityRange:145,noiseRange:430,loseRange:470,territoryRadius:270,grazeSpeed:38,chargeSpeed:430,alertTime:1.1,warnTime:1.25,chargeTime:1.15,recoverTime:1.8,flinchTime:.12,attackAggression:2,calmRate:.18,severeDamage:58,knockdownTime:1.15,injuryTime:14,injurySlowFactor:.5,hitRange:34,blockedWidth:72,homeRedirectY:360}},
 noise:{stoneRange:430,duration:2.5,throwDistance:220,loudAttackRange:260},
 colors:{sand:"#d8c47c",forest:"#587b45",denseForest:"#355c36",water:"#397b88",rock:"#6c7067",cave:"#292a27",wetland:"#486d58",ruins:"#797a58",path:"#7d7656",lighthouse:"#477e86",ink:"#102019",cream:"#f4e8bc",danger:"#d4553f",good:"#65c77a"}
});
