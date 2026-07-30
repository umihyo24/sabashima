# 12 エリア・マップ再設計仕様

この文書は実装前の設計基準である。12 エリアの一本道の進行順、既存アイテム、手引き、恒久変化は維持し、各エリアを独立した「小さなゾーン」として作り直す。座標はすべてエリア内ワールド座標で表す。ここに新しい実装コードは含めない。

## 1. 現状診断

現行マップが小さく感じられる主因は次のとおり。

1. エリア境界が実質 960×600 の Canvas と同じで、画面外を想像させる余地がない。
2. 左右の出口が常に見え、入口から目的地までの方向と距離を即座に把握できる。
3. 採取物、敵、設備が同じ一画面に並び、探索ではなく「表示物を順に回収する」行動になる。
4. 大きな矩形だけの衝突では、道、部屋、岸、植生の切れ目などの読み取れる地形を作れない。
5. 入口と出口を結ぶ主経路に対して、分岐、再合流、見えているが届かない場所がない。
6. 恒久変化が次エリアへの鍵としては働くが、同じエリアを戻る際の移動体験を変えない。
7. カメラ移動がないため、ランドマークを発見する瞬間や、未知の空間が段階的に現れる感覚がない。

したがって面積だけを増やすのではなく、**入口、分岐、ランドマーク、障害、再合流、目的地**を短い間隔で連鎖させる。空白の移動区間は置かず、各画面幅ごとに進路判断、資源、危険、物語情報のいずれかを配置する。

## 2. 共通ワールド座標・カメラ設計

### 2.1 データと責務

- `gameState.player.x/y` は現在エリア内のワールド座標とする。
- mutable な `camera`（`x`, `y`, `targetX`, `targetY`）は `gameState` 内だけに置く。現在エリア、エンティティ状態、恒久変化、開門状態も引き続き `gameState` 内に置く。
- メイン phase は `start | playing | gameover` のままとし、マップ移行用 phase は追加しない。
- 各 area 定義は `width`, `height`, 名前付き `spawns`, `terrain/collision`, `exits`, `resourceNodes`, `enemies`, `interactions`, `landmarks`, `environmentalZones` を必須キーとする。定義は不変データであり、採取済み、敵 HP、開門などの実行時状態を混ぜない。
- 入口は `fromBeach`, `fromRiver` のような名前付き spawn を参照する。出口は移動先と移動先 spawn 名を保持する。座標の直書きを遷移処理に重複させない。
- `update()` は移動候補、衝突、相互作用、出口判定、カメラ target と補間を更新するだけとし、描画しない。`render()` は状態を変更せず、描画だけを行う。
- 衝突、出口、相互作用、エリア遷移、カメラ更新はそれぞれ単一の共通経路に統合し、エリア別の条件分岐を増やさない。恒久変化はデータ側の条件キーで地形・通路・表示を切り替える。
- すべての速度、寸法、距離、補間係数、タイル寸法、ハザード値、survival drain は `CONFIG` に置く。マップ固有座標は area データでよいが、ゲームプレイ調整値を埋め込まない。
- 任意データは null-safe に読み、存在判定は truthiness ではなく `!== undefined` を使う。欠落配列は空配列相当として扱う。

### 2.2 カメラ規則

- 可視プレイ領域は Canvas 全体ではなく HUD を除いた viewport とする。カメラの target はプレイヤー中心から viewport 中心を引いた位置。
- target は X が `0 ... area.width - viewport.width`、Y が `0 ... area.height - viewport.height` に clamp される。エリアが viewport より小さい場合は 0 に固定する。
- camera は delta time に基づく指数的な smooth follow とし、低 FPS でも追従量が暴れない。追従係数、先読み量、snap threshold はすべて `CONFIG.camera` に置く。
- エリア遷移時は移動先 spawn を確定してから target を再計算し、camera と target を同じ clamp 済み位置へ一度 snap する。旧エリアが一瞬映ることを防ぐ。
- 通常時は移動方向へ最大 80–120 px 程度の控えめな look-ahead を許可するが、相互作用距離や当たり判定には使わない。
- 描画位置は常に `world - camera`。HUD、オーバーレイ、メッセージは screen 座標のまま。夜の視界中心も player の screen 座標へ変換する。
- viewport 外に十分な余白を加えた矩形で描画 culling する。判定と敵更新は screen 座標に変換しない。

### 2.3 出口規則

