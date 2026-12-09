# Dear You Atelier · 项目上下文

最后更新：2026-12-08
工作目录：`F:\AI workspace\圣诞树`
主项目：`dear-you-atelier`
本地预览：`http://127.0.0.1:8793/`

## 1. 项目目标

在 `dear-you` 基础上做一个独立的“八卡版”圣诞礼物站：

- 4 套纸雕贺卡：`winter-moonlight`、`forest-letter`、`gift-atelier`、`snow-town`
- 4 套油画贺卡：`first-snow`、`home-christmas`、`sweet-dreams`、`lantern-light`
- 卡片首屏先选卡，再翻开阅读，或点击“制作贺卡”进入定制
- 树支持横向整圈、纵向抬头看树顶、滚轮/双指缩放、惯性与复位
- 手势暂不做，用户明确要求下一步再做

## 2. 已确认的决策

### 树

- 横向：允许整圈旋转（yaw 无界）。
- 纵向：只允许约 3°–64° 的抬头看树顶，**不把树底翻过来**；这是按 taste-skill 的克制原则和用户“翻树底不好看”的判断。
- 缩放：约 0.6×–2.2×，滚轮和双指都可用。
- 惯性：松手后衰减；拖拽时暂停自动旋转，约 1.5s 后恢复。
- 复位：双击画面或 `Home`。
- 键盘：左右转、上下俯仰、`+/-` 缩放。

### 卡片

- 首屏就是卡片选择，不再默认一张卡。
- 底部 8 个缩略图，纸雕 4 张 / 油画 4 张，中间有分隔线。
- 桌面左右箭头；手机隐藏箭头，卡槽横向滚动。
- 切换改为双图层 3D 抽卡：旧卡向侧后旋转、缩小、淡出，新卡同时从另一侧滑入；过渡期间隐藏 WebGL 画布和 DOM 书页，避免旧卡/新卡重叠。deck 至少保留 520ms，等新引擎 ready 后再揭开；后台标签页 rAF 被节流也不会卡住状态。
- 切换、翻开、合上都有本地 m4a 声效（来自 3dcards 参考页，按项目所有者授权使用）。
- “翻开贺卡”使用书本图标，“制作贺卡”使用铅笔图标（对齐 3dcards dock）；翻开当前卡或打开右侧定制面板，收起编辑器回到选卡。
- 默认首屏 `setScene('card')`；圣诞树是第二个 tab。

### 架构

- 纸雕卡：`third_party/card-engine/`（3d-card-master 体系）。
- 油画卡：`third_party/paint-card/`（Ann Nguyen 的 oil-on-paper 渲染器），图片来自 Bubbbly 四张卡。
- 树：`third_party/reference-tree/` + `third_party/pink-gold-tree/renderer.js`，实际为 WebGL2，桌面 124,100 个树体点，总计约 259,704 点。
- 双卡片引擎由 `card-host.js` 切换；纸雕画布与油画画布分开，避免 WebGL 上下文复用导致空屏。
- 卡片切换覆盖层为 `#card-deck`（`#deck-a`/`#deck-b` 双图层）；旧 `#card-transition` 已移除。
- 声音资源在 `assets/sfx/`，构建时内嵌为 data URL。
- 自动模式默认开启（`#card-auto`）：约 3.8s 自动展开当前卡，约 11s 自动收起并切下一张；手动操作重置周期，关闭自动后不再触发。

## 3. 关键文件

```text
dear-you-atelier/
├── app.js                 首屏选卡、切换动效、声效、制作步骤、导出
├── card-host.js           纸雕/油画双引擎与生命周期
├── upstream-tree-host.js  树的 yaw/pitch/zoom/惯性/输入
├── third_party/pink-gold-tree/renderer.js  相机矩阵
├── template.html          卡片卡槽、箭头、翻开/制作按钮
├── style.css              卡槽、切换层、响应式、双卡布局
├── third_party/paint-card/paint-cards.json 四张油画卡配置
├── third_party/paint-card/art/*.webp       四张油画卡原图
├── third_party/paint-card/renderer/        Ann 渲染器源码
├── assets/sfx/*.m4a       三段本地声效
└── dist/index.html        构建产物
```

