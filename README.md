<div align="center">

<img src="./docs/images/hero-banner.webp" alt="Uranai — 星穹塔罗占卜殿" width="100%" />

<br />

# ✦ Uranai · 星穹塔罗占卜殿

**面向移动端深度打磨、支持 PWA 与 Docker 部署的沉浸式 3D 塔罗占卜 Web App**

<p>
  <strong>简体中文</strong> &nbsp;·&nbsp;
  <a href="./README.en.md">English</a> &nbsp;·&nbsp;
  <a href="./README.ja.md">日本語</a>
</p>

<p>
  <img src="https://img.shields.io/badge/Next.js-15-09090f?style=flat-square&logo=nextdotjs&logoColor=f0d27a&labelColor=181628" alt="Next.js 15" />
  <img src="https://img.shields.io/badge/React-19-09090f?style=flat-square&logo=react&logoColor=67e8f9&labelColor=181628" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5-09090f?style=flat-square&logo=typescript&logoColor=a78bfa&labelColor=181628" alt="TypeScript 5" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-09090f?style=flat-square&logo=tailwindcss&logoColor=38bdf8&labelColor=181628" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/Decks-78×2_HD-d4af37?style=flat-square&labelColor=181628" alt="78x2 HD Decks" />
  <img src="https://img.shields.io/badge/i18n-ZH_·_EN_·_JA-e0a4ff?style=flat-square&labelColor=181628" alt="三语支持 ZH / EN / JA" />
  <img src="https://img.shields.io/badge/Docker-Standalone-2496ed?style=flat-square&logo=docker&logoColor=white&labelColor=181628" alt="Docker Ready" />
  <img src="https://img.shields.io/badge/PWA-Mobile_First-3db88c?style=flat-square&labelColor=181628" alt="PWA Ready" />
  <a href="./LICENSE"><img src="https://img.shields.io/badge/Code-AGPL--3.0-f59e0b?style=flat-square&labelColor=181628" alt="Code License: AGPL-3.0" /></a>
  <a href="./public/decks/mucha-hamster/LICENSE"><img src="https://img.shields.io/badge/Artwork-CC_BY--NC--SA_4.0-e11d48?style=flat-square&labelColor=181628" alt="Artwork License: CC BY-NC-SA 4.0 (Non-Commercial)" /></a>
</p>

<p>
  <a href="#-交互动画演示">交互动画</a> &nbsp;·&nbsp;
  <a href="#-界面实景预览">界面预览</a> &nbsp;·&nbsp;
  <a href="#-核心功能亮点">核心功能</a> &nbsp;·&nbsp;
  <a href="#-双全套-78-张高清卡组">双卡组鉴赏</a> &nbsp;·&nbsp;
  <a href="#-5-套桌布主题与材质工坊">桌布工坊</a> &nbsp;·&nbsp;
  <a href="#-快速开始与部署">快速部署</a> &nbsp;·&nbsp;
  <a href="#-技术栈与目录结构">项目结构</a> &nbsp;·&nbsp;
  <a href="#-参与贡献">参与贡献</a>
</p>

</div>

---

## ✨ 项目简介

**Uranai（星穹塔罗）** 致力于在浏览器中还原真实塔罗占卜的触感、光影与仪式感。无论是清晨抽取一张每日神谕、在 iPad 与桌面端展开全副 78 张牌的拟真绒布牌桌、或是手持实体塔罗牌借助辅助模式进行极速牌义速查与 AI 综合推演，Uranai 都能以丝滑的移动端体验与细腻的材质光影陪伴每一次向内探索。

---

## 🎬 交互动画演示

<div align="center">
  <img src="./docs/images/demo-table-shuffle.webp" alt="桌面洗牌模式动画演示：交错洗牌、78 张桌布揉洗、丝带摊牌与牌阵翻牌" width="100%" />
  <br />
  <strong>桌面洗牌模式（<code>/table</code>）</strong>
  <br />
  <sub>交错洗牌 · 全副 78 张桌布物理揉洗 · 聚拢整牌 · 弧形丝带摊牌抽牌 · 牌阵落位与一键全翻</sub>