- 出口は境界に触れただけで発火させず、入口空間の先にある明確な doorway/edge trigger として配置する。
- 出口を横切った瞬間の一度だけ遷移し、移動先 spawn は出口 trigger と重ならない。再入場 debounce と spawn clearance は `CONFIG` 化する。
- gate が閉じている場合は遷移せず、進行方向への移動だけを止め、対応ランドマークと必要条件を示す。

## 3. 推奨サイズ一覧

| # | area | 規模 | world size | 目標・初見主経路時間 | 戻り短縮後 |
|---:|---|---|---:|---:|---:|
| 1 | beach | small | 1280×900 | 45–60 秒 | 30–40 秒 |
| 2 | forestEntrance | medium | 1920×1200 | 70–90 秒 | 45–55 秒 |
| 3 | deepForest | large | 2400×1440 | 120–150 秒 | 55–75 秒 |
| 4 | river | medium | 1920×1200 | 75–95 秒 | 50–65 秒 |
| 5 | cliff | medium | 1920×1200 | 90–110 秒 | 45–60 秒 |
| 6 | caveEntrance | small | 1280×900 | 35–50 秒 | 30–40 秒 |
| 7 | caveInterior | large | 2400×1440 | 120–150 秒 | 60–80 秒 |
| 8 | wetland | large | 2400×1440 | 110–140 秒 | 80–95 秒 |
| 9 | ruins | large | 2400×1440 | 110–140 秒 | 60–80 秒 |
| 10 | mountainPath | medium | 1920×1200 | 90–115 秒 | 45–60 秒 |
| 11 | summitFacility | small | 1280×900 | 40–60 秒 | 35–45 秒 |
| 12 | lighthouse | medium | 1920×1200 | 90–120 秒 | 55–70 秒 |

時間は戦闘、採取、メニュー操作を除く歩行の設計目標。全床面積を歩かせず、主経路は各 area の長辺のおよそ 1.3–1.8 倍になるよう折り返す。

## 4. 12 エリア詳細

図の上を北とする。`E` は入口、`D` は次エリアへの明確な目的地、`*` は発見、`X` は閉鎖中の恒久ショートカット。線は通行可能な経路であり、地形の正確な縮尺ではない。

### 4.1 Beach — 安全な出発拠点（1280×900）

```text
        北西の潮だまり *水の目印
              │
西の漂着船 ─ CAMP(E) ─ 焚火 ─ 砂丘の切れ目(D: Forest Entrance)
   *物資       │                  ╲
          南東の釣り浜 ─ カニ帯 ──┘
                    遠景: 灯台
```

- **主経路:** Camp → 焚火 → 砂丘の切れ目。開始時に森の目的地が読める安全な弧。
- **側道:** Camp から西の漂着船へ行き、南岸経由で焚火へ再合流する短い shoreline loop。
- **主要ランドマーク:** 壊れた漂着船。初期素材と「水は潮だまりではなく湧水」の方向情報を持つ。
- **小ランドマーク:** 石積みの焚火。camp の安全範囲と帰還方向を示す。
- **障害/危険:** 南東のカニ帯と満潮の浅瀬。浅瀬は減速地形で、必須経路ではない。
- **報酬/発見:** 漂着船の布・枝、北西の飲用水、南東の再生魚。必須進路から外す。
- **ショートカット:** 新規 unlock は不要。Camp–出口の中央径が常時安全な帰路として機能する。
- **ランドマーク機能:** 南東海上の遠景に灯台シルエットを描き、最終目的を開始直後から提示する。

### 4.2 Forest Entrance — 海岸から森への圧縮（1920×1200）

```text
E:砂丘口 ─ 疎林の採取場 ─ 分岐石
                         ├─ 古い荷車 ─ 森門(D)
                         └─ 薬草の沢 * ─┘
                         （密生藪が外周）
```

- **主経路:** 砂丘口 → 疎林採取場 → 分岐石 → 古い荷車 → 壊れた森門。
- **側道:** 小川沿いの短い薬草 loop。視認できる花で入口を示し、森門手前へ戻る。
- **主要ランドマーク:** 壊れた石の森門。deepForest への doorway 兼、地形が密になる境界。
- **小ランドマーク:** 苔むした古い荷車。枝・木材が得られ、主経路の曲がり角になる。
- **障害/危険:** 密生した藪の壁。通れる場所を明示し、無意味な袋小路を作らない。
- **報酬/発見:** 側道の薬草とつる。基本 gathering を確定配置し乱数に依存させない。
- **ショートカット:** unlock は不要。薬草路は主経路へ再合流し、帰路にも選べる。

### 4.3 Deep Forest — プロトタイプ対象（2400×1440）

