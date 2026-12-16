# Christmas Tree Atelier · 冬日来信 · 八卡版

把纸雕与油画两套贺卡家族放进同一个冬日礼物：四套纸雕贺卡 + 四套油画贺卡，一棵可横向转整圈、抬头看树顶、滚轮缩放的圣诞树。

这是独立目录 `christmas-tree-atelier`。

## 这一版做了什么

- **八套贺卡模板**
  - 纸雕四套：冬夜月光、森林来信、礼物工坊、雪镇。
  - 油画四套：初雪窗台、雪屋来信、鹿的午睡、灯下小猫。
- **两套卡片引擎**
  - 纸雕继续用原来的 3d-card-master 分层纸卡引擎。
  - 油画接 Ann Nguyen 的 oil-on-paper 渲染器：厚涂、跟随指针的光、可翻开读信、卡内雪与灯光。
- **树的取景**
  - 横向可转整圈，纵向只给“看树顶”的合理范围（约 3°–64°），不把树底翻过来。
  - 滚轮 / 双指缩放，松手有惯性；拖拽时暂停自动旋转，1.6 秒后恢复。
  - 键盘：左右转、上下俯仰、`+/-` 缩放、`Home` 复位；双击画面复位。
- **八卡接入同一套赠送流程**：火漆信封 → 翻开贺卡 → 合上化光 → 圣诞树。
- **首屏先选卡**：底部一条统一控制栏（封面卡槽 + 翻开/制作 + 贺卡/圣诞树/编辑/保存）；点缩略图或左右箭头切换，切换时封面按当前卡片真实位置抽出再落到新卡，尺寸不再跳；选好后先「翻开贺卡」看阅读面，或点「制作贺卡」进入右侧定制面板。
- **两套卡内侧读同一封信**：收件人、标题、正文、落款、日期在纸雕与油画里版式一致；油画卡左页有一枚淡雪花印章，不再是空白纸。
- **导出图片按卡片自身比例取景**：油画卡不再被强行拉到竖图尺寸。

## 更新记录

每一版的改动、已验证 / 未验证项都写在 [Releases](https://github.com/zxfadacai/christmas-tree-atelier/releases)。
README 只保留长期有效的说明：怎么跑、怎么用、目录结构、素材与许可。

## 本地运行

构建需要 Node.js 22+。首次安装依赖需要联网。

```sh
npm ci
npm run build
npm start
```

浏览器打开：

```text
http://127.0.0.1:8793
```

也可以直接用静态服务器指向 `dist/`：

```sh
python -m http.server 8793
```

## 使用

- `贺卡`：首屏是选卡。底部 8 个缩略图、左右箭头切换，`翻开贺卡` 打开阅读，`制作贺卡` 进入右侧定制面板；收起编辑器回到选卡。
- `场景`：改树形、树体、光点、光带、树顶、空中/地面粒子与薄雾。
- `照片`：最多 6 张，沿树身螺旋排布。
- `保存`：导出赠送版 HTML、可编辑 HTML、PNG 和树的样式 JSON。
- `预览`：从前面的火漆信封开始跑完整赠送流程。

树的取景：

| 操作 | 效果 |
| --- | --- |
| 左右拖动 | 绕树转整圈 |
| 上下拖动 | 抬头 / 低头，限制在看得好看的区间 |
| 滚轮 / 双指 | 缩放 |
| 双击 / Home | 复位取景 |
| 左右键 / 上下键 | 旋转 / 俯仰 |
| `+` / `-` | 缩放 |

## 文件结构

```text
christmas-tree-atelier/
├── index.html / app.js / card-host.js
├── template.html / style.css
├── upstream-tree-host.js
├── third_party/
│   ├── christmas-cards/       四套纸雕卡的素材与布局
│   ├── card-engine/           纸雕卡渲染器
│   ├── paint-card/            Ann 的油画卡渲染器、四张油画卡、许可
│   ├── pink-gold-tree/        树的 WebGL 渲染器
│   ├── reference-tree/        松枝树体
│   └── fonts/                 LongCang / ZhenKai Slab / Xiaolai / Yozai / Caveat / Pinyon Script
├── assets/sfx/                切换、翻开、合上的本地声效
├── dist/                      构建产物：index.html、tree.html
└── build/                     本地构建产物
```

## 素材与许可

- 四套纸雕卡：`christmas-cards` / `3d-card-master`，**PolyForm Noncommercial 1.0.0**；个人非商业送礼可以，商用/公开商业发布前必须处理授权。
- 四套油画卡与渲染器：Ann Nguyen，MIT；油画卡素材按项目所有者已取得的授权使用，详见 `third_party/paint-card/LICENSE-Ann-Nguyen.txt`。
- 树：`圣诞树代码.html` 松枝树 + Pink-Gold 渲染器；Pink-Gold/参考树没有独立许可，保留原声明，不额外授予权利。
- 字体：LongCang、LXGW ZhenKai Slab、Xiaolai（小赖）、Yozai（悠哉）、Caveat、Pinyon Script，前三款中文手写从各自作者 GitHub Releases 取官方 ttf，均为 SIL Open Font License 1.1，各自授权原文在 `third_party/fonts/*-OFL.txt`，并随产物一起内嵌进页面。
- 本项目自己的新增代码沿用 MIT 许可范围，但不覆盖上述上游部分。

最终公开部署或商业使用前，请重新核对 `LICENSE`、`THIRD_PARTY_NOTICES.txt` 和 `third_party/` 下的许可。

调试：`?quality=1` 可把纸雕画布像素比限制为 1，用于软件渲染或无头环境排查；默认行为不变。

## 声效

切换、翻开、合上使用了 `assets/sfx/` 的三段轻声效（来自 3dcards 参考页，按项目所有者授权使用）。它们会随页面本地加载，不请求外部接口；如果这版未来公开发布，请把声效授权一并纳入发布前核对。