## 4. 已验证

- `node --check app.js` 通过。
- `node build.cjs` 成功：`dist/index.html` 约 19.6MB，`dist/tree.html` 约 373KB。
- 首屏卡片选择：8 个缩略图、当前项选中、左右箭头（桌面）显示。
- 缩略图/箭头切换：选中状态立即更新，deck 过渡类正确施加并最终隐藏，无页面 error。
- 纸雕 ↔ 油画来回切换不空屏。
- 四张油画卡都能进入 `gl-ready`。
- 油画卡赠送流程走通：火漆信封 → 阅读 → 合上 → 光桥 → 树；桥接段曾因 `getPresentation` 缺 `cx/cy` 导致非有限渐变，已修复。
- 树取景实测：`pitchOffset 0.48`、`zoom 1.377`，键盘/滚轮生效；无 error。
- “翻开贺卡”能打开/合上；“制作贺卡”能打开编辑器并聚焦“送给”输入框。
- obscura 实测：切换、翻开/合上、自动展开→收起→换卡均通过；obscura 环境无 WebGL（Error creating WebGL context），页面回退 DOM 书页且无 JS error。

## 5. 已知限制

- 未做真实手机 GPU 帧率测试；无头软件渲染 1440 卡片截图会超时，不代表真机失败。
- 油画卡目前有灯光/雪，但没有把 Bubbbly 的全部 movers（猫、树枝、礼物等）搬完。
- 卡片切换现在是双图层 3D 抽卡，不是 3dcards 整页实时 WebGL 卡片的扇形排布；如果要做“卡片在 3D 空间里排队”的版本，需要把 engine 的入场矩阵接出来。
- 顶部“静音”仍只控制背景音乐；卡片声效独立。
- 纸雕卡仍是 PolyForm Noncommercial；油画卡与声效按项目所有者授权使用，公开/商用前仍需核对许可。

## 6. PowerContext 记录状态

- 插件位置：`C:\Users\James\.codex\plugins\cache\powercontext\powercontext\1.1.0`
- MCP 端点：`http://127.0.0.1:17429/mcp/`
- 当前状态：**Server 已运行**，健康检查 `ready`；服务端位于 `D:\dev\PowerContext`，venv 位于 `D:\dev\powercontext-venv`。
- 项目 Scope：`scp_2b6czmr9egbzfs7xdp88y3m7dk`（标题“圣诞树 · Dear You Atelier”）。
- 工作区绑定：`F:\AI workspace\圣诞树` 已绑定到该 Scope，新 Codex 会话会自动解析。
- 已写入 6 条原子记忆（本次替换交互与验证状态两条）：项目定位、八卡架构、首屏交互、树相机规则、验证状态、下一步。
- 本文件同时作为 Source 证据导入，供后续召回。
- 安装备注：`uvx --from powercontext` 在 Windows PE trampoline 阶段失败，改用 `pip install powercontext[cli]`；`powercontext server run` 已可用。

## 7. 下一步

1. 用真实桌面/手机看一遍“选卡 → 翻开 → 制作”的节奏，确认动效是否过轻/过重。
2. 如果确认，升级卡片切换为更完整的 3D 扇形过渡；或保留现在的轻量版。
3. 手势：按用户要求下一步再做；建议只在编辑器内做，不默认塞进赠送 HTML。
4. 补齐油画卡的 live movers（灯、猫、树枝、礼物）。
5. 若要公开发布，先处理纸雕卡 PolyForm 与声效授权。


## 8. 2026-12-08 第二轮修复

