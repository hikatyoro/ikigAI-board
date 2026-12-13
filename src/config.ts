// ============================================================
// API（GAS Webアプリ）の窓口URL
// ------------------------------------------------------------
// デプロイは1本だけ。コードを直したら `npm run gas:deploy` で
// 同じデプロイを新しいバージョンに更新する（URLは変わらない）。
// AWS に移るときは、ここを新しい API の URL に変えるだけでよい。
// ============================================================
export const API_URL =
  "https://script.google.com/macros/s/AKfycbyGFsPbQ6Ma1yfcfcR-bKwA0XMGuIYjlgISNJb8Q4ojOI_0ac_82owxJ4dds20LWUXQ-A/exec";

// Google ログインのクライアントID（Google Cloud で発行）。空なら Google ログインは出さない。
// GAS 側のスクリプト プロパティ GOOGLE_CLIENT_ID にも同じ値を入れる。
export const GOOGLE_CLIENT_ID = "";
