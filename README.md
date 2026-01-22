# CC Gemini Proxy

Claude Code CLI を Gemini/Claude モデルで使用するためのプロキシサーバー。

## 概要

```
Claude Code CLI  →  このプロキシ  →  Antigravity Cloud Code API
(Anthropic形式)     (形式変換)        (Gemini/Claude モデル)
```

Anthropic API形式のリクエストをGoogle Generative AI形式に変換し、Antigravityの認証でCloud Code APIを呼び出します。

## セットアップ

### 1. 依存関係のインストール

```bash
cd /home/mizuki/dev/antigravity-claude-proxy
npm install
```

### 2. プロキシの起動

```bash
npm start
# または
node src/index.js
```

サーバーは `http://localhost:8080` で起動します。

### 3. アカウントの追加

初回起動時、ブラウザで `http://localhost:8080` を開き、Accountsタブからアカウントを追加してください。

## 使い方

### bashエイリアス設定済み

```bash
# プロキシ起動
cap

# Claude Code起動（別ターミナル）
ca
```

### 手動で実行する場合

```bash
# ターミナル1: プロキシ起動
npm start

# ターミナル2: Claude Code起動
ANTHROPIC_BASE_URL='http://localhost:8080' \
ANTHROPIC_API_KEY='dummy' \
ANTHROPIC_MODEL='gemini-3-flash' \
claude
```

## 利用可能なモデル

| モデル | 説明 |
|--------|------|
| `gemini-3-flash` | Gemini 3 Flash (推奨) |
| `gemini-3-pro-low` | Gemini 3 Pro Low |
| `gemini-3-pro-high` | Gemini 3 Pro High |
| `claude-sonnet-4-5-thinking` | Claude Sonnet 4.5 (thinking) |
| `claude-opus-4-5-thinking` | Claude Opus 4.5 (thinking) |

## Web UI

`http://localhost:8080` でダッシュボードにアクセスできます。

- アカウント管理
- モデル設定
- 使用量確認
- ログ表示

## 設定ファイル

- プロキシ設定: `~/.config/antigravity-proxy/accounts.json`
- Claude CLI設定: `~/.claude/settings.json`

## 元のプロジェクト

このプロジェクトは [antigravity-claude-proxy](https://github.com/badri-s2001/antigravity-claude-proxy) をベースにしています。

## ライセンス

MIT
