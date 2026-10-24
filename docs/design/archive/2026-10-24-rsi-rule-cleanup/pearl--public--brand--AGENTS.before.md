# 品牌候选样张

父级：[AGENTS.md](../../AGENTS.md)

firefly-*.svg：萤火虫微光黑白候选；头部、双翼与分离腹部共五个实色路径。mark/light/dark/favicon 由现有导出脚本生成，仍仅用于独立 Demo。

unicorn-clover-before-*.svg、unicorn-clover-contour-*.svg：当前四叶孔上一版的矢量对照与开放四叶留白精修；原图/新构思 PNG 位于 concepts/，可在评审页展开核对。黑白为主，仍未定稿。
jian-window-*.svg、myon-pages-*.svg、unicorn-page-*.svg：此前名称关联探索，保留为历史候选。
unicorn-ray-*.svg、unicorn-fold-*.svg、unicorn-aurora-*.svg：当前一角、折光、长风三款独角兽探索；color 为纯色块多彩稿。unicorn-sign-color.svg 是现有独角兽的多彩比较条件。
clover-stem-*.svg、clover-orbit-*.svg、clover-rise-*.svg：连叶、环叶、向生三款历史方案，用户已否决造型。
deer-sign-*.svg、unicorn-sign-*.svg、clover-sign-*.svg：上一轮统一方案，保留在历史区。
unicorn-*.svg：上轮独角兽；current-*.svg：原四叶草。
deer-profile-*.svg、deer-geometric-*.svg、clover-bloom-*.svg：上一轮产品图标，折叠保留。
clover-spread-*.svg、clover-space-*.svg、clover-linked-*.svg：更早的四叶草微调，仅历史样张。
每组 mark 是单色矢量，light/dark 是白底/黑底平面样张，favicon 随系统明暗切换。原图保留叶片透明度，其余候选为实色。由 scripts/export-brand.mjs 从 src/brand.ts 生成，不分别编辑；不含渐变、阴影或立体底板，不是正式 PWA/原生资源。
references/：两份官方参照原文件、来源与摘要；[地图](references/AGENTS.md)。仅在比较板展示，不是本项目品牌素材。
jianguang-*.svg、tongcheng-*.svg、zhiye-*.svg：被用户否决的上一轮样张，作为历史记录保留，不进入本轮 UI 或生成脚本。

[PROTOCOL]: 变更时更新此头部，然后检查 AGENTS.md

`unicorn-quiet-*.svg`：本轮紧凑单轮廓独角兽；mark/light/dark/favicon 均从 src/brand.ts 导出。与旧 `unicorn-*.svg` 分开，支持前后比较。

`unicorn-line-*.svg`：线条轻描候选，开放圆头描边和尖角；SVG 保留可编辑描边、按 viewBox 缩放。mark/light/dark/favicon 均由同一源生成，明暗 favicon 同步处理 fill 与 color。

`unicorn-flow-line-*.svg`：用户附图长角、双流线的线描候选，保留可编辑描边；`concepts/unicorn-flow-source.png` 是用户原图，`concepts/unicorn-flow-line.png` 是内置 imagegen 转换稿，仅作比对，不进入运行时品牌。

`unicorn-r1-*.svg`：R1 实心精修的 mark/light/dark/favicon 四份矢量，只有黑白。`concepts/unicorn-r1-source.png` 保存用户 R1 方案板，`unicorn-r1-concept.png` 保存内置 imagegen 精修图；图片只用于来源核对，不进入运行时图标。
