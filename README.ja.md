<div align="center">

<img src="./docs/images/hero-banner.webp" alt="Uranai — 星穹タロット占い館" width="100%" />

<br />

# ✦ Uranai · 星穹タロット占い館

**モバイル最適化・PWA・Docker 対応の没入型 3D タロット占い Web アプリ**

<p>
  <a href="./README.md">简体中文</a> &nbsp;·&nbsp;
  <a href="./README.en.md">English</a> &nbsp;·&nbsp;
  <strong>日本語</strong>
</p>

<p>
  <img src="https://img.shields.io/badge/Next.js-15-09090f?style=flat-square&logo=nextdotjs&logoColor=f0d27a&labelColor=181628" alt="Next.js 15" />
  <img src="https://img.shields.io/badge/React-19-09090f?style=flat-square&logo=react&logoColor=67e8f9&labelColor=181628" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5-09090f?style=flat-square&logo=typescript&logoColor=a78bfa&labelColor=181628" alt="TypeScript 5" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-09090f?style=flat-square&logo=tailwindcss&logoColor=38bdf8&labelColor=181628" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/Decks-78×2_HD-d4af37?style=flat-square&labelColor=181628" alt="78x2 HD Decks" />
  <img src="https://img.shields.io/badge/i18n-ZH_·_EN_·_JA-e0a4ff?style=flat-square&labelColor=181628" alt="3言語対応 ZH / EN / JA" />
  <img src="https://img.shields.io/badge/Docker-Standalone-2496ed?style=flat-square&logo=docker&logoColor=white&labelColor=181628" alt="Docker Ready" />
  <img src="https://img.shields.io/badge/PWA-Mobile_First-3db88c?style=flat-square&labelColor=181628" alt="PWA Ready" />
  <a href="./LICENSE"><img src="https://img.shields.io/badge/Code-AGPL--3.0-f59e0b?style=flat-square&labelColor=181628" alt="Code License: AGPL-3.0" /></a>
  <a href="./public/decks/mucha-hamster/LICENSE"><img src="https://img.shields.io/badge/Artwork-CC_BY--NC--SA_4.0-e11d48?style=flat-square&labelColor=181628" alt="Artwork License: CC BY-NC-SA 4.0 (Non-Commercial)" /></a>
</p>

<p>
  <a href="#-インタラクティブデモ">動作デモ</a> &nbsp;·&nbsp;
  <a href="#-画面プレビュー">画面プレビュー</a> &nbsp;·&nbsp;
  <a href="#-主な機能">主な機能</a> &nbsp;·&nbsp;
  <a href="#-フル-78-枚--2-種類の高解像度デッキ">2 種類のデッキ</a> &nbsp;·&nbsp;
  <a href="#-5-種類のクロステーマと質感スタジオ">クロススタジオ</a> &nbsp;·&nbsp;
  <a href="#-クイックスタートデプロイ">クイックスタート</a> &nbsp;·&nbsp;
  <a href="#-技術スタックとディレクトリ構成">技術構成</a> &nbsp;·&nbsp;
  <a href="#-コントリビュート">コントリビュート</a>
</p>

</div>

---

## ✨ 概要

**Uranai（星穹タロット）** は、実物のタロットカードが持つ重み・光の反射・静かな儀式性をブラウザ上で再現する Web アプリケーションです。月相とともに今日の 1 枚を引くデイリーリーディングから、iPad やデスクトップで 78 枚すべてを広げられるバーチャル・テーブルトップ、さらには**手元の実物タロットカード**を使った占いを高速検索・軽量スプレッド図・AI 総合リーディングで支える「実物カード補助モード」まで、あらゆる占いスタイルに寄り添います。

---

## 🎬 インタラクティブ・デモ

<div align="center">
  <img src="./docs/images/demo-table-shuffle-ja.webp" alt="テーブルトップ・シャッフルデモ：リフル、全 78 枚ウォッシュ、リボンスプレッドと一括反転" width="100%" />
  <br />
  <strong>テーブルトップ・シャッフルモード（<code>/table</code>）</strong>
  <br />
  <sub>リフルシャッフル · 全 78 枚クロス上ウォッシュ · 渦状回収 · カーブ・リボンスプレッド展開＆スプレッド一括オープン</sub>
</div>

<br />