</div>

<br />

<table>
  <tr>
    <td width="50%" align="center">
      <img src="./docs/images/demo-daily-draw.webp" alt="每日抽卡动画演示：悬浮追光、3D 翻牌与今日启示" width="100%" />
      <br />
      <strong>每日神谕抽卡（<code>/</code>）</strong>
      <br />
      <sub>悬浮 3D 追光感应 · 轻触翻牌显化 · 实时鎏金高光与今日能量启示</sub>
    </td>
    <td width="50%" align="center">
      <img src="./docs/images/demo-card-inspector.webp" alt="卡牌 360° 检视动画演示：自由旋转、镀金立体切边与多维牌义" width="100%" />
      <br />
      <strong>360° 卡牌检视赏析</strong>
      <br />
      <sub>360° 自由拖拽把玩正背 · 350gsm 鎏金立体切边 · 情感 / 事业 / 财富多维切换</sub>
    </td>
  </tr>
</table>

---

## 📸 界面实景预览

<table>
  <tr>
    <td width="50%" align="center">
      <img src="./docs/images/screen-daily.webp" alt="每日神谕殿堂" width="100%" />
      <br />
      <strong>每日神谕殿堂（<code>/</code>）</strong>
      <br />
      <sub>实时天文月相计算 · 每日一牌抽取 · 3D 鎏金光效与 AI 今日启示</sub>
    </td>
    <td width="50%" align="center">
      <img src="./docs/images/screen-table.webp" alt="沉浸虚拟桌面模式" width="100%" />
      <br />
      <strong>虚拟桌面模式（<code>/table</code>）</strong>
      <br />
      <sub>全副 78 张搓牌/切牌/丝带摊牌 · 牌阵落位 · 右下角悬浮牌义卡</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="./docs/images/screen-assist.webp" alt="实体牌辅助模式与 2D 牌阵预览" width="100%" />
      <br />
      <strong>实体牌辅助模式（<code>/assist</code>）</strong>
      <br />
      <sub>多维闪电选牌 · 超轻量 2D 牌阵位置图（两步互换）· 速查与 AI 解牌</sub>
    </td>
    <td width="50%" align="center">
      <img src="./docs/images/screen-inspector-3d.webp" alt="360° 自由旋转 3D 卡牌赏析" width="100%" />
      <br />
      <strong>360° 自由旋转赏析弹窗</strong>
      <br />
      <sub>350gsm 鎏金立体切边 · 陀螺仪追光 · 五维正逆位完整牌义解析</sub>
    </td>
  </tr>
</table>

<details>
  <summary>📖 <strong>点击展开：78 张塔罗卡面鉴赏馆（<code>/gallery</code>）实景预览</strong></summary>
  <br />
  <div align="center">
    <img src="./docs/images/screen-gallery.webp" alt="塔罗卡面鉴赏馆" width="92%" />
  </div>
</details>

---

## 🌟 核心功能亮点

### 1. 极致拟真 3D 物理卡牌与感官细节
- **立体切边与金属追光**：模拟 350gsm 鎏金卡边、纸面肌理与跟随手指/鼠标/手机陀螺仪的动态金属高光；采用全局单例陀螺仪总线与纯 CSS 变量驱动，零额外 React 重渲染。
- **360° 全景把玩**：任意卡牌均支持打开全屏 360° 自由旋转赏析窗，支持单指/鼠标自由翻转正背、查看立体卡边与实时倾角追光。
- **程序化微音效与触觉反馈**：内置 Web Audio API 合成的纸张摩擦、洗牌、抽牌、翻面与钟鸣声效，并联动移动端震动反馈（可在设置中独立开关）。

