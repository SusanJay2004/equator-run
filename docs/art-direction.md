# 雨停以后，沿罗敏申路走一圈

[![林岚与雨后的罗敏申路](native/cover.webp)](https://susanjay2004.github.io/equator-run/#frames)

按 **T** 选「落日」和「雨过天晴」，从罗敏申路的巴士站走到骑楼下

站在阴影里，林岚的脸上有一层冷色的天光。往前半步，斜阳勾出刘海的轮廓。换成哈米，退到橱窗边，招牌就会映在他夹克的滚边上

## 看近一点

| [林岚](https://susanjay2004.github.io/equator-run/?frame=lan#frames) | [哈米](https://susanjay2004.github.io/equator-run/?frame=hami#frames) |
|---|---|
| ![林岚侧光近景](native/lan.webp) | ![哈米与街边橱窗](native/hami.webp) |
| [米娅](https://susanjay2004.github.io/equator-run/?frame=mia#frames) | [沈渡](https://susanjay2004.github.io/equator-run/?frame=shen#frames) |
| ![米娅](native/mia.webp) | ![沈渡](native/shen.webp) |

用 **1–4** 换人，按 **C** 看穿搭，**P** 进摄影模式

- **1** 拍人像，按 **F** 在 f/1.8、f/2.8、f/4 和 f/8 之间切换，焦点跟随眼睛
- **2** 把街景留在身后，**3** 拍全身
- **R** 回到自由镜头，靠近一点看夹克的拉链、耳坠和下眼睑

四张脸各从一份原创虚构成人的美术参考开始。先拟合 478 个人脸关键点，再用 [头部网格](../Native/Forge/head.py) 和 [五官组件](../Native/Forge/features.py) 处理眼窝、角膜、眼睑、唇缘、牙齿和睫毛。皮肤使用 UE 的次表面散射配置，额头、眼周、鼻翼和唇部各有不同的纹理与反光。照片里的背景虚化来自引擎镜头。

| 导入用的高精度模型 | 头部三角形 | 发丝曲线 | 曲线控制点 |
|---|---:|---:|---:|
| 林岚 | 194,496 | 102,110 | 3,496,622 |
| 哈米 | 198,336 | 164,420 | 2,113,261 |
| 米娅 | 194,496 | 116,300 | 4,538,960 |
| 沈渡 | 198,336 | 126,630 | 2,486,236 |

表中是素材包内四组头部与 Groom 文件的计数。根据距离、场景、是否佩戴头盔和显卡支持，实际画面会切换模型。在支持发丝渲染的设备上，近景使用分束梳理的曲线，发际线和鬓角另加细发。兼容渲染用三档发片，分别有 8,240、3,530 和 1,430 束。详见 [发丝](../Native/Forge/strands.py)、[发片](../Native/Forge/carding.py) 和 [游戏内切换逻辑](../Native/Equator/Source/Equator/CastMember.cpp)。

## 让人动起来

四位主角每人有 13 个表情通道。[视线控制](../Native/Sim/regard.ts) 决定看向谁，[表情系统](../Native/Equator/Source/Equator/FacialPerformance.h) 让眉毛、眼睑、鼻翼和嘴角跟着呼吸、说话和运动改变。坐上双层巴士，隔着一排座椅也能看到乘客的眼镜、发际线和眼神

让沈渡沿集装箱跑一段，从侧面看他怎么迈步。后脚蹬离地面，鞋跟先收回来，膝盖再向前。脚落在身下时，膝盖留着一点弯，后摆的手肘低于肩膀。绕到背后，长外套的两片下摆跟着左右腿交替扬起

跑姿参考 [IAAF 短跑分解图](https://indianathletics.in/wp-content/uploads/2021/02/IAAF-Run-Jump-Throw.pdf#page=21)。游戏里可以对照[步幅](../src/sg/stride.ts)、[关节求解](../src/sg/walkRig.ts)、[居民的动作](../src/sg/parade.ts)和[衣摆与腿部的间距检查](../Native/Tests/coat.test.ts)

衣橱有 32 套日常造型和 38 套运动及专用造型。骑车遇到雨，头盔会替脸挡掉一部分雨水。走进店里，[脸和外套各自晾干](../Native/Sim/weathering.ts)，取景暂停也会暂停这个过程

## 把相机降到水面

[![自由泳的换气和水面反光](native/swell.webp)](https://susanjay2004.github.io/equator-run/?frame=swell#frames)

在圣淘沙下水，把镜头转到泳者侧面。肩膀随身体一起转，一侧的手臂提肘向前，另一侧在水下划过。换气时脸转向一边，手指入水后，水圈留在身后

动作参考 [Prescot 游泳俱乐部的分解图](https://www.prescotswimmingclub.org/Area3/Front_crawl_diagrams.pdf)和 [U.S. Masters Swimming 的自由泳教学](https://www.usms.org/fitness-and-training/articles-and-videos/articles/how-to-swim-freestyle)。[游戏里的自由泳](../src/sg/crawl.ts)把移臂、打腿和换气排在同一套节奏里

改开快艇，贴近船尾看两个螺旋桨后面的白浪，再从高处看急转弯留下的弧线

引擎会记下[手脚入水和船身经过的位置](../Native/Equator/Source/Equator/WakeTrace.cpp)。[海面材质](../Native/Forge/Shaders/Sea.ush)结合浪向、水深、风雨和这段轨迹，决定反光、泡沫和近岸水色

## 往街角走

[![宝塔街夜景](native/quake.webp)](https://susanjay2004.github.io/equator-run/?place=pagoda#map)

在宝塔街一带，找一排有窄门面、百叶窗和连续骑楼的店屋。门楣、柱脚、瓷砖、窗格和招牌会随街段变化。靠近有入口的门按 **E**，可以看到咖啡店的点单牌和餐具、服装店的衣架、书店的整排书脊。十类室内会复用布局，部分街段和远景建筑仍有重复。场景与现实的对照见 [地图说明](geography.md)。

| 南洋理工大学 | 圣淘沙 |
|---|---|
| [![The Hive](native/tuition.webp)](https://susanjay2004.github.io/equator-run/?place=ntu#map) | [![从缆车看海峡](native/beach.webp)](https://susanjay2004.github.io/equator-run/?place=cable-sentosa#map) |

城市以真实海岸、地形和路网为基础。骑楼下的光带、未来公交、空中交通和海湾上空的灯光编队属于 2070 年的设定。全岛分成 21 层，共 184,100 条分块记录。低空飞越德光岛，远处能看到连片的树冠，降落后才会载入近处的树根、路缘和街道设施

| 吉宝南岸 | 新加坡海峡 |
|---|---|
| [![风帆集市的熟食摊](native/keppel.webp)](https://susanjay2004.github.io/equator-run/?place=keppel-walk#map) | [![海燕 P-48 飞越海峡](native/takeoff.webp)](https://susanjay2004.github.io/equator-run/?place=petrel-bay#map) |

「同步新加坡」按本地时刻换算 UTC+8，再按日期和地图位置计算太阳高度。天气取自新加坡降雨观测和两小时预报，匹配在本机进行。没有新鲜的附近观测时先用有效预报，都不可用时回到模拟天气。云层、积水、雷光和能见度经过画面设计，无法逐街还原真实天气。

[看 80 秒实机短片](https://github.com/SusanJay2004/equator-run/releases/download/v7.0.0/EquatorRun-7.0.0-Film.mp4)　[下载 48 张 PNG](https://github.com/SusanJay2004/equator-run/releases/download/v7.0.0/EquatorRun-7.0.0-Portraits.zip)　[性能和验证](testing.md)　[模型与材质来源](../THIRD_PARTY_NOTICES.md)

相册保留 UE 客户端原始截图。短片使用开发版的固定步长回放和专用机位剪辑，配乐《Sunline》由 OpenAI Sound 生成。短片帧率不能用于衡量电脑的实时性能。
