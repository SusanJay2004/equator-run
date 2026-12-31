# 从源码重建 Windows 客户端

只想玩的话，运行 [Windows 安装器](https://github.com/SusanJay2004/equator-run/releases/download/v8.0.0/EquatorRun-8.0.0-Setup.exe) 即可。以下步骤适合改模型、改街景或复现测试的人。

## 先准备

这一版用的是 Windows x64、UE 5.9.0、Visual Studio 2022 的 MSVC 14.44、Windows SDK 10.0.26100.0 和 Node.js 24。引擎由开发者通过 Epic 安装并接受相应许可。需要 Win64 构建支持和 C++ 游戏开发工具。安装器和启动器的编译还要用到系统中的 .NET Framework 4.8。游戏内置的 Node.js 只运行本地模拟，构建时请在 PATH 中准备好自己的 Node.js 与 npm。

同一版的三样东西要配套使用。

| 取得内容 | 用途 |
|---|---|
| [v8.0.0 源码](https://github.com/SusanJay2004/equator-run/tree/v8.0.0) | 客户端 C++、导入器、模拟代码、地图源数据与测试 |
| [v8.0.0 安装完的游戏](https://github.com/SusanJay2004/equator-run/releases/download/v8.0.0/EquatorRun-8.0.0-Setup.exe) | 复用已分块的岛屿、环境音效、字库和运行时 |
| [Studio.zip](https://github.com/SusanJay2004/equator-run/releases/download/v8.0.0/EquatorRun-8.0.0-Studio.zip) | 角色、车辆、材质等模型与纹理输入。保留压缩包，脚本会校验并解压 |

构建会在工作目录写入几份完整地图、编译中间文件和着色器缓存。请另留一块空目录，建议预留 80 GB。引擎和编译器另计。示例使用 PowerShell，在仓库根目录执行。根据本机位置更改前四行。

```powershell
$engine = "$env:USERPROFILE\Epic Games\UE_5.9"
$client = 'D:\Games\Equator Run 2070'
$kit = "$env:USERPROFILE\Downloads\EquatorRun-8.0.0-Studio.zip"
$studio = 'D:\EquatorDev'
npm ci
npm --prefix Native ci
npm run check
npm run smoke
$argsStudio = @{Client=$client; Art=$kit; Studio=$studio; Engine=$engine}
& .\Native\Forge\Studio.ps1 @argsStudio
```

`Studio.ps1` 校验 [素材包 SHA-256](../Native/Art/Studio.json)，复制客户端中的 `IsleData`，从仓库编译编辑器模块，导入材质与模型，构建 Development 版。第一次导入后如果构建被打断，可用 `& .\Native\Forge\Studio.ps1 @argsStudio -Resume` 复用已校验的同一套输入。脚本不会把不相干的非空目录当成新工程。

- 编辑器工程位于 `$studio\Equator\Equator.uproject`。源码以仓库中的 `Native\Equator` 为准，编译会同步到这里。
- 可玩版本位于 `$studio\Builds\Windows\Equator.exe`。
- 编译与导入日志位于 `$studio\Logs`，烘焙缓存位于 `$studio\DDC`。
- 默认入口是引擎的 Entry 关卡。游戏模式创建场景，运行时按位置加载地形、道路与建筑。在编辑器里打开空关卡看不到全岛。

如果只想测试岛屿数据，可以先用 `-PrepareOnly` 提取素材和运行时，随后用 `-Resume` 继续。这个步骤也会检查本机 UE 路径。

## 改了什么，重建哪里

`Native/Equator/Source/Equator` 负责 UE 场景、骨骼、灯光、声音与输入。`EquatorForge` 是编辑器导入模块。`Native/Sim` 与 `src/sg` 负责城市模拟、导航、剧情和活动。`Native/Forge` 把这部分代码打成随游戏分发的本地进程。游戏帧数据走匿名管道，单人模式不需要启动网站或本地 HTTP 服务。

```powershell
$build = @{Studio=$studio; Engine=$engine}
$env:EQUATOR_WORK = "$studio\Work"
$env:EQUATOR_CONTENT = "$studio\Equator\Content"
$env:EQUATOR_NODE = "$studio\Node24"

# 改动 C++ 后编译。改动导入器或资产时用上面的 -Resume 重新导入。
& .\Native\Forge\Build.ps1 @build -Task Editor
& .\Native\Forge\Build.ps1 @build -Task Game
& .\Native\Forge\Build.ps1 @build -Task Cook

# 已经有 Development 包时，只更新并检查模拟代码。
node Native/Forge/compile.mjs runtime
Copy-Item -LiteralPath "$env:EQUATOR_CONTENT\Runtime\equator.cjs","$env:EQUATOR_CONTENT\Runtime\tea-worker.cjs" -Destination "$studio\Builds\Windows\Equator\Content\Runtime"
```

`Native/Forge/Studio.ps1` 用于再导入这一版的美术输入。它会保留发行版的地图分块。若想修改地图本身，先看 [地理数据和简化规则](geography.md) 以及 `tools/geography`。引擎二进制、地图提取用的原始卫星栅格、开发机录制的管线跟踪和编译缓存不随 Git 仓库分发。

## 回归测试

在上面的 PowerShell 会话继续。若跳过了编译示例，先执行 `$env:EQUATOR_WORK = "$studio\Work"`。

```powershell
$env:EQUATOR_LONG = '1'
npm run verify
node Native/Forge/compile.mjs tool kerbSweep
node Native/Forge/compile.mjs tool chaseLoop
node Native/Delivery/TestRuntime.mjs "$studio\Builds\Windows" --routes
node tools/guide.mjs
```

`npm run core` 检查通用模拟，`npm test` 还会读取已导入的人物和地图数据

[车门与路边站位](../Native/Forge/kerbSweep.ts)逐站加载普通车流。在每处步行或驾车入口附近观察 9 秒，对速度不超过 4.85 米/秒的车辆从两侧找站位。跳过巴士，同一处只抽取同一辆车一次。最后一行按左右两侧分别列出能站人、能选中目标、能完成动作规划和被挡住的次数。这个检查不播放动画，人物动作另见[回放测试](../Native/Tests/takeover.test.ts)

[抢车和脱身](../Native/Forge/chaseLoop.ts)从五条公路的固定车位出发，检查星级变化、追兵、召车限制和脱身后的两次交车。脚本用输入帧推进模拟，不读写玩家存档。更新道路数据后先核对脚本里的路段编号、道路名称和距离

`TestRuntime.mjs` 只调用指定游戏目录里的模拟程序，另建临时存档。可以在试装目录上用同样的命令复测

| 参数 | 实际走过的路线 |
|---|---|
| 不加参数 | 20 个目的地，包括德光岛公路、基地、跑道、空中巡航和禧街。用玩家输入换人、切枪、收枪、开车环视，进出十种室内，重启后读档并进入第一章 |
| `--all` | 扩展至地图上的 157 个目的地 |
| `--routes` | 在全岛检查的基础上逐一选择票务项目，确认能进入和退出 |
| `--routes --laps=12` | 同一个模拟进程连续跑十二圈，最后重启一次检查存档 |

这些命令无需图形界面。要看实际画面，运行下方的 `CheckGraphics.ps1`

`tools/guide.mjs` 在本机 Chrome 或 Edge 里离线检查下载页，也可以通过 `CHROME_PATH` 指定 Chromium 的位置。要连同发行文件一起核对，把 `EQUATOR_CHECKSUMS` 设为 `SHA256SUMS.txt` 的完整路径，并将 `install.txt` 和 `EquatorRun-Windows.channel` 放在同一目录。脚本会比对下载页上安装器与升级器的指纹，从两份清单重新计算分卷大小、各版本补丁下载量和临时可用空间，核对网页与 README

UE 测试在 Development 客户端执行。第三条命令从日志中列出每一项结果。

```powershell
$exe = "$studio\Builds\Windows\Equator\Binaries\Win64\Equator.exe"
$flags = @('-EqUnit','-NullRHI','-unattended','-NoSound','-NoSplash','-NoP4','-NoAnalytics','-ExecCmds="Automation RunTests Equator;Quit"','-TestExit="Automation Test Queue Empty"',('-abslog="{0}\Logs\units.log"' -f $studio))
$run = Start-Process -FilePath $exe -WorkingDirectory (Split-Path $exe) -ArgumentList $flags -PassThru -Wait -WindowStyle Hidden
Select-String -LiteralPath "$studio\Logs\units.log" -Pattern 'Test Completed|TEST COMPLETE|: Error:'
if ($run.ExitCode -ne 0) { throw 'UE tests failed' }
```

可选的离线几何检查使用 Python 3.12、NumPy、SciPy 和 Pillow。已有的人像关键点在 `Native/Art/Fit`。安装器和分卷测试只需标准库、Windows 和上面的编译工具。

```powershell
python -m unittest discover -s Native/Tests -p "*_test.py" -v
python -m unittest discover -s Native/Delivery -p "*_test.py" -v
& .\Native\Delivery\TestSetup.ps1
```

## 比较同一路段的帧时间

用接上电源的电脑，等其他编译和渲染任务结束，再运行 [TestPacing.ps1](../Native/Delivery/TestPacing.ps1)。需要打包好的 Development 版，脚本会在输出目录下新建单独的测试目录

```powershell
& .\Native\Delivery\TestPacing.ps1 -Client "$studio\Builds\Windows" -Output "$studio\Work"
```

开头的 `Results` 后面是本次目录。随时可以用 `-Report` 加这个路径重读逐帧 CSV，无需重启游戏。每段分别保留日志和最后一张游戏画面

| 回放 | 760 | 761 | 762 | 766 |
|---|---|---|---|---|
| 视角 | 沿街跑步 | 车后跟拍 | 摩托 | 驾驶室 |

1440p 使用自动渲染比例，1080p 固定 100%。脚本去掉每段记录开头的 80 帧，按剩下 584 帧的实际总耗时计算 FPS。P95 从快到慢取第 555 帧，最后一列统计超过 1/30 秒的帧数。四段回放都按住加速和前进，遇到路口、行人或墙面时照常发生碰撞

## 生成 Shipping 版

准备发布新模型后，可带 `-logPSO` 参数运行 Development 客户端，走遍常用街区和角色机位，正常退出，再执行 `& .\Native\Forge\BundlePipelines.ps1 @build -Format SM6`。此步骤需要本机记录。它只影响预热覆盖，不影响能否生成游戏。

```powershell
$build = @{Studio=$studio; Engine=$engine}
& .\Native\Forge\Build.ps1 @build -Task Ship
& .\Native\Forge\Build.ps1 @build -Task Release
Copy-Item -LiteralPath '.\快速开始.txt' -Destination "$studio\Shipment\Windows"
& .\Native\Delivery\BuildLauncher.ps1 -Output "$studio\EquatorRun-Upgrade.exe"
Copy-Item -LiteralPath "$studio\EquatorRun-Upgrade.exe" -Destination "$studio\Shipment\Windows\Equator.exe" -Force
node Native/Delivery/TestRuntime.mjs "$studio\Shipment\Windows" --routes
node Native/Delivery/TestClimate.mjs "$studio\Shipment\Windows"
& .\Native\Delivery\CheckGraphics.ps1 -Client "$studio\Shipment\Windows" -Api dx12
& .\Native\Delivery\CheckGraphics.ps1 -Client "$studio\Shipment\Windows" -Api dx11 -Quality 1

$out = "$studio\Export\8.0.0"
python Native/Delivery/pack.py "$studio\Shipment\Windows" $out --version 8.0.0
& .\Native\Delivery\BuildSetup.ps1 -Folder $out
```

图像检查默认直接运行指定目录里的游戏进程。要连同启动器一起检查，给 `CheckGraphics.ps1` 加 `-Launcher`。这会联系正式更新渠道，请使用独立试装目录。脚本会确认启动器只为本轮档案启动一个游戏进程

每轮从一份全新存档出发，按游戏里的按键顺序拍下 21 张 PNG。第一行的 `Profile` 是输出目录。打开其中的 `review.html`，点图看原尺寸，留意头发边缘、方向盘上的手、行人的脚和街口贴图

图下的文字和 `capture.csv` 的 `Scene` 列标的是预定机位。脚本会检查退出码、图片尺寸、数量和重复文件。驾驶途中仍可能碰车、触发追捕或被带到警局，复测时请看图核对地标，偏航时保留当轮画面再跑一遍。天气检查在本地模拟服务中断，可以断网重跑

输出路径用新的空目录。分卷清单 `install.txt` 会嵌入安装器。每次编译的文件指纹可能不同，离线测试时请把自己生成的一整套放在同一目录

## 验证增量更新

普通玩家只需[按现有版本选入口](../README.md#出发前)。复测开发版用 `npm run verify`，复测更新链路用下面的命令

```powershell
python -m unittest discover -s Native/Delivery -p "*_test.py" -v
```

测试会在临时目录里生成两份小安装、测试密钥和只监听本机的下载服务。模拟游戏运行、离线、下载中断和提交中断，再检查是否能从上次位置继续，原有存档与截图是否完好。正式启动器不含测试下载地址的开关

[启动器](../Native/Delivery/GameStart.cs)在进入游戏前检查公开的 `EquatorRun-Windows.channel`。启动器和模拟脚本的 SHA-256 共同标识安装版本。签名有效且有匹配版本时，[下载器](../Native/Delivery/UpdateTransfer.cs)才会请求对应的 `.eqd` 分卷。下载后先校验原文件，在同一磁盘拼好新文件，校验通过再逐项替换，启动器排在最后。断电时，[事务记录](../Native/Delivery/InstallDelta.cs)用于区分需要撤销的替换和已经完成的更新

如果要为自己的发行版制作更新，需先为它设置独立的下载地址、版本号和自己的签名公钥。正式渠道的公钥随仓库提供，私钥只留在发布者手中。首次发布前即可用 [delta.py](../Native/Delivery/delta.py) 记录分块大小和指纹，供下一版生成增量包

```powershell
python Native/Delivery/delta.py basis "$studio\Shipment\Windows" "$out\install.txt" "$studio\8.0.0.eqbase"
```

每个受支持的起始版本保留一份 `.eqbase`。下一版在全量打包后用 `delta.py build` 传入新版目录、新清单、输出目录和这些基线。核对各分卷，再用 [SignChannel.ps1](../Native/Delivery/SignChannel.ps1) 签发频道清单。校验通过后，将签名清单和对应分卷随同一个版本发布。保留旧版基线就能跨版本升级，不需要在本机保留旧安装

[发行版实测记录](testing.md)　[人物与街景](art-direction.md)　[第三方素材及软件](../THIRD_PARTY_NOTICES.md)