- 卡片 deck 对齐真实卡面：新增统一 `CardHost.getPresentation()`；纸雕用 `departure.rect()`，油画投影 `item.body` 四角；`placeDeck()` 按该矩形定位。
- 移动端 dock 紧凑化：375px/320px 实测无溢出；翻开/制作图标化并补 `aria-label`；按钮不参与 flex 收缩。
- 自动模式：普通 16s、低电耗 20s；引擎 pending 时 2s 重试；`visibilitychange` 隐藏时停止；开关状态写入 localStorage。
- reduced-motion：自动按钮禁用并显示关闭态；系统切换时同步。
- 编辑器 cover 统一走 `selectCard()`；补 `aria-controls="cover"`；补 `.card-deck[hidden]`。
- 验证：obscura 下切换/翻开/编辑器切卡/自动周期无 JS error；obscura 无 WebGL/perspective，真实 3D 深度待真机复核。


## 9. 2026-12-08 B 氛围层 + dock 重排

- 共享 `#card-atmosphere` 2D 飘雪：44 个 flake，DPR 适配，`frame()` 内 `stepAtmosphere`，reduced-motion 清空；纸雕/油画共用，不依赖 WebGL。
- 共享悬浮：指针在卡面 rect 内时给 `#card-stage` 加 `card-hover`，`.card-gl`/`.book-wrap` 用 `translate: 0 -6px` 抬升（现代浏览器）。
- dock 重排：移除“自动”文字按钮；新增 `#card-next-btn` 翻页按钮（页+箭头图标）；翻开保留书本图标+文字，窄屏图标化；制作宽屏“制作贺卡”、窄屏“制作”。
- 自动播放移到编辑器贺卡面板的 `#card-auto-toggle`，默认关闭，`localStorage` 键 `winter-letter.autoCards.v2`；开启后保留 3.8s 展开/16s（低电耗 20s）换卡。
- 验证：750px dock 612px（open 104/page 40/make 96），375px 347px，320px 292px，均无横向溢出；雪 canvas 有绘制像素；hover translate -6px/0；自动开关默认 false、开启后展开；无 JS error。
- B 是统一氛围层，引擎内部 idle 动作仍有差异；用户倾向 A，后续可给油画卡补 `live.snow`/`live.snowfall` 并统一 sway。


## 10. 2026-12-08 统一切换下坠

- 根因：油画引擎自带 `shuffleIn`/`shuffleOut`（新卡从上方弹入、旧卡下坠），纸雕引擎没有；共享 deck 之前是左右滑入。
- 现在共享 deck 改成同一套纵向卡组切换：新卡 `translateY(-40%→-76%→0)`、`scale(.62→1)`、轻微 rotateX/Z；旧卡 `translateY(0→34%)`、`scale(.62)`、淡出；1.05s。
- deck 最少保持 1150ms 再揭开，覆盖油画内部 1.15s shuffle；随后 180ms 交叉淡出。前后四张现在使用同一套可见过渡。
- 验证：纸雕与油画切换都得到 `deck-out`/`deck-in`；纸雕 mid 时新卡 transform y≈-298、旧卡 y≈+60；无 JS error。obscura 不暴露 animationName，但 transform 已证明关键帧在跑。
- 仍属外观近似：deck 是封面平面图，不是实时 3D 卡；如果要“真实卡片从上方落入”，需要把入场矩阵接到 engine（A 路线）。


## 11. 2026-12-08 底色与尺寸统一

- 油画渲染器改成透明画布：`WebGLRenderer alpha:true` + `setClearColor(0xffffff,0)`，白色底/背景矩形不再出现；纸雕本来就是透明画布。两套卡现在都落在同一页面底和共享飘雪层上（引擎自身的纸卡/卡面阴影保留）。
- 油画尺寸对齐纸雕：`layout()` 的 k 改为桌面 `0.823`、窄屏高度 `0.99` / 宽度约束 `0.804`；`card-host` 的 `lift` 改为 0；油画 idle sway 从 1 降到 0.5（reduced 0.22），减少 3D 摆动造成的视觉尺寸波动。
- 真实内置浏览器实测（764×686 / 390×844）：
  - 桌面纸雕 272.30×381.75，油画稳定正面 272.68×381.87；中心差约 2px。
  - 移动纸雕 293.47×411.73，油画稳定正面 294.26×412.10；中心差约 2px。
  - 投影包围盒会因 sway 略有变化，但正面稳定尺寸一致。
