> 2026-10-24 适用范围更新：本文保留当时的方案与验收记录。旧配色、布局、导航位置、页面形态、组件树和动效数值不再是当前设计约束；新设计按根 DESIGN.md。内容、权限、保存、隐私、可访问性与资源生命周期要求仍按相应行为合同执行。本更新不宣称新设计已实施。

## 1. Motion Contract

- [x] 1.1 Define the V3-preserving motion budget, composition, control, tab, icon-swap, performance, and reduced-motion requirements.

## 2. Shared Motion Implementation

- [x] 2.1 Shorten route/stagger entrances, remove blur and persistent compositor hints, and eliminate route/stagger class collisions from production route roots.
- [x] 2.2 Refine control press and shared Button feedback with explicit transition properties, fine-pointer hover isolation, and still disabled states.
- [x] 2.3 Replace tab bounce with quiet selection continuity and make icon swaps small, fast, and blur-free.

## 3. Regression And Acceptance

- [x] 3.1 Update focused regression coverage and source ownership maps without changing V3 or the isolated V4 evaluation.
- [x] 3.2 Run strict OpenSpec validation and targeted motion/route tests.
- [x] 3.3 Run app and Functions type checks, full tests, lint, build, and staged/unstaged whitespace checks.
- [x] 3.4 Browser-verify login, record, analytics, dark/light, 390 px, mouse/keyboard tab changes, control press, reduced motion, console errors, and overflow.
