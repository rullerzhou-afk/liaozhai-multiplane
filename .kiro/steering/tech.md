# 技术约定

## 已定

- 网页应用，评委点开链接即可使用。
- 三维视口用 Three.js，通过 React Three Fiber 接入 React；配套组件用 drei。大纲、属性面板、摄影表等界面用 React。
- 工作台横着摆：摄影机从正面拍，画层前后排开。
- 场景单位用厘米。
- 动画按每秒 12 帧逐帧播放。
- 人物用纸偶做法：拆成带关节支点的透明零件，表情和发型等变化整张换图。每个人物的支点与角度范围记在 rig 文件里，rig 文件是绘制与开发之间的约定。

## 工作台工程（第一份 spec 确定，见 `.kiro/specs/director-classroom-phase1/`）

- 应用在 `workbench/`：Vite + React + TypeScript（strict），状态用 zustand，包管理器 pnpm。
- 坐标：x 向右、y 向上、z 指向摄影机，墙在 z = 0。摄影机视线始终朝 -z，与画片垂直，只做平移和推拉。
- 场景和机位写在 `workbench/src/scene/`：每个场景列出画片（从远到近）和机位，每个机位是“帧号 → 摄影机与人物状态”的纯函数。镜头画面和俯视图都从它取值，不各算各的。素材没到的场景用 `placeholder` 字段写明暂用了什么，界面会标“占位”。
- 取景不能越出最远那张画片；开发模式启动时自动检查所有场景、机位、帧，越界会在控制台报错。
- 素材只在 `assets/` 存一份。`workbench/scripts/sync-assets.mjs` 按清单复制到 `workbench/public/assets/`（不入库），`dev` 和 `build` 前自动执行。新用到的素材要加进这个清单。
- 检查：`pnpm typecheck`、`pnpm build`；画面用 `node scripts/shoot.mjs <地址> <输出目录>` 截图核对（要先起 `pnpm dev`）。纯逻辑变多后再加 vitest。
- 开发模式下 `?still=场景,机位,帧[,film]` 可定格某一帧，带 `film` 时打开老电影效果，只供截图检查。
- 截图脚本只启动本地 Chrome，不加任何代理相关参数。

## 部署

- 开发期（仓库私有）用 Cloudflare Pages。
- 正式上线用 GitHub Pages，在仓库公开后用 GitHub Actions 从 `workbench/` 构建发布。原因是比赛要求在 GitHub 公开源码，网址和仓库放在一处。
- 构建产物是 `workbench/dist/`，用相对路径，放在任意子路径下都能用。
- 部署涉及账号和凭据，动手前先说清要做什么，等鹿鹿同意。

## 制作脚本

- 制作脚本在作者本地维护，不随公开仓库发布。
- 脚本约定：Python 3 和 Pillow，只用标准库发网络请求；视频抽帧和转码用 ffmpeg。
- 脚本不写本机绝对路径、接口地址和密钥，这些从命令行参数或环境变量传入。