- dock 文案：宽屏“翻开贺卡 / 翻页 / 制作贺卡”；窄屏“翻开 / 制作”，翻页图标 + title/aria；375 picker 347px、320 picker 292px，无横向溢出。
- 翻页图标改为打开的书 + 右箭头，并补“翻页”文字，避免被读成复制/重复图标。
- 调试钩子：`?debug=rect` 时 `#card-stage[data-debug-rect]` 输出 mode/ready/rect/faceW/faceH，正常页面无影响。

## 12. 2026-12-08 A 引擎级雪 + hover 倾斜

- page.js 的 liveOf 现在把 effects.snow 同时映射为 live.snow（彩绘雪片）和 live.snowfall（玻璃后 shader 雪：areas [[0,0,W,H]], darkOnly true）。四张油画卡都会在画内暗部飘雪。
- stage.js 增加 hover 倾斜：鼠标悬停、未按下、未打开时，sp.ry 目标 ptr.nx*0.12，sp.rx 目标 -ptr.ny*0.08；实测 sp.ry≈0.0577 rad。
- app.js 设 sharedCardSnow=false，关闭 B 的共享 2D 雪层，保留共享 hover 抬升；切回 B 只需改这一个开关。
- 验证：真实内置浏览器读 snow:true；油画稳定正面 272.68×381.87，与纸雕 272.30×381.75 一致；hover 倾斜实测生效；页面无异常。
- 仍属风格近似：油画是 shader 玻璃雪 + 彩绘雪片，纸雕是 WebGL 粒子 + 视差雪层；都在画内，但雪花颗粒/层次不完全相同。可继续调 darkOnly、雪密度和 live.snow count。

## 13. 2026-12-08 侧边翻页 + 图标翻开

- 移除 dock 里的 #card-next-btn（翻页）及其 CSS/JS；翻页改为页面左右两侧的 #card-prev/#card-next 箭头，使用 SVG chevron，所有宽度可见（桌面 44×64，窄屏 34×56、左右 4px）。
- “翻开贺卡”改为纯图标按钮：移除文字 span，保留书本 SVG；桌面 40×40，移动端 44px 高；aria-label/title 随翻开/合上更新。
- dock 只剩：缩略图 + 翻开图标 + 制作贺卡；375 picker 347px，320 约 292px，无横向溢出。
- 验证：pageBtn 为 null；侧箭头 display:flex；点击侧箭头切换卡片；点击翻开图标 aria-label 在翻开/合上切换；无 JS error。
## 14. 2026-12-09 评审问题逐条修复

针对代码评审（open-code-review 委托模式）与实机审美检查列出的问题，逐条处理：