<table>
  <tr>
    <td width="50%" align="center">
      <img src="./docs/images/demo-daily-draw-ja.webp" alt="デイリードロー動作デモ：スペキュラ光沢、3D フリップと今日のメッセージ" width="100%" />
      <br />
      <strong>今日の 1 枚ドロー（<code>/</code>）</strong>
      <br />
      <sub>浮遊 3D 光沢インタラクション · タップ反転演出 · リアルタイム箔押しハイライト＆今日の啓示</sub>
    </td>
    <td width="50%" align="center">
      <img src="./docs/images/demo-card-inspector-ja.webp" alt="360° カード鑑賞デモ：自由回転、350gsm 金縁エッジと領域別解説切替" width="100%" />
      <br />
      <strong>360° カード鑑賞ビューアー</strong>
      <br />
      <sub>表裏 360° フリーオービット回転 · 350gsm 金縁エッジ表現 · 恋愛／仕事／金運タブ切替</sub>
    </td>
  </tr>
</table>

---

## 📸 画面プレビュー

<table>
  <tr>
    <td width="50%" align="center">
      <img src="./docs/images/screen-daily.webp" alt="今日のオラクル" width="100%" />
      <br />
      <strong>今日のオラクル（<code>/</code>）</strong>
      <br />
      <sub>リアルタイム天文学月相 · 今日の 1 枚ドロー · 3D 箔押し演出 &amp; AI メッセージ</sub>
    </td>
    <td width="50%" align="center">
      <img src="./docs/images/screen-table.webp" alt="バーチャル・テーブルトップ" width="100%" />
      <br />
      <strong>バーチャル・テーブルトップ（<code>/table</code>）</strong>
      <br />
      <sub>全 78 枚ウォッシュ／リフル／カット／リボンスプレッド · スロット吸着 &amp; 解説ポップアップ</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="./docs/images/screen-assist.webp" alt="実物カード補助モード" width="100%" />
      <br />
      <strong>実物カード補助モード（<code>/assist</code>）</strong>
      <br />
      <sub>高速マルチ検索 · 超軽量 2D スプレッド配置プレビュー（2 タップ入替）· AI 総合解釈</sub>
    </td>
    <td width="50%" align="center">
      <img src="./docs/images/screen-inspector-3d.webp" alt="360° 3D カード鑑賞モーダル" width="100%" />
      <br />
      <strong>360° 自由回転 3D カード鑑賞</strong>
      <br />
      <sub>350gsm 金縁エッジ再現 · ジャイロ追従スペキュラ光沢 · 正逆 5 領域フル解説</sub>
    </td>
  </tr>
</table>

<details>
  <summary>📖 <strong>クリックして表示：全 78 枚アルカナ図鑑（<code>/gallery</code>）</strong></summary>
  <br />
  <div align="center">
    <img src="./docs/images/screen-gallery.webp" alt="全 78 枚アルカナ図鑑" width="92%" />
  </div>
</details>

---

## 🌟 主な機能

### 1. リアルな 3D 物理カード表現と五感演出
- **金縁エッジとジャイロ追従ハイライト**：350gsm 厚紙の金縁・紙目テクスチャ・指／マウス／スマホのジャイロセンサーに反応する金属光沢を再現。シングルトン型ジャイロバスと CSS 変数駆動により、React の余分な再描画を排除しています。
- **360° フリーオービット鑑賞**：すべてのカードを全画面 360° ビューアーで自由に回転可能。表面・裏面・立体的な金縁・正位置／逆位置をじっくり鑑賞できます。
- **プロシージャル効果音 & ハプティクス**：Web Audio API で合成した紙擦れ・シャッフル・ドロー・カード反転・チャイム音とモバイル振動フィードバックを内蔵（設定から個別に ON/OFF 可能）。

### 2. シーンに合わせて選べる 4 つのモード
| モード | ルート | 特徴 |
| :--- | :---: | :--- |
| **今日のオラクル** | `/` | 当日の天文学的月相と輝度を表示。1 日 1 枚のドロー体験、5 領域の基礎解説、ストリーミング AI アドバイスを提供。 |
| **ガイド付きスプレッド占い** | `/reading` | 6 つの相談テーマ × 6 種類の定番スプレッド（1 枚〜10 枚ケルト十字）。シャッフル・カット・片手スワイプのアーチ型カード扇から直感的に引けます。 |
| **バーチャル・テーブルトップ** | `/table` | iPad や大画面に最適な全面クロス空間。**全 78 枚**のテーブル揉み洗い（ウォッシュ）、リフルシャッフル、カット、指でなぞるシルクリボン展開、自由配置／スプレッド吸着、対面フリップ、右下クイック解説カードを搭載。 |
| **実物カード補助モード** | `/assist` | **手元の実物タロットカード**での占いをサポート。別名・スート・数字・エレメントでの高速絞り込み、ワンタップ 5 領域クイック辞書、**超軽量 2D スプレッド配置プレビュー図**（2 タップで配置入替・補足カード対応・ケルト十字用クイック選択バー）、AI 総合リーディングまでシームレスに完結。 |