```text
                              北の知識祠 *rope page
                                   │
E:石門 ─ 巨木根の回廊 ─ 三叉路 ─ シダ回廊 ─ 猪の広場 ─ D:川音の門
                         │                        │
                         └─ 湿った谷 ─ 印の巨木X ┘
                              （斧で倒すと橋）
```

- **主経路:** 石門 → 巨木根 → 三叉路 → シダ回廊 → boar clearing → 川音の門。植生壁で道幅を変え、入口、狭路、戦闘広場、出口を順に見せる。
- **側道:** 三叉路から北の知識祠へ上り、資源のある細道を経て猪の広場の西側へ再合流する。
- **主要ランドマーク:** ねじれた印の巨木。谷を挟んだ対岸からも見え、倒す方向と接続先が事前に分かる。
- **小ランドマーク:** 石灯籠の知識祠。rope guide page と安全な短い休止ポケットを置く。
- **障害/危険:** 猪の広場は広い戦闘空間。南の湿った谷は水際の狭路で、危険だが木材・つるが多い。
- **報酬/発見:** 必須路外の rope guide page。側道の終点ではなく再合流途中に置く。
- **恒久ショートカット:** `forestTreeBridge === true` なら印の巨木が谷を横切る bridge terrain に変わり、入口側三叉路と出口側を直接結ぶ。再入場しても維持し、初見主経路の約半分で横断可能。
- **目的:** 川音と木々の切れ目で River を示す。出口 gate を橋 unlock そのものにせず、最初の探索で木を倒してから自然に出口側へ渡る構成にする。

### 4.4 River — 岸を選ぶ水域（1920×1200）

```text
E:西岸 ─ 上流の滝 ─ 安全な高橋 ─ 東岸(D:崖道)
   │          │                      │
   └─ 釣り場 ─ 流木浅瀬(危険) ─ 焦げた野営跡 *torch page ─┘
```

- **主経路:** 西岸を上流へ進み、滝前の橋を渡って東岸を下る。長いが水に入らない。
- **側道:** 釣り場から流木浅瀬を横断し、焦げた野営跡へ至る危険な近道。東岸へ再合流。
- **主要ランドマーク:** 大滝。橋の位置、飲用水、進行方向を同時に示す。
- **小ランドマーク:** 半分沈んだ赤いカヌー。魚 resource と浅瀬入口の目印。
- **障害/危険:** 深水は wall、浅水は減速 hazard。水際の蛇またはカニは浅瀬 route のみに寄せる。
- **報酬/発見:** 野営跡の torch guide page と追加の魚。主経路に置かない。
- **ショートカット:** 流木浅瀬は常設の skill-risk shortcut。恒久 flag は増やさない。

### 4.5 Cliff — 上下二経路（1920×1200）

```text
E:川側下段 ─ 岩棚トンネル ─ 下段合流 ─ D:洞窟前
      │                         ↑
      └─ 長い坂 ─ 崩れた見張台 * ─ 上段 ─ ロープ杭X
                   見える報酬             │
                                （設置後は上下直結）
```

- **主経路:** 下段の岩棚を迂回して洞窟前へ。崖壁と落下縁で一本道を読みやすくする。
- **側道:** 長い坂から上段の崩れた見張台へ。下から見えた布と石を回収できる。
- **主要ランドマーク:** 崩れた見張台。上段の位置と将来取れる報酬を入口から見せる。
- **小ランドマーク:** 赤布を結んだ古いロープ杭。上下 route の接続点。
- **障害/危険:** cliff terrain は侵入不可。細い岩棚には落石 environmental zone を置くが、予告影と固定周期で回避可能にする。
- **報酬/発見:** 見張台の布と希少資源。初回は長い坂経由でのみ到達。
- **恒久ショートカット:** `cliffRopeInstalled === true` でロープ杭の上下に doorway 接続を作り、下段入口と上段出口寄りを直結する。ロープは消費して再訪後も有効。

### 4.6 Cave Entrance — 準備を促す前室（1280×900）

```text
E:崖道 ─ 石の待避所 ─ 黒い洞口(D)
             │              ║ 暗闇警告
             └─ 薬草棚 * ─ 蛇の巣（行止まりでなく洞口前へ戻る）
```

- **主経路:** 崖道 → 待避所 → 洞口。短く、準備確認に集中する。
- **側道:** 薬草棚を回る小 loop。蛇を避ければ回復資源と herbs guide page を得る。
- **主要ランドマーク:** 光を吸う黒い洞口。未点火状態では内部の松明台シルエットだけ見せる。
- **小ランドマーク:** 積み石と消えた松明の待避所。torch requirement の視覚的説明を置く。
- **障害/危険:** 洞口の darkness threshold と側道の蛇。必要装備がない場合は明確なメッセージを出し、入口へ押し戻す。
- **報酬/発見:** herbs guide page と再生薬草。
- **ショートカット:** unlock は不要。小エリアなので主経路自体を短くする。

