# 最適化計画: Token Counting Logic

## 概要
Claude Code が要求する `/v1/messages/count_tokens` エンドポイントを実装し、
Gemini モデルのトークン仕様に基づいた正確なトークン計算を提供する。

## 現状の課題 (Current Issue)
- **現状**: 未実装 (501 Not Implemented) または 簡易計算 (`文字数 / 4`)
- **問題点**: 簡易計算では実際のトークン数と乖離があり、Gemini のコンテキストウィンドウ上限 (100万トークン等) の管理が不正確になる。
- **影響**: コンテキストあふれによるエラーや、逆にまだ送れるのに送れないと判断される機会損失。

## 推奨される実装 (Best Practice)

### 1. ライブラリの選定
Google Gemini のトークナイザーと互換性のあるライブラリを使用する。

- **候補**: `@google/generative-ai` SDK
  - 公式SDKに含まれる `countTokens` メソッドを使用するのが最も確実。
  - プロキシサーバーのバックエンド (Node.js) から直接呼び出す。

### 2. 修正するファイル
- **対象**: `src/server.js` (または `src/cloudcode/index.js` にロジックを分離)

### 3. 実装コード案

```javascript
/* src/server.js */
import { GoogleGenerativeAI } from "@google/generative-ai";

// GenAI クライアント初期化 (Antigravityの認証情報/APIキーを利用)
// ※実際の実装では accountManager からトークンを取得する処理が必要
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

app.post('/v1/messages/count_tokens', async (req, res) => {
    try {
        const { messages, system, model } = req.body;
        
        // 1. メッセージを Gemini 形式に変換
        // (既存の convertAnthropicToGoogle 関数を再利用するのがベスト)
        const geminiContent = convertForTokenCount(messages, system);
        
        // 2. モデルを取得
        const modelName = model || "gemini-1.5-flash";
        const geminiModel = genAI.getGenerativeModel({ model: modelName });

        // 3. 正確なトークン数を計算
        const { totalTokens } = await geminiModel.countTokens({
            contents: geminiContent
        });

        // 4. 結果を返す
        res.json({ input_tokens: totalTokens });

    } catch (error) {
        // フォールバック: 通信エラー等の場合は簡易計算で逃げる
        const estimated = estimateTokensSimple(JSON.stringify(req.body));
        res.json({ input_tokens: estimated });
    }
});
```

## 次のステップ
1. 依存関係に `@google/generative-ai` を追加 (`npm install @google/generative-ai`)
2. `src/server.js` に上記のロジックを統合
3. Antigravity の認証トークン (`accountManager`) を `GoogleGenerativeAI` に渡す仕組みを接続

これにより、Claude Code は「実際のGeminiの消費量」を正確に把握できるようになります。
