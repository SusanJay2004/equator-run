# 从源码重建 Windows 客户端

只想玩的话，运行 [Windows 安装器](https://github.com/SusanJay2004/equator-run/releases/download/v6.0.0/EquatorRun-6.0.0-Setup.exe) 即可。以下步骤适合改模型、改街景或复现测试的人。

## 先准备

这一版用的是 Windows x64、UE 5.9.0、Visual Studio 2022 的 MSVC 14.44、Windows SDK 10.0.26100.0 和 Node.js 24。引擎由开发者通过 Epic 安装并接受相应许可。需要 Win64 构建支持和 C++ 游戏开发工具。安装器的编译另外用到系统中的 .NET Framework 4.8。游戏内置的 Node.js 只运行本地模拟，构建时请在 PATH 中准备好自己的 Node.js 与 npm。

同一版的三样东西要配套使用。

| 取得内容 | 用途 |
|---|---|
| [v6.0.0 源码](https://github.com/SusanJay2004/equator-run/tree/v6.0.0) | 客户端 C++、导入器、模拟代码、地图源数据与测试 |
| [v6.0.0 安装完的游戏](https://github.com/SusanJay2004/equator-run/releases/download/v6.0.0/EquatorRun-6.0.0-Setup.exe) | 复用已分块的岛屿、环境音效、字库和运行时 |
| [Studio.zip](https://github.com/SusanJay2004/equator-run/releases/download/v6.0.0/EquatorRun-6.0.0-Studio.zip) | 角色、车辆、材质等模型与纹理输入。保留压缩包，脚本会校验并解压 |

构建会在工作目录写入几份完整地图、编译中间文件和着色器缓存。请另留一块空目录，建议预留 80 GB。引擎和编译器另计。示例使用 PowerShell，在仓库根目录执行。根据本机位置更改前四行。

```powershell
$engine = "$env:USERPROFILE\Epic Games\UE_5.9"
$client = 'D:\Games\Equator Run 2070'
$kit = "$env:USERPROFILE\Downloads\EquatorRun-6.0.0-Studio.zip"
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
node Native/Delivery/TestRuntime.mjs "$studio\Builds\Windows" --routes
node tools/guide.mjs
```

`npm run core` 运行通用模拟测试。`npm test` 运行依赖导入数据的用例。`--routes` 直接启动已打包的模拟进程，检查地图、票务、室内、存档与故事衔接。要检查多次往返时应用是否稳定，可在 `--routes` 后加 `--laps=12`。前 12 圈共用一个模拟进程，最后重启一次检查存档。运行期间无需打开图形界面。

`tools/guide.mjs` 离线检查下载页，依赖本机 Chrome 或 Edge，也可通过 `CHROME_PATH` 指定 Chromium 的路径。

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
python -m unittest Native/Delivery/delivery_test.py -v
& .\Native\Delivery\TestSetup.ps1
```

## 生成 Shipping 版

准备发布新模型后，可带 `-logPSO` 参数运行 Development 客户端，走遍常用街区和角色机位，正常退出，再执行 `& .\Native\Forge\BundlePipelines.ps1 @build -Format SM6`。此步骤需要本机记录。它只影响预热覆盖，不影响能否生成游戏。

```powershell
$build = @{Studio=$studio; Engine=$engine}
& .\Native\Forge\Build.ps1 @build -Task Ship
& .\Native\Forge\Build.ps1 @build -Task Release
Copy-Item -LiteralPath '.\快速开始.txt' -Destination "$studio\Shipment\Windows"
node Native/Delivery/TestRuntime.mjs "$studio\Shipment\Windows" --routes
node Native/Delivery/TestClimate.mjs "$studio\Shipment\Windows"
& .\Native\Delivery\CheckGraphics.ps1 -Client "$studio\Shipment\Windows" -Api dx12
& .\Native\Delivery\CheckGraphics.ps1 -Client "$studio\Shipment\Windows" -Api dx11 -Quality 1

$out = "$studio\Export\6.0.0"
python Native/Delivery/pack.py "$studio\Shipment\Windows" $out --version 6.0.0
& .\Native\Delivery\BuildSetup.ps1 -Folder $out
```

图像检查从一份全新存档出发，经由游戏自己的输入和摄影功能留下 21 张 PNG。第一行的 `Profile` 是输出目录。查看其中的 `capture.csv` 和 `Saved\Screenshots\Windows`，特别留意脸、头发、手的位置和街口贴图。脚本检查进程退出码、图片尺寸、数量和重复文件，画面是否正确仍需要人来判断。天气检查使用本地模拟的服务，能在断网时重跑。

输出路径用新的空目录。分卷清单 `install.txt` 会嵌入安装器。自编译的分卷与正式版的哈希通常不同，离线测试时请把自己生成的一整套放在同一目录。自建网络发行渠道需同时更改 `Native/Delivery/Installer.cs` 的地址和版本号，避免混用正式版分卷。

[发行版实测记录](testing.md)　[人物与街景](art-direction.md)　[第三方素材及软件](../THIRD_PARTY_NOTICES.md)
