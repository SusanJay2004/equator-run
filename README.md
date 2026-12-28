# 赤道 2070 · Equator Run

**[下载 Windows 版](https://github.com/SusanJay2004/equator-run/releases/download/v6.0.0/EquatorRun-6.0.0-Setup.exe)**　[看 80 秒实机短片](https://susanjay2004.github.io/equator-run/docs/native/island.mp4)　[查地图](https://susanjay2004.github.io/equator-run/#map)　[离线安装包](https://github.com/SusanJay2004/equator-run/releases/tag/v6.0.0)

[![罗敏申路，雨刚停。点击打开实机相册](docs/native/cover.jpg)](https://susanjay2004.github.io/equator-run/#frames)

有人买断了新加坡的电台。午夜一到，所有频道都会停播。米娅知道最后一卷录音藏在哪儿，她让林岚过桥去金沙见面。

在主菜单选「赤道电台」开始故事。想先试车就按 **Enter**，橙色的游隼 GT 停在路边。按 **F** 上车，沿罗敏申路开出去。路口太挤，按 **B** 换摩托。

## 先去哪儿

| [牛车水](https://susanjay2004.github.io/equator-run/?place=chinatown#map) | [圣淘沙](https://susanjay2004.github.io/equator-run/?place=cable-sentosa#map) | [南洋理工大学](https://susanjay2004.github.io/equator-run/?place=ntu#map) |
|:---:|:---:|:---:|
| [![登婆街的灯笼](docs/native/quake.webp)](https://susanjay2004.github.io/equator-run/?frame=quake#frames) | [![缆车上看海峡](docs/native/beach.webp)](https://susanjay2004.github.io/equator-run/?frame=beach#frames) | [![The Hive](docs/native/tuition.webp)](https://susanjay2004.github.io/equator-run/?frame=tuition#frames) |
| `chinatown` | `cable-sentosa` | `ntu` |

按 **M** 打开地图，按 **F** 输入表里的词或用 **Ctrl+V** 粘贴。按一次 **Enter** 确认检索，再按一次出发。想自己开过去，第二次改按 **E** 导航。

路边看见商店或大堂的入口，走近按 **E**。也可以按 **Tab** 选「城市生活」直接进店。公寓从大堂坐电梯上楼。

## 拍一张

[![林岚](docs/native/lan.webp)](https://susanjay2004.github.io/equator-run/?frame=lan#frames)

**1–4** 换人，**C** 换衣服，**T** 选天气和时间。按 **P** 进入摄影模式，按 **1** 拍特写，**2** 留出街景，**3** 拍全身。**F** 调光圈，**R** 复位，**空格** 保存。

[哈米](https://susanjay2004.github.io/equator-run/?frame=hami#frames) · [米娅](https://susanjay2004.github.io/equator-run/?frame=mia#frames) · [沈渡](https://susanjay2004.github.io/equator-run/?frame=shen#frames) · [下载 48 张原始截图](https://github.com/SusanJay2004/equator-run/releases/download/v6.0.0/EquatorRun-6.0.0-Portraits.zip)

## 安装和联机

用 64 位 Windows，预留 **18 GB**。先下载上方的安装器，游戏本体约 7.18 GB，装好后占约 9.35 GB。运行安装目录下的 **Equator.exe**，或在安装完成页创建桌面快捷方式。

离线安装时，把同版安装器和 `.zip.001` 至 `.zip.022` 共 22 卷放在同一目录，再运行安装器。需要核对下载文件时可查 [SHA-256 清单](https://github.com/SusanJay2004/equator-run/releases/download/v6.0.0/SHA256SUMS.txt)。遇到显卡兼容问题可以选 **DX11 兼容启动**。

安装器未做 Windows 代码签名。可以在下载目录打开 PowerShell 核对文件，结果应与 [发行清单](https://github.com/SusanJay2004/equator-run/releases/download/v6.0.0/SHA256SUMS.txt) 一致。

```powershell
Get-FileHash .\EquatorRun-6.0.0-Setup.exe -Algorithm SHA256
```

首次启动时，Windows 可能询问是否允许网络访问。单人游玩无需开放入站连接。旧网页存档不会自动导入，Windows 版存档保存在 `%LOCALAPPDATA%\Equator\Saved\SaveGames`。

同一局域网最多 8 人。按 **L** 创建房间，选择本机的局域网地址，把邀请码单独发给队友。对方复制整段，按 **L** 选「从剪贴板加入」。单人游玩可以离线，实况天气有网络时取自新加坡公共数据。

[完整按键和存档](快速开始.txt) · [150 个地点](docs/places.md) · [地图来源](docs/geography.md) · [人物与街景](docs/art-direction.md) · [实测记录](docs/testing.md) · [构建 UE5 工程](docs/build.md)

地图数据 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。短片配乐《Sunline》用 Sound 生成。[引擎、字体与素材许可](THIRD_PARTY_NOTICES.md)
