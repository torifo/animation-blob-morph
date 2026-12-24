# B·Lo · ブロブモーフィング

> SVG path を時間ノイズで連続変形させ、カーソルや指で触れた方へ膨らむ有機的なヒーロー。架空会話 AI **SYNCH** の listening / thinking / speaking という 3 状態に同期して呼吸する blob を組み込んだ実用デモ。

**Live demo**: https://torifo.github.io/animation-blob-morph/

![動きの見本](./preview.gif)

## 概要

| 項目 | 内容 |
|---|---|
| ジャンル | B · 流体 |
| 用途 | Lo · ローディング／ヒーロー |
| 主な参考 | Cuberto, Codrops |
| 依存 | なし（Pure HTML + CSS + Vanilla JS、SVG のみ） |
| 推奨配置 | AI／音声／音楽プロダクトのヒーロー、ロード中ステータス、空白時間のフィラー |

## スキルとして導入 / Install as a skill

このリポジトリは Claude Code / Codex CLI 共通の **`SKILL.md`**（オープン標準）を同梱しており、AI エージェントのスキルとして使えます。リポジトリ自体をスキルディレクトリへリンクするだけです。

This repo ships a cross-agent **`SKILL.md`** (open standard) usable by both Claude Code and Codex CLI. Just link the repo into the agent's skills directory.

```bash
# Claude Code
ln -s "$(pwd)" ~/.claude/skills/anim-blob-morph
# Codex CLI
ln -s "$(pwd)" ~/.codex/skills/anim-blob-morph
```

エージェントを再起動すると `description` に基づき自動でマッチします（スキル名: `anim-blob-morph`）。
Restart the agent; it is matched automatically by the skill's `description` (skill name: `anim-blob-morph`).

## 仕組み

各 blob は SVG の単一 `<path>`。N 個の制御点 (`data-blob-points`、既定 12) を円周上に配置し、毎フレーム以下で更新する：

```
θ_i   = (i / N) * 2π
wave  = 0.56·sin(θ + 0.55t) + 0.33·sin(2θ − 1.27t) + 0.11·sin(3θ + 2.55t)   // 山の数が整数なので 1 周で必ず閉じる
r_i   = baseR * modeSize * breath + wave(θ_i, phase) * amp * modeAmp + puff
a_i   = θ_i + wave(θ_i, phase * 0.78) * 0.08
(x,y) = r_i * (cos(a_i), sin(a_i)) + pull * ((1 + cos(a_i と pull の角度差)) / 2)²
```

- `phase` は「経過時間 × 速さ」ではなく、毎フレーム `dt * 速さ` を足して進める。状態が変わって速さが替わっても形が飛ばない。
- `pull` はカーソル・指の方へ伸びる量（最大 `data-blob-cursor`）。ばねで追いかけるので、離すと行き過ぎてから戻る。芯（inner）は形を保ったまま、まるごと寄る。
- `puff` は `beat()` と、`speaking` の間の声の脈で膨らむ量。これもばね。

その N 点を **Catmull-Rom → 3 次ベジェ** に変換して closed path にする。outer / inner の 2 レイヤーは異なる位相と速度倍率で同じパイプを通る。奥行きは CSS の `mix-blend-mode: screen`、グラデーション、outer だけに掛けた `blur` で作る。まわりの光は円のグラデーションで、毎フレームのぼかし直しをしない。

描くのは blob が画面に見えている間だけ（`IntersectionObserver`）。120Hz の画面でも 1 秒に 60 回まで。部品が画面の外にあるとき・頁が裏にあるとき・PAUSE の間は、ルートに `is-still` が付き、CSS の繰り返しも止まる。

### 状態モデル

| 状態 | amp 倍率 | speed 倍率 | 大きさ | 芯の大きさ | 色 |
|---|---|---|---|---|---|
| `listening` | 1.0 | 1.0 | 1.0 | 1.0 | 赤・紫・青（`--blob-1〜3` の既定） |
| `thinking` | 1.55 | 2.4 | 0.96 | 1.0 | 水色・青・藍 |
| `speaking` | 1.28 | 1.7 | 1.07 + 声の脈 | 1.16 | 橙・赤・紫、まわりの光を強く |

`beat()` を呼ぶと、ばねで一度膨らんで戻り、輪が 1 つ広がる（鼓動）。

## 組み込み手順

### 1. 2 ファイルをコピー

`style.css` の `COMPONENT` から `END COMPONENT` まで（`.sy-*` / `.synch`）と、`script.js` の全体を移植先へ。外部依存ゼロ。頁側に `--hi`・`--alt`・`--font`・`--serif`・`--mono` があればその値を使い、無ければ部品の中の既定で動く。

### 2. マークアップ

