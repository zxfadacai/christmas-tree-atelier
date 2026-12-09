# 当前接入来源

用户截图指定：https://github.com/zhufeng13579-lab/Pink-Gold-Christmas-Tree

2026-12-02，保留原始index.html、Python和README，原文件不改动。先在Chrome运行原网页，截图为qa/upstream-original.png与qa/upstream-reference-camera.png，之后接入实际WebGL2渲染。

research/prepare-upstream-tree.cjs从原HTML提取八个着色器与WebGL运行时，生成本目录renderer.js。当前作为“光带树”选项保留原版RNG、螺旋路径、弧长采样、双层宽光带、亮珠和五角星；环境在其原分布上改为空中/地面雪材质。HDR/Bloom提升采样精度。编辑器连接代码位于research/upstream-adapter.txt与upstream-tree-host.js。另一“松枝树”直接来自用户附件，来源单独记录于../reference-tree/SOURCE.md。

取景使用原相机模型，距离由23调到31.45、目标高度由4.1调到4.2，横向小幅对应视频；金星通过编辑缩放75/95缩小至视频中的比例。Merry Christmas使用已有内嵌Pinyon Script置于左上。另添加颜色/光点/光带/树顶控制、心形选项、照片与生成时间线；未重写原生成算法。

v4阶段的qa/verify-upstream-fidelity.cjs曾核对337,670粒子及双层光带原始数据。当前使用qa/verify-tree-swap.cjs，对照保留的v5渲染器，核对基础生成数据、相机矩阵和实际空中/地面雪数据；并验证两种树选择和独立缩放。检查用于核对源码与功能，不等于用户视觉验收。

仓库未发现LICENSE，保留来源，不将该部分标记为MIT；没有修改或消除原作者权利。此目录随公开源码保留原始文件与来源记录，不额外授予上游未声明的权利。