### 4.7 Cave Interior — 暗い分岐坑道（2400×1440）

```text
E:洞口 ─ 火皿X ─ 結晶広間 ─ 旧坑道 ─ D:湿地の裂け目
             │         ├─ 金属坑 *scrap ─┘
             │         └─ 側室 *cave page ─┘
             └════ 点火後に見える直通回廊 ════┘
```

- **主経路:** 洞口 → 火皿 → glowing crystal chamber → 旧坑道 → 湿地側の裂け目。暗所でも壁沿いの反射石が主 route を示す。
- **側道:** 結晶広間から分かれる side chamber。cave guide page を得て金属坑側へ一度だけ再合流する。
- **主要ランドマーク:** 青白い巨大結晶。全分岐の中心となる orientation hub。
- **小ランドマーク:** 錆びた鉱車。scrap route と出口方向を示す。
- **障害/危険:** 未点火時の darkness と蛇の狭路。暗闇は視界制限であり、不可視の即死 hazard にしない。
- **報酬/発見:** scrap metal の確定必要量を金属坑に置き、guide page は別の側室に置く。両方とも乱数不要。
- **恒久ショートカット:** 火皿を torch で点け `caveLit === true` になると、崩れた影に隠れていた直通回廊が安全な floor/doorway へ切り替わる。全域照明、入口–出口の短縮、再訪維持を同時に実現する。

### 4.8 Wetland — 安全地面の島々（2400×1440）

```text
E:洞窟湧水 ─ 板道 ─ 沈んだ礼拝堂 ─ 葦の堤(D:遺跡門)
                 │          │
                 └─ 蛇の中州 ─ 薬草島 * ─┘
                     危険だが資源多
```

- **主経路:** 固い地面と板道をたどり、沈んだ礼拝堂を回って葦の堤へ。黄土色の安全 ground を連続して見せる。
- **側道:** 中州から薬草島へ渡る irregular loop。短いが蛇の縄張りを通る。
- **主要ランドマーク:** 半ば沈んだ礼拝堂。安全 route の中間点と Ruins の文化的予告。
- **小ランドマーク:** 白い枯れ木。入口からも再合流点からも見える方位標。
- **障害/危険:** 深い泥水は wall、浅い泥は減速、蛇 danger zone は固定範囲。安全 ground に見えない当たり判定を置かない。
- **報酬/発見:** 薬草島の複数 herb node と布。主 route 上にも最低限の水源を一つ置く。
- **ショートカット:** 新 flag は不要。蛇の中州 route が高危険・短距離の復路選択肢になる。

### 4.9 Ruins — 外庭から祭壇へ（2400×1440）

```text
E:壊れた石門 ─ 外庭 ─ 内部回廊 ─ 円形祭壇 ─ D:山門
       ║X門         │          │
       ╚════════ 内側レバー     └─ 崩れた書庫 *radio/escape story
                    │                         └─ 回廊へ再合流
```

- **主経路:** 石門 → courtyard → L 字の interior corridor → circular altar → 山門。
- **側道:** 祭壇脇の崩れた書庫。技師の物語と radio guide を置き、別の破れ壁から回廊へ戻る。
- **主要ランドマーク:** 円形の祭壇。出口方向、書庫入口、内側 gate lever が見える中心 hub。
- **小ランドマーク:** 首のない石像。courtyard の正しい doorway を指す。
- **障害/危険:** 倒れた壁で corridor を形成し、courtyard の boar 戦闘を避ける狭い縁路も用意する。
- **報酬/発見:** radio/escape に関する物語情報と scrap metal。最終必須 guide の配置は進行依存を明確化し、取り逃しても shortcut gate から容易に戻れる。
- **恒久ショートカット:** 新しい複雑なシステムではなく、内側の gate interaction を一度使うと単純な開門 boolean が runtime world state に保存される。入口と祭壇前を直結する。既存6フラグとは別の area-local permanent gate として保存する。

### 4.10 Mountain Path — 読めるジグザグ登山（1920×1200）

```text
                         D:山頂施設
                           │
E:山門 ─ 第1折返し ─ 赤旗展望台 * ─ 第2折返し ─ 大岩X
              │             灯台遠景          │
              └─ 落石沢 *scrap ──────────────┘
```

