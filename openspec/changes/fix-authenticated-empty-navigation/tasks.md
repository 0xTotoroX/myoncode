> 2026-10-24：下方勾选记录历史实施，不要求新设计沿用禁用侧栏和原文案；完整原文已归档。当前行为以同目录 specs 为准，代码实施暂停。

## 1. Specification

- [x] 1.1 Define the empty-workspace navigation boundary in an app-shell delta.

## 2. Implementation

- [x] 2.1 Stop `/app` from passing public Demo fallbacks when no real record exists.
- [x] 2.2 Render missing record/analytics destinations as accessible disabled sidebar entries with localized `先提取` / `Extract first` status.
- [x] 2.3 Preserve explicit `/demo/*` sidebar navigation and Demo badges for public Demo pages.

## 3. Validation And Documentation

- [x] 3.1 Update focused workspace regression coverage and ownership maps.
- [x] 3.2 Run OpenSpec validation, focused tests, type checks, lint, full tests, build, and browser checks for empty workspace and public Demo behavior.
