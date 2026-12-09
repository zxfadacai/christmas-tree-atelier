# OCR 委托模式 Review · 2026-12-08

> 更新：下列标注“未修”的问题已在第二轮全部处理，见文末「第二轮修复（同日）」。

## 方法

- `ocr delegate preview --repo D:\dev\temp\xmas-review-2`：4 个可评审文件（`app.js`、`card-host.js`、`style.css`、`template.html`）。
- `ocr delegate rule app.js card-host.js style.css template.html`：命中 JS 规则组（死代码、重复代码、异步错误处理、安全）与 default 规则组（正确性、性能、可维护性）。
- OCR 只做文件筛选和规则解析；实际审查由 host agent 完成（delegate 模式）。

## 结论

结构方向是对的：双图层抽卡、声效、图标、自动展开/换卡都已接通。但现在还不能称为“丝滑”，原因按严重度排列：

1. **Critical（已修）**：`#deck-a`/`#deck-b` 一直带 `hidden`，切换时 deck 图层实际是空白的；用户看到的只是画布被隐藏后的空白等待。
2. **High（未修）**：deck 尺寸/位置没有对齐真实卡片。1280×720 实测 deck 布局约 316×443，真实封面约 500×701；deck 揭开时必然跳一下。这是当前“不够丝滑”的最大剩余原因。
3. **High（已修）**：切到圣诞树后自动定时器没有停，后台会继续展开/换卡并可能播放声效。
4. **High（已修）**：`cardHost.error` 是旧卡失败后残留的，后续切卡会在 520ms 提前揭开 deck，且 `failed` 集合让失败卡永远不重试。
5. **Medium（已修）**：520ms 到点硬切画布，没有交叉淡出；已加 deck `leaving` 180ms 淡出。
6. **Medium（已修）**：deck 容器没有 `perspective`，`rotateY` 在真实浏览器里会偏平；已加 `perspective:1800px`（obscura 不支持 `perspective`，无法在该环境验证 3D 深度）。
7. **Medium（已修）**：`selectCard` 被重复定义两次（死代码/重复代码规则）。
8. **Medium（未修）**：手机端 dock 新增“自动”后，8 个缩略图 + 自动 + 翻开 + 制作可能超出 375px；需要移动端紧凑模式（图标化/隐藏标签）。
9. **Medium（未修）**：自动模式每 11s 重建一次卡片引擎（纸雕重建 WebGL scene，油画重建 Three stage），低端机可能卡顿；建议预热下一张或提高间隔。
10. **Medium（未修）**：编辑器里的 `data-cover` 按钮直接改 `state.cover`，绕过 deck 过渡；dock 和编辑器行为不一致。
11. **Medium（未修）**：`prefers-reduced-motion` 下 `restartCardAuto` 直接 return，但“自动”按钮仍显示开启；UI 状态与行为不一致。
12. **Low（未修）**：自动状态未持久化；隐藏标签页仍会跑定时器；`open-btn` 缺 `aria-controls`。

## 已修复

- `app.js:128`：切换开始时显式 `A.hidden=false;B.hidden=false`。
- `app.js:123-159`：切换状态立即应用，rAF 只负责视觉；deck 最少 520ms，6s 兜底强制揭开；`leaving` 180ms 交叉淡出。
- `app.js:54-58`：离开 card 场景时 `stopCardAuto`、清理 deck、`deckToken++`。
- `app.js:81-90`：自动定时器增加 `scene==='card'` 守卫；`reduced.matches` 时停用自动。
- `app.js:91`：`pointermove`/`wheel` 700ms 节流重置空闲计时，避免用户看卡时被自动展开。
- `app.js:160`：删除重复的 `selectCard`。
- `card-host.js:125`：目标卡变化时清空 `error` 并从 `failed` 移除，允许重试。
- `card-host.js:163/218`：初始化前清空旧错误。
- `style.css:112`：deck 增加 `perspective:1800px`、`opacity` 过渡与 `.leaving` 淡出。

## 验证