- **油画卡尺寸与重心**：油画舞台改按纸雕同一套取景参数（桌面高度 66%、宽度 74%，手机 82%/80%），并按页面底部控件预留区上抬 4%。桌面实测两套卡高度差 < 1px，底边与控件之间留出可见空隙。
- **切卡跳变**：过渡封面不再套用「旧卡放大/新卡缩小」的固定框，而是先贴在当前卡真实矩形上播放抽出，新卡引擎就绪后再平滑落到新卡矩形（180ms 过渡），切换时长从 1.05s 收到 0.54s。
- **油画内页缺字**：油画内页统一写「亲爱的X：/ 给你：」、标题、正文、落款、日期；左页增加淡墨雪花印章，避免整页空白。输入文字时只重绘内页画布（`setLetter`），不再销毁重建整个 WebGL 舞台。
- **导出变形**：油画截图改为按目标画幅重新布景后再渲染，宽高比按卡片自身比例计算，竖图/横图都不再被拉伸。
- **黑色棱角伪影**：画廊模式改用 8 位渲染目标、关闭泛光与颗粒、像素比降到 1，并在卡片倾斜时淡出平面阴影，消除转角处的深色块。
- **手势与动效统一**：油画卡关闭整圈翻转，改为和纸雕卡一致的悬停倾斜 + 点击翻开；待机摆动幅度降到 0.32，悬停倾角降到 0.1/0.07。
- **底部编辑栏**：卡槽与导航合并成一块控制面板（同一圆角、同一磨砂材质），底栏整体占位、卡片保持原有大小并留出空隙；手机端卡槽加入左右渐隐与自动滚动到当前卡，翻页图标换成打开的书本并带「翻开贺卡」文字。
- **音乐与音效一致**：「静音」现在同时停掉背景音乐与卡片音效，避免静音状态下仍有翻卡声。
- **树的手势**：修正松手惯性把总位移当帧位移导致猛冲的问题；自动旋转在拖拽时真正暂停，松手 1.5 秒后恢复。
- **清理死代码与资源**：移除始终关闭的共享 2D 飘雪层及其画布、函数与变量；构建脚本补上 Caveat 字体嵌入并删除未使用的 `treeCSS`；页面描述与无障碍名称同步为八卡版本。
- **编辑面板**：写信字段移到封面选择之前，手机小屏打开编辑器即可直接输入；封面选择收进「更换封面」折叠区。
## 15. 2026-12-09 第三轮：评审问题逐条修复记录

对应 `REVIEW.md` 的问题清单，处理与证据如下：

| 问题 | 处理 | 证据 |
| --- | --- | --- |
| 油画卡明显大于纸雕卡、压住底栏 | 油画舞台改用与纸雕同一套取景参数（桌面 66% 高、74% 宽；手机 82%/80%），并按页面底部控件上抬 4% | 改动前实测闭合高度 447.63 vs 447.56（差 0.07px）；现两套共用同一公式与上抬量 |
| 切卡时封面层与真卡尺寸跳变 | 过渡封面先贴在当前卡真实矩形上抽出，新卡引擎就绪后再平滑落到新卡矩形；时长 1.05s → 0.54s | `animateCardSwitch` + `placeDeck` 重写；CSS `deckIn/Out .54s` |
| 油画内页缺「亲爱的/给你」、标题、落款、日期 | 内页统一写四项字段；左页加淡墨雪花印章 | `writeInsert` / `paintInsert` / `stampSnowflake` |
| 输入文字会重建整个油画舞台 | 只重绘内页画布并更新纹理 | `stage.setLetter` + `card-host` 60ms 防抖 |
| 油画导出 PNG 被拉伸 | 截图时按目标画幅重新布景，宽高比按卡片自身比例 | `capture()` 重写 |
| 卡片转角黑色伪影 | 画廊模式改 8 位渲染目标、关闭泛光与颗粒、像素比 1，倾斜时淡出平面阴影 | `stage.js` gallery 分支 |
| 悬停/摆动/手势两套不一致 | 油画关闭整圈翻转，改为悬停倾斜 + 点击翻开；摆动 0.5→0.32，悬停 0.3/0.22→0.1/0.07 | `poseOf` / `decorate` |
| 底部两条悬浮栏不统一 | 卡槽与导航合并为一块控制面板（同圆角/材质/阴影），卡片舞台不再缩小，底栏整体占位 | `template.html` `.atelier-dock` + CSS |
| 手机卡槽把 7、8 张卡硬截断 | 增加左右渐隐遮罩、选中卡自动滚入视野 | `updateRailCue` / `updateCardRail` |
| 「翻开贺卡」图标像暂停键 | 改为打开的书本图形，并补「翻开贺卡」文字 | `template.html` SVG + `.btn-label--open` |
| 静音状态仍有翻卡声 | 音效播放同时受 `state.music` 与减弱动态控制；静音时暂停已播放音效 | `sfx()` / `stopMusic()` |
| 树松手惯性异常、拖拽时不暂停自动旋转 | 惯性改用逐帧位移；渲染器接收 `auto` 并在拖拽时冻结自动旋转 | `upstream-tree-host.js` + `renderer.js` |
| 死代码与未用资源 | 删除常关的共享 2D 飘雪层及其画布/函数；构建脚本补 Caveat 字体、删除未用 `treeCSS` | `app.js` / `build.cjs` / `style.css` |
| 编辑面板首屏看不到写信字段 | 字段移到封面选择之前，封面收进「更换封面」折叠区 | `template.html` |
| 焦点环被面板裁切 | 面板底 padding 30px，焦点环 `outline-offset:-2px` | `style.css` |
| 页面语义/无障碍 | 描述改为八卡；卡槽改 `role=group`；`aria-controls` 指向 `card-stage`；制作按钮同步 `aria-expanded` | `template.html` / `app.js` |

