---
name: anim-blob-morph
description: "Organic SVG blob hero that morphs via time-noise and swells toward the cursor or finger, with listening/thinking/speaking states (a breathing 'voice' visual). Use when building a hero or loading visual for AI / voice / music products, or any organic breathing accent. 時間ノイズで変形しカーソルや指の方へ膨らむ有機的SVG blobヒーロー。AI・音声・音楽プロダクトのヒーローやロード中ステータスに使う。"
---

# anim-blob-morph (B·Lo · Blob Morphing)

Pure HTML + CSS + vanilla JS (SVG only, **zero dependencies**). SVG `<path>` blobs continuously deformed by time-noise, swelling toward the cursor or finger, with three synced states.

純粋な HTML + CSS + Vanilla JS（SVG のみ・**外部依存ゼロ**）。SVG `<path>` を時間ノイズで連続変形し、カーソルや指の方へ膨らむ。3 状態に同期。

## When to use / 使いどころ
- **EN:** Hero / first-view for AI, voice, or music products; "loading"/"thinking" status; idle-time filler; any soft organic breathing accent.
- **JP:** AI／音声／音楽プロダクトのヒーロー、ロード中ステータス、空白時間のフィラー、有機的に呼吸する装飾。

## Bundled assets / 同梱アセット
This skill folder is the reference implementation — copy from these files:
- `index.html` — full working demo (open to preview)
- `style.css` — the `.sy-*` / `.synch` component block
- `script.js` — the self-contained IIFE (the blob engine + the sample conversation)
- `README.md` — full human-facing doc (JP, with mechanism details)

## How to apply / 適用手順
1. **Copy 2 blocks / 2ブロックを移植:** everything from `COMPONENT` to `END COMPONENT` in `style.css`, and the whole `script.js`. No build step, no other CSS needed.
2. **Markup / マークアップ:** this is the whole blob. The product UI around it (`.sy-masthead`, `.sy-text`, `.sy-chat`) is optional. / これだけで動く。まわりの製品 UI は無くてよい。
   ```html
   <div class="synch" data-blob>
     <div class="sy-blobs" data-blob-host>
       <svg class="sy-blob sy-blob--outer" viewBox="-200 -200 400 400" aria-hidden="true">
         <defs><radialGradient id="blob-outer" cx="40%" cy="40%" r="65%"><stop offset="0"/><stop offset=".55"/><stop offset="1"/></radialGradient></defs>
         <path data-blob-path data-blob-role="outer" fill="url(#blob-outer)"/>
       </svg>
       <svg class="sy-blob sy-blob--inner" viewBox="-200 -200 400 400" aria-hidden="true">
         <defs><radialGradient id="blob-inner" cx="38%" cy="36%" r="70%"><stop offset="0"/><stop offset=".3"/><stop offset=".8"/></radialGradient></defs>
         <path data-blob-path data-blob-role="inner" fill="url(#blob-inner)"/>
       </svg>
     </div>
   </div>
   ```
3. **State API / 状態API:** the root element exposes `_blob`:
   ```js
   const root = document.querySelector('[data-blob]');
   root._blob.setState('thinking'); // 'listening' | 'thinking' | 'speaking'
   root._blob.beat();               // one-shot swell + ring / 一発の膨らみと輪
   root._blob.pause();              // freeze everything / すべて止める
   root._blob.play();
   ```

## Customizable attributes / カスタマイズ属性
| attribute | role | default | range |
|---|---|---|---|
| `data-blob-points` | control points (fewer = more angular) / 制御点数 | `12` | 4–32 |
| `data-blob-radius` | base radius (viewBox units) / 基準半径 | `120` | 50–200 |
| `data-blob-amp` | max per-point displacement / 揺らぎ幅 | `22` | 0–100 |
| `data-blob-cursor` | how far it stretches toward the pointer; `0` = off / 触れた方へ伸びる長さ | `56` | 0–200 |

Colors are CSS variables on `.synch`: `--blob-1` (center / 中心) `#ff2d55`, `--blob-2` (middle and glow / なかほどと光) `#a833ff`, `--blob-3` (edge / ふち) `#0066ff`. Override them per state with `.synch[data-blob-state="thinking"]{…}`.

Examples / 調整例: angular blob → `points="7" amp="34"`; stretchy → `cursor="80"`; calm only → `amp="10" cursor="0"`.

## 流用するときの決まり / Rules when reusing
- **使う所 / Where:** 「いま動いている」を見せたい 1 か所だけ（1 画面に 1 つ）。進み具合の数字の代わりや、本文の背景には使わない。 / One per screen, as the sign of life. Not a substitute for real progress, not a backdrop for body text.
- **文字 / Text:** ブロブの上に文字を重ねない。状態は必ず短い言葉でも添える（色と形だけに頼らない）。会話の例は 4 往復まで、返事は英字 70 字・和文 35 字まで。 / Keep text off the blob and always name the state in words. Up to 4 sample turns, replies up to 70 Latin or 35 Japanese characters.
- **指 / Touch:** 触れて横になぞると、その方へ伸び、離すとばねで戻る。`touch-action: pan-y pinch-zoom` は外さない（縦の流しと拡大が止まる）。初めて見えたときに 1 回だけ自分で伸びて見せる。 / Drag sideways to stretch, release to spring back. Keep `touch-action`, or scrolling over the blob breaks. It demonstrates itself once.
- **動きを減らす設定 / Reduced motion:** 描き続けず、できあがりの形を 1 枚だけ見せる。状態の違いは色とラベルで伝わる。 / One still shape; states still read through color and label.
- **重さ / Weight:** 見えている間だけ、1 秒に 60 回まで描く。ぼかしは outer の 1 枚だけ。`drop-shadow`・`backdrop-filter`・`hue-rotate` を足さない（毎回塗り直しになる）。 / Draws only while visible. One blur, on the outer layer; adding more filters means repainting them every frame.
- **やらない / Don't:** 自動で進む会話を出すなら PAUSE を消さない。`beat()` は 1 秒に 3 回まで（点滅に見える）。`rotate` や `scale` を `.sy-blob` に掛けない（触れた方と伸びる方がずれる）。 / Never ship the auto-advancing chat without PAUSE, never fire `beat()` more than 3 times a second, never transform `.sy-blob`.

## Accessibility & constraints / アクセシビリティと制約
- Respects `prefers-reduced-motion: reduce` (one still shape, no loops, no auto-advance). SVG is `aria-hidden` (decorative). Without JS the text stays readable: all sample turns are listed.
- Only pointer events on `data-blob-host` count. `beat()` spam is capped (no runaway growth).
- The sample chat reads a reply aloud (`role="status"`) only after the user presses a button.
- Outer and inner layers share one `setState`. For independent behavior, use separate instances; gradient ids are made unique automatically from the second one on.

> Full mechanism (Catmull-Rom → cubic Bézier, state model table) is in `README.md`.