### 2. 四大占卜与交互模式，覆盖全场景
| 模式 | 路由 | 核心体验 |
| :--- | :---: | :--- |
| **每日神谕殿堂** | `/` | 自动计算当日真实天文月相与月面辉度，每日一牌仪式抽取、五维基础解析与流式 AI 今日启示。 |
| **引导式牌阵占卜** | `/reading` | 6 大占卜领域 × 6 套经典牌阵（1 / 3 / 3 / 5 / 6 / 10 张凯尔特十字），支持洗牌、切牌、移动端弧形牌扇单指划抽与逐张/一键翻牌。 |
| **沉浸虚拟桌面** | `/table` | 专为大屏 / iPad / 横屏打造的自由桌布画布：支持全副 **78 张牌**桌布揉洗、交错洗牌、切牌、手势拂动丝带摊牌、自由拖拽或牌阵吸附、对坐翻转、纯净视图与悬浮牌义卡。 |
| **实体牌辅助模式** | `/assist` | 专为**使用真实实体塔罗牌**的用户打造：支持别名/花色/数字/元素闪电检索与免键盘快选条、单牌 5 维速查窗、**超轻量 2D 牌阵位置预览图**（点选两牌位直接互换、支持补牌区与凯尔特十字快选条）及一键 AI 综合推演。 |

### 3. 可自定义占卜牌池规则
- 支持在桌面模式、引导占卜与设置页随时切换抽牌范围，内置 **6 套传统牌池预设**（完整 78 张 / 仅大阿卡纳 22 张 / 仅小阿卡纳 56 张 / 仅数字牌 40 张 / 大牌+宫廷 38 张 / 仅宫廷牌 16 张）与 **3 套主题精选模板**（情感专测、事业财富、思辨抉择），并支持精细勾选花色与单牌排除。

### 4. 双轨解牌引擎（离线全解 + 流式 AI 推演）
- **完整离线牌典**：78 张牌全量内置结构化正位 / 逆位关键词与五大维度解析（**核心牌义 · 爱情关系 · 事业学业 · 财富机遇 · 行动指引**）以及每日肯定语。
- **服务端代理 + 浏览器直连流式 AI**：既支持 Docker/Node 服务端 `/api/reading` SSE 代理，也支持纯前端**浏览器直连流式推演**（适配 GitHub Pages 静态部署与个人 BYOK 密钥），内置 OpenRouter、DeepSeek、Google Gemini (OpenAI API)、SiliconFlow、Groq 等支持浏览器 CORS 的一键预设与连接测试。

### 5. 鉴赏馆与多端历史同步
- **78 张卡面鉴赏馆（`/gallery`）**：支持关键词搜索、按大阿卡纳 / 四花色筛选、双卡组一键切换与全屏 360° 把玩，针对 iOS Safari 全面采用轻量化 WebP 缩略图与容错回退。
- **历史记录与云端同步（`/history`）**：每次占卜自动归档，支持自定义复盘笔记与 JSON 导入/导出；未配置数据库时开箱即用本地存储，配置 Supabase 后自动开启账号登录与多端云端同步。

### 6. 三语界面（简体中文 / English / 日本語）
- **浏览器自动识别与一键切换**：首次访问自动根据浏览器语言匹配**简体中文 / English / 日本語**，并可在顶栏、虚拟桌面与设置页一键即时切换，语言偏好自动持久化。
- **全套 78 张三语牌典与三语 AI 解牌**：内置完整的中 / 英 / 日三语 78 张正逆位五维牌义词典、牌阵与主题元数据，以及按当前界面语言自动生成的流式 AI 深度解读。

### 7. 自定义卡组与桌布上传工坊（纯本地 IndexedDB）
- **免编程导入个人卡组与桌布**：在顶栏快捷面板、图鉴页、虚拟桌面或「设置」页中打开**自定义工坊**，即可直接拖入 `.zip` 压缩包或图片文件夹导入个人塔罗牌组（支持标准文件名 `00-the-fool.*` 或数字 `00`–`77`、自定义牌背 `card-back.*`、可选 `manifest.json` 及缺牌自动回退），或上传横屏自定义桌布底图并实时调节明暗配色与对比度遮罩。
- **自动压缩与 100% 本地隐私**：所有自定义素材均在浏览器端通过离屏 Canvas 自动转为高画质 WebP 与轻量缩略图，并持久保存于浏览器 **IndexedDB**，绝不上传至任何远端服务器；弹窗内附带完整的三语**上传规范指南**与 `manifest.json` 模板一键下载。

---

## 🃏 双全套 78 张高清卡组

