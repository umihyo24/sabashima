"use strict";
const ITEMS={stone:"石",branch:"枝",wood:"木材",vine:"つる",leaf:"葉",cloth:"布",scrapMetal:"金属くず",herb:"薬草",fish:"魚",meat:"肉",stoneKnife:"石のナイフ",axe:"斧",rope:"ロープ",spear:"槍",torch:"松明",pickaxe:"つるはし",bed:"寝床",workbench:"作業台"};
const GUIDE={water:"水の確保",food:"食べ物",fire:"火の扱い",rope:"結び方",herbs:"薬草",torch:"松明",cave:"洞窟探検",radio:"無線修理",escape:"救難信号"};
const RECIPES={
 stoneKnife:{name:"石のナイフ",desc:"採取と護身の基本。",ingredients:{stone:2,branch:1},output:"stoneKnife"},
 axe:{name:"石斧",desc:"印のある木を倒せる。",ingredients:{stone:2,wood:2,vine:1},output:"axe"},
 rope:{name:"ロープ",desc:"崖に固定できる丈夫な縄。",ingredients:{vine:3,cloth:1},guide:"rope",output:"rope"},
 spear:{name:"槍",desc:"遠間から突ける。",ingredients:{branch:2,stone:1,vine:1},output:"spear"},
 torch:{name:"松明",desc:"暗い洞窟を恒久的に照らす。",ingredients:{branch:1,leaf:2,cloth:1},guide:"torch",output:"torch"},
 pickaxe:{name:"つるはし",desc:"山道の岩を砕く。",ingredients:{wood:2,scrapMetal:2,vine:1},guide:"cave",workbench:true,output:"pickaxe"},
 bed:{name:"寝床",desc:"浜辺で朝まで休める。",ingredients:{leaf:3,cloth:1},output:"bed"},
 workbench:{name:"作業台",desc:"高度な修理に必要。",ingredients:{wood:3,stone:2},output:"workbench"},
 lighthouseRepair:{name:"灯台発電機の修理",desc:"灯台の光を復旧する。",ingredients:{scrapMetal:3,cloth:1},guide:"radio",workbench:true,effect:"lighthousePowered"},
 radioRepair:{name:"無線機の修理",desc:"SOSを送信可能にする。",ingredients:{scrapMetal:3,cloth:2},guide:"radio",workbench:true,effect:"radioRepaired"}
};
const AREA_ORDER=["beach","forestEntrance","deepForest","river","cliff","caveEntrance","caveInterior","wetland","ruins","mountainPath","summitFacility","lighthouse"];
const AREA_NAMES={beach:"浜辺",forestEntrance:"森の入口",deepForest:"深い森",river:"川・滝つぼ",cliff:"崖",caveEntrance:"洞窟の入口",caveInterior:"洞窟内部",wetland:"湿地帯",ruins:"遺跡",mountainPath:"山道",summitFacility:"山頂施設",lighthouse:"灯台"};
const bg={beach:"sand",forestEntrance:"forest",deepForest:"forest",river:"water",cliff:"rock",caveEntrance:"rock",caveInterior:"cave",wetland:"wetland",ruins:"ruins",mountainPath:"path",summitFacility:"facility",lighthouse:"lighthouse"};
const node=(id,type,x,y,amount=1,renewable=false)=>({id,type,x,y,amount,renewable});
const AREA_CONTENT={
 beach:{nodes:[node("b1","stone",230,370,2),node("b2","branch",330,430,2),node("b3","leaf",430,380,3),node("b4","fish",710,440,1,true)],enemies:[{type:"crab",x:650,y:410}],interactions:[{id:"camp",type:"camp",x:105,y:390,label:"安全な浜辺キャンプ"},{id:"water",type:"water",x:820,y:455,label:"真水を飲む"},{id:"bed",type:"bed",x:160,y:330,label:"朝まで休む"}]},
 forestEntrance:{nodes:[node("f1","wood",250,260,2),node("f2","vine",430,360,2),node("f3","stone",690,310,2)],interactions:[{id:"tree",type:"tree",x:820,y:300,label:"印のある木"}]},
 deepForest:{nodes:[node("d1","vine",220,250,2),node("d2","wood",480,390,2),node("d3","cloth",720,250,1)],enemies:[{type:"boar",x:610,y:370}],interactions:[{id:"ropePage",type:"guide",guide:"rope",x:140,y:180,label:"濡れた手引きの頁"}]},
 river:{nodes:[node("r1","fish",250,400,1,true),node("r2","leaf",480,240,2),node("r3","vine",700,390,2)],interactions:[{id:"torchPage",type:"guide",guide:"torch",x:780,y:190,label:"焦げた手引きの頁"},{id:"water",type:"water",x:480,y:450,label:"川の水を飲む"}]},
 cliff:{nodes:[node("cl1","stone",320,330,3),node("cl2","cloth",600,230,1)],interactions:[{id:"ropeAnchor",type:"rope",x:820,y:290,label:"古いロープ杭"}]},
 caveEntrance:{nodes:[node("ce1","branch",240,380,2),node("ce2","herb",610,310,1,true)],enemies:[{type:"snake",x:680,y:390}],interactions:[{id:"herbPage",type:"guide",guide:"herbs",x:380,y:210,label:"薬草の手引き"}]},
 caveInterior:{nodes:[node("ci1","scrapMetal",270,270,3),node("ci2","stone",570,380,2),node("ci3","scrapMetal",740,250,2)],enemies:[{type:"snake",x:520,y:300}],interactions:[{id:"light",type:"caveLight",x:150,y:300,label:"古い火皿"},{id:"cavePage",type:"guide",guide:"cave",x:780,y:410,label:"坑道工具の頁"}]},
 wetland:{nodes:[node("w1","herb",250,220,2,true),node("w2","vine",480,390,2),node("w3","cloth",720,280,2)],enemies:[{type:"snake",x:570,y:260}],interactions:[]},
 ruins:{nodes:[node("u1","scrapMetal",260,320,2),node("u2","wood",480,220,2),node("u3","cloth",700,390,2)],enemies:[{type:"boar",x:610,y:280}],interactions:[{id:"radioPage",type:"guide",guide:"radio",x:150,y:180,label:"技師の日誌"}]},
 mountainPath:{nodes:[node("m1","stone",260,240,2),node("m2","scrapMetal",590,370,2)],interactions:[{id:"rocks",type:"rocks",x:820,y:300,label:"崩れた大岩"}]},
 summitFacility:{nodes:[node("s1","scrapMetal",260,360,3),node("s2","cloth",520,260,2),node("s3","wood",720,390,2)],interactions:[{id:"escapePage",type:"guide",guide:"escape",x:780,y:180,label:"救難信号の手順書"}]},
 lighthouse:{nodes:[node("l1","scrapMetal",190,410,2)],interactions:[{id:"generator",type:"generator",x:350,y:280,label:"灯台発電機"},{id:"radio",type:"radio",x:650,y:280,label:"救難無線機"}]}
};
const AREA_DEFS={};
AREA_ORDER.forEach((id,i)=>{AREA_DEFS[id]={id,name:AREA_NAMES[id],background:bg[id],bounds:{x:20,y:90,w:920,h:490},collisions:[{x:20,y:90,w:920,h:12},{x:20,y:568,w:920,h:12}],exits:[...(i>0?[{x:20,y:260,w:28,h:120,to:AREA_ORDER[i-1],spawn:{x:895,y:320}}]:[]),...(i<AREA_ORDER.length-1?[{x:912,y:260,w:28,h:120,to:AREA_ORDER[i+1],spawn:{x:65,y:320},gate:i===1?"forestTreeBridge":i===4?"cliffRopeInstalled":i===6?"caveLit":i===9?"mountainRocksCleared":undefined}]:[])],nodes:AREA_CONTENT[id].nodes||[],enemies:AREA_CONTENT[id].enemies||[],obstacles:[],interactions:AREA_CONTENT[id].interactions||[]};});
const ENEMY_DEFS={crab:{name:"カニ",health:30,drop:{meat:1}},snake:{name:"毒ヘビ",health:38,drop:{herb:1}},boar:{name:"イノシシ",health:75,drop:{meat:2,cloth:1}}};