### 3. カスタマイズ可能なデッキプール（使用カード範囲）
- テーブルトップ・ガイド占い・設定画面からいつでも抽選プールを切り替え可能。**6 種の伝統プリセット**（全 78 枚／大アルカナ 22 枚のみ／小アルカナ 56 枚のみ／数札 40 枚／大アルカナ＋コート 38 枚／コートカード 16 枚）と **3 種のテーマ別テンプレート**（恋愛特化・仕事＆金運・明晰判断）、さらにスート単位・カード個別の除外にも対応しています。

### 4. デュアル解釈エンジン（オフライン全収録 + ストリーミング AI）
- **完全オフライン 78 枚辞典**：全 78 枚の正位置・逆位置キーワード、アファメーション、および 5 領域の詳細解釈（**総合・恋愛・仕事／学業・金運・行動アドバイス**）をアプリ内に完全収録。
- **サーバープロキシ ＋ ブラウザ直接ストリーミング AI**：Docker/Node 環境の `/api/reading` SSE プロキシに加え、GitHub Pages 静的ホスティングや個人 API キー運用に最適な**ブラウザ直接ストリーミングモード**を搭載。OpenRouter・DeepSeek・Google Gemini (OpenAI API)・SiliconFlow・Groq などの CORS 対応プロバイダープリセットと接続テストを内蔵しています。

### 5. アルカナ図鑑 & マルチデバイス履歴同期
- **78 枚アルカナ図鑑（`/gallery`）**：検索・大アルカナ／4 スート絞り込み・デッキ即時切替・360° 鑑賞に対応。iOS Safari でも軽快に表示される WebP サムネイルと多段フォールバックを実装しています。
- **占い履歴とクラウド同期（`/history`）**：リーディング結果と振り返りメモを自動保存し、JSON インポート／エクスポートに対応。DB なしでもブラウザのローカルストレージで即座に動作し、Supabase を設定すればアカウント認証・クラウド同期が自動で有効になります。

### 6. 3 言語対応（中文 / English / 日本語）
- **ブラウザ言語自動判定＆ワンタップ切替**：初回アクセス時にブラウザの言語設定を自動認識して表示。ヘッダー・バーチャルテーブルトップ・設定画面のコンパクトな言語スイッチャーから、いつでも即座に**日本語 / English / 简体中文**を切り替えられます。
- **全 78 枚日本語タロット辞典＆日本語 AI リーディング**：全 78 枚の正位置・逆位置 5 領域フル解説を日本語・英語・中国語で完全収録。スプレッド・デッキ・テーマ名称からストリーミング AI 解釈まで、選択中の言語に完全ローカライズされます。

### 7. カスタムデッキ＆クロス工房（ブラウザ内 IndexedDB 保存）
- **コード不要でオリジナルデッキ＆クロスを導入**：設定画面・ヘッダーのクイックシート・図鑑・バーチャルテーブルトップから**カスタム工房**を開き、`.zip` アーカイブや画像フォルダをドラッグ＆ドロップするだけで自分だけのタロットデッキ（標準スラッグ `00-the-fool.*` または連番 `00`–`77`、専用裏面 `card-back.*`、任意 `manifest.json`、不足カードの自動フォールバック対応）や横長クロス背景を取り込めます。
- **自動 WebP 最適化＆完全ローカルプライバシー**：アップロードした画像はブラウザ内のオフスクリーン Canvas で高画質 WebP と軽量サムネイルに自動変換され、**ブラウザの IndexedDB のみに保存**されます（外部サーバーへの送信なし）。モーダル内に 3 言語対応の**アップロード仕様ガイド**と `manifest.json` テンプレートのワンクリックダウンロードも備えています。

---

