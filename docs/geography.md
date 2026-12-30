# 这座新加坡怎么建成

[全岛入口](places.md) · [GeoJSON 点位](places.geojson) · [建筑与光影](art-direction.md) · [Windows 下载](https://github.com/SusanJay2004/equator-run/releases/latest)

地图数据 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。衍生矢量数据库以 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。[素材与软件许可](../THIRD_PARTY_NOTICES.md) 逐项列出地形、植被、纹理和天气数据的来源及使用条件。

## 怎样对照真实地点

在游戏里按 **M** 打开地图，按 **F** 搜索中英文地名、路名或经纬度。按一次 **Enter** 结束输入，在结果列表里选中目的地，按 **E** 规划路线，或按 **Enter** 可直接前往。[全岛入口表](places.md) 同时提供检索词与地图坐标。下面几个例子能看出镜头位置和地标本身的区别。

| 入口 | 纬度 N | 经度 E | 到达后能看到什么 |
|---|---:|---:|---|
| 罗敏申路与 McCallum Street | 1.27869 | 103.84877 | 从街心看交叉路口、信号灯与过街天桥 |
| 鱼尾狮公园 | 1.28689 | 103.85449 | 从广场看喷水雕塑，左侧远望金沙 |
| 滨海湾金沙 | 1.28557 | 103.85411 | 从海湾西岸看三座酒店塔楼 |
| 金沙空中花园 | 1.28501 | 103.86114 | 在屋顶俯瞰海湾 |
| 新加坡环球影城 | 1.25677 | 103.82106 | 圣淘沙名胜世界入口广场与地球仪 |
| 西乐索海滩 | 1.25439 | 103.81331 | 海滩、近岸小岛和浅海 |
| 新加坡国立大学 | 1.30546 | 103.77252 | University Town 草坪与校名装置 |
| 南洋理工大学 | 1.34281 | 103.68291 | The Hive 外侧草坪 |
| 星耀樟宜 | 1.35995 | 103.98971 | 玻璃穹顶下的室内瀑布 |
| 旧禧街警察局 | 1.29067 | 103.84850 | 临街入口，游戏中从这里获释 |
| 吉宝南岸 | 1.26900 | 103.83532 | 风帆集市的餐饮摊位 |
| 布拉尼岛 | 1.25947 | 103.83791 | 雨庭与码头步道 |
| 德光岛公路 | 1.40908 | 104.07059 | 驾车落在岛上的路面 |
| 岬湾空军基地 | 1.40771 | 104.07125 | 步行落在虚构基地的入口 |
| 海燕 P-48 | 1.40825 | 104.07496 | 从跑道起飞 |
| 海峡巡航 | 1.25374 | 103.87627 | 直接进入飞行，在空中俯瞰港区 |

室内、高架、空中和水上的入口只在表里投影到经纬度。不同楼层的活动可以落在同一个平面坐标上。打开地图时，游戏会把车辆吸附到适合通行的位置。实际落点可能与表中参考点相差几米。

## 2070 年的城市

**禧街**　旧禧街警察局位于 140 Hill Street。可以对照[新加坡国家文物局的建筑记录](https://www.roots.gov.sg/places/places-landing/places/landmarks/police-heritage-trail/old-hill-street-police-station-140-hill-street)与[现址介绍](https://www.mddi.gov.sg/who-we-are/ohsps/)。游戏设想这座有彩窗的老建筑在 2070 年重新成为警署，拘留、没收涉案现金和获释都按剧情规则处理

**吉宝与布拉尼**　参考市区重建局关于[滨水社区](https://www.ura.gov.sg/land-planning/master-plan/master-plan-2025/regional-plans/central-region/vibrant-city-living-for-all/)与[南部岛屿休闲空间](https://www.ura.gov.sg/land-planning/master-plan/master-plan-2025/recreation-master-plan/funtastic-gems-in-the-central-region/)的资料。游戏保留港口起重机和码头岸线，在货场上布置骑行道、雨水花园、球场和熟食摊。具体设计见[南岸平面](../src/sg/southernPlan.ts)与[场景模型](../src/sg/southern.ts)

**德光岛**　公路、基地入口和跑道各有独立的传送点，方便开车、步行和起飞。海燕 P-48 和岬湾空军基地均为虚构设计，表中坐标只用于定位游戏场景

## v7.0.0 数据规模

| 加载后可检查的项目 | 数量 | 统计口径 |
|---|---:|---|
| 线状路径 | 202,055 | 含机动车道路、服务路、步道、栈桥、轨道、跑道等 |
| 非空名称 | 4,675 | 名称表去重，附属道路也可能有名称 |
| 地面区域 | 19,930 | 海岸陆地、内陆水域、植被、广场和其他地类 |
| 点状要素 | 50,444 | 包括过街点、信号灯、公交站、树木、路灯 |
| 建筑体块 | 133,732 | 已拆分裙楼、塔楼和穿楼通道，含创作体块，一栋建筑可由多个体块组成 |
| 通廊记录 | 5,631 | 车行净空影响的建筑记录，部分会拆为多个底层轮廓 |
| 抬升曲线 | 4,146 | 桥面与相连引道的局部高程下限 |
| 地图入口 | 157 | 由游戏的 [places.ts](../src/sg/places.ts) 直接导出，分为 13 组 |

可在安装项目依赖后复核。下面的命令读取发布数据，逐项核对入口 ID、点位坐标和两份索引文件，并按路径类型输出数量与长度。

```sh
node --import tsx tools/sg/locations.ts --check --stats
node --import tsx tools/geography/viaducts.ts --check
```

线条长度是平面折线之和。分隔道路的两个方向会分别计入，服务道路也可能贯穿建筑。请勿用这一数字推算现实道路总长或实际可通车里程。

## 门牌与室内

地图上的 157 处目的地之外，沿街还可以从门口走进建筑。[门牌生成器](../src/sg/doorways.ts)沿底层外墙寻找能落脚、靠近人行道的开间，避开共用墙、穿楼通道和专门建模的场馆。它在本版数据里登记了 186,566 个入口，分属 99,815 个建筑 ID。一栋带骑楼的楼里可以有好几家店。

| 门面所属的室内类型 | 入口数 | 门店举例 |
|---|---:|---|
| 公寓 | 92,544 | Botanic 63 |
| 餐厅、咖啡店 | 32,375 | Noir · Kopi Lab |
| 服饰、香氛、书店 | 35,962 | South Pier · Solstice · 远洋书局 |
| 电子商店、生活选物店 | 21,803 | Relay · 照相馆 |
| 酒店、写字楼大堂 | 3,882 | Edge Hotel · Robinson 77 |

这些数字统计游戏内的门牌。商号、楼层和家具摆放由游戏设定，十种室内共用一套[布局规则](../src/sg/street/plan.ts)。现实中的同址商家和户型可能完全不同。靠近入口按 **E** 进门。也可以打开暂停菜单的「城市生活」，从附近的门面里挑一家。

运行 `node --import tsx tools/sg/doorCount.ts` 可以重新计算全岛门牌，检查位置重叠和出门落脚点。室外还会加载路灯、柱子和交通工具，实机进出只做了[分区抽查](testing.md)。街上的短路缘允许轮胎跨越，路桩、护栏和高墙另行参与[车身碰撞](../src/sg/bumper.ts)。

## 从地理坐标到游戏坐标

模拟器以米为单位，原点在滨海湾附近。UE 场景使用厘米，随角色移动重设局部原点。局部投影取东为正 X、南为正 Z、高度为 Y。经纬度变换集中在 [atlas.ts](../src/sg/atlas.ts)，旋转镜头、行驶和寻路都直接使用米制坐标。

```text
x = (longitude − 103.852) × 111292
z = (1.286 − latitude) × 110575
```

地理坐标量化步长为 20 厘米。这个数描述存储精度。原始地图可能缺少高度、建筑分段和部分支路，岸线与建筑轮廓也经过简化。道路中心线保留了机动车道连接点。路宽优先使用标注值，资料不完整时按道路等级和车道数估算。城市把路径投影相交、共享真实节点和高低错层三种情况分开处理。行车方向、门廊间隙、车道宽度、碰撞外形和任务动线都为可玩性做过调整。

大部分建筑采用地面轮廓、楼层信息和分区材质生成。缺少高度时按楼层或建筑类别估算。重点建筑在这一层上单独建模。地标形状和现实有取舍，尤其是室内布局、远景轮廓、虚构商户、未来扩建、空中通道和地铁走向。地图没有接入 Google 影像、街景、实景三维瓦片或实时车辆位置，不适合现实导航。

## 公开数据与读法

打包数据可以直接从仓库下载。以下五个文件均使用 gzip 压缩，可用 [Node 读取器](../tools/sg/read.ts) 直接加载。

| 文件 | 内容和编码 |
|---|---|
| [singapore.sgmap](../assets/singapore.sgmap) | 解压后为 SG40。依次读取 UTF-8 名称表、带孔区域、建筑物、路径和点要素。数量与索引采用变长整数，坐标使用全局差分与 ZigZag。建筑高度和路宽以分米表示。 |
| [grades.sgg](../assets/grades.sgg) | SGP1 头和路径总数，随后按路径编号保存里程与最低高程。里程记录到厘米，高程记录到毫米。见 [profiles.ts](../src/sg/profiles.ts)。 |
| [passages.sgp](../assets/passages.sgp) | JSON 数组，每项含建筑序号、来源 ID、架空高度、屋顶高度和拆分后的底层多边形。尺寸单位为分米。 |
| [relief.sgh](../assets/relief.sgh) | SGH1 头，1,793 × 1,057 的局部地形网格，采样间隔 32 米，高度按 1/32 米存储。 |
| [vegetation.sgv](../assets/vegetation.sgv) | 4,096 × 2,560 网格，采样间隔 14 米。每像素高三位编码植被密度，低五位编码地表亮度。 |

[Sentosa 轨迹](../src/sg/sentosaLines.ts) 包含按 OpenStreetMap 数据重采样的线路和平面位置。缆绳垂度、轨道高度和运行时刻是游戏模型的一部分。

## 重制数据

游玩、编译和测试可直接使用仓库已包含的文件。只有需要重新提取底图时才需要 Python、原始数据和下列离线工具。重制会覆盖同名数据文件，建议在单独的检出目录操作。

1. 按 [requirements.txt](../tools/geography/requirements.txt) 安装依赖。把 [Geofabrik 地区摘录](https://download.geofabrik.de/asia/malaysia-singapore-brunei.html) 放到 `output/sg2070/sg261223.osm.pbf`。本版采用 2026-12-23 的 [PBF](https://download.geofabrik.de/asia/malaysia-singapore-brunei/malaysia-singapore-brunei-261223.osm.pbf)，SHA-256 为 `0ee602db030ee63049167d53266818ad3704d540e2425915a84edbbda4718d90`。上游可能轮换旧快照。
2. 下载 [Copernicus GLO-30](https://copernicus-dem-30m.s3.amazonaws.com/readme.html) 的 [N01E103](https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N01_00_E103_00_DEM/Copernicus_DSM_COG_10_N01_00_E103_00_DEM.tif) 和 [N01E104](https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N01_00_E104_00_DEM/Copernicus_DSM_COG_10_N01_00_E104_00_DEM.tif)，分别保存为同一目录下的 `N01E103.tif` 和 `N01E104.tif`。地形滤去孤立楼顶和树冠，平滑水岸与机场附近的坡度。
3. [WorldCover 提取器](../tools/geography/worldcover.py) 读取 2021 v200 的 N00E102 地类与 N01E103、N01E104 的 Sentinel-2 组合数据并缓存选区。大文件可预先保存为 `output/sg2070/WorldCover.tif`。保留相同区域和年份，便于比较。
4. 在项目根目录按下列顺序执行。桥梁求解使用路网与地形，生成净空后再切割裙楼，减少高架和底层外墙之间的冲突。

```sh
python -m pip install -r tools/geography/requirements.txt
python tools/geography/extract.py
python tools/geography/atlas.py
python tools/geography/relief.py
python tools/geography/biome.py
node --import tsx tools/geography/viaducts.ts
node --import tsx tools/sg/ceilings.ts
python tools/geography/passages.py
python tools/geography/airway.py
python tools/geography/tracks.py
node --import tsx tools/sg/locations.ts
```

表内统计反映本次发布数据。更换 OSM 日期可能改变几何、节点、数组顺序和道路编号。地点模型、公交停靠点、固定视角以及关卡路线都需要复查。压缩库版本也会影响字节结果。

## 气象和天空

- 新加坡时钟从设备时间换算到 UTC+8。[太阳位置](../src/sg/climate.ts) 按当地日期、时间与角色经纬度近似求解，参考 [NOAA 太阳计算公式](https://www.gml.noaa.gov/grad/solcalc/solareqns.PDF)。
- [雨量读数](https://data.gov.sg/datasets/d_6580738cdd7db79374ed3152159fbd69/view) 与 [两小时分区预报](https://data.gov.sg/datasets/d_3f9e064e25005b0e42969944ccaf2e7a/view) 来自新加坡公共数据接口。正常同步时每五分钟更新。客户端按游戏中所在位置匹配，优先使用 7.4 公里内、距当前不足 20 分钟的有效雨量记录，然后考虑当前时段的分区预报。无需读取电脑的位置。
- 两个来源都无效时，界面标明「离线模拟」。云层、能见度、路面积水、闪电、彩虹和雨滴由渲染器合成。降雨范围和强度与街头实际体验可能有差异。
- 月球、月相和五颗亮行星使用 [Astronomy Engine](https://github.com/cosinekitty/astronomy)。月面纹理来自 [NASA CGI Moon Kit](https://science.nasa.gov/svs/cgi-moon-kit/)。为便于在街景中辨认，月球视直径约放大到 1.74 倍。背景星野为艺术效果。
