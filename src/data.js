"use strict";
const ITEMS={stone:"石",branch:"枝",wood:"木材",vine:"つる",leaf:"葉",cloth:"布",scrapMetal:"金属くず",herb:"薬草",fish:"魚",meat:"肉",boiledWater:"煮沸した水",cookedFish:"焼き魚",cookedMeat:"焼いた肉",preservedFood:"干し肉",stoneKnife:"石のナイフ",axe:"斧",rope:"ロープ",spear:"槍",torch:"松明",campfire:"焚き火",pickaxe:"つるはし",bed:"寝床",workbench:"作業台"};
const SURVIVAL_BOOK_DEFS={
 water:{name:"水の章",symbol:"水",opening:["水なくして、人は三日と生きられない。","澄んで見える水ほど、安全とは限らない。"],pages:{
  identifyWater:{level:"基本",title:"水を見極める",content:["流れる水も無害とは限らない。濁り、臭い、上流の跡を確かめる。","淀んだ水は避け、海水は飲まない。透明さだけで安全を決めない。"]},
  purifyWater:{level:"実践",title:"水を清める",content:["水は十分に沸かす。布と砂利の濾過は濁りを減らすだけで、煮沸の代わりにはならない。","清潔な器で受けた雨水も、保管中の汚れに注意する。"]},
  dehydration:{level:"習熟",title:"渇きの兆し",content:["口の渇き、頭痛、ふらつきは危険の兆し。日陰で休み、少しずつ水を取る。","暑い時間の無用な移動を避け、水を失わない。"]}
 }},
 fire:{name:"火の章",symbol:"火",opening:["火は命を守り、食を守る。","扱いを誤れば、同じ火が命を奪う。"],pages:{
  makeFire:{level:"基本",title:"火を起こす",content:["乾いた葉を芯にし、細い枝から太い薪へ火を移す。風を遮り、消火用の水を置く。","火傷を避け、燃える火を放置しない。"]},
  cookWithFire:{level:"実践",title:"火を通す",content:["水は沸かし、魚と肉は中心まで火を通す。生焼けの肉汁を器や手に残さない。"]},
  preserveFire:{level:"習熟",title:"火を残す",content:["熾火を灰で守り、薪を乾いた場所に備える。眠る前には周囲への燃え移りを確かめる。","洞窟の古い火皿は、一度灯せば安全な恒久灯になる。"]}
 }},
 void:{name:"空の章",symbol:"空",opening:["空腹は判断を鈍らせ、命を奪う。","腹の空は、心の隙にもなる。"],pages:{
  edibleFood:{level:"基本",title:"食べられるもの",content:["確実に判別できる植物だけを採る。魚、貝、昆虫も食料だが、よく洗い十分に加熱する。","飢えは判断を鈍らせる。安全な食料を少しずつ確保する。"]},
  avoidPoison:{level:"実践",title:"毒を避ける",content:["知らない草は口にしない。異臭、変色、ぬめりのある食料は腐敗を疑う。","生肉と傷んだ貝は、空腹でも避ける。加熱で消えない毒もある。"]},
  preservedFood:{level:"習熟",title:"食を残す",content:["薄く切った加熱済みの肉を火のそばで乾かせば、携帯できる保存食になる。","湿気と虫を避け、異常があれば捨てる。"]}
 }},
 earth:{name:"地の章",symbol:"地",opening:["地を知る者は、道に迷わない。","道とは初めからあるものではない。"],pages:{
  readTerrain:{level:"基本",title:"地を見る",content:["高所から崖、川、洞窟の位置を読み、足元と危険地帯を先に確かめる。","水の流れと地面の傾きは、進む方向の手掛かりになる。"]},
  createPaths:{level:"実践",title:"道を作る",content:["丈夫な支点にロープを結び、荷重を試してから崖を通る。危険な近道は安全な道へ作り替える。"]},
  returnRoute:{level:"習熟",title:"戻る道",content:["地図に目印を記し、振り返って帰路の景色も覚える。","設置したロープ、倒木、灯りは消えない近道として記録する。"]}
 }},
 wind:{name:"風の章",symbol:"風",opening:["風邪をはじめ、病は目に見えない。","傷より静かに、命を削っていく。"],pages:{
  treatWounds:{level:"基本",title:"傷を清める",content:["傷は清潔な水で洗い、汚れを除いて覆う。赤み、腫れ、膿は感染の兆し。","虫刺されは掻かず、毒ヘビからは距離を取る。"]},
  identifyIllness:{level:"実践",title:"病を見抜く",content:["吐き気と腹痛は食中毒を、熱と悪寒は感染を疑う。原因になった水や食料を避ける。","無理に動かず、水分を取り休む。"]},
  firstAid:{level:"習熟",title:"命をつなぐ",content:["危険から離し、呼吸と意識を確かめ、出血を圧迫する。重い傷や骨折は動かしすぎない。","応急手当は時間をつなぐもの。安全な寝床で休息を取る。"]}
 }}
};
const BOOK_PAGE_LOCATIONS={beach:["identifyWater"],forestEntrance:["makeFire"],deepForest:["readTerrain"],river:["purifyWater"],cliff:["createPaths"],caveEntrance:["cookWithFire"],caveInterior:["preserveFire"],wetland:["treatWounds"],ruins:["edibleFood","returnRoute"],mountainPath:["identifyIllness"],summitFacility:["avoidPoison","firstAid"],lighthouse:["dehydration","preservedFood"]};
const RECIPES={
 stoneKnife:{name:"石のナイフ",desc:"採取と護身の基本。",ingredients:{stone:2,branch:1},output:"stoneKnife"},
 axe:{name:"石斧",desc:"印のある木を倒せる。",ingredients:{stone:2,wood:2,vine:1},output:"axe"},
 rope:{name:"ロープ",desc:"崖に固定できる丈夫な縄。",ingredients:{vine:3,cloth:1},bookPage:"createPaths",output:"rope"},
 spear:{name:"槍",desc:"遠間から突ける。",ingredients:{branch:2,stone:1,vine:1},output:"spear"},
 torch:{name:"松明",desc:"暗い場所へ火を運ぶ。",ingredients:{branch:1,leaf:2,cloth:1},bookPage:"makeFire",output:"torch"},
 campfire:{name:"焚き火",desc:"安全に加熱するための火。",ingredients:{stone:2,branch:2,wood:1},bookPage:"makeFire",output:"campfire"},
 boiledWater:{name:"煮沸した水",desc:"安全に処理した飲み水。",ingredients:{wood:1},bookPage:"purifyWater",output:"boiledWater"},
 cookedFish:{name:"焼き魚",desc:"中心まで火を通した魚。",ingredients:{fish:1,wood:1},bookPage:"cookWithFire",output:"cookedFish"},
 cookedMeat:{name:"焼いた肉",desc:"中心まで火を通した肉。",ingredients:{meat:1,wood:1},bookPage:"cookWithFire",output:"cookedMeat"},
 preservedFood:{name:"干し肉",desc:"火のそばで乾かした保存食。",ingredients:{cookedMeat:1,wood:1},bookPage:"preservedFood",output:"preservedFood"},
 pickaxe:{name:"つるはし",desc:"山道の岩を砕く。",ingredients:{wood:2,scrapMetal:2,vine:1},workbench:true,output:"pickaxe"},
 bed:{name:"寝床",desc:"浜辺で朝まで休める。",ingredients:{leaf:3,cloth:1},output:"bed"},
 workbench:{name:"作業台",desc:"高度な修理に必要。",ingredients:{wood:3,stone:2},output:"workbench"},
 lighthouseRepair:{name:"灯台発電機の修理",desc:"灯台の光を復旧する。",ingredients:{scrapMetal:3,cloth:1},workbench:true,effect:"lighthousePowered"},
 radioRepair:{name:"無線機の修理",desc:"SOSを送信可能にする。",ingredients:{scrapMetal:3,cloth:2},workbench:true,effect:"radioRepaired"}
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
Object.entries(BOOK_PAGE_LOCATIONS).forEach(([areaId,pageIds])=>{
 const area=AREA_CONTENT[areaId];
 if(area===undefined)return;
 area.interactions=(area.interactions||[]).filter(entry=>entry.type!=="guide");
 pageIds.forEach((pageId,index)=>area.interactions.push({id:`book-${pageId}`,type:"bookPage",pageId,x:145+index*105,y:180,label:"『生存の書』の破れた頁"}));
});
const AREA_DEFS={};
AREA_ORDER.forEach((id,i)=>{AREA_DEFS[id]={id,name:AREA_NAMES[id],background:bg[id],bounds:{x:20,y:90,w:920,h:490},collisions:[{x:20,y:90,w:920,h:12},{x:20,y:568,w:920,h:12}],exits:[...(i>0?[{x:20,y:260,w:28,h:120,to:AREA_ORDER[i-1],spawn:{x:895,y:320}}]:[]),...(i<AREA_ORDER.length-1?[{x:912,y:260,w:28,h:120,to:AREA_ORDER[i+1],spawn:{x:65,y:320},gate:i===1?"forestTreeBridge":i===4?"cliffRopeInstalled":i===6?"caveLit":i===9?"mountainRocksCleared":undefined}]:[])],nodes:AREA_CONTENT[id].nodes||[],enemies:AREA_CONTENT[id].enemies||[],obstacles:[],interactions:AREA_CONTENT[id].interactions||[]};});
const ENEMY_DEFS={crab:{name:"カニ",health:30,drop:{meat:1}},snake:{name:"毒ヘビ",health:38,drop:{herb:1}},boar:{name:"イノシシ",health:75,drop:{meat:2,cloth:1}}};