## 🃏 フル 78 枚 × 2 種類の高解像度デッキ

<div align="center">
  <img src="./docs/images/deck-showcase.webp" alt="2 種類のフル 78 枚タロットデッキ" width="100%" />
</div>

<br />

| デッキ名 | 収録枚数 | スタイル・特徴 |
| :--- | :---: | :--- |
| **ミュシャ・ハムスタータロット（Mucha Hamster Tarot）** | **全 78 枚オリジナル HD ＋ 専用裏面** | アルフォンス・ミュシャのアール・ヌーヴォー装飾アーチ・草花と愛らしいハムスターを融合した全 78 枚オリジナルリトグラフ風デッキ。星夜の双子ハムスター専用カードバック付き。 |
| **ライダー・ウェイト版（Rider–Waite–Smith 1909）** | **全 78 枚高精細修復 HD** | パメラ・コールマン・スミスによる 1909 年クラシック・パブリックドメイン版（大アルカナ 22 枚＋小アルカナ 56 枚）を高精細修復。古典アストロラーベ金箔裏面を採用。 |

> デッキ定義はデータ駆動設計（[`src/data/decks.ts`](./src/data/decks.ts)）です。個人利用のデッキはアプリ内の**カスタム工房**から `.zip`／フォルダでそのまま取り込め（IndexedDB にローカル保存）、新しい組み込みデッキの PR 投稿は [`CONTRIBUTING.md`](./CONTRIBUTING.md) をご参照ください。

---

## 🎨 5 種類のクロステーマと質感スタジオ

<div align="center">
  <img src="./docs/images/themes-showcase.webp" alt="5 種類のタロットクロステーマ" width="100%" />
</div>

<br />

- **5 種類の連動テーマ**：**星空ヴェルヴェット**（Celestial Velvet・標準）、**エメラルドサロン**（Emerald Salon）、**アストラル星雲**（Astral Nebula）、**羊皮紙リネン**（Parchment Linen・ライトテーマ）、**月影墨染**（Lunar Ink）。
- **フォトリアル・クロススタジオ**：**5 種の布地テクスチャ**（濃密ベルベット／粗織りリネン／シルクブロケード／マットスエード／金糸星紗）、**5 種の祭壇刺繍モチーフ**（アストロラーベ／月相／ミュシャ植物紋／ケルト結び／ミニマル無地）、**4 種のライティング**（キャンドル／月光／神殿スポット／自然光）、さらにドレープ深度・周辺減光・金縁・Canvas 浮遊パーティクル密度を自在に調整可能。
- **オフスクリーン合成による高フレームレート**：静的な織目・皺・模様を単一のオフスクリーン Canvas に一括ベイクし、動的光沢は GPU `translate3d` のみで処理するため、モバイルや 10 枚スプレッド時でも軽快に動作します。
- **カスタムクロス画像のアップロード**：組み込みテーマに加え、お好みの横長クロス画像（推奨 `1920×1080` または `1920×1200`）をアップロードし、ダーク／ライト調・アクセントカラー・コントラストオーバーレイをリアルタイムプレビューしながらローカル保存できます。

---

## 🧭 収録スプレッド一覧

| スプレッド名 | 英語名 | 枚数 | 難易度 | おすすめの用途 |
| :--- | :--- | :---: | :---: | :--- |
| **ワンオラクル** | Single Oracle | 1 | 入門 | 毎日の指針、直感的なヒント、単一の明確な質問 |
| **時間の流れ** | Time Flow | 3 | 入門 | 過去・現在・未来の因果と展開をシンプルに把握 |
| **洞察と行動** | Insight & Action | 3 | 入門 | 現状の本質・取るべき行動・期待される変化を整理 |
| **五芒星クロス** | Five-Card Cross | 5 | 中級 | 中心課題、背景要因、潜在的障害、追い風、今後の展開 |
| **恋人たちの鏡** | Mirror of Love | 6 | 中級 | 自分と相手の本心・態度を対照し、絆のテーマと未来を読む |
| **ケルト十字** | Celtic Cross | 10 | 上級 | 伝統的な 10 枚総合スプレッド（90° 交差の障害カード対応） |

---

## 🚀 クイックスタート・デプロイ

### 方法 1：ローカル開発

**Node.js 20+** と **pnpm** が必要です。

```bash
git clone https://github.com/YuSaZh/uranai.git
cd uranai

pnpm install
cp .env.example .env.local
pnpm dev
```