```html
<div class="synch"
     data-blob
     data-blob-points="12"
     data-blob-radius="120"
     data-blob-amp="22"
     data-blob-cursor="56">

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

色は `<stop>` に書かず、CSS 変数で渡す。同じ頁に 2 つ置くときも、このまま並べてよい（2 つ目からは `script.js` がグラデーションの id に番号を足す）。`<path>` に `d` を書いておくと、JS が動く前や動かないときにもその形が見える。

### 3. API

ルート要素には `_blob` が生える：

```js
const root = document.querySelector('[data-blob]');
root._blob.setState('thinking');   // 'listening' | 'thinking' | 'speaking'
root._blob.beat();                  // 一発膨らんで輪が広がる
root._blob.pause();                 // すべて止める
root._blob.play();                  // また動かす
```

### 4. 会話パネル（任意）

`index.html` の `.sy-chat` をそのまま写し、`data-turn` の中の文を差し替える。listening → thinking → speaking → listening の順に 1 往復 8 秒で進み、状態を blob へ渡す。ボタンに付ける印は次の 3 つ。

| データ属性 | 押すと |
|---|---|
| `data-chat-ask` | 次の会話を始める（中の `data-chat-ask-text` に、いまの状態が出る） |
| `data-chat-skip` | 次の会話へ進む |
| `data-chat-pause` | 動きをすべて止める・また動かす |

blob そのものを押しても、次の会話が始まる。

## カスタマイズ可能な属性

| データ属性 | 役割 | デフォルト | 範囲 |
|---|---|---|---|
| `data-blob-points` | 制御点の数（少ないほど角ばる） | `12` | 4〜32 |
| `data-blob-radius` | 基準半径（viewBox 単位） | `120` | 50〜200 |
| `data-blob-amp` | 各点の最大変位（揺らぎ） | `22` | 0〜100 |
| `data-blob-cursor` | カーソルや指の方へ伸びる長さ（`0` で反応しない） | `56` | 0〜200 |

| CSS 変数（`.synch` に置く） | 役割 | デフォルト |
|---|---|---|
| `--blob-1` | 中心の色 | `#ff2d55` |
| `--blob-2` | なかほどの色と、まわりの光 | `#a833ff` |
| `--blob-3` | ふちの色 | `#0066ff` |

### よくある調整例

```html
<!-- 角ばった blob（点を減らしてカクッと） -->
<div class="synch" data-blob data-blob-points="7" data-blob-amp="34"> ... </div>

<!-- 指やカーソルの方へ大きく伸びる -->
<div class="synch" data-blob data-blob-cursor="80"> ... </div>

<!-- 穏やかに揺らぐだけ -->
<div class="synch" data-blob data-blob-amp="10" data-blob-cursor="0"> ... </div>
```

```css
/* 考えているときの色だけ替える */
.synch[data-blob-state="thinking"]{--blob-1:#b8ffd9;--blob-2:#00b37a;--blob-3:#00524f}
```

## アクセシビリティ

- `prefers-reduced-motion: reduce` 時は描き続けず、できあがりの形を 1 枚だけ描く。会話は返事まで見せたまま止まり、ボタンを押したときだけ 1 往復進む。
- 自動で進む会話は PAUSE で止められる。止めても途中の姿は残らず、返事まで見える。
- SVG は装飾扱いで `aria-hidden`。自動の循環は読み上げず、ボタンを押したときだけ返事を 1 回読み上げる（`role="status"`）。
- JS が動かないときは、会話が 4 つとも並んで読める。
- カーソルと指はホスト要素 (`data-blob-host`) の pointer event だけ拾い、外側で動かしても影響しない。指で縦に流す操作と拡大は止めない（`touch-action: pan-y pinch-zoom`）。

## 制約 / 既知の挙動

- 触れた位置は、入ったときと、頁が流れた・画面の大きさが変わったあとにだけ測る。触れている間に JS で部品を動かす使い方では、位置がずれる。
- `.sy-blob` に CSS の `rotate` や `scale` を掛けると、触れた方と伸びる方がずれる。大きさは `data-blob-radius` で変える。
- 2 レイヤーの outer / inner は独立位相だが、共通の `setState` を共有する（同じリズムで揺らぐ）。レイヤーごとに異なる挙動が欲しい場合は分けたインスタンスにする。
- `beat()` を高頻度で連打しても、膨らみは頭打ちになる（無限に膨張しない）。

## 変更履歴

- **v0.2** — カーソルと指を同じ道に。触れた方へ伸びてばねで戻る。見えている間だけ描く。色を CSS 変数に。会話を listening → thinking → speaking の順にし、PAUSE を追加。
- **v0.1** — 初版。12 点 Catmull-Rom blob × 2 レイヤー、listening/thinking/speaking 状態切替、SYNCH 会話パネル（4 ターン 6s 循環）。

## ライセンス

[MIT](LICENSE) © 2026 torifo

ANIMATION DESIGN STUDY の一部として公開（コピペ自由）。
