# 赤道 2070 · Equator Run

**[开始游戏](https://susanjay2004.github.io/equator-run/)**　[下载 v5.0.0 离线包](https://github.com/SusanJay2004/equator-run/releases/download/v5.0.0/Equator-Run-v5.0.0.zip)　[看 48 秒实机短片](https://susanjay2004.github.io/equator-run/film/)

[![罗敏申路上的四位主角，点图进入游戏](docs/screens/team.jpg)](https://susanjay2004.github.io/equator-run/?look=street#street)

开场在罗敏申路，按 **Enter** 自由漫游。按 **F** 下车，沿街走一小段。看到门口的 **OPEN** 或 **LOBBY** 就靠近按 **E**。

## 进店看看

点图可以直接从这里开始。咖啡店在街边，公寓在四楼。进大堂找电梯，靠近按 **E** 上楼。想出门按 **Esc**。

| [KOPI LAB 咖啡店](https://susanjay2004.github.io/equator-run/?look=street#inside-kopi) | [BOTANIC 63 公寓](https://susanjay2004.github.io/equator-run/?look=midnight#inside-botanic-63) |
| --- | --- |
| [![咖啡店里的双人卡座](docs/screens/kopi.jpg)](https://susanjay2004.github.io/equator-run/?look=street#inside-kopi) | [![公寓的客厅](docs/screens/apartment.jpg)](https://susanjay2004.github.io/equator-run/?look=midnight#inside-botanic-63) |

附近还有 [NOIR 餐厅](https://susanjay2004.github.io/equator-run/#inside-noir)、[远洋书局](https://susanjay2004.github.io/equator-run/#inside-bookshop) 和 [ROBINSON 77 大堂](https://susanjay2004.github.io/equator-run/#inside-robinson-77)。游戏里按 **Tab → 城市生活** 能找附近的门牌。室内按店型和地址布置，一些建筑共用相同的户型。

## 上路

| [纸鸢 900R](https://susanjay2004.github.io/equator-run/?look=sunset#robinson) | [林岚 · 鱼尾狮公园](https://susanjay2004.github.io/equator-run/?look=lagoon#merlion) |
| --- | --- |
| ![罗敏申路的摩托](docs/screens/kite.jpg) | ![林岚](docs/screens/portrait.jpg) |

- **B** 叫摩托，**F** 上下车，**G** 打开车库，**V** 换视角。追捕和活动期间不能叫摩托。
- 徒步时移动鼠标就能转头。**WASD** 前后移动和横移，按住 **Shift** 冲刺、**K** 慢走。**O** 锁定或释放鼠标。开车时按住鼠标拖动环视。
- **1–4** 换角色。按 **C** 打开角色页，**空格** 看脸部特写，**V** 看背面。拖动鼠标转个角度，按 **Tab** 试衣服。
- 走近行人按 **E** 打招呼。左键出拳，按 **Q** 拔枪后右键瞄准、左键射击。伤人会引来巡警。画面设置里可以关闭血迹。
- 按 **M** 找地点，**E** 导航，**Enter** 直接过去。**T** 换天气或恢复新加坡时间，**P** 拍照。按 **/** 看完整操作。

想去远一点的地方，可以从[南洋理工](https://susanjay2004.github.io/equator-run/?look=street#ntu)往东开到[国大](https://susanjay2004.github.io/equator-run/?look=lagoon#nus)，再过桥去[圣淘沙](https://susanjay2004.github.io/equator-run/?look=sunset#sentosa)。[全岛地点表](docs/places.md)里的地名也能直接点开。

## 跟朋友一起玩

网页可以直接单人玩。两到八个人在同一个局域网里，房主解压[离线包](https://github.com/SusanJay2004/equator-run/releases/latest)，装好 Node.js 22 或更新版本，在 Windows 双击 `联机开房.cmd`，其他系统运行 `node room.cjs --lan`。把窗口里的好友入口发给同网的朋友。进游戏按 **L** 看房间，关掉终端就散房。

单人离线玩只要解压后打开 `index.html`。推荐用开启硬件加速的 Chrome 或 Edge，需要 WebGL 2。双显卡笔记本还可以试 `独显启动.cmd`。它用单独的浏览器目录，换入口前先在「设置 → 存档」导出进度。[启动和存档说明](快速开始.txt)

## 从源码运行

```sh
git clone --depth 1 https://github.com/SusanJay2004/equator-run.git
cd equator-run
node room.cjs --prepare
```

有 Node.js 22 或更新版本就能生成 `dist/index.html`，用浏览器打开即可。以后执行 `git pull`，再跑一次 `node room.cjs --prepare` 更新本地页面。Windows 的 `独显启动.cmd` 会自动做这一步。

修改代码时，执行 `npm ci`，再用 `npm run dev` 启动 `http://127.0.0.1:4173/`。`npm run verify` 检查类型、跑单元测试并构建。完整浏览器回归使用本机 Chrome，运行 `npm run test:all`。[本版测试记录](docs/testing.md)

地图根据开放地理数据制作，商户、房间和未来街景为虚构。地图数据 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，衍生数据库按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。[地理数据说明](docs/geography.md) · [模型与光影](docs/art-direction.md) · [第三方资料与许可](THIRD_PARTY_NOTICES.md)

[同一地点的昼夜对照](https://susanjay2004.github.io/equator-run/gallery/) · [1080p 实机原片](https://github.com/SusanJay2004/equator-run/releases/download/v5.0.0/Equator-Run-2070.mp4) · [18 张 4K 壁纸](https://github.com/SusanJay2004/equator-run/releases/download/v5.0.0/Singapore-2070-4K.zip)
