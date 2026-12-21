# Third-party notices and distribution boundaries

The project's AGPL-3.0-only declaration covers project-owned code that it has
authority to license. It does not relicense dependencies, music, fonts, icons
or other third-party material. Their copyright and license notices remain.
This is a targeted record of reviewed components, not a complete inventory.

## Historical GSAP dependency

GSAP 3.15.0 and ScrollTrigger were formerly used by the login story. Revision
0ff8c17dbd3be0a6485b4a499edb6f9a40fa3309 replaced that use with project-owned
browser-native motion and removed the manifest/lock entries. Current source
has no GSAP runtime imports; historical Git revisions retain their actual
third-party rights. This notice neither relicenses GSAP nor grants a linking
exception. Its historical Standard No Charge terms are available at
https://gsap.com/community/standard-license/.

## Fonts, icons and UI components

The locked @fontsource/inter and @fontsource/ibm-plex-mono packages use SIL OFL-1.1.
Material Symbols is no longer a runtime dependency; its historical notice is retained.
Retain their actual package copyright notices and OFL texts with distributed
font files. LICENSES/material-symbols-OFL.txt preserves the historical Material Symbols text.
Do not replace these notices with the project's AGPL license.

Radix, React, shadcn and html2canvas-pro retain their MIT notices. Lucide keeps
its ISC and inherited icon notices. Other dependencies retain their own
licenses. Modified or copied shadcn components need their upstream notice;
package metadata alone does not establish the provenance of every template.
LICENSES/shadcn-MIT.txt preserves the installed shadcn release's original
MIT notice for retained or derived shadcn material; it is also copied into
the build's license materials. This does not attribute every local component
to shadcn or replace other upstream notices.

The retired Button, Input, Textarea, NativeSelect and AlertDialog sources are
preserved in `archive/retired-web-ui-20261024/files/src/components/ui/`.
Their headers retain the official shadcn radix-nova source URLs and original
notices. They are historical evidence, not current runtime imports.
Current controls are project-owned Pearl wrappers around React Aria Components;
React Aria retains its Apache-2.0 license, collected from the locked runtime package.

## Audio assets: separate from the code license

The existing public/audio/tracks/AGENTS.md statements and audio files remain
unchanged. Audio is excluded from the AGPL code grant. This change does not
investigate the scope of music permissions, delete tracks or claim that public
or onward redistribution has been confirmed. Preserve the original asset
statements; this file grants no additional music rights.

## Build inclusion and source availability

The build includes LICENSE, LICENSING.md, historical MIT evidence, this notice
and the installed runtime releases' original license/notice files in dist/licenses.
The matching project and runtime release files are available in the source archive
linked from /source/index.html, together with its revision and content digest.
Copies retain their actual original terms; this is not a blanket upstream rights
or preferred-source certification. Source archives contain public source and
configuration examples, not private runtime data. Building files does not publish
them or confirm that an independently deployed backend has the same revision.

## PDF.js

`pdfjs-dist`（Mozilla PDF.js）用于浏览器 PDF 页面渲染，采用 Apache-2.0。CMap、标准字体和图像解码资源随包分发，其各目录原始 LICENSE 文件随构建收录；不将这些第三方资源改授 AGPL。项目及许可：[mozilla/pdf.js](https://github.com/mozilla/pdf.js)。

## AnyDoc

`@firecrawl/anydoc-wasm` 0.2.4 用于浏览器 Word 与文字 PDF 解析，采用 MIT。发布包对应 Git 修订为 `42bf1c5ecdde9eb0d96d6bd75a9e6698cf93b14c`；上游原始许可保存在 `LICENSES/anydoc-MIT.txt` 并随构建分发。WASM 和 JS 绑定保留其原有许可，不改授 AGPL。来源：[firecrawl/anydoc](https://github.com/firecrawl/anydoc/tree/42bf1c5ecdde9eb0d96d6bd75a9e6698cf93b14c)。

## Vercel AI SDK (Edge Functions)

The server-only SDK packages `ai` 6.0.351, `@ai-sdk/anthropic` 3.0.148,
`@ai-sdk/google` 3.0.156 and `@ai-sdk/openai-compatible` 2.0.96 are
Apache-2.0. Their npm releases retain the upstream notices. The reviewed
transitive licenses are Apache-2.0, MIT and the BSD-3-Clause option of
`json-schema` 0.4.0. The npm and Deno lockfiles record the resolved releases.
The root npm entries support local type checks and tests. Edge Functions
resolve their own server dependencies through the pinned npm imports.
The browser bundle has no AI SDK provider imports.
