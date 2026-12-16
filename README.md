# MINI Cooper S F56 中控仪表

面向 **2022 MINI Cooper S F56、8.8 英寸中控** 的自定义仪表。本仓库包含浏览器模拟器和基于 JCW Gauge 的原厂车机界面源码。

![浏览器中控工作台](docs/studio.png)

## 快速开始

安装 Node.js 22.12+（或 20.19+）和 npm，再在仓库根目录运行：

```sh
npm ci
npm run dev -- --host 127.0.0.1
```

打开终端给出的地址，默认是 <http://127.0.0.1:5173/>。网页和随仓库提供的原生预览均使用模拟数据，可在未连接车辆时使用。

| 入口 | 能做什么 |
| --- | --- |
| 中控工作台 | 切换运动仪表、油耗与行程、车辆状态。每页可交换或替换五个读数，修改主题色并全屏预览。 |
| 原生预览 | 查看由车机插件 C++ 渲染器生成的四页静态画面。默认按中控物理圆心对齐，点「完整画布」可查看 1280 × 480 的车机输出。 |
| 3D 座舱 | 切换仪表、调整车漆、拖动车辆旋转，双击复位。渲染模型需要 WebGL 2。 |

工作台和 3D 座舱支持怠速、城市、巡航、运动场景，也可手动设置车速。浏览器会按站点地址保存各自的界面设置。原厂车机界面的布局由 C++ 源码决定。

## 原厂车机版

| 页面 | 当前原生界面 |
| --- | --- |
| 运动仪表 | 铜橙色车速环，搭配挡位、转速、油门踏板、机油和冷却液温度。 |
| 油耗与行程 | 瞬时油耗、近五分钟趋势、剩余油量、续航、本次均耗与耗油、里程和用时。 |
| 性能计时 | 0–100、60–100、80–120 km/h 和四分之一英里计时，以及 100–0 km/h 制动距离。 |
| 车辆状态 | 方向盘转角、发动机状态、内外温度、蒸发箱温度、电瓶状态、原车均耗和均速。 |

车机插件沿用上游 RHMI 应用入口、BMW CDS 数据订阅、后台停绘及异常重启保护。车速、转速和温度等走 CDS，油耗、计时等由收到的数据计算。车机侧没有加入增压表、故障码读取或清除。网页里的增压值是模拟值，`src/obd.js` 提供标准 OBD Mode 01 的离线解码。

### 修改界面并重新生成预览

Mac 上需要 Xcode Command Line Tools。其他系统需要 Git、C++17 编译器、zlib 开发库、tar 和 patch。

```sh
npm run native
```

脚本首次联网获取上游固定版本 `134b3f0`，应用 [Cooper S 补丁](native/cooper-s.patch)，生成 [浏览器原生预览](public/cooper-s-preview.html)，并打印带有完整构建脚本的原生源码目录。修改补丁后应重新生成预览并一并提交。运行 `npm run jcw` 可以生成作者版对照预览 `references/jcw-preview.html`。

C++ 画布的物理圆心仍是作者的 `x = 542`。浏览器居中通过画面外的留白实现。选「完整画布」可查看原始像素位置。

### 构建实车安装包

当前交付已验证浏览器和 Mac 上的插件测试。**2022 F56 S 的车机型号、固件和屏幕分辨率仍待确认，ARM 安装包尚未用本车运行库构建或实车验证。** 上游实测环境是 2021 F56 JCW、EntryNav2 1280 × 480、固件 `202005181837`。8.8 英寸屏幕尺寸本身无法确定主机型号。

确认主机兼容后，在 `npm run native` 打印的源码目录里，使用本车备份的 `runtime.tar` 与上游 Zig/LLVM 工具链构建和校验。请将车机运行库备份保存在仓库外。

```sh
python3 toolchain/jcw_arm.py build --runtime /path/to/runtime.tar --package dist/Cooper-S-GaugeApp.tar
python3 toolchain/jcw_arm.py verify --runtime /path/to/runtime.tar --package dist/Cooper-S-GaugeApp.tar
```

安装依照上游说明，安装完成后从「MINI 互联应用 → JCW Gauge」进入，按 `OPTION` 切换四页。[上游安装说明](https://github.com/cerary/MINI-EntryNav2-JCW-Gauge/blob/134b3f0/README.md#五安装与构建普通用户免编译直刷--开发者自行编译) · [上游构建说明](https://github.com/cerary/MINI-EntryNav2-JCW-Gauge/blob/134b3f0/docs/JCW_EntryNav2_build.md)

## 开发与验证

| 命令 | 用途 |
| --- | --- |
| `npm test` | 检查模拟数据和 OBD 解码。 |
| `npm run test:browser` | 用本机 Chrome 检查工作台、原生圆心视图和 3D 座舱。需先运行开发服务器，可用 `MINI_TEST_URL` 指定端口。 |
| `npm run build` | 生成静态网页到 `dist/`。用 `npm run preview` 在本地检查构建结果。 |
| `make check` | 在生成的原生源码中运行上游插件测试，包括数据快照、生命周期、安装脚本和重启保护。测试脚本要求所在路径无空格。 |

主要目录包括 `src/`（网页、模拟器和 OBD 解码）、`native/`（原生插件补丁和许可声明）、`scripts/`（预览生成）、`public/`（浏览器预览和模型资源）。从上游拉取的代码和生成的原生构建目录保存在 `references/`，由脚本重建。

## 来源与许可

- 原生插件补丁和原生预览沿用 **PolyForm Noncommercial 1.0.0**。源自 cerary 的 MINI-EntryNav2-JCW-Gauge，该项目基于 MGD4096 的 Gauge-App-for-NBTEvo-and-EntryNav2。字形用 Noto Sans SC，遵循 [SIL OFL 1.1](native/OFL.txt)。[cerary 上游](https://github.com/cerary/MINI-EntryNav2-JCW-Gauge/tree/134b3f0) · [MGD4096 上游](https://github.com/MGD4096/Gauge-App-for-NBTEvo-and-EntryNav2) · [PolyForm 许可证](https://polyformproject.org/licenses/noncommercial/1.0.0/)
- 3D 预览调整了模型的车漆、车顶、后视镜和车窗材质。[模型许可与署名](public/mini_cooper_s/license.txt)

This work is based on “Mini Cooper S” by aaflak6443, licensed under CC BY 4.0. [Original model](https://sketchfab.com/3d-models/mini-cooper-s-f9e222b6a78d413398434140212443ea) · [Author](https://sketchfab.com/aaflak6443) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