ブラウザで `http://localhost:3000` を開きます。

### 方法 2：Docker Compose ワンコマンド起動（推奨）

Next.js `output: "standalone"` を用いた軽量マルチステージ `Dockerfile` とヘルスチェックエンドポイント `GET /api/health` を備えています。

```bash
git clone https://github.com/YuSaZh/uranai.git
cd uranai

cp .env.example .env
# 必要に応じて .env に AI_API_KEY や Supabase 情報を記入（空欄でもローカルモードで動作）
docker compose up -d --build
```

デフォルトではポート **`3232`** で待ち受けます（`.env` の `URANAI_PORT` で変更可能）。`curl http://127.0.0.1:3232/api/health` で稼働状態を確認できます。

### 方法 3：GitHub Pages 静的デプロイ（サーバー不要）

自動ビルド＆公開ワークフロー [`.github/workflows/deploy-pages.yml`](./.github/workflows/deploy-pages.yml) を内蔵しており、バックエンドサーバーなしでそのまま公開できます：

1. 本リポジトリを Fork し、**Settings → Pages → Source** で **GitHub Actions** を選択します。
2. `main` ブランチへのプッシュ（または手動実行）で `pnpm run build:pages` が自動実行され、サブパス対応の静的サイト `out/` が GitHub Pages へデプロイされます（カスタムルートドメインを使う場合はリポジトリ変数 `PAGES_CUSTOM_DOMAIN` を設定してください）。
3. **ブラウザ直接ストリーミング AI**：オフライン 78 枚 3 言語辞典・テーブルトップ・ローカル履歴・IndexedDB カスタム工房はすべて静的環境でそのまま動作し、AI リーディングは設定画面（`/settings`）から OpenRouter・DeepSeek・Google Gemini・SiliconFlow・Groq などの CORS 対応プロバイダーと個人 API キーを設定するだけでブラウザから直接ストリーミング実行できます。

### 環境変数リファレンス

| 変数名 | 必須 | デフォルト値 | 説明 |
| :--- | :---: | :--- | :--- |
| `URANAI_PORT` | 任意 | `3232` | Docker Compose のホスト側公開ポート |
| `AI_API_BASE_URL` | 任意 | `https://api.openai.com/v1` | OpenAI 互換 API エンドポイント（DeepSeek / OpenRouter / Gemini 等） |
| `AI_API_KEY` | 任意 | — | サーバー共通 AI API キー（未設定時は設定画面から各自入力可能） |
| `AI_MODEL` | 任意 | `gpt-4o-mini` | デフォルト使用モデル名 |
| `NEXT_PUBLIC_SUPABASE_URL` | 任意 | — | Supabase プロジェクト URL（未設定時は自動でローカル保存モード） |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | 任意 | — | Supabase 公開 Anon キー |

### Supabase クラウド同期の有効化（任意）

1. Supabase プロジェクトの **SQL Editor** で [`supabase/migrations/001_init.sql`](./supabase/migrations/001_init.sql) を実行します。
2. `.env` に `NEXT_PUBLIC_SUPABASE_URL` と `NEXT_PUBLIC_SUPABASE_ANON_KEY` を設定して再ビルド・起動します。
3. 未設定の場合もブラウザの `localStorage` に安全に保存され、JSON によるバックアップ・復元が可能です。

---

## 📦 技術スタックとディレクトリ構成

- **フレームワーク**：Next.js 15 (App Router, Standalone) · React 19 · TypeScript 5
- **UI & アニメーション**：Tailwind CSS v4 · Framer Motion · Lucide Icons · Offscreen Canvas 2D
- **センサー & 音響**：Web Audio API シンセ効果音 · シングルトン DeviceOrientation ジャイロ制御 · PWA Manifest
- **データ永続化**：LocalStorage + JSON バックアップ · ブラウザ IndexedDB カスタム素材ストレージ · オプション Supabase Auth / PostgreSQL 同期
- **デプロイ**：マルチステージ Alpine Docker · Docker Compose · `/api/health` ヘルスチェック · GitHub Pages 静的エクスポート自動 CI