- **主経路:** 山門から2回の switchback を登り、大岩を越えて施設へ。次の折返しが常に見える。
- **側道:** 第1折返しから落石沢へ下り、scrap を回収して第2折返しへ合流する危険 route。
- **主要ランドマーク:** 赤い山旗の展望台。遠景の powered/unpowered lighthouse 状態も確認できる。
- **小ランドマーク:** 三本の積み石。落石沢入口と安全路を区別する。
- **障害/危険:** 固定周期で予告される falling-rock zone と pickaxe 必須の大岩。大岩前には十分な退避空間を置く。
- **報酬/発見:** 展望台の布、落石沢の scrap。どちらも主 route 中央から見えるが寄り道が必要。
- **恒久ショートカット:** `mountainRocksCleared === true` で大岩 tile を floor に切り替え、第1折返し近くから施設前へ抜ける直登 path を開く。再訪時は switchback の約半分を省略する。

### 4.11 Summit Facility — 最終準備室（1280×900）

```text
E:山道 ─ 風除け広場 ─ 発電部品庫 * ─ D:灯台連絡路
              │              │
              └─ 管制小屋 *escape procedure ─┘
                       窓外: 灯台
```

- **主経路:** 風除け広場から部品庫を通り、灯台連絡路へ。必要部品が視界に入る。
- **側道:** 管制小屋を調べ、escape guide と灯台設備の接続図を得て部品庫裏へ再合流。
- **主要ランドマーク:** 大型の壊れた通信アンテナ。Lighthouse の方向を指す。
- **小ランドマーク:** 赤い工具箱。確定 repair component の位置を示す。
- **障害/危険:** 強風 environmental zone は移動をわずかに遅くするだけで、落下や新 physics を作らない。
- **報酬/発見:** 修理に必要な scrap/cloth/wood の不足分を確定供給し、critical path を random drop に依存させない。escape guide の最終配置はここに統一する。
- **ショートカット:** unlock は不要。小型 preparation zone とし、側道も短い loop にする。

### 4.12 Lighthouse — 4つの機能空間（1920×1200）

```text
E:連絡路 ─ 外庭/倒れた門 ─ 玄関ホール
                              ├─ 発電機室 [power]
                              └─ 螺旋塔 ─ 灯室（夜の目印）
                                      │
                                  無線室 [repair] ─ SOS(D)
```

- **主経路:** exterior approach → generator room → tower landing → radio room → SOS。電力と無線の因果順を空間で表す。
- **側道:** 外庭を回る保守通路から灯室の展望デッキへ。島の既訪ランドマークを見せ、玄関上階へ再合流。
- **主要ランドマーク:** 灯台塔そのもの。Beach、River、Mountain の遠景と対応する。
- **小ランドマーク:** 外庭の錆びた燃料タンク。generator room doorway の方向標。
- **障害/危険:** 倒れた門と暗い内部。修理素材不足は物理的な袋小路ではなく、設備 UI と在庫メッセージで明示する。
- **報酬/発見:** 展望デッキから旅程を振り返る眺望、無線室の最終 story。ゲームクリアに random resource は要求しない。
- **恒久変化:** `lighthousePowered` で generator、灯室、他エリアの夜間 beam 表示を永続化する。`radioRepaired` で無線操作を SOS 可能状態へ永続化する。SOS は powered、repaired、escape guide の3条件を明示して開始する。
- **ショートカット:** powered 後は玄関–無線室間の service door を開き、再訪時に塔周回を省略する。既存電力 flag の効果として扱い、新システムを増やさない。

## 5. ランドマーク索引

| Area | major（機能） | minor（機能） |
|---|---|---|
| Beach | 漂着船（初期物資・水の方向） | 焚火（安全圏・帰還方向） |
| Forest Entrance | 壊れた森門（明確な遷移） | 古い荷車（採取・曲がり角） |
| Deep Forest | 印のねじれ巨木（bridge shortcut） | 石灯籠の祠（rope page・安全ポケット） |
| River | 大滝（橋・水・北の基準） | 赤いカヌー（釣り場・浅瀬） |
| Cliff | 崩れた見張台（見える報酬） | 赤布のロープ杭（上下接続） |
| Cave Entrance | 黒い洞口（torch warning） | 消えた松明の積み石（準備） |
| Cave Interior | 巨大発光結晶（分岐 hub） | 鉱車（scrap route） |
| Wetland | 沈んだ礼拝堂（安全路・Ruins 予告） | 白い枯れ木（方位） |
| Ruins | 円形祭壇（分岐 hub・物語） | 首なし石像（doorway 指示） |
| Mountain Path | 赤旗展望台（灯台の遠景） | 三本積み石（route 選択） |
| Summit Facility | 壊れたアンテナ（灯台方向） | 赤い工具箱（確定部品） |
| Lighthouse | 灯台塔（全旅程の最終目標） | 燃料タンク（発電機室方向） |

## 6. 衝突・地形データ戦略

### 6.1 採用方式

**48 px の論理 tile grid と、同種連続 tile から生成した collision rectangle の併用**を採用する。2400×1440 は 50×30 tile、1920×1200 は 40×25 tile、small は端数を含むため area 外周を常に wall とし、最終列/行を area bounds で clip する。tile size は `CONFIG.map.tileSize` に置く。

地形 ID の最小集合:

| terrain | 通行 | 用途 |
|---|---|---|
| floor | 可 | 通常地面 |
| wall | 不可 | 岩壁、建物壁、area 外 |
| water | 不可 | 深水 |
| cliff | 不可 | 崖縁 |
| bridge | 可 | 橋、板道、倒木 |
| vegetation | 不可 | 藪、木立 |
| doorway | 可 | 出口、門、狭い接続 |
| hazard | 可 | 浅水、泥、落石帯。効果は zone データ参照 |

- grid は見た目と静的 topology の原本。起動時または area 準備時に wall/water/cliff/vegetation の横連続 run を矩形へまとめ、次行と同幅なら縦にも merge する。
- player と enemy の collision query は同じ terrain/collider API を使う。敵固有の通行可否が必要なら terrain mask をデータで渡し、別実装にしない。
- bridge、doorway、shortcut は `requiresWorldChange` と、false/true それぞれの terrain variant を持つ。例えば印の木は false で vegetation + cliff gap、true で bridge。
- hazard の damage、slow、tick interval は `CONFIG.environment` に置く。zone は polygon を増やさず、tile 集合または矩形集合で表現する。
- resource nodes、enemy spawns、guide pages、設備、lever、landmarks は grid に埋めず、それぞれ ID と world 座標を持つ data-driven entity とする。
- landmark は visual bounds、interaction ID（任意）、fallback shape/style key を持つ。画像がない場合も色、輪郭、ラベルの Canvas fallback で機能と当たり判定を保つ。

### 6.2 判定順序

1. 入力から world 座標の移動候補を作る。
2. X、Y を分離して共通 collider に解決させ、角での固着を抑える。
3. area bounds と blocking terrain を検査する。
4. environmental zone を検査し、slow/damage を logic として適用する。
5. interaction と exit は確定後の world 座標で検査する。
6. camera target と clamp を最後に更新する。

描画順序は terrain → landmark/zone fallback → resources/interactions → enemies → player → foreground canopy → lighting → HUD。これは `render()` 内の表示順であり、logic を含めない。

## 7. Survival pacing

初期値を推測で確定変更せず、Deep Forest prototype の歩行計測後に `CONFIG.survival` を調整する。

- 基準シナリオは Beach 満タン出発から Deep Forest の側道を一つ探索し River 水源へ到達するまで。戦闘なしの中央値で hunger 20% 以下、thirst 30% 以下の消費を目標とする。
- 通常の初見探索では 2–3 area ごとに食事、水は 1–2 area ごとで足りる分布にする。Beach、River、Cave Entrance の湧水、Wetland の安全水源を確定配置する。
- critical path で必要な食料は Beach fish、River fish、boar meat など確定または renewable node で供給し、enemy random drop のみにはしない。
- safe zone では drain 停止、メニュー表示中は drain 停止という既存期待を明文化し、safe zone の半径も `CONFIG` 化する。
- shortcut 後の復路時間を初見の 45–65% にする。survival drain 自体を shortcut 中だけ下げるのではなく、実距離短縮で差を作る。
- 計測後は `hungerDrain` と `thirstDrain` のみをまず調整し、resource amount と enemy drop を同時に動かさない。

## 8. 安全な移行計画

実装は必ず次の gate を順に通す。Deep Forest が合格するまで他11 area の地形制作を始めない。