<div align="center">
  <img src="./docs/images/deck-showcase.webp" alt="双卡组全套 78 张高清展示" width="100%" />
</div>

<br />

| 卡组名称 | 规格 | 风格与特色 |
| :--- | :---: | :--- |
| **穆夏仓鼠塔罗（Mucha Hamster Tarot）** | **78/78 张原画 + 专属牌背** | 融合阿尔丰斯·穆夏新艺术装饰拱门、植物花环与治愈系仓鼠主角的全套原创高清石版画风格卡组，配专属双鼠星夜牌背。 |
| **经典伟特塔罗（Rider–Waite–Smith 1909）** | **78/78 张高清修复** | 帕梅拉·科尔曼·史密斯绘制的现代塔罗基石之作（1909 公版高清修复），配古典鎏金星盘牌背。 |

> 卡组定义完全由数据驱动（[`src/data/decks.ts`](./src/data/decks.ts)）：个人使用可直接在应用内通过 **自定义卡组工坊** 上传 `.zip` / 文件夹（纯本地 IndexedDB 存储）；若希望向仓库提交新的内置卡组 PR，请参阅 [`CONTRIBUTING.md`](./CONTRIBUTING.md)。

---

## 🎨 5 套桌布主题与材质工坊

<div align="center">
  <img src="./docs/images/themes-showcase.webp" alt="5 套桌布主题实景全景" width="100%" />
</div>

<br />

- **5 套联动主题**：**星夜黑丝绒**（Celestial Velvet，默认）、**祖母绿秘境**（Emerald Salon）、**星云极光**（Astral Nebula）、**羊皮纸亚麻**（Parchment Linen，浅色日间模式）、**月影玄墨**（Lunar Ink）。
- **拟真桌布材质工坊**：支持自由搭配 **5 种织物肌理**（高密丝绒 / 粗织亚麻 / 提花锦缎 / 哑光麂皮 / 织金星纱）、**5 种神殿刺绣暗纹**（星盘六芒 / 月相轮回 / 穆夏藤蔓 / 凯尔特结 / 纯素无纹）、**4 种环境光照**（暖黄烛光 / 清冷月光 / 神殿顶灯 / 柔和自然）以及褶皱深度、暗角、金边与 Canvas 氛围粒子密度调节。
- **高性能离屏烘焙**：静态多层织物、褶皱与暗纹在单张离屏 Canvas 上一次性烘焙合成，交互光泽采用纯 GPU `translate3d` 位移，移动端与多牌桌面同样保持高帧率流畅。
- **自定义桌布上传**：除内置主题外，还可在工坊中上传个人横屏桌布底图（推荐 `1920×1080` 或 `1920×1200`），自由搭配亮/暗模式、点缀色与对比度遮罩并本地持久化保存。

---

## 🧭 内置经典牌阵一览

| 牌阵 | 英文名 | 张数 | 难度 | 适用场景 |
| :--- | :--- | :---: | :---: | :--- |
| **单牌神谕** | Single Oracle | 1 | 入门 | 每日能量校准、即时灵感、单一聚焦问题 |
| **时间之流** | Time Flow | 3 | 入门 | 过去之因 · 当下之境 · 未来之势，梳理事态脉络 |
| **洞察与行动** | Insight & Action | 3 | 入门 | 局势本质 · 破局行动 · 行动回响，务实行动建议 |
| **五芒星十字** | Five-Card Cross | 5 | 进阶 | 核心现状、过往根源、潜藏阻力、显化助力与演进结果 |
| **恋人之镜** | Mirror of Love | 6 | 进阶 | 双方内心与外在态度镜像对照、羁绊课题与关系走向 |
| **凯尔特十字** | Celtic Cross | 10 | 深度 | 经典十牌全景深度剖析（含 90° 横亘挑战位） |

---

## 🚀 快速开始与部署

### 方式一：本地开发

需要 **Node.js 20+** 与 **pnpm**。

```bash
git clone https://github.com/YuSaZh/uranai.git
cd uranai

pnpm install
cp .env.example .env.local
pnpm dev
```

打开浏览器访问 `http://localhost:3000`。