```text
uranai/
├── .github/workflows/           # GitHub Pages 自動ビルド＆デプロイ (deploy-pages.yml)
├── docs/images/                 # README 用バナー・多言語デモアニメーション・画面スクリーンショット
├── public/
│   ├── decks/
│   │   ├── mucha-hamster/       # ミュシャ・ハムスタータロット 78 枚原画・裏面・WebP サムネイル
│   │   └── rws/                 # 1909 ライダー・ウェイト版 78 枚原画・WebP サムネイル
│   └── manifest.json            # PWA マニフェスト & アイコン
├── scripts/
│   ├── build-pages.mjs          # GitHub Pages 静的エクスポートビルドスクリプト
│   └── generate-thumbs.mjs      # デッキ用 WebP 軽量サムネイル生成スクリプト
├── src/
│   ├── app/                     # 各ページ (/ /reading /table /assist /gallery /history /settings & /api/*)
│   ├── components/
│   │   ├── assist/              # 実物カード検索ピッカー、クイック辞典、2D スプレッド図、解読パネル
│   │   ├── custom/              # カスタムデッキ＆クロス工房モーダル＆アップロード仕様ガイド
│   │   ├── reading/             # シャッフル・ドロー演出 & ストリーミング AI 解釈パネル
│   │   ├── settings/            # クロス質感スタジオ設定 UI
│   │   ├── table/               # バーチャル・テーブルトップキャンバス、ドロワー、ポップアップ解説
│   │   └── tarot/               # 3D 物理カード、360° ビューアー、クロス舞台、デッキプール設定
│   ├── data/
│   │   ├── tarot-cards.ts       # 全 78 枚タロット中国語辞典データ
│   │   ├── tarot-cards-en.ts    # 全 78 枚タロット英語辞典データ
│   │   ├── tarot-cards-ja.ts    # 全 78 枚タロット日本語辞典データ
│   │   └── ...                  # 6 スプレッド、2 デッキ、5 テーマ・多言語メタデータ
│   └── lib/
│       ├── i18n/                # 3 言語 i18n エンジン、ブラウザ言語自動判定＆ローカライズヘルパー
│       └── ...                  # ブラウザ直結 AI、IndexedDB カスタム素材、ZIP リーダー、ジャイロ＆効果音
├── supabase/migrations/         # オプション Supabase テーブル定義
├── CONTRIBUTING.md              # コントリビューション仕様書（開発者・AI コーディングエージェント向け）
├── Dockerfile                   # Next.js Standalone 本番用 Dockerfile
└── docker-compose.yml           # Docker Compose 設定
```

---

## 🤝 コントリビュート

開発者の方からの PR も、AI コーディングエージェントによるコントリビューションも歓迎しています！**新しい組み込み 78 枚タロットデッキ**、**クロステーマプリセット**、**機能追加・バグ修正**の PR を作成する際は、まず以下をご確認ください：

- 📖 **[`CONTRIBUTING.md`](./CONTRIBUTING.md)** — 全 78 枚の標準ファイル名（スラッグ）一覧、解像度・必須 WebP サムネイル仕様、テーマ登録手順、ローカル `.zip` カスタムアップロード形式、および PR 前の必須ビルド検証（`typecheck` / `build` / `build:pages`）を詳しくまとめています。

---

## 📜 ライセンスと素材クレジット

- **ソースコード（[GNU AGPL v3.0](./LICENSE)）**：本プロジェクトのソースコードは **GNU Affero General Public License v3.0** のもとで公開されています。改変・再配布およびネットワーク経由でのサービス提供（Web 公開・ホスティングを含む）を行う場合は、同一ライセンスで対応する完全なソースコードの公開が必要です。
- **オリジナル画作（[CC BY-NC-SA 4.0](./public/decks/mucha-hamster/LICENSE)）**：**Mucha Hamster Tarot（ミュシャ・ハムスタータロット）** の全 78 枚カードアートおよび専用裏面は本プロジェクト向けのオリジナル素材であり、**表示 - 非営利 - 継承 4.0 国際（CC BY-NC-SA 4.0）** が適用されます（**商用・営利利用は禁止**）。
- **パブリックドメイン素材**：**Rider–Waite–Smith (1909)** の原画イラストはパブリックドメイン（Public Domain）作品です。

<div align="center">
  <br />
  <sub>✦ 星の導きと直感があなたの歩みを照らしますように · Crafted with ✨ for Tarot lovers ✦</sub>
  <br />
  <sub><a href="https://linux.do/">LINUX DO</a> コミュニティに感謝いたします</sub>
</div>
