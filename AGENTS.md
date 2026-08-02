# Repository Guidelines

## 项目结构与模块组织

本项目是面向 TapTap 小游戏的原生 JavaScript + Canvas 2D 游戏。`game.js` 是运行入口；业务代码按职责放在 `js/` 下：`scenes/` 负责页面展示与交互入口，`systems/` 负责玩法规则和状态变更，`data/` 保存角色、建筑、任务等静态配置，`core/` 提供渲染、输入、存储和主循环，`ui/` 存放通用组件。角色头像位于 `images/characters/`。`tap-adapter.js` 和 `index.html` 仅用于浏览器预览。`bundle.js` 是构建产物，不要直接修改。

## 构建、测试与本地开发

- `node build.js`：从 `game.js` 收集 CommonJS 依赖并重新生成 `bundle.js`。
- `node tests/module-systems.test.js`：运行领域模块回归测试，覆盖招募、建筑、任务、制造及旧存档迁移。
- `python3 -m http.server 8000`：启动静态服务器；随后访问 `http://localhost:8000/` 进行浏览器预览。
- `bash pack.sh`：生成可上传 TapTap 的 `zombie-camp-v1.0.0.zip`；发布前检查脚本中的版本号和打包清单。

仓库目前没有 `package.json` 或持续集成配置。提交前必须运行测试和构建，并手动验证标题页、存档读写、营地交互及昼夜结算流程。

## 编码风格与命名约定

保持现有 ES5 风格：2 空格缩进、单引号、分号、`var` 声明和 CommonJS `require`/`module.exports`。文件名使用小写 kebab-case，例如 `night-event.js`；函数和变量使用 camelCase；构造器或命名空间使用 PascalCase；常量使用 UPPER_SNAKE_CASE。场景只处理展示与输入，数值和状态逻辑应放入 `systems/`，静态内容放入 `data/`。仓库未配置格式化器或 linter，修改时以相邻代码为准。

## 测试要求

新增可独立验证的逻辑时，优先为其补充轻量 Node 测试，并采用 `<module>.test.js` 命名；若暂未引入测试框架，应在 PR 中列出手动测试步骤和结果。涉及存档结构时，必须覆盖旧存档迁移、空档位和异常数据；涉及概率或战斗结算时，使用可复现输入验证边界情况。

## 提交与 Pull Request

近期历史采用 Conventional Commits 风格，如 `feat: 接入角色头像并升级电台抽卡展示`。继续使用 `feat:`、`fix:`、`refactor:`、`docs:` 等前缀，主题保持简短且聚焦单一改动。PR 应说明玩家可见变化、实现范围和验证步骤；关联对应 Issue。UI 或 Canvas 变更需附浏览器截图或录屏；提交前确认 `bundle.js` 已与源码同步，且不要提交临时 zip 包。

## Agent 工作约束

在 Windows 上使用 Windows 路径打开工作区，但所有仓库命令必须通过 WSL 执行，例如 `wsl -- bash -lc 'cd /mnt/c/.../zombie-camp && node build.js'`。每条命令都应自行进入仓库目录，不依赖前一次 WSL 会话。WSL 不可用时停止操作，不要回退到 PowerShell、`cmd.exe` 或其他原生 Windows shell。
