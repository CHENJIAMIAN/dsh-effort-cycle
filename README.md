# dsh-effort-cycle

[English](README.en.md) | 简体中文

给 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（DSH）的输入框加一个**思考档位循环按钮**：点一下切到模型支持的下一个思考档位，走到最高档再绕回最低档，如此循环。

和 [dsh-thinking-toggle](https://github.com/CHENJIAMIAN/dsh-thinking-toggle)（只管开 / 关两态）是一对：这个是**逐档走**。

```
off  →  low  →  high  →  max  →  off  →  …
```

## 它怎么决定「下一档」

档位表**不写死**，直接取当前模型自己声明的那些档位（和模型菜单里看到的是同一份）：

- DeepSeek 路由走 `off / low / high / max`；
- 只声明了 `off / high / max` 的网关，就只在这三档之间循环；
- 只声明一个档位的模型，按钮**不显示**——没得循环。

按钮左边的小竖条就是档位表：亮几根 = 现在在第几档。所以不开菜单也能一眼看出是关着、中间、还是拉满。

## 用法

| 操作 | 结果 |
| --- | --- |
| 点一下 | 切到模型声明的下一档；最高档之后回到第一档 |

悬停提示会写出「点击切到下一档：xxx」，不用先点开模型菜单。

## 和模型菜单是同一份状态

读写的是内置模型菜单用的那份「每会话模型目录」，提交走同一个 `session.selectModel`。所以：

- 这里切了，模型菜单里的推理等级会跟着变，反之亦然；
- 这次选择会被记为后续新会话的默认值；
- 在模型菜单里手动选过某档之后，循环从**那一档**继续往后走，不会从第一档重来。

## 装

已发布到 npm：`dsh-effort-cycle@1.0.0`。三种装法任选：

```powershell
# 1) 直接装 npm 包（推荐）
plugin_manager install_bundle --target dsh-effort-cycle

# 2) 插件市场 / Discover 里搜「思考档位循环」

# 3) 想改代码就装本地目录（会以 link 方式挂上，改完热更新）
plugin_manager install_bundle --target D:\GithubRepository\dsh-effort-cycle
```

装完**刷新一次页面**（浏览器半区是纯 JS，没有构建步骤）。

## 何时按钮不显示

这是刻意设计的，不是故障：

- 当前模型**没有声明思考档位**（不是推理模型）；
- 模型只声明了 **1 个**档位——循环没有意义；
- 「被动子代理（addressed subagent）」会话——那种会话不允许改模型路由；
- 还没选好模型。

## 怎么实现的

纯前端 bundle，没有 Host 端逻辑、不新增会话事件类型：

- 在 `conversation.input.left` 槽位注册一个 React 组件作为按钮（`order: 6`，紧挨着 `dsh-thinking-toggle` 的 `order: 5`）；
- 通过内置 `@deepseek-ai/dsh-client-ui-model-selection` 的 `ctx.modelDirectories.directoryFor(sessionId)` 读出当前会话的模型目录（模型、可选档位、当前选择）；
- 点击时取列表里的下一档，调用同一目录的 `select({ provider, model, reasoningEffort })`，即 `session.selectModel`。

样式只用 DSH 主题变量（`--dsw-alias-*`），跟随明暗主题。

## 限制

- 只在 Web GUI 的输入框工具行出现；终端 / 无头场景没有它。
- 依赖内置 `dsh-client-ui-model-selection`；该包不在的 profile 里按钮不注册（不会报错崩页面）。
- 顺序完全按模型自己的声明顺序，不做「低→高」重排；绝大多数模型本来也就是由低到高。
- 不发网络请求、不读文件、不采集任何数据。

## 兼容性

`engines.dsh` 声明为 `>=0.2.2-rc.5 <0.3.0`。

### 验证状态（如实说明）

- ✅ 语法：`client.js` / `index.js` 通过 `node --check`；`package.json` 与两个 locale 是合法 JSON。
- ✅ 标识一致：包名、`cordis.patch.yml` 的 id、`client.js` 的模块 id 与槽位 id 四处一致。
- ✅ 循环逻辑：单独抽出算法跑了 5 个用例，含 `max → off` 回绕与三档模型，全部正确。
- ✅ 安装：已在本机 `desktop` profile 安装并注册为 bundle，无报错。
- ⚠️ **未完成：界面视觉与点击交互的实机确认。** 开发环境当时 DSH 反复重启、端口漂移，且 Web 页面需要带 token 的 URL，因此没有截到按钮的真实渲染画面，也没在界面上连点验证档位轮转。如果你装上后看到的行为与上面描述不符，请开 issue。

> 对照参考：同作者的 `dsh-thinking-toggle` 与 `dsh-session-switch` 是做过实机界面验证的。

## 许可

[MIT](LICENSE)