### 方式二：Docker Compose 一键部署（推荐）

项目已内置 Next.js `output: "standalone"` 多阶段精简 `Dockerfile` 与健康检查端点 `GET /api/health`：

```bash
git clone https://github.com/YuSaZh/uranai.git
cd uranai

cp .env.example .env
# 按需编辑 .env，填入 AI_API_KEY 或 Supabase 配置（均可留空以离线本地模式运行）
docker compose up -d --build
```

默认对外映射端口为 **`3232`**（可在 `.env` 中通过 `URANAI_PORT` 修改），可通过 `curl http://127.0.0.1:3232/api/health` 验证容器运行状态。

### 方式三：GitHub Pages 静态部署（零服务器成本）

仓库内置自动构建与发布工作流 [`.github/workflows/deploy-pages.yml`](./.github/workflows/deploy-pages.yml)，无需任何后端服务器即可部署完整应用：

1. Fork 本仓库并在 GitHub 仓库的 **Settings → Pages** 中将 Source 设置为 **GitHub Actions**。
2. 推送至 `main` 分支（或手动触发工作流）时，CI 会自动执行 `pnpm run build:pages` 生成带路径前缀的静态产物 `out/` 并部署上线（如绑定根域名，可在仓库 Variables 中设置 `PAGES_CUSTOM_DOMAIN`）。
3. **纯静态环境下的 AI 解牌**：静态模式下所有 78 张三语离线牌典、虚拟桌面、本地历史与 IndexedDB 自定义工坊均开箱即用；AI 深度解读自动切换为**浏览器直连流式模式**，只需在「设置」页选用支持浏览器 CORS 的服务商预设（OpenRouter、DeepSeek、Google Gemini、SiliconFlow、Groq 等）并填入个人 API Key 即可体验。

### 环境变量说明

| 变量名 | 必填 | 默认值 | 说明 |
| :--- | :---: | :--- | :--- |
| `URANAI_PORT` | 否 | `3232` | Docker Compose 宿主机监听端口 |
| `AI_API_BASE_URL` | 否 | `https://api.openai.com/v1` | OpenAI 兼容协议接口地址（支持 DeepSeek / OpenRouter / Gemini 等） |
| `AI_API_KEY` | 否 | — | 服务端默认 AI 密钥；留空时用户仍可在前端设置页自行填入 |
| `AI_MODEL` | 否 | `gpt-4o-mini` | 默认推理模型名称 |
| `NEXT_PUBLIC_SUPABASE_URL` | 否 | — | Supabase 项目 URL（留空则自动启用零配置本地存储模式） |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | 否 | — | Supabase 匿名公钥 |

### 启用 Supabase 云端同步（可选）

1. 在 Supabase 项目的 **SQL Editor** 中执行 [`supabase/migrations/001_init.sql`](./supabase/migrations/001_init.sql)。
2. 在 `.env` 中配置 `NEXT_PUBLIC_SUPABASE_URL` 与 `NEXT_PUBLIC_SUPABASE_ANON_KEY` 并重新构建启动。
3. 未配置时，所有偏好与占卜历史均安全保存在浏览器 `localStorage` 中，并支持 JSON 一键备份恢复。

---

## 📦 技术栈与目录结构

- **框架**：Next.js 15 (App Router, Standalone) · React 19 · TypeScript 5
- **样式与动效**：Tailwind CSS v4 · Framer Motion · Lucide Icons · Offscreen Canvas 2D
- **交互与多媒体**：Web Audio API 程序化音效 · DeviceOrientation 单例陀螺仪引擎 · PWA Manifest
- **数据与云端**：零配置 LocalStorage + JSON 导入导出 · 浏览器 IndexedDB 自定义素材库 · 可选 Supabase Auth / PostgreSQL 同步
- **部署**：多阶段 Alpine Docker 镜像 · Docker Compose · `/api/health` 容器探活 · GitHub Pages 静态导出自动化 CI