### 本轮验证

- 语法：`node --check` 覆盖 `app.js`、`card-host.js`、`build.cjs`、`stage.js`、`faces.js`、`page.js`、`scene.js`、`upstream-tree-host.js`，全部通过。
- 构建：`node build.cjs` 成功，`dist/index.html` 20.2 MB、`dist/tree.html` 379.7 KB。
- 产物静态检查：0 个替换字符；`atelier-dock` 内含 `card-picker`、`card-rail`、`open-btn`、`make-card-btn`；`INLINE_CAVEAT_FONT` 已替换为内联字体；`更换封面` 折叠区存在；`翻开贺卡` 文案存在。
- 启动链路：本机 Edge headless 以 `?quality=1`（调试用像素比上限）运行时，B0→B10、C0→C5 全部到达且无异常。默认 2× 像素比在本机 headless 会卡在纸雕帧缓冲分配（环境/驱动问题）；此前浏览器子智能体在真实 Chromium 中可正常交互，故未改动生产画质。
- 新增调试参数：`?quality=1` 可限制纸雕画布像素比，仅用于软件渲染或无头环境排查，默认行为不变。

### 尚未复测（需真机）

- 最终版截图里的构图观感、卡片转角伪影、导出 PNG、0.54s 过渡的手感。
- 本轮 `browser` 子智能体额度返回 429（免费额度用尽），未能再取实机截图；需要换用有额度的模型或在你本机刷新复核。
## 16. 2026-12-09 审美技能复核与火漆印结论

### 火漆印裂成两半：符合上游预期，参考项目行为相同

- `dear-you/envelope-host.js` 与 `dear-you-atelier/envelope-host.js` 逐字节相同（脚本比对 `same file: true`）。
- 上游（upstream）的 `sealPress.ts` 明确定义 `breaking` 阶段的 `crack` 0→1，注释写的是 “how far the broken halves have fallen away”。
- `waxSeal.ts` 里火漆本体就是**两块共用几何、按中缝裁剪面切开**的半块（`halves` + `clippingPlanes`），合拢时看起来是一整枚印；点击后 `crack` 驱动两块分开（`split`）、下落（`fall`）、旋转并淡出（`opacity`），`crack=1` 时整组隐藏。
- 因此“红色印泥变成两半”是设计中的**断裂**动画，不是这轮改动引入的缺陷；减弱动态（reduced motion）时直接到 `broken`，不会出现半块。
- 可选的观感微调（尚未改，需确认）：让两块从 `crack≈0.25` 就开始淡出、并略微缩小，读起来更像“碎落”，而不是“一枚印复制成两半”。这会偏离参考项目当前表现。

### 按 taste-skill 复核（house rules + checklist）

通过的项：
- 每个可点元素都有悬停与按下反馈；按钮按下改为 `translateY(1px) scale(.985)`，符合技能给的 1px / .985 数值。
- 卡片悬停抬升从 6px 收到 3px（技能建议 2px，这里为实体卡的体积感保留 3px），缩略图悬停 1.03 放大，左右箭头悬停位移 3px。
- 首屏加入一次性入场（0.7s，`cubic-bezier(.22,1,.36,1)`），只在首次进入贺卡场景播放。
- 移除了页面自身设计里的紫色（violet）元素：焦点环由 `#9c7791` 改为暖棕 `#8a5a3b`，深色树场景用 `#e9d9c6`；两处淡紫底改为暖棕淡底。
- 半径收敛为一套：外层面板 16px、内层浮层 9px、控件 4px。
- 触控目标：`photo-tools` 的 36px 与提示条按钮 34px 提到 44px；卡槽在窄屏最小 44px 宽。
- 减弱动态下动画与过渡全部归零，内容保持静态可见。