- `node --check app.js` 通过；`node build.cjs` 成功。
- obscura 实测：deck 图片 `display:block`，切换后 deck 隐藏、选中项更新；翻开/合上正常；自动周期 t0 卡0闭合 → t1 约4.5s 卡0展开 → t2 约12.5s 卡1闭合；切到圣诞树后 5s 内卡面状态不变（自动定时器已停）；页面无 JS error。
- obscura 环境限制：WebGL 创建失败、`CSS.supports('perspective','1800px')` 为 false，因此无法在该环境验证真实 3D 深度和 WebGL 卡面；需在 Brave/Chrome 真机复核。

## 建议下一步

1. 给 `CardHost` 增加统一的 `getCardRect()`：纸雕用 `departure.rect()`，油画把 `stage.getPresentation()` 改为投影 `item.body` 四角，返回真实卡面矩形。
2. `animateCardSwitch` 用该矩形设置 deck 两张图的 `left/top/width/height`，让 deck 与真实卡片完全重合后再揭开。
3. 移动端 dock 做紧凑布局（自动按钮保留，翻开/制作图标化并补 `aria-label`）。
4. 自动模式预热下一张卡，或把间隔提高到 15s，减少引擎重建造成的卡顿。


## 第二轮修复（同日）

| 原问题 | 处理 |
| --- | --- |
| deck 与真实卡片尺寸/位置不一致 | 新增 `CardHost.getPresentation()` 作为统一卡面矩形；纸雕用 `departure.rect()`，油画把 `stage.getPresentation()` 改为投影 `item.body` 四角；`placeDeck()` 用该矩形设置 deck 两张图的 left/top/width/height。 |
| 移动端 dock 溢出 | 375px/320px 实测无横向溢出；移动端隐藏翻开/制作文字标签，改为书本/铅笔图标，补 `aria-label`；按钮 `flex:0 0 auto` + 最小宽度。 |
| 自动模式每 11s 重建引擎 | 普通设备 16s、低电耗设备 20s；引擎 `pending` 时 2s 后重试；隐藏标签页停止计时。 |
| 编辑器 cover 绕过 deck | 编辑器 `data-cover` 统一走 `selectCard()`，dock 与编辑器行为一致。 |
| reduced-motion 下自动按钮状态不一致 | `syncAutoButton()` 在 reduced-motion 下禁用按钮并置 `aria-pressed=false`；系统切换时同步。 |
| 自动状态未持久化 | `localStorage` 键 `winter-letter.autoCards`，初始化读取、切换写入。 |
| 隐藏标签页仍跑定时器 | `visibilitychange` 隐藏时 `stopCardAuto()`，恢复时 `restartCardAuto()`。 |
| `open-btn` 缺 `aria-controls` | 补 `aria-controls="cover"`，并动态维护 `aria-label`。 |
| `#card-deck` 的 hidden 可能被作者样式覆盖 | 补 `.card-deck[hidden]{display:none}`。 |

### 第二轮验证

- 375px：picker 342px，left 17 / right 359；320px：picker 287px，left 16.5 / right 303.5；均无横向溢出。
- 375px 下自动/翻开/制作按钮宽度 40/52/40，rail 179px 可横向滚动。
- 自动开关持久化：关闭后刷新仍为 false；重新开启后存储为 1。
- obscura：切换、翻开/合上、编辑器切卡、自动展开→收起→换卡均无 JS error；deck 图片在切换时 `display:block`。
- obscura 限制：无 WebGL、`CSS.supports('perspective','1800px')` 为 false；真实卡面矩形和 3D 深度需在 Brave/Chrome 真机复核。

### 仍属设计层限制

- deck 仍使用封面平面图，不是实时 WebGL 卡片；对齐后交接跳变应明显减小，但最后 180ms 仍是平面到实时卡面的交叉淡出。
- 自动模式仍会在每次换卡时重建引擎；已通过更长间隔、低电耗识别和 pending 守卫降低卡顿概率，但没有做双引擎预热。