```text
uranai/
├── .github/workflows/           # GitHub Pages 自动构建与发布工作流 (deploy-pages.yml)
├── docs/images/                 # README 展示图、多语言交互动画与界面截图
├── public/
│   ├── decks/
│   │   ├── mucha-hamster/       # 穆夏仓鼠塔罗 78 张原画、专属牌背与 WebP 缩略图
│   │   └── rws/                 # 1909 经典伟特塔罗 78 张原画与 WebP 缩略图
│   └── manifest.json            # PWA 配置与图标
├── scripts/
│   ├── build-pages.mjs          # GitHub Pages 静态导出脚本（安全托管 API 路由与 basePath）
│   └── generate-thumbs.mjs      # 卡组 WebP 轻量化缩略图生成器
├── src/
│   ├── app/                     # 路由页面（/ /reading /table /assist /gallery /history /settings & /api/*）
│   ├── components/
│   │   ├── assist/              # 实体牌速选器、5 维速查弹窗、2D 牌阵位置预览图与解牌台
│   │   ├── custom/              # 自定义卡组与桌布上传工坊（含上传规范说明与模板下载）
│   │   ├── reading/             # 洗牌抽牌仪式与流式 AI 解读面板
│   │   ├── settings/            # 桌布材质工坊控制面板
│   │   ├── table/               # 全屏虚拟桌面画布、牌桌抽屉与悬浮牌义卡
│   │   └── tarot/               # 3D 物理卡牌、360° 赏析窗、桌布舞台与牌池规则弹窗
│   ├── data/
│   │   ├── tarot-cards.ts       # 78 张塔罗完整中文牌典
│   │   ├── tarot-cards-en.ts    # 78 张塔罗完整英文牌典
│   │   ├── tarot-cards-ja.ts    # 78 张塔罗完整日文牌典
│   │   └── ...                  # 6 套牌阵、双卡组、5 套主题与多语言元数据
│   └── lib/
│       ├── i18n/                # 三语国际化引擎、浏览器语言自动识别与本地化映射
│       └── ...                  # 浏览器直连 AI、IndexedDB 自定义素材、ZIP 解析、陀螺仪与音效
├── supabase/migrations/         # 可选 Supabase 数据库初始化脚本
├── CONTRIBUTING.md              # 贡献指南（面向人类开发者与 AI Coding Agents）
├── Dockerfile                   # Next.js Standalone 生产构建镜像
└── docker-compose.yml           # 一键容器编排配置
```

---

## 🤝 参与贡献

欢迎人类开发者与 AI Coding Agents 共同完善 Uranai！无论是提交**全新内置 78 张塔罗卡组**、**原创桌布主题配色**、**功能增强**还是 **Bug 修复**，请在提交 PR 前阅读：

- 📖 **[`CONTRIBUTING.md`](./CONTRIBUTING.md)** — 包含完整 78 张标准文件命名表、画幅分辨率与 WebP 缩略图规范、桌布主题注册清单、本地自定义 `.zip` 上传格式，以及 PR 提交前的双目标构建检查清单（`typecheck` / `build` / `build:pages`）。

---

## 📜 开源协议与素材声明

- **源代码协议（[GNU AGPL v3.0](./LICENSE)）**：本项目全部源代码采用 **GNU Affero General Public License v3.0** 开源。任何对本项目的修改、二次分发或通过网络提供服务（包括搭建对外访问网站），均须以相同协议完整公开对应源代码。
- **原创画作协议（[CC BY-NC-SA 4.0](./public/decks/mucha-hamster/LICENSE)）**：**Mucha Hamster Tarot（穆夏仓鼠塔罗）** 全套 78 张卡面与专属双鼠星夜牌背为本项目原创定制视觉素材，采用 **署名-非商业性使用-相同方式共享 4.0（CC BY-NC-SA 4.0）** 协议——**严禁任何形式的商业用途**。
- **公共领域素材**：**Rider–Waite–Smith (1909)** 经典伟特塔罗原画属于公共领域作品（Public Domain）。

<div align="center">
  <br />
  <sub>✦ 愿星穹与直觉照亮你的每一次抉择 · Made with ✨ for Tarot lovers ✦</sub>
  <br />
  <sub>感谢 <a href="https://linux.do/">LINUX DO</a> 社区</sub>
</div>