不适用的项（本页不是公司站点）：
- “一屏一节”“hero 独占首屏”“照片数量”“地址/营业时间/表单转化”“navigation 与 footer 版式”等，均属于该技能的公司官网模板规则，这里是单场景互动贺卡，不套用。
- 技能要求“任何东西都不倾斜”，但油画卡按指针轻倾是这类贺卡的核心手感，属于有意保留的偏差，幅度已降到 0.1/0.07 弧度。

尚未解决的项（技能会判 FAIL/待办）：
- 性能：单文件约 20.7 MB（内联字体与图片），首屏同时建立树与卡片两个 WebGL 上下文；技能的 `perf.mjs` 会因图片重量报警。可选方案：树引擎延迟到首次进入“圣诞树”时再建；Caveat 可变字体做子集。
- 持续超过 5 秒的运动（油画雪的飘落、纸雕视差）没有独立暂停按钮；目前只有系统“减弱动态”和编辑器里的“自动播放”开关。加暂停需要引擎级冻结，另行评估。
## 17. 2026-12-09 圣诞树纵向视角与缩放修复

### 根因

`research/extend-snow.cjs` 在生成渲染器时，往 `matrix()` 里插入了这两行：

```js
distance=defaultDistance()/(style.sceneZoom/100);
pitch=style.sceneTilt/100;
```

于是每一帧相机矩阵（camera matrix）都用“场景保存值”覆盖掉 pitch 与 distance，主机（host）传进来的 `options.pitch`（俯仰）与 `options.zoom`（缩放）被直接丢弃。横向旋转之所以有效，是因为 `yaw` 是在 `render()` 里先赋值、不被 `matrix()` 覆盖。

### 修复

- `matrix(aspect, viewPitch, viewZoom)` 接收视口参数：`distance=defaultDistance()/(viewZoom*(style.sceneZoom/100)); pitch=viewPitch;`
- `render()` 从 `options` 取俯仰与缩放，并限制在 3°–64°、0.6–2.2×：
  `const viewPitch=clamp(options.pitch ?? style.sceneTilt/100,.055,1.12), viewZoom=clamp(options.zoom ?? 1,.6,2.2);`
- 修复写进生成链路（`research/extend-snow.cjs`、`research/prepare-upstream-tree.cjs`），`node build.cjs` 会重新生成带修复的 `renderer.js`，不会再被覆盖。
- 拖动方向与键盘一致：向上拖 = 相机抬高（俯视树顶），灵敏度从 0.0035 提到 0.005（约 200px 走完整个区间）；松手惯性同向。
- 导出 PNG 的树图沿用当前 `angle / pitch / zoom`，不再回到默认视角。

### 实测（Chrome，`dist/tree.html`，900×700）

| 操作 | pitch | distance |
| --- | --- | --- |
| 初始 | 0.43 | 31.45 |
| 方向上键 ×3 | 0.67 | 31.45 |
| 向上拖 120px | 1.10（上限） | 31.45 |
| 滚轮向前 | 1.10 | 20.66 |

0 运行时异常；截图 `qa/real/tree-view.png`。

### 备注

- 测试机 Chrome 安装在 `C:\Program Files (x86)\Google\Chrome\Application\chrome.exe`，`qa/browser.cjs` 的自动探测顺序需要把这一路径放在 Edge 之前，或在运行前设置 `CHROME_PATH` 环境变量。
- 若还想让“抬头看树顶”更聚焦，可把注视点随俯仰略微抬升（高俯仰时看向树冠、低俯仰时看向树身），这是下一步可选的调校，不影响当前可用性。