# 赤道 2070 · 城市美术手记

[回到游戏](https://susanjay2004.github.io/equator-run/) · [地理数据与尺度](geography.md) · [场景入口](places.md) · [素材来源与许可](../THIRD_PARTY_NOTICES.md)

![雷雨中的罗敏申路](screens/robinson.jpg)

## 街道先从人眼高度看

[在雨后街口落地](https://susanjay2004.github.io/equator-run/?look=street#street)，先看近处的路缘、按钮和车灯。沿麦卡勒姆街抬起镜头，过街天桥的玻璃顶棚、植栽和背后的办公楼会逐层露出来。换成车内视角，注意雨刷经过挡风玻璃的地方。远处的海湾、树冠上方的交通线和雨云移动得更慢。我们用这些速度差和遮挡关系表现空间的深度。

### 罗敏申路

[路口](../src/sg/robinsonPlan.ts)按开放地图中的道路、方向与地块定位。机动车道的标线轮廓和人行道细节参考[新加坡交警的基础理论手册](https://www.police.gov.sg/docs/spf/SPF/Knowledge-Hub/Traffic/BT-ENG-24126.pdf#page=36)。五车道路段在缺少宽度记录时按每车道约 3.2 米估算，依据 [LTA 道路工程设计资料](https://www.lta.gov.sg/content/dam/ltagov/industry_innovations/industry_matters/development_construction_resources/civil_standards/pdf/EGD09106A2_Overall.pdf#page=212)。树冠、板根和行道树的形态参考 [NParks 的街树介绍](https://www.nparks.gov.sg/publications-resources/articles/our-streetside-companions/)。

- [Robinson 71](https://a61.com.sg/projects/71-robinson) 的通高步廊和横向百叶让斜射的日光进入底层。立面分段参考 [Ingenhoven 的说明](https://www.ingenhovenassociates.com/projects/more-projects/71-robinson-road/description)。
- [Robinson 77](https://www.skyscrapercenter.com/building/robinson-77/2501) 和 [79 Robinson Road](https://www.capitaland.com/sg/en/lease/commercial-space-listing/79-robinson-road.html) 提供相邻体量的参照。77 号街角的未来裙楼也借鉴了 [Multiply 的设计方案](https://www.m-ply.com.sg/project/77-robinsons-singapore/)。[游戏里的橱窗、品牌和露台](../src/sg/robinson.ts)重新设计。
- [信号灯](../src/sg/crossing.ts)保留行人与车行灯头的分工。按钮和延时提示参考 [LTA 的路口系统](https://www.lta.gov.sg/content/ltagov/en/getting_around/driving_in_singapore/intelligent_transport_systems.html)，车行方向遵循[不显示秒数的设计](https://www.lta.gov.sg/content/ltagov/en/newsroom/2026/2/media-replies/countdown-timers-at-traffic-lights-may-increase-accident-risk.html)。沿路缘布置的灯带从 [LTA 的试点](https://www.lta.gov.sg/content/dam/ltagov/who_we_are/statistics_and_publications/pdf/connect_aug_2018_fa.pdf#page=5) 延伸到游戏的未来街道。红绿灯的时序在本地模拟。
- [种有植物的天桥](../src/sg/walkways.ts)参考 [URA 步行连通设计](https://www.ura.gov.sg/-/media/Corporate/Resources/Publications/Books/UD-Guidebook-3_Connected-and-Inclusive-City_2024.pdf#page=62)、[市中心设计指引](https://isomer-user-content.by.gov.sg/467/646b0444-3e35-4504-87a1-e550b8943fff/dc25-11_DTC_Updated2026.pdf#page=16) 和 [Sky Habitat](https://www.safdiearchitects.com/projects/sky-habitat-residential-development)。多层连桥、光带和空中交通属于 2070 年的虚构设计。

### 推开街边的门

![麦卡勒姆街的商户、树影和灯带](screens/street.jpg)

[街区立面](../src/sg/architecture.ts)按楼高、用途和邻近地块选样式。工业区可以看到高侧窗和码头厂棚，住宅有种植槽、挑廊和飘窗，办公楼用斜网格、竖向遮阳或退台。老街骑楼和单独建模的地标保留自己的轮廓。抬头看[屋顶和楼上](../src/sg/upperStoreys.ts)，再低头看[门廊](../src/sg/portico.ts)与店内货架。

在桌面端选高画质，打开 [KOPI LAB](https://susanjay2004.github.io/equator-run/?look=street#inside-kopi)，按 **Esc** 回到门外。对着支持预览的[橱窗](../src/sg/street/showcase.ts)横移，靠窗的桌子会从柜台前滑过去。按 **E** 进店，再回头看车从窗外开过。[店里的视角](../src/sg/street/window.ts)由相机和窗框的位置一起决定。低画质和触屏设备会简化进门前的显示。

| 窗边的卡座 | 四楼的客厅 |
|---|---|
| ![KOPI LAB](screens/kopi.jpg) | ![BOTANIC 63](screens/apartment.jpg) |

[户型](../src/sg/street/plan.ts)决定柜台、沙发和电梯的位置。木纹、布面、石材与磨砂金属的颜色和表面起伏分开存放，纹理来自 [Poly Haven](https://polyhaven.com/license)。关上门，外面的车声变轻，店里的杯碟声就清楚了。

## 从鱼尾狮看到滨海湾

![从海湾对岸看三座酒店塔楼](screens/sands.jpg)

[鱼尾狮](../src/sg/merlion.ts)的喷水弧线把视线引向海面。雕塑和喷泉的位置参考[新加坡旅游局的公园资料](https://www.visitsingapore.com/neighbourhood/featured-neighbourhood/marina-bay/merlion-park/)。沿岸走向南侧，可以看到石岸、台阶、拱廊、老码头和水上的玻璃建筑。

| 观察地点 | 建模关注点 | 资料 |
|---|---|---|
| [富丽敦一带](../src/sg/collyer.ts) | 古典柱廊、临水屋顶、旧码头和新酒店的衔接 | [URA 修复档案](https://www.ura.gov.sg/-/media/Corporate/Get-Involved/Conserve-Built-Heritage/AHA/2011/AHA-2011--Fullerton-HeritageClifford-PierCustoms-House.pdf) · [DP Architects](https://www.dpa.com.sg/projects/the-fullerton-bay-hotel/) |
| [滨海步道](../src/sg/promenade.ts) | 树荫、岸线转折、平台宽度、观景台和灯具 | [URA 场地示意](https://www.ura.gov.sg/place-management/placemaking/marina-bay/event-application/) · [architects 61](https://a61.com.sg/projects/marina-bay-waterfront-promenade) · [Tierra](https://tierradesign.com.sg/projects/marina-bay-waterfront-promenade/) |
| [金沙酒店](../src/sg/sands.ts)与[空中花园](../src/sg/skyPark.ts) | 三座塔楼的弧面、连体平台、悬挑和入口 | [Safdie 建筑设计](https://www.safdiearchitects.com/projects/marina-bay-sands-hotel-and-skypark) · [屋顶结构](https://www.nehemiahwalls.com/articles/ICA_Dec_2010.pdf#page=19) · [落客点](https://www.marinabaysands.com/company-information/directions-to-marina-bay-sands.html) |
| 湾畔水晶亭和玻璃球 | 斜折幕墙、圆形玻璃和水平肋环 | [水晶亭](https://www.facadexpress.com.sg/project/crystal-pavilion-bayfront-singapore/) · [结构工程协会](https://www.istructe.org/structural-awards/projects/2021/apple-marina-bay-sands/) · [Eckersley O’Callaghan](https://www.eocengineers.com/projects/apple-marina-bay-sands-421/) |
| [滨水灯光](../src/sg/marinaShow.ts)与未来扩建 | 棱镜、水幕、建筑朝向与轮廓。扩建部分采用方案的艺术演绎 | [Spectra 的场地介绍](https://www.marinabaysands.com/content/dam/singapore/marinabaysands/master/main/home/company-information/media-centre/may2017/Usher-in-a-new-era-of-entertainment-at-Marina-Bay-Sands-with-Spectra.pdf#page=1) · [Safdie 的未来方案](https://www.safdiearchitects.com/projects/marina-bay-sands-2030) |
| [金融区](../src/sg/skylineData.ts) | 高低差、帆形收分、折面幕墙和楼顶设备 | [MBFC](https://www.skyscrapercenter.com/complex/163) · [The Sail 的结构图](https://global.ctbuh.org/resources/papers/download/1030-the-sail-at-marina-bay-singapore.pdf) · [莱佛士坊建筑](https://rafflesplace.sg/behind-the-architecture-iconic-buildings-in-raffles-place/) |
| 绿化高楼 | [CapitaSpring](../src/sg/capitaSpring.ts) 张开的铝鳍片、[CapitaGreen](../src/sg/capitaGreen.ts) 的红色集风口、[Oasia](../src/sg/oasia.ts) 的网格外皮和空中花园 | [BIG](https://big.dk/projects/capitaspring-4630) · [CapitaLand](https://www.capitaland.com/content/dam/capitaland-media-library/commercial/Singapore/Singapore/CapitaGreen/CapitaGreen-Factsheet.pdf#page=2) · [WOHA](https://woha.net/project/oasia-hotel-downtown/) |

## 校园与南部海岸

在[国大大学城](https://susanjay2004.github.io/equator-run/#nus)绕过字母装置，沿草坪边看柱廊、挑台和屋顶绿化。[建筑组团](../src/sg/townPlan.ts)参考 [NUS 导览图](https://map.nus.edu.sg/download/University-Town-Map.pdf)、[大学城介绍](https://uci.nus.edu.sg/campus-life/campus-services/utown/)、[DP 的园区设计](https://www.dpa.com.sg/projects/nus-university-town/)与 [Stephen Riady Centre](https://www.dpa.com.sg/projects/dpd-stephen-riady-centre/)。

[南大](https://susanjay2004.github.io/equator-run/#ntu)把建筑的材质和剖面作为辨认线索。[场景](../src/sg/campus.ts)分别表现了 [The Hive 的叠层塔体与中庭](https://www.ntu.edu.sg/hey/search-stories/detail/3-things-you-didn-t-know-about-the-hive)、[Gaia 的木构节奏](https://www3.ntu.edu.sg/CorpComms2/Documents/2023/05_May/New%20Atlas_201223_gaia.pdf)和[校园的艺术环境](https://www.ntu.edu.sg/life-at-ntu/museum/campus-art-trail)。室内浮雕和庭院景观有创作成分。

[圣淘沙](../src/sg/sentosa.ts)的轮廓与游览动线参考[岛屿导览](https://www.sentosa.com.sg/-/media/sentosa/discovery-guide/2026/sentosa-discovery-guide-december-2026-en.pdf)、[捷运站点](https://www.sentosa.com.sg/en/things-to-do/attractions/sentosa-express/)及[环球影城导览图](https://www.rwsentosa.com/-/jssmedia/project/non-gaming/rwsentosa/attractions/universal-studios-singapore/park-map/uss-park-map-en-v3.pdf)。重点是入口广场、地球仪与岛上交通。地球仪的大陆取自 [Natural Earth](https://www.naturalearthdata.com/downloads/110m-physical-vectors/)。[西乐索](https://www.sentosa.com.sg/en/get-inspired/sentosa-guides/swimming-at-sentosa)、[丹戎](https://www.sentosa.com.sg/en/things-to-do/attractions/tanjong-beach)和[海滩活动](https://www.sentosa.com.sg/en/get-inspired/sentosa-guides/fun-beach-activities-for-all-budgets/)提供了沙滩、球场和救生设施的参考。游戏根据镜头需要摆放遮阳棚、巡逻站和水上器材。

## 美芝路与金阶里

金阶里以[市区重建局的黄金坊保护资料](https://www.ura.gov.sg/conservation/find-a-building/conservation-portal/gmc-00001/)和[建筑设计团队的 Golden Mile Complex 项目页](https://www.dpa.com.sg/projects/golden-mile-complex/)为形态参考。主要借鉴沿街的退台、斜梁和采光中庭。游戏另行设计了楼层平面、室内双钟、长途站、花廊、商号和虚构落成年份。[游戏建筑](../src/sg/goldenMile.ts)以美芝路 800 号附近的轮廓定位，班次为虚构。

- [amber-arcade.webp](../assets/amber-arcade.webp) 是图像生成工具绘制的十二间虚构店铺内景。图集提供橱窗深处的货架、柜台和墙面，室内外的栏杆、招牌、铺地、桌椅、商场开间、四间可进入店铺的陈设、人物、时钟和扶梯由实时三维场景绘制。
- [amber-mile.webp](../assets/amber-mile.webp) 是游戏内黄昏时从街区上方拍摄的三维场景。加载页和楼层指南共用这张图。
- 弹珠台的台面是 [pinPrint.ts](../src/pinPrint.ts) 程序绘制的原创线稿。机柜、拨片、钟铃、弹簧和金属球在 [pinMachine.ts](../src/pinMachine.ts) 中建模。击球、弹射、转门和开锁音效由 Web Audio 实时合成。

## 四个人，四种背影

| [林岚 · 鱼尾狮公园](https://susanjay2004.github.io/equator-run/?look=lagoon#merlion) | [哈米 · 麦卡勒姆街](https://susanjay2004.github.io/equator-run/?look=street#street) |
|---|---|
| ![林岚的蓝黑短发和立领](screens/portrait.jpg) | ![哈米的卷发和橙色夹克](screens/hami.jpg) |
| **米娅 · 圣淘沙** | **沈渡 · 罗敏申路** |
| ![米娅与海风](screens/mia.jpg) | ![沈渡的银发、耳机和胸牌](screens/shen.jpg) |

徒步时，镜头大部分时间在角色身后。林岚的蓝色嵌片压在白底上，隔一条街也认得出来。哈米的肩背更宽，领口叠了风帽。米娅把长发束起，沈渡的银发在耳侧剪短。换件外套，背包和衣领还得给转头、摆臂和弯腰留出地方。[服装裁片](../src/sg/flightwear.ts)和[发束](../src/sg/groom.ts)都跟着各自的骨架走。

近景看眼睛和嘴角。脸和手从 MakeHuman 社区的 CC0 基础资产[加工](../tools/sg/portraits.py)而来，引用的皮肤及作者列在[素材说明](../THIRD_PARTY_NOTICES.md)。[眼睑](../src/sg/portrait.ts)沿眼球闭合，[皮肤](../src/sg/skin.ts)保留面部的细纹、唇线与眼窝阴影。柜台后的店员和在卡座里喝冰咖啡的[客人](../src/sg/street/patrons.ts)也会转头、眨眼。

[脚步](../src/sg/stride.ts)跟着距离走。向左横移时，脚掌要向右掠过身体下方，着地时才不会跟着人一起滑。后退时脚踝和膝盖的角度又不同。落脚顺序参考了 [AAPM&R 的步态资料](https://now.aapmr.org/biomechanics-normal-gait/)。在路上遇见行人时，可以观察[步行和奔跑](../src/sg/parade.ts)之间的变化。

## 车窗里的街道

![挡风玻璃和仪表](screens/cockpit.jpg)

车库里挑一辆车，再按 **V** 坐到驾驶位。[车身](../src/sg/streetBody.ts)与[座舱](../src/sg/roadCabin.ts)共用尺寸，手指转动时随[方向盘](../src/sg/grip.ts)走，鞋底落在脚舱里。下雨时看雨刷经过的扇面，转弯时看玻璃边缘和后视镜里的车流。

按 **B** 换上[纸鸢 900R](../src/sg/twoWheels.ts)。原地打方向，前叉和前轮一起转，双手各自跟着车把移动。直道上加速，骑手会低下头盔、收起上身，换个角度能看见手套和车把之间的距离。

## 光、空气与水

- [天气与时刻](geography.md#气象和天空)驱动[太阳](../src/sg/helios.ts)、[月球与亮行星](../src/sg/ephemeris.ts)和[云场](../src/sg/firmament.ts)。云高、积云发展和午后阵雨的表现参考[新加坡气象署的气候](https://www.weather.gov.sg/climate-climate-of-singapore/)和[云的资料](https://www.weather.gov.sg/learn_clouds/)。
- [体积噪声](../tools/sg/vapour.mjs)以分形和细胞噪声生成，保存在 96³ 的单通道纹理中。实现参考 [Three.js 的三维纹理接口](https://threejs.org/docs/pages/Data3DTexture.html)和[实时云渲染研究](https://cescg.org/wp-content/uploads/2023/04/Sakmary-Real-time-Rendering-of-Atmosphere-and-Clouds-in-Vulkan.pdf#page=2)。[雨后彩虹](../src/sg/sunbreak.ts)参考[新加坡气象署的光学现象](https://www.weather.gov.sg/learn-optical-effects/)和[美国国家气象局的彩虹说明](https://www.weather.gov/fgz/Rainbow)。云、闪电和虹是局部视觉模拟。
- 近处的反光由[渲染管线](../src/sg/optics.ts)处理。隔壁车道的车从镜头前开过时，[时域滤波](../src/sg/temporal.ts)沿着[各辆车上一次的位置](../src/sg/rigidHistory.ts)找回同一块车漆。透过侧窗还能看到另一辆车，玻璃和背后的东西移动速度不同，窗口处会少用上一帧的颜色。最后[按局部明暗变化处理边缘](../src/sg/film.ts)，避免车窗边框和白色标线跳动。
- 路面、混凝土、岸边草地、沙和高动态范围天空采用 [Poly Haven](https://polyhaven.com/license) 的 CC0 素材。[第三方清单](../THIRD_PARTY_NOTICES.md)列出具体文件、月面纹理和基础模型的来源。

## 对比同一地点的两种光线

[光影图鉴](https://susanjay2004.github.io/equator-run/gallery/)的 26 张照片在游戏中取景。用[拍摄脚本](../tools/sg/lightTour.mjs)切换到超清档，设定与观景链接相同的时刻和天气，隐藏界面，等曝光与时间采样稳定后从浏览器截取 1728 × 972 的 WebP。街上行人、车流和水花在两次拍摄间会移动。

全屏对比的分界线按照片宽度计算。手机竖屏空间充足时，上方保留完整构图，框内是下方放大图的取景范围。拖动下图平移，点「居中」复位。两块画面的分界比例相同。放大图取自原始照片，只改变显示比例，没有补画细节。

## 图像档案

[短片](https://susanjay2004.github.io/equator-run/film/)在[游戏里逐帧拍摄](../tools/sg/reel/render.mjs)。片中使用了固定天气、预设动作和独立摄影机，成片的帧率取决于导出设置。点选段可以回到相应地点。两张[四人合影](../tools/sg/reel/castPrint.mjs)使用了单独的站位和镜头，正常开局时玩家选其中一位角色。

[启动画面](../assets/sg/first-light.webp)与[金阶里导览](../assets/amber-mile.webp)来自浏览器里运行的游戏。安装开发依赖和 Chrome 后，执行 `node tools/sg/stills.mjs stills` 可在 `output/sg2070/stills/` 重新取景，保留原文件。游戏的行人、云和天空有时间差，重拍的画面可能略有不同。

<details>
<summary>从源码导出 4K 原图与 48 秒短片</summary>

在仓库根目录运行 `npm ci`，确认 Chrome 已开启硬件加速。下列命令将横幅、竖幅和合影保存在 `output/sg2070/` 的不同目录里。[壁纸工具](../tools/sg/reel/wallpapers.mjs)按文件名选片，检查尺寸，打包后再解压逐张核对。

```sh
node tools/sg/reel/prints.mjs wide
node tools/sg/reel/prints.mjs tall --phone
node tools/sg/reel/castPrint.mjs crew street team sands
node tools/sg/reel/wallpapers.mjs output/sg2070/wide output/sg2070/tall output/sg2070/crew output/sg2070/media
```

短片还需要浏览器支持 AVC 编码，另需 FFmpeg 以及装有 NumPy 和 SciPy 的 Python。录完画面后，[音轨脚本](../tools/sg/reel/audio.py)从游戏自带的环境声和动作音效里混出 48 秒立体声。[母版工具](../tools/sg/reel/master.mjs)按分镜表设置网页视频的关键帧，让播放器能跳到每个片段的开头。

```sh
node tools/sg/reel/render.mjs take
python tools/sg/reel/audio.py ffmpeg output/sg2070/take/mix.wav
node tools/sg/reel/master.mjs ffmpeg output/sg2070/take output/sg2070/take/mix.wav output/sg2070/media
node tools/sg/reel/verify.mjs ffmpeg output/sg2070/take output/sg2070/media/Equator-Run-2070.mp4 output/sg2070/media/island.mp4
```

</details>

橱窗深处的房间、广告版面、植物叶片、壁画和部分纸质图案使用图像生成工具制作。图集用作实时场景中的纹理。下列折叠栏保留相关创作提示。另有[风味图集](../assets/sg/taste.webp)用于手册中的八幅食物插图，[商场橱窗](../assets/amber-arcade.webp)用于金阶里。公开仓库提供游戏实际读取的 WebP 文件。

<details>
<summary>高层建筑的十六间房间</summary>

[skyrooms.webp](../assets/sg/skyrooms.webp)

```text
Use case: photorealistic-natural. A production material for an original open world game set in Singapore in 2070. Draw one square image texture atlas of 4 by 4 perfectly aligned square cells, like sixteen lit, expensive tropical tower interiors viewed straight through floor-to-ceiling glass, directly orthographic from the exterior. It MUST have 4 equal rows with 4 equal cells per row. No gutters. Straight-on architectural photography, sumptuous realism. Each square shows one unique room, ceiling, back wall and furnishings, exactly straight-on, shot on the same scale, warmly lit apartment lounges with wooden shelves, cool tech offices with screens and plants, an art gallery, co-working spaces and minimal penthouse bedrooms, shaded desks, soft white and amber ceiling strips, teal and indigo accent light only occasionally. Some dark, some bright. Each has its own distinct design. Rich dark shadows. No exterior frames, no outside geometry, no skyline, no balcony, no window mullions overlay imposed across the image (those are added by the game). No people, no names, no text, no brands, no marks, no margins or borders. Fill every cell all the way with an unobstructed interior. 2048 x 2048 square.
```

</details>

<details>
<summary>六组热带叶片</summary>

[botanic.webp](../assets/sg/botanic.webp)

```text
Use case: photorealistic-natural, alpha cutout material texture atlas for an original cinematic open world Singapore video game. Transparent background. Landscape 3:2 canvas with a strictly aligned 3 column by 2 row layout, six equal square cells, each contains one large isolated cut-out natural plant element, complete with 4% transparent margin on all four sides of the square, no overlaps across cell boundaries. No borders, no gutters, no text, no labels, no artboard, no shadows cast on a background. Orthographic foliage scans with beautiful realistic organic edges and soft natural daylight. TOP ROW, three different separate canopy bunches. Top left a fine twiggy terminal spray of delicate pinnate rain tree leaves (Samanea saman), hundreds of tiny olive and rich blue-green leaflets in a wide open fan with transparent gaps between clusters, a thin central branch enters from bottom center. Top centre a wider dense flat umbrella of bright grass-green Angsana leaf clusters with a few lemon yellow flowers and many fine brown outer twigs, branch rising from bottom center. Top right one dense spray of Singapore rosy pink trumpet tree flowers and dusty green leaves on short twigs, soft pink to pale almost white blossoms, see-through gaps, branch rising from bottom centre. BOTTOM ROW. Bottom left a SINGLE complete feathered coconut palm frond viewed from above, symmetrical rib pointing perfectly vertically from bottom middle to top middle with long very fine leaflets splaying out to both sides, saturated dark green and olive. Bottom middle a SINGLE clump of 7 giant glossy banana and bird of paradise leaves pointing up, subtle veins and tears. Bottom right one single full green rotund fern and fine pendulous cascading vines, attached at top and growing downwards, straight-on. Natural ambient occlusion and vein details on everything. Avoid entire trees, avoid full trunks or any ground. Fine resolution, distinct silhouettes. Assets fill their six rectangular cells completely.
```

</details>

<details>
<summary>八幅城市广告</summary>

[billboards.webp](../assets/sg/billboards.webp)

```text
Use case: ad-creative. Create a high-fidelity photorealistic texture atlas of eight diverse original luxury ad campaigns in Singapore in 2070 for building-size futuristic displays in a real-time video game. Wide 2:1 canvas. EXACTLY four equally wide columns, two equally tall rows, making eight aligned square cells. Full bleed to every cell edge. No grid lines, no border, no gaps. Every square crop is a separate flat printed graphic in straight-on view. Dark premium high contrast photographic and jewel-like materials, commercial-grade sharp details, restrained type, no generic gradients, no logos from existing brands. NO streets, billboard frames, cityscapes, or architectural rendering. Read from left to right. Top left: an original glamorous adult Southeast Asian woman age 30 with a bob and chrome futuristic wraparound visor up close, copper red background, bright ivory typography "SOLA". Top second: matte white ultra-wide sleek freeform electric hypercar in rear three-quarter view, liquid silver light against almost black studio background, no text. Top third: iridescent pearl white robotic koi fish with enormous long silk tail flowing in the deep ocean, cobalt blue and glowing aqua, "NAMI". Top fourth: extravagant gold tiger orchid macro unfurling on dark cacao background, incandescent gold light, "OUD". Bottom left: dazzling high contrast closeup side view of a handsome adult Malay man age 32 with neon-yellow high-performance wireless headphones on a stark neon yellow background, wearing black jacket. Bottom second: cybernetic silver hand emerging from deep coral red liquid silk holding a luminous orb, “VOLT”. Bottom third: rainforest midnight green background, white tea plant twigs, refreshing icy matcha glass in commercial photo, "MELU". Bottom right: futuristic space travel, a close icy crescent planet and an original aerodynamic glass shuttle in the night sky with golden dawn light under the horizon, "RELAY". Pristine bold looks. No other text. The composition is a texture atlas of 8 separate square images, never a single wraparound artwork.
```

</details>

<details>
<summary>街巷壁画</summary>

[murals.webp](../assets/sg/murals.webp)

```text
Use case: high detail game texture, original commissioned street art prints for a 2070 Singapore alley in a 3D game. Landscape canvas 3:2 ratio, an edge-to-edge texture atlas of precisely 3 columns and 2 rows. Each of the 6 cells is a complete SQUARE different original street mural filling every pixel to the edge. No gaps or spaces separating artworks at all. Each one is a front-on, perspective-free absolutely flat artwork with rough paint textures, stencil splatter, weathered faded speckles, vibrant spray-paint gradients, exuberant, sophisticated, beautiful fine details. No environment, no photograph of a street, no background beyond these artworks, no borders, no frames, no lettering, no text, no writing, no signatures, no logos. Colorful imaginative SEA craft motifs, authentic professional vibrant street mural. Top LEFT: regal flying orange and black oriental pied hornbill holding a tiny fruit, framed with rich rain forest foliage, Prussian blue & mint against a giant blazing coral orange sun, gold details. Top MIDDLE: a giant highly graphic expressive abstract traditional Singapore tiger orange and mauve with large aquamarine hypnotic eyes, intricate folk floral geometric decorations and tropical leaves, contrasting deep teal, salmon pink, white. Top RIGHT: stylistically very different exploded Lao and Malay batik geometry in fuchsia, yolk yellow, orange, tropical parrot blue and sea turquoise, with swirling kaleidoscope of Peranakan crafted flower patterns. Bottom LEFT: playful enormous bright red and pink chili crab with elaborate translucent articulated cybernetic pincers, surrounded by lots of small lemon slices and red chilies. Energetic turquoise backdrop. Bottom MIDDLE: flaming orange koi jumping in foaming indigo waves with rich gold spray and cream clouds; deep navy and bright orange, graphic woodcut. Bottom RIGHT: big fuchsia Singapore orchids and dew-dropped silk banana leaves, decorated with beautiful little golden butterflies, midnight purple, cool emerald green accents, dreamy detailed magenta and sky blue. Six separate full-bleed square art prints tiled neatly in a 3x2 grid.
```

</details>

<details>
<summary>丝网印刷海报</summary>

[posters.webp](../assets/posters.webp)

```text
Use case: stylized-concept. Asset type: single FLAT game texture sheet of 6 bold collectible square graphic screen-printed posters for fictional Singaporean neon shopfronts in a racing game. Canvas landscape aspect ratio 3:2, perfectly filled 3 columns by 2 rows, six equal square tiles exactly edge to edge, horizontal seam at the image center, vertical seams at exactly one-third and two-thirds. No spacing or border or gutters, no mockup or perspective. Each poster is its own outstanding, high-contrast graphic illustration with a strong different color scheme and a short, oversized designed logotype in chunky custom latin lettering, bright colors, halftone shadow, sophisticated Japanese retro-futurist tropical city pop poster graphic design. TOP LEFT: “KOPI” intense red with ivory enamel cup of steaming coffee with gold sun in background. TOP MIDDLE: “RUSH” vivid lime chartreuse, black and white, dynamic black stylized panther running very fast. TOP RIGHT: “ORBIT” purple and lilac with aqua glowing ringed planet and stars. BOTTOM LEFT: “WAVE FM” saturated cyan cobalt blue with peach sunset, palm leaves and headphones. BOTTOM MIDDLE: “LAKSA” bright yellow and coral red with illustrated vivid prawn noodle soup bowl and chopsticks. BOTTOM RIGHT: “AFTER 8” rich dark navy with scarlet and magenta glowing orchid flower, hot pink letters. One title per tile as specified. No other words or small filler text, no signatures or real logos. It is essential to keep the image a rigorously accurate grid of six edge-to-edge SQUARE posters, three by two.
```

</details>

<details>
<summary>室内陈设</summary>

[interiors.webp](../assets/interiors.webp)

```text
Use case: stylized-concept. Asset type: ONE seamless videogame texture atlas sheet made of EIGHT detailed straight-on Singapore small shop layout interiors, all fully lit and OPEN at twilight. Strict square canvas divided into EXACTLY 2 equal-width columns and 4 equal-height horizontal rows, thus each tile is an exact 2:1 wide horizontal rectangular image. NO gutters or frames or titles. Seams exactly middle x and 25%, 50%, 75% y. One shop in each rectangle, as though we see the interior through an imaginary full glass front at eye level. These are the actual wall textures for a 3D street environment, drawn with sophisticated, detailed, lush cinematic hand-painted photorealistic game texture style, very crisp and rich in tiny details with defined edges. View is level, straight-on, perfectly frontal, no yaw. Frame crops tightly on illuminated interior, NO outdoor walls, sidewalk, facade or exteriors. No posters in front, no brand names, no words, no people. Bright pools of light from hanging bulbs, shop counters, orderly shelves of wares, characteristic Southeast Asian interior details, small dark recesses, golden highlights, rich cinematic realistic variations in light. Keep each view framed to fill its own rectangle, with unobstructed floor in front.
Row 1 left: nostalgic old Chinese Singapore kopitiam coffee shop, green-and-white vintage wall tiles, polished wood tables and bentwood cafe chairs, big white enamel lamps, coffee urn in background, warm bulbs. Row 1 right: vivid cheerful Chinese roasted duck hawker stall, roast meats hanging by hooks in broad glass display over red counter, plates of vegetables and bowls, red lanterns.
Row 2 left: shelves and shelves stocked with colorful groceries and turquoise lit refrigerated cases of drinks at neighborhood minimart in blue-white light. Row 2 right: beautiful pink and lilac neon lit independent Singapore record shop, rows of small vinyl record sleeves in wooden bins, stereos and records on the wall with round green neon.
Row 3 left: Little India fabric shop with tall shelves packed with colorful folded fabrics, golden silk saris hanging on display and chains of yellow marigolds. Row 3 right: lovely traditional goldsmith jeweller store, rich red velvet walls with glass shelves, bright gold necklaces on busts in long glass display cabinets, golden ambient lighting.
Row 4 left: open Singapore noodle stall with pots of steaming broth and wok, white tiles, colourful bowls, piles of green herbs and stainless steel cabinets with warm yellow pendant lights. Row 4 right: luminous contemporary sky-blue white luxury car showroom lobby entrance with palm plants, stone floor, lit stairs, bank of elevators and a reception counter.
Every view from the exact front, no angled storefronts, no storefront fascia, no human figures, no words, no labels or text, no watermark. Essential strict uniform equal tiles in two columns and four rows.
```

</details>

<details>
<summary>绿植</summary>

[plants.webp](../assets/plants.webp)

```text
Create a transparent PNG game texture atlas of EIGHT DIFFERENT tropical foliage cutouts for a high quality stylized 3D game set in Singapore. A landscape 2:1 canvas split into an EXACT regular grid, 4 columns by 2 rows, each perfectly square cell holds ONE isolated group. Transparent empty pixels between all the groups. No background at all, no white outlines, no gutters, NO text. Leave a small transparent margin around each cutout so nothing crosses the midpoint or the quarter lines.
Top row: four distinct lush branching crowns of Singapore rain trees and angsana. Each is a single wide umbrella-shaped, fairly flat asymmetrical spray of leaf clusters, side on, 1.4 times as wide as tall, organically perforated edges made up of many visible green leaflets, a few fine dark twigs branching from the lower centre upward. NOT an entire tree. NO trunk, no ground. Vary tones from deep evergreen to medium jade green to bright chartreuse accents. Dense dark naturally shaded undersides, sunlit leaf tips.
Bottom row: four landscaping plants for road verges, each in its own cell, all without pots or soil. Left to right: a wide fan of long heliconia leaves with a few delicate orange flowers, a full semicircle of curving fern fronds, a low thick bush with deep pink bougainvillea flower clusters, a tuft of many long pointed yellow-green pandan grass blades.
All foliage should be plausible, saturated green, crisp semi-realistic vibrant botanical illustration with tiny details and beautiful sunlit dimensional leaves. Intended for alpha cutout game rendering. Even neutral daylight. No cast shadows. No card illustrations, no labels, never a drop shadow or halo.
```

</details>

<details>
<summary>商场橱窗</summary>

[galleria.webp](../assets/galleria.webp)

```text
Use case: stylized-concept. Original texture asset for an immersive 3D videogame set in a tropical Singapore night. Create ONE SQUARE high resolution atlas of EIGHT different luminous storefront interiors in the modern shopping and airport districts of Singapore. Divide the entire square into EXACTLY 2 equal width columns and 4 equal height rows of edge-to-edge landscape pictures. Seams exactly 50 percent horizontal axis, 25/50/75 percent vertical axis. Absolutely no margins, no gaps or gutters, no borders. The illustration is the background displayed inside a shop window. No external building facade, NO storefront, no sidewalk or fascia outside. Only the interior itself, neatly filling the view straight from the front as though the glass is completely invisible, level eye-height, ultra wide lens. Commercial architectural visualization, sharp focus polished near-photoreal game art, beautifully lit, with subtle brush detail for rich vivid colors. On the ground in each interior show a little empty polished floor in the foreground to emphasize depth, soft reflections, tiny readable textures. Beautiful tropical indoor greenery. Back walls evenly detailed and varied. A distinctive lighting palette for each.
ROW 1 LEFT: warmly lit high-end minimalist women's fashion boutique with champagne brass and dark green marble, elegant dressed headless retail mannequins in flowing dresses, carefully arranged fashion rails, rich cream stone. ROW 1 RIGHT: sleek brightly lit sneaker and streetwear shop, light cyan blue walls, detailed rows of colorful sneakers on lit wall shelves, hanging bright varsity jackets and athletic wear.
ROW 2 LEFT: luxurious chandelier hotel lobby with visible gold servicedesk, long white reception desk and circular overhead light feature, columns, upholstered coral velvet lounge chairs and potted palms. ROW 2 RIGHT: contemporary technology showroom, blue and white light, oak display tables lined with laptops and tablets, digital abstract screens in background teal-violet.
ROW 3 LEFT: sophisticated independent perfume and beauty shop, all pastel rose, pink light, shelves with hundreds of tiny bottles, mirror islands with white bulbs. ROW 3 RIGHT: brightly lit urban bicycle workshop with racing bicycles on display, bright yellow accents, orderly wall of precision tools, tires and helmets, vibrant and crisp.
ROW 4 LEFT: bright international airport arrivals hall, white ceiling with overhead strip lights, winding steel baggage carousel in front, tiny empty cyan luggage trolleys, illuminated blue screens. ROW 4 RIGHT: bright international airport departure hall luxury check-in counters, warm wooden fins at ceiling, polished stone tiled floor, small blue monitor screens, organized queue barrier posts, lush big tropical palm plants. No people, no brands or logos, no letters, no text or words, no silhouettes, no cars. The final image MUST be a single strict 2 columns wide, 4 rows tall texture atlas with precisely eight aligned pictures.
```

</details>

<details>
<summary>乘客肖像</summary>

[fares.webp](../assets/fares.webp)

```text
Use case: stylized-concept. Six profile portraits for the character selection screen of an original Singapore-set adventure game about driving a night taxi. A single precise contact sheet in 3:2 landscape. EXACT GRID of three equal columns, two equal rows, six equal edge-to-edge SQUARE paintings with joins at one third and two thirds of the width and half the height. No frames, gutters, captions, logos or text. Each portrait uses a DIFFERENT fully fictional adult, one head and shoulders in a square, nose at the center of their own square, head at 66 percent of cell height with ample room for hair. Faces looking at us or slightly to the side. City night lighting, vivid atmospheric storybook digital paintings, confident brushwork, nuanced realistic human proportions, refined graphic shapes, vibrant rim light, saturated petrol teal shadows with honey-orange and vermilion highlights, jewel tones. Each face is the star of their own story. Human and understated, no guns, no real celebrities, no bare shoulders. Give every character a distinctly different face and original charismatic design.
TOP LEFT: 55 year old Chinese Singaporean hawker cafe woman with bright eyes, big warm half smile, black hair swept into high bun, small simple gold earrings, crimson-red short-sleeve blouse with a little cream collar, amber bokeh of her coffee shop behind her.
TOP CENTER: 28 year old Indian Singaporean male florist, deep brown skin, thick black wavy hair, close beard and moustache, yellow button-up linen shirt, wears a tiny marigold spray peeking out of his chest pocket. A sweet, thoughtful and slightly nervous expression, Little India magenta festival lights in the background.
TOP RIGHT: Malay Singaporean female sound recordist aged 29, short dark bob, coral hair clip, teal jungle-green short jacket, recording headphones on her neck, curious, kindly smile, turquoise neon tropical rain at night behind her.
BOTTOM LEFT: Elderly 67 year old Chinese Singaporean man with swept-back silver-grey hair, rectangle glasses, slightly tired eyes, faint smile, olive green shirt and vintage black film camera strap around his neck. Cool blue ferry harbour lights behind him.
BOTTOM CENTER: South Asian Singaporean nurse aged 34 with deep warm brown skin and calm smile, black hair in a neat low ponytail, lavender V-neck scrub top over a dark undershirt, no symbols or badges, small silver stud earrings. Quiet mauve city apartment building lights in background.
BOTTOM RIGHT: Malay Singaporean indie singer-songwriter aged 33 with short slightly messy black hair, deep tan complexion, dimpled smile and a faint moustache, indigo denim jacket over warm orange tee, striped guitar strap across his chest, soft coral and turquoise concert stage lighting behind him.
All images self-contained and edge-to-edge, 3 columns by 2 rows only, NO letters, NO text, NO watermark, NO insignia.
```

</details>

<details>
<summary>水上活动</summary>

[undertow.webp](../assets/undertow.webp)

```text
Use case: stylized-concept game artwork. Create a single full bleed landscape 3:2 texture atlas. FOUR exceptional original noir adventure illustrations. A perfect 2x2 grid with exactly two columns two rows. All equal size 3:2 landscape panels. Hard panel boundaries aligned at 50% width and 50% height. No gutters, no margins, no borders. All four panels are distinct climactic movie stills from an original story in Singapore, at night. Bold cinematic hand-painted neo-noir travel pulp fiction, brushy ink shadows and decisive strokes, fine screen printed halftone grain, angular but real adult faces. Conspicuous gold rim highlights, indigo night and wet emerald shadows with complementary mango orange and carmine highlights. Noir mood, sparkling nocturnal energy, spectacular perspectives. Art directs attention to a different graphic shape each time. Each panel should feel exciting, specific, vividly clear even at thumbnail scale. No typography or printed content anywhere. No brands, no logos. All fictional adults.
Top left panel: looking down on a packed gala in a luxury Art Deco ballroom on an ocean liner. A charismatic contemporary Singaporean singer in her thirties wearing an emerald green satin gown, with a dark bob and a gold orchid in her hair, in sharp focus at her brass microphone in the foreground at RIGHT, one eyebrow raised as she casts a spirited conspiratorial glance towards the viewer. A crowd of laughing couples spinning under a shimmering mirror ball in the gold lights behind her, curving lines of champagne bubbles, ruby and brass. Strong diagonals.
Top right panel: near darkness. A film-noir adventurous stealth passage through the rain-blue chrome service corridor of the ship. A resourceful adult female courier in her late twenties with a SHORT black bun and a teal track jacket with orange racing stripes, crouching low in profile almost in silhouette against a riveted wall by round cyan portholes, holding a tiny brass tuning fork. Spectacular thin parallel red laser beams reflected on the glossy floor. A small security quadcopter drone with a red glowing eye at the far end of the passage.
Bottom left panel: spectacular sea-level action shot of a futuristic streamlined ivory and copper open speedboat skimming at high speed towards the viewer, ocean spray glitters in the moonlight, curling jade and white wake. Far in the background a huge classic ocean liner with red smokestacks and golden decks, Singapore skyline, orange flares.
Bottom right panel: sweeping high angle aerial shot of a sleek dark teal civilian rescue helicopter with orange stripes, skids, glass canopy, spectacular rotor blur. Leaning in a sharp bank high over Singapore Marina Bay, looking down at the brilliant glowing nighttime city, iconic ferris wheel, towers with a ship shaped roof, looping roads, spectacular fireworks in the distance. Saffron highlights against deep blue hour sky.
Four equally sized panels edge to edge, absolutely NO type, captions, text, letters, numerals or speech balloons. No repeating across panels.
```

</details>

<details>
<summary>南岛旅行手册</summary>

[isleprint.webp](../assets/isleprint.webp)

```text
Create a striking, original, cinematic 2.35:1 wide panoramic screenprint illustration for the fold-out travel guide of a fictional southern island near Singapore in a tropical open world driving game. Edge-to-edge, no margins, no type, no symbols or writing. Optimistic retro tropical 1960s travel print composited like a film poster, quality vintage offset ink, tactile halftone, subtle tooth, confident crisp gestural silhouettes and extraordinary colors. Warm creamy sun in a jade and azure sky. High sweeping view. A glossy egg-shaped coral-orange enclosed cable cabin with smoked wraparound windows hanging directly from a steel rope in the right third is the dramatic focal point, light catching its edges, cables going diagonally high at the right and descending into the middle distance. Far below, luscious intricate layers of glossy tropical leaves and vermilion heliconia border the right edge and a white sand shoreline scalloped by brilliant turquoise water and tiny colorful parasols. A sleek white motorboat curving a crisp white wake. A smaller cable cabin further back and a low white terraced crescent resort cut into the island hillside, a distant slim red and white banded tropical lighthouse. On the far horizon many faint, thin blue skyscrapers of Singapore, soft atmospheric depth. Left 35% of the image is mostly open pale blue-green sky with a few sweeping cream clouds and open blue sea below to accommodate typography added separately. Leave the upper left corner calm, no objects there. Beautiful and graphically simple at a small size. Limited palette of deep petrol, ink navy, saffron, cream, Chinese orange, and lagoon turquoise. No vehicles on the water except the boat, no text, no words or numbers, no logos, no watermark, no graphic border.
```

</details>

<details>
<summary>骑楼店铺</summary>

[arcades.webp](../assets/arcades.webp)

```text
Use case: a single square, high resolution texture atlas of interiors for glass shop windows in an original 3D game in Singapore. A STRICT GRID with 2 EQUAL COLUMNS and 4 EQUAL ROWS, every row occupies exactly one quarter of the image height. Exactly 8 distinct rectangular images each in wide 2:1 aspect ratio stacked like a contact sheet. Flush, full bleed and touching, without gutters, no frame or white separators anywhere. No letters, no typography, no identifiable brands, no words, no readable signage, no humans. Authentic detailed photorealism, delightful warm lighting, depth. Each shows a different shop INTERIOR viewed from the open entrance. Camera looks straight ahead eye-level at the back wall without glass, no front wall, no shop exterior, no street, no window trim. Colourful beautiful handmade details, balanced interior architectural photography, immersive. Top row LEFT vintage tropical bookshop fully stocked in books, stacked books, wall-to-wall teak bookshelves and a jade bankers lamp. Top row RIGHT a local bakery with pandan buns and golden breads in rattan baskets displayed on a three-tier bakery shelf in front of an open oven and warm copper lights. Second row LEFT a traditional Chinese dessert stall with porcelain bowls, trays of colorful kueh and two tall metal stock pots on a wooden counter, red canisters on shelves behind, warm red wall. Second row RIGHT a brightly lit pastel pink vintage Italian ice cream store with rows of colorful gelato in metal pans in a glass counter and tall stacks of cones, teal wall. Third row LEFT a Singapore camera shop with dozens of retro photo cameras and lenses filling illuminated glass display cabinets, a large vintage camera facing us front and center. Third row RIGHT a lush open kitchen counter piled with ceramic bowls of curry, fried chicken, white rice, folded green banana leaves, warm spices and brass pots glowing in the kitchen behind. Bottom row LEFT a tropical cocktail bar, moody evening light, rows of lit bottles, ornate green tiles, bamboo bar stools and rattan lamps. Bottom row RIGHT a beach surf shop, rows of vivid citrus-striped long surfboards standing upright, stacked body boards and inflatable beach toys on display. Composition strictly 2 across and 4 rows placed edge to edge, square canvas.
```

</details>

<details>
<summary>电影院海报</summary>

[rivoli.webp](../assets/rivoli.webp)

```text
Use case: an original printed film poster texture atlas to put on the ticket windows of a fictional historical Singapore cinema in an independent 3D game. A wide landscape sheet, exact overall aspect ratio 2:1. THREE distinct adjacent PORTRAIT-format 2:3 posters, three identical width columns filling exactly one third of the whole image each, from left to right with no gaps, no borders, no outer frame, no margins. The entire image is PRINT on paper texture, never show a room or any physical frame. An intoxicating set of three different imaginary Singaporean adventure films from the 1960s, vintage hand-painted gouache illustration on lightly distressed lithographic poster paper. Tropical Southeast Asian heritage, visible graphic brushwork, screen print high key primary colors, elegant dramatic composition. The stars are completely original adult fictional people. Each has in big beautiful bold lettering a very short legible title as specified, integrated into the paintings, safely within each third, NO other text, no artist names, no logos, no credits. LEFT POSTER: "JADE TIDE". A strong, elegant adult ethnic Chinese woman in a jade green traditional patterned blouse next to a speeding white launch, foamy waves and a red junk sail off a tropical strait. Bright turquoise sea, pale gold highlights. MIDDLE POSTER: "RED LINE". A joyous vintage orange sports car with a handsome Malay man at the wheel in a white racing suit, racing down the street with pink Peranakan shophouses and rain trees, orange and red swirls, deep petrol blue shadows, energy and romance. RIGHT POSTER: "MALAM". A mysterious adult jazz singer with a neat updo singing into a silver microphone on the purple moonlit roof of a dance club with a violet tropical evening skyline, orchid, stellar fireworks and silhouettes of palm trees. Gold typography. Each of these three portrait paintings is a different world. Three clear separate titles, no spill between paintings. No recognizable real people, real brands or existing movie references.
```

</details>

<details>
<summary>夜市小吃</summary>

[pasarmalam.webp](../assets/pasarmalam.webp)

```text
Use case: individual original game textures of Singaporean street food for a hot tropical night market. A single wide landscape image aspect ratio 3:2 arranged as a full-bleed contact sheet of exactly SIX beautiful colour food illustrations, 3 equal columns by 2 equal rows of individual square panels touching edge to edge. Straight seams at exactly 1/3, 2/3 of horizontal width and exactly half height. NO borders, gaps, margins, lettering, symbols, labels or people. Six independent delectable, bold and tactile illustrations like luxurious hand-painted Nanyang cookbook photography. Large single dishes absolutely centered in each square on moody dark deep bases, seen from slightly overhead three-quarter angle. Warm theatrical side lighting, defined shadows, rich ingredients, steam, extremely hot tropical colors. Each tile self-contained, plates do not cross edges.
TOP LEFT — on a very dark green countertop, a small stack of glossy Peranakan kueh lapis sagu square cakes, each individual piece a rainbow of thin colourful jewel-like layers of pandan green, pink, yellow, red, white and turquoise. Served on a small banana leaf on a scalloped cream enamel plate.
TOP MIDDLE — iconic otak otak. Three long rectangular packets of banana leaf with charred edges, two opened to reveal the bright spicy red-orange grilled fish cake, a small lime half and thin strips of red chili on top. On a dark indigo enamel plate.
TOP RIGHT — a clear tapered glass of freshly pressed pale green icy sugarcane juice with a fat straw, halved green calamansi lime and lilac purple-green cut sugarcane stalks beside it on a dark burgundy background, condensation sparkling on the ice.
BOTTOM LEFT — a round white ceramic plate of bright coconut rice nasi lemak served over a banana leaf, half an egg, a golden fried chicken wing, dark red sambal, slices of cucumber, silver dried anchovies and roasted peanuts. Teal background.
BOTTOM MIDDLE — chwee kueh, an array of six small round white bowl-shaped steamed rice cakes with a little crispy dark caramelized preserved radish topping in the dimple on top of each small white cake, dab of red chilli sauce on leaf on a dark brown enamel tray.
BOTTOM RIGHT — beautifully plated Singapore chilli crab, whole bright red crab with claws and glossy red-orange sauce topped with spring onions, two deep-fried golden mantou buns on edge of the plate, dark green backdrop. Bold, delicious colorful still life; important to have all six separate dishes equally prominent, no text.
```

</details>

<details>
<summary>戏台布景</summary>

[pearl-tide.webp](../assets/pearl-tide.webp)

```text
Use case: original painted backdrop texture for a 3D indie game's outdoor Chinese puppet theatre in Singapore. Create one extraordinary wide landscape silk painting, horizontal panorama in 2:1 ratio or wider, full bleed. This is the painting itself, perfectly flat, viewed straight on, no frame, no curtains, no stage, no theatre. No people, no dragons, no creatures. A luminous peach-gold full moon, slightly to the right of centre, its softly striped reflection shimmering among low waves in a dark sapphire tropical strait. Tiny distant lateen-sailed and junk-rigged ships with brick-red sails near silhouetted islets. A narrow shore at far left with two small pastel Nanyang shophouses and a discreet warm light in an open window, banyan trees and coconut palms. In the far right quarter, a tiny elevated slender pagoda among jagged rocks. Ornate whimsical layers of teal mountain silhouettes fade back into stylised curling auspicious clouds. The foreground is an ornamental strip of stylised breaking ocean waves outlined in pale turquoise and ochre, with a little warm white foam like small embroidered scallops. The overall composition and dark value of the centre must let real stage performers appear in very high contrast when placed against this artwork. Leave most of the central area dark and open, the moon not too large, the high detail and palms are confined to the extreme left and right. Elegant fine gilded contours and flowing rhythm, a rare blend of traditional Southeast Chinese travelling opera scenery, batik patterns and old hand-painted tropical silk. Rich midnight blue-green, lacquer teal, celadon, tarnished gold thread and burnt vermilion. Crisp painted details. Graphic shapes, subtle textured brush marks. This is not a photograph. Absolutely no text, lettering, watermark, white margins or seals.
```

</details>


## 按地点加载的图集

网页进入相应场景时读取四张图集，离线版将它们原样放进单文件。除下面三张外，[唱片封套](../assets/club-sleeves.webp)是图像生成工具绘制的九张原创插画。封套、点唱单和台前展示架沿用同一个三行三列的版面。

<details>
<summary>潮汐号的海港印刷品</summary>

[tideline.webp](../assets/tideline.webp)

```text
Use case: stylized-concept. Create an original luxury Art Deco Singapore maritime illustration suite named internally TIDELINE, without any visible typography. Output a SINGLE full bleed 3:2 landscape texture ATLAS, cut into exactly THREE COLUMNS and TWO ROWS like a contact sheet of six SQUARE richly designed album paintings, each the exact same size. Perfectly aligned grid on x=1/3,2/3, y=1/2. Absolutely edge to edge, no gutters or borders. Each panel is one independent work, a jewel of hand-pulled printmaking. Bold dramatic 1930s travel lithograph sensibility, audacious flat modernist geometry, expressive brush highlights, meticulous ink shadows, slightly imperfect vintage offset grain. Fine champagne gold line work, sensual tropical curves, dynamic use of negative space, pool-blue shadows, ink blue, scarlet, papaya orange, sparkling highlights, cream paper. No text at all, no numerals, no icons, no brands. All 6 posters go all the way to the four edges of their squares.
Top LEFT: A dramatic huge luxury ocean liner seen close from the port bow at blue hour. Its long midnight navy hull has round amber portholes. Terraced ivory decks, TWO striking scarlet smokestacks, a little glowing gold glass dome. Bold perspective. A tiny teak speedboat races past and toward camera in a curling ultramarine wake. Radiant scarlet sun and Singapore's busy towering skyline in the background.
Top MIDDLE: glamorous atmospheric portrait of a completely fictional contemporary Southeast Asian woman in her 30s singing at a vintage brass microphone, bob haircut, a gold orchid in her black hair, emerald-green evening gown. Eyes closed. Deep crimson velvet curtain, flowing ribbons of brass light.
Top RIGHT: a poetic abstract close-up of the needle on a black vinyl record with a scarlet label, gold grooves spiralling into bright sunset over the tropical sea with two silhouetted sailboats.
Bottom LEFT: luminous indigo deep-sea scene with two giant elegant manta rays and beams of aquamarine sunlight fanning out down from above, golden fish in schools and vivid vermilion gorgonian corals.
Bottom MIDDLE: spectacular view of the Singapore skyline at purple dusk, glass towers with a ship-like sky terrace, iconic giant observation wheel and palm trees across glittering waves, framed with palm leaves and gold stars.
Bottom RIGHT: exuberant closeup of two real crimson sunbirds with blue wings in flight over hot coral heliconias, white orchids and lush dark jade tropical foliage. Tiny decorative geometric shards of champagne starlight.
Keep six distinctive readable square compositions as beautifully designed art, each contained completely in its own square. NO letters or text anywhere including the liner and the record label. No repeating elements or borders.
```

</details>

<details>
<summary>自然观察手册</summary>

[wildfolio.webp](../assets/wildfolio.webp)

```text
Ultra-wide landscape horizontal illustration in panorama format ideally 3:1. A single full bleed vintage 1960s Singaporean naturalists' field guide endpaper, elegant vivid gouache and 5 color screen printing on a slightly fibrous oatmeal paper. No words, no typography, no writing of any sort, no borders. Middle 37 percent of the wide paper is open warm natural cream negative space including the full middle height of the picture; this is for later graphic design. On the far LEFT, a lively pair of small sleek Singapore smooth-coated otters on a rock in teal rippling water looking right toward the middle, whiskers, vivid burnt sienna back, tawny chin, one upright. A few orange heliconias and broad tropical ferns frame them from the left. On far RIGHT, a magnificent Oriental pied hornbill perches looking left on a branch, big ivory and black casque, black feathers, fine white tail tips, with huge lush tropical split leaves, a few fruits vermilion red. Bird head and otter heads are around horizontal midline so this can be cropped to a banner. A very faint silhouette of Singapore's distinctive bay and three-tower rooftop skyline beyond distant mist, barely visible only near the bottom edge. Masterful graphic shapes with delicate, exquisite, precise dry-brush details. Distinct warm retro print quality, no 3D, no photographs, no dividers, no people or text, no labels or logo.
```

</details>

<details>
<summary>花砖修复图样</summary>

[tilemasters.webp](../assets/tilemasters.webp)

```text
Use case: Original game texture atlas of three different antique hand-painted Peranakan ceramic murals for a Singapore tile conservator puzzle. Make one EXTRA WIDE horizontal 3:1 banner divided into exactly THREE equal SQUARE adjacent panels with no margins, no seams dividing anything inside each panel, absolutely no text or signature. Hard straight vertical joins at exactly one third and two thirds. Each highly detailed glazed porcelain painting is flat, straight-on, orthographic, with a narrow ornamental period border of thin scroll lines and tiny stylised flowers around the square. Sharp, richly coloured, authentically painted by hand in thin underglaze outlines and pools of colourful glossy enamel with fine crackles and a warm patina. Full bleed edge to edge.
The LEFT square painting features a twisting matched pair of large graceful orange and vermilion red koi fish with long cream flowing fins chasing each other around a turquoise lotus pond with pale green lily pads, a lush pink lotus flower top left and rising clusters of bubbles. Light celadon aquamarine tinged ground, dark teal water ripples.
The CENTRE square is an exquisite rich blue-and-white porcelain painting. Deep cobalt blue thin intricate brushwork on warm ivory: two large swallows with long forked tails swoop down from upper right on curving wing tips towards a Chinese miniature sailing junk with billowing ribbed sails on the island straits, a handsome coastal pagoda among trees on rock formations at lower left. Gentle waves, clouds, small shadows of distant islands.
The RIGHT square painting is a traditional showpiece in 1890s Southeast Asian polychrome 'famille rose' style. A magnificent lone jade, ultramarine and yellow long-tailed phoenix bird with orange plumes perched on a curling branch among huge, ruffled pink-red peony blossoms and green leaves over a striking deep midnight indigo blue ground. The bird's detailed tail swoops down through flowers, graceful emerald ribbon feathers. Ornamental golden details. All three artworks equally important and finished, fill the whole canvas with decoration, no empty areas or words anywhere. Do not draw a tile grid inside the paintings.
```

</details>