1. **World coordinates:** 現行 area でも player/entity 座標を world として扱い、viewport と同じ大きさの互換 area で挙動を維持する。現行 phase と state reset を回帰確認する。
2. **Camera state:** `gameState.camera` を追加し、共通 camera updater と world-to-screen 描画変換を入れる。互換 area では camera が 0 に clamp されることを確認する。
3. **Deep Forest schema:** width/height、named spawns、全必須配列を持つ新 schema に Deep Forest だけを移す。旧 area adapter は一箇所だけに置く。
4. **Grid collision:** 48 px grid と rectangle generation を Deep Forest に適用。player、enemy、interaction、exit は同じ world query を使用する。
5. **Prototype content:** main path、knowledge side route、boar clearing、印の巨木、bridge variant、fallback landmark を配置する。
6. **Prototype verification gate:** 初回往路、guide 回収、斧なし/ありの木、bridge 復路、全 camera edge、全 collider seam、再入場 persistence に合格する。
7. **Shared schema conversion:** Beach から順に残り area を変換する。1 area ごとに entry/exit と戻り spawn を自動検査し、旧 adapter を最後に削除する。
8. **Measured rebalance:** 代表 route の移動時間と消費量を記録し、上記 survival 目標に対して `CONFIG` のみを調整する。
9. **Fallback visuals:** area ごとの terrain palette、landmark silhouette、door/gate state、hazard telegraph を Canvas primitive で保証する。追加画像を使う場合は `/assets/monsters` または `/assets/cards` のみ、`[category]_[element]_[scope]_[action]` 命名、`createImage("cards.xxx")` 経由とする。load error は fallback に移るだけで進行を止めない。
10. **End-to-end:** 新規開始から SOS/escape まで、必要 guide・材料・tool gate と逆走を検証する。最後に重複していた旧 collision/transition を除去する。

移行中も一つの area transition 関数が新旧定義を受ける。二系統の update/render loop は作らない。

## 9. リスクと具体的な是正

| リスク | 検出指標 | 是正 |
|---|---|---|
| 面積だけ増えて空虚 | 進路判断・資源・危険のない歩行が8秒超 | route を短縮し、分岐/ランドマーク間を1 viewport 前後に詰める |
| 植生 corridor が迷路化 | 同じ景観の三叉路が連続、誤路が行止まり | 分岐は原則1つ、必ず再合流、各分岐に固有 landmark/color/audio cue |
| カメラ端で jitter | clamp 端で camera が往復 | target を先に clamp、delta-time smoothing、snap threshold を適用 |
| spawn 即再遷移 | 入場直後に元 area へ戻る | spawn clearance と transition debounce、trigger 外の named spawn |
| tile seam すり抜け | 斜め移動で1 tile 隙間を越える | swept candidate、X/Y 分離、player radius を共通 collider で検査 |
| shortcut が見つからない | unlock 後も初見 route を戻る | unlock animation/message、前後両側から見える landmark、開通 terrain の色差 |
| shortcut が進行を飛ばす | 未取得 guide/tool を迂回 | unlock 条件を本来の objective 後に置き、destination gate と分離して依存表を検査 |
| 大型 area で survival が苦役 | 1 area ごとに飲食が必要 | 計測後 drain を下げ、確定水源/食料を2–3 area 間隔、復路を45–65%へ短縮 |
| enemy が壁越し追跡 | detection 後に wall へ張り付く | 複雑 pathfinding は追加せず、arena 内 leash と line-of-sight、spawn zone を限定 |
| 暗闇が不公平 | hazard/doorway が照明外で不可視 | 反射 cue と松明台 silhouette、致死 hazard を暗所に置かない |
| asset 欠落で landmark 消失 | image error 時に目的地が判別不能 | すべてに primitive fallback、image readiness は null-safe に確認 |
| state が定義へ漏れる | 再開始後に gate が開いたまま | mutable flag/entity state は `gameState` の factory で毎回生成、不変 area data を凍結 |

## 10. Acceptance criteria とテストケース

### 10.1 Architecture

- [ ] mutable player、camera、area runtime、enemy/resource 状態、gate/shortcut、transition debounce はすべて `gameState` 内にある。
- [ ] phase は `start`, `playing`, `gameover` の3値だけ。
- [ ] `update()` の実行で Canvas drawing call が起きず、`render()` の前後で gameplay state が変化しない。
- [ ] gameplay number の静的検査で、調整対象値は `CONFIG`、map 座標は area data にのみ存在する。
- [ ] collision、exit、camera、interaction、transition はそれぞれ一つの共通実装だけを通る。
- [ ] optional key 欠落、unknown destination、missing spawn、undefined gate を与えても例外にならず、安全な fallback/message になる。

### 10.2 Camera/world coordinates

- [ ] 12 area の四隅へ player を置いても camera は負値にならず、area 最大値を越えず、area 外が映らない。
- [ ] 中央移動時に camera は frame rate 30/60/120 FPS で同等の追従時間となり、player 判定座標は camera に影響されない。
- [ ] 遷移 frame で旧 area の画像が映らず、player は destination exit の外側に spawn する。
- [ ] world entity は camera 移動後も同じ world 位置で interaction/collision でき、HUD は動かない。

