# ikigAI board

毎日のふりかえり（◎○△×ー）、今週の問い、ビジョンボード、メンタリング、AIチャットのアプリ。

## 構成

| 部分 | 使うもの | 場所 |
|---|---|---|
| 画面 | React + TypeScript（react-scripts）、react-router-dom（HashRouter） | `src/` → GitHub Pages |
| API | GAS Webアプリ（clasp 管理） | `gas/` |
| データ | スプレッドシート `ikigAI-board_DB`（1タブ = 1テーブル） | Drive: 新井光さん/VB_program/Board_program |
| 画像 | Gemini（gemini-3.1-flash-image）→ Drive `images/` | 同上 |
| チャット | Gemini（文章モデル） | キーはビジョンボードのキー台帳を共用 |

## 開発

```powershell
npm install --legacy-peer-deps
npm start
```

## GAS の更新（デプロイは1本だけ）

```powershell
npm run gas:deploy
```

`gas/deploy.ps1` が `clasp push` のあと、決まったデプロイIDを新しいバージョンに更新する。
**GAS エディタの「新しいデプロイ」は押さない**（URL が変わり、画面がつながらなくなる）。

## 初期設定・移行

- `gas/setup.js` の `setup()` を1回実行すると、Board_program・スプレッドシート・images を作り、IDをスクリプト プロパティに保存する。
- Board_program はフォルダごと移動してよい（ID は変わらない）。
- AWS へ移すときは `gas/db.js`（保存）を差し替え、`src/config.ts` の `API_URL` を変える。

## スクリプト プロパティ

| 名前 | 内容 |
|---|---|
| DB_SPREADSHEET_ID / IMAGES_FOLDER_ID / APP_FOLDER_ID | setup() が保存 |
| GOOGLE_CLIENT_ID | Google ログインを使うとき（`src/config.ts` にも同じ値） |
| ALLOW_DEMO_LOGIN | `false` で名前だけのお試しログインを止める |
| GEMINI_TEXT_MODEL | チャットのモデルを固定したいとき |
| TOKEN_SECRET | ログイントークンの署名鍵（自動生成。変えると全員ログアウト） |
