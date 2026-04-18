# 守夜人：黎明之前（TapTap 小游戏）

本项目是一个基于 **纯 JavaScript + Canvas 2D** 的末日生存营地经营游戏，运行目标为 TapTap 小游戏环境，同时提供浏览器本地预览适配。

## 代码结构设计

项目按“**入口层 → 场景层 → 系统层 → 数据层 → 核心/UI基础层**”分层：

```text
game.js
 └─ js/game-title.js (标题场景)
     └─ js/scenes/* (营地/夜晚/胜利/存档页面)
         └─ js/systems/* (业务规则与状态变更)
             └─ js/data/* (静态配置数据)
                 └─ js/core/* + js/ui/* (渲染/输入/存储/基础组件)
```

- **场景层**负责“显示 + 交互入口”
- **系统层**负责“玩法逻辑与数值结算”
- **数据层**负责“角色、建筑、任务等配置”
- **core/ui** 提供通用能力，避免业务逻辑和底层耦合

## 目录与文件作用

### 入口与构建

| 文件 | 作用 |
|---|---|
| `game.js` | 游戏入口：初始化并进入标题场景 |
| `build.js` | CommonJS 打包脚本，输出 `bundle.js` |
| `bundle.js` | 打包产物（勿手改） |
| `index.html` | 浏览器本地预览页 |
| `tap-adapter.js` | 浏览器下模拟 `tap.*` 接口 |
| `pack.sh` | 打包辅助脚本 |
| `game.json` | 小游戏基础配置（方向等） |
| `project.config.json` | 项目描述与开发配置 |

### 场景层（`js/scenes/`）

| 文件 | 作用 |
|---|---|
| `camp-scene.js` | 主营地场景：建筑交互、队伍、背包、派遣、设置等 |
| `night-scene.js` | 夜间结算展示场景 |
| `save-slots-scene.js` | 存档页：按行展示档位信息，支持读档/存档/删档 |
| `victory-scene.js` | 通关/胜利场景 |

### 系统层（`js/systems/`）

| 文件 | 作用 |
|---|---|
| `building.js` | 建筑建造、升级、容量/效果查询 |
| `member.js` | 成员属性、可用性、受伤与恢复、战力计算 |
| `mission.js` | 任务可用性检查、派遣、任务结算 |
| `combat.js` | 战斗结果判定与奖励/受伤计算 |
| `night-event.js` | 夜晚主流程（袭击、事件、食物、恢复、任务结算、自动存档） |
| `economy.js` | 货币/材料增减与消耗 |
| `gacha.js` | 抽卡与保底逻辑 |
| `social.js` | 好感、婚育、子代成长逻辑 |
| `merchant.js` | 游商出现与商店逻辑 |
| `story.js` | 主线触发与进度管理 |
| `ad.js` | 广告接口封装（激励逻辑） |

### 数据层（`js/data/`）

| 文件 | 作用 |
|---|---|
| `buildings.js` | 建筑配置（等级、成本、功能参数） |
| `characters.js` | 角色配置（稀有度、属性、年龄、特长） |
| `missions.js` | 任务模板（难度、消耗、奖励、解锁） |
| `events.js` | 随机夜间事件 |
| `items.js` | 装备/道具配置 |
| `story-scripts.js` | 主线文本与脚本节点 |

### 基础层（`js/core/`）

| 文件 | 作用 |
|---|---|
| `renderer.js` | Canvas 渲染封装（坐标缩放、文字/面板绘制） |
| `input.js` | 触控区域注册与点击分发 |
| `game-loop.js` | 主循环与场景切换管理 |
| `storage.js` | 多档位存储（默认自动存 1 号位）与迁移 |
| `audio.js` | 音频播放封装 |

### UI组件层（`js/ui/`）

| 文件 | 作用 |
|---|---|
| `ui-manager.js` | UI 统一入口（对话框/文本框管理） |
| `dialog.js` | 通用弹窗组件 |
| `text-box.js` | 文本框/剧情展示组件 |
| `button.js` | 按钮绘制辅助 |
| `panel.js` | 面板绘制辅助 |
| `list.js` | 列表渲染辅助 |

### 其他

| 文件 | 作用 |
|---|---|
| `js/game-title.js` | 标题场景逻辑：新游戏、继续、删除、入口信息展示 |

## 运行说明（本地预览）

```bash
node build.js
# 启动任意静态服务器，访问 index.html
```

若更新后未生效，请清理缓存并强刷页面。