### 10.3 Collision and hazards

- [ ] 全 blocking tile 境界を上下左右・斜めから押しても侵入できない。
- [ ] bridge/doorway は開通時だけ通れ、water/cliff/vegetation は見た目と判定が一致する。
- [ ] hazard slow/damage は zone 内だけで発生し、render の有無で結果が変わらない。
- [ ] 生成 rectangle の seam、area 端、細い doorway で固着や抜けがない。

### 10.4 Deep Forest prototype gate

- [ ] 石門から川音の門まで、main route が landmark の連鎖だけで読める。
- [ ] knowledge shrine は critical path 外にあり、side route は boar clearing 前後へ再合流する。
- [ ] 斧なしでは印の木を倒せず、斧装備時のみ `forestTreeBridge` が true になる。
- [ ] bridge 開通前は谷を横断できず、開通後は両方向に渡れ、area を離れて戻っても維持される。
- [ ] 初見主 route 120–150 秒、bridge 復路 55–75 秒の目標範囲に入る。
- [ ] camera の全 clamp 辺、boar arena leash、guide interaction、River との往復 spawn が合格する。

### 10.5 Progression and persistence

- [ ] `forestTreeBridge`, `cliffRopeInstalled`, `caveLit`, `mountainRocksCleared`, `lighthousePowered`, `radioRepaired` は false/true 両状態を再入場後に再現する。
- [ ] cliff rope は上下を、cave light は安全直通路を、mountain rock は直登路をそれぞれ短縮する。
- [ ] lighthouse power は Lighthouse 内の状態と他 area の夜間 landmark の両方へ反映する。
- [ ] radio repair だけではクリアせず、power + repaired + escape guide でのみ SOS が開始する。
- [ ] Ruins gate と Lighthouse service door は objective を飛ばさず、帰路だけを短縮する。
- [ ] 新規 game はすべての shortcut が閉じた clean state から始まる。

### 10.6 Content and pacing

- [ ] 各 area に entrance、main route、side route、major/minor landmark、obstacle/danger、reward/discovery、destination がデータとして存在する。
- [ ] 各 side route は再合流し、報酬のない行止まりや8秒超の空白移動がない。
- [ ] Beach → River の代表探索で hunger 消費20%以下、thirst 消費30%以下。少なくとも2 area は食事なしで快適に進める。
- [ ] 必須 craft/repair 素材と guide は確定配置だけで揃い、random enemy drop を要求しない。
- [ ] 全 shortcut 復路は初見 route の45–65%の歩行時間になる。

### 10.7 Assets and fallback

- [ ] monster/card の各画像を個別に404または decode failure にしても開始から SOS まで進行できる。
- [ ] 追加 asset の path、命名、registry key、`createImage("cards.xxx")` 使用を静的検査する。
- [ ] image 無効時も major landmark、door state、hazard、interaction prompt が Canvas fallback で区別できる。

## 11. 実装判断の完了条件

Deep Forest prototype の acceptance gate を満たした時点でのみ、サイズ表と共通 schema を残り11 area に確定適用する。実測時間が範囲外なら、survival 数値を先に変えず、空白区間、経路長、shortcut 接続位置を修正する。全 area 完了後の end-to-end test で進行不能がなく、全恒久変化が再入場後も保持されて初めて redesign 完了とする。

変更内容:
- 12エリアをワールド座標化し、入口・主経路・再合流する側道・固有ランドマーク・危険・発見・目的地を持つ小規模ゾーンとして再設計した。
- `gameState` 内の平滑追従カメラ、48pxグリッド由来の共通衝突、名前付きspawn、既存6恒久変化と復路短縮の仕様を定めた。

理由:
- 単に床面積を広げず、ほぼ1画面ごとに判断や目印を置き、側道を必ず主経路へ戻すことで、空白移動や迷路を増やさず探索の広がりを作るため。
- 恒久変化を次エリアの鍵だけでなく同一エリアの短い帰路として見せ、再訪時の移動と成長を実感できるようにするため。

確認結果:
- カメラのワールド座標変換・平滑追従・端のclamp、共通グリッド衝突、12エリアの進行順、guideと確定資源、全恒久shortcutを受入条件とテストケースで網羅した。
- Deep Forestだけを先に試作・検証し、計測後にsurvival drainを調整してから残り11エリアへ展開する安全な移行順を満たしている。
