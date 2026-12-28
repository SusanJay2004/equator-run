# 雨停以后，沿罗敏申路走一圈

[![罗敏申路雨后的玻璃、路牌与积水](native/cover.webp)](https://susanjay2004.github.io/equator-run/#frames)

按 **T**，把时间定在「落日」，天气选「雨过天晴」。从罗敏申路的巴士站往前走一点。站在骑楼底下，脸上有一层冷色的天光。走出檐下，头发的边缘才会被斜阳照亮。退回橱窗前，试着让招牌的光落在夹克的缝线上。

这张街景也是本版的试衣间。四个人要经得起近看，穿过背光的门廊，还要能坐进驾驶室、握住车把。每个环节都会改变脸、肩膀和手的样子。

## 看近一点

| [林岚](https://susanjay2004.github.io/equator-run/?frame=lan#frames) | [哈米](https://susanjay2004.github.io/equator-run/?frame=hami#frames) |
|---|---|
| ![林岚侧光近景](native/lan.webp) | ![哈米与街边橱窗](native/hami.webp) |
| [米娅](https://susanjay2004.github.io/equator-run/?frame=mia#frames) | [沈渡](https://susanjay2004.github.io/equator-run/?frame=shen#frames) |
| ![米娅](native/mia.webp) | ![沈渡](native/shen.webp) |

自由探索时用 **1–4** 换人，**C** 看穿搭。按 **P** 进入摄影，再按 **1** 拍特写。**F** 可以切换景深。把眼睛对准画面，依次试试 f/1.8、f/2.8、f/4 和 f/8。焦点跟着眼睛的位置变化。按 **2** 给身后的街留出空间，按 **3** 看整套衣服。想调机位，先按 **R** 回到自由镜头。

四张脸各从一份原创虚构成人的美术参考开始。先拟合 478 个人脸关键点，再用 [头部网格](../Native/Forge/head.py) 和 [五官组件](../Native/Forge/features.py) 处理眼窝、角膜、眼睑、唇缘、牙齿和睫毛。皮肤使用 UE 的次表面散射配置，额头、眼周、鼻翼和唇部各有不同的纹理与反光。照片里的背景虚化来自引擎镜头。

| 导入用的高精度模型 | 头部三角形 | 发丝曲线 | 曲线控制点 |
|---|---:|---:|---:|
| 林岚 | 194,496 | 102,110 | 3,496,622 |
| 哈米 | 198,336 | 164,420 | 2,113,261 |
| 米娅 | 194,496 | 116,300 | 4,538,960 |
| 沈渡 | 198,336 | 126,630 | 2,486,236 |

表中是素材包内四组头部与 Groom 文件的计数。根据距离、场景、是否佩戴头盔和显卡支持，实际画面会切换模型。在支持发丝渲染的设备上，近景使用分束梳理的曲线，发际线和鬓角另加细发。兼容渲染用三档发片，分别有 8,240、3,530 和 1,430 束。详见 [发丝](../Native/Forge/strands.py)、[发片](../Native/Forge/carding.py) 和 [游戏内切换逻辑](../Native/Equator/Source/Equator/CastMember.cpp)。

## 让人动起来

每张主角脸有 13 个表情通道。[视线控制](../Native/Sim/regard.ts) 在街上选目标。[表情](../Native/Equator/Source/Equator/FacialPerformance.h) 把视线、呼吸、眨眼、嘴型、笑容和运动强度分配到眉毛、眼睑、鼻孔和嘴角。试着在店里和人打招呼，再跑到马路对面回头看。近处的居民也有各自的脸和头发，远处用简化的人物替代。

衣着包含 32 套日常造型和 38 套运动及专用造型。跑动和急转时，脚底贴地、鞋跟、膝盖、手腕和腰部的跟随都在检查范围内。车把、方向盘和人物手掌有独立的接触位置。下雨时，头盔会减少打到脸上的雨。进店以后，[脸和外套会分别干燥](../Native/Sim/weathering.ts)。取景暂停不会让外套在镜头前突然变干。

## 往街角走

[![宝塔街夜景](native/quake.webp)](https://susanjay2004.github.io/equator-run/?place=pagoda#map)

在宝塔街一带，找一排有窄门面、百叶窗和连续骑楼的店屋。门楣、柱脚、瓷砖、窗格和招牌会随街段变化。靠近有入口的门按 **E**，可以看到咖啡店的点单牌和餐具、服装店的衣架、书店的整排书脊。十类室内会复用布局，部分街段和远景建筑仍有重复。场景与现实的对照见 [地图说明](geography.md)。

| 南洋理工大学 | 圣淘沙 |
|---|---|
| [![The Hive](native/tuition.webp)](https://susanjay2004.github.io/equator-run/?place=ntu#map) | [![从缆车看海峡](native/beach.webp)](https://susanjay2004.github.io/equator-run/?place=cable-sentosa#map) |

城市以真实海岸、地形和路网为基础。骑楼下的光带、未来公交、空中交通和海湾上空的灯光编队属于 2070 年的设定。全岛分成 19 层、183,075 个数据块。地面近处优先载入树根、路缘和街道设施，远处保留简化轮廓。除了四季常青的树冠，路边还有草丛、花篱和灌木。车辆与行人按身份匹配相邻两帧的位置和转角，降低转弯时旁车的跳动。

「同步新加坡」按本地时刻换算 UTC+8，再按日期和地图位置计算太阳高度。天气取自新加坡降雨观测和两小时预报，匹配在本机进行。没有新鲜的附近观测时先用有效预报，都不可用时回到模拟天气。云层、积水、雷光和能见度经过画面设计，无法逐街还原真实天气。

[看 80 秒实机短片](https://github.com/SusanJay2004/equator-run/releases/download/v6.0.0/EquatorRun-6.0.0-Film.mp4)　[下载 48 张 PNG](https://github.com/SusanJay2004/equator-run/releases/download/v6.0.0/EquatorRun-6.0.0-Portraits.zip)　[性能和验证](testing.md)　[模型与材质来源](../THIRD_PARTY_NOTICES.md)

相册保留 UE 客户端原始截图。短片使用开发版的固定步长回放和专用机位剪辑，配乐《Sunline》由 OpenAI Sound 生成。短片帧率不能用于衡量电脑的实时性能。
