/**
 * ログイン・トークン・プロフィール
 * ============================================================
 * ・Google ログイン: 画面で受け取った ID トークンを Google に確認してもらい、本人を特定する。
 * ・お試しログイン: 名前だけで入れる（デモ用。ALLOW_DEMO_LOGIN=false で止める）。
 * ・どちらも、ログイン後はこのサーバーが署名したトークンを使う（パスワードは持たない）。
 * ・18歳未満は今は登録できない（生年月日で判定）。
 */

var TOKEN_TTL_DAYS = 30;
var MIN_AGE = 18;

function handleLoginGoogle_(data) {
  var clientId = getProp_("GOOGLE_CLIENT_ID");
  if (!clientId) throw new AppError_("Google ログインはまだ設定されていません");
  var idToken = str_(data.idToken);
  if (!idToken) throw new AppError_("ID トークンがありません");

  var res = UrlFetchApp.fetch("https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(idToken), { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw new AppError_("Google ログインを確認できませんでした", "UNAUTHORIZED");
  var info = JSON.parse(res.getContentText());
  if (info.aud !== clientId) throw new AppError_("Google ログインを確認できませんでした", "UNAUTHORIZED");
  if (String(info.email_verified) !== "true") throw new AppError_("メールアドレスが確認されていないアカウントです", "UNAUTHORIZED");

  var sub = "google:" + info.sub;
  var user = dbFind_("users", function (u) { return u.googleSub === sub; });
  if (!user) {
    user = dbInsert_("users", {
      googleSub: sub,
      email: info.email || "",
      displayName: str_(info.name, 40),
      birthDate: "",
      publicSlug: randomToken_(10)
    });
  }
  return { token: signToken_(user.id), user: publicUser_(user) };
}

function handleLoginDemo_(data) {
  if (getProp_("ALLOW_DEMO_LOGIN") === "false") throw new AppError_("お試しログインは止まっています");
  var name = str_(data.name, 40);
  if (!name) throw new AppError_("名前を入れてください");
  var user = dbInsert_("users", {
    googleSub: "demo:" + newId_(),
    email: "",
    displayName: name,
    birthDate: "",
    publicSlug: randomToken_(10)
  });
  return { token: signToken_(user.id), user: publicUser_(user) };
}

function handleMe_(user) { return { user: publicUser_(user) }; }

function handleSaveProfile_(user, data) {
  var displayName = str_(data.displayName, 40);
  if (!displayName) throw new AppError_("表示名を入れてください");
  var patch = { displayName: displayName };

  if (!user.birthDate) {
    var birthDate = str_(data.birthDate);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) throw new AppError_("生年月日を入れてください");
    if (ageOn_(birthDate, todayJst_()) < MIN_AGE) {
      throw new AppError_("いまは18歳以上の方が対象です。ごめんなさい。", "UNDER_AGE");
    }
    patch.birthDate = birthDate;
  }
  var updated = dbUpdate_("users", user.id, patch);
  return { user: publicUser_(updated) };
}

/** yyyy-MM-dd どうしで満年齢を計算 */
function ageOn_(birthDate, today) {
  var b = birthDate.split("-").map(Number);
  var t = today.split("-").map(Number);
  var age = t[0] - b[0];
  if (t[1] < b[1] || (t[1] === b[1] && t[2] < b[2])) age--;
  return age;
}

function publicUser_(u) {
  return {
    id: u.id,
    displayName: u.displayName,
    profileDone: !!u.birthDate,
    publicSlug: u.publicSlug,
    isDemo: String(u.googleSub).indexOf("demo:") === 0
  };
}

function requireUser_(token) {
  var userId = verifyToken_(token);
  if (!userId) throw new AppError_("ログインし直してください", "UNAUTHORIZED");
  var user = dbFind_("users", function (u) { return u.id === userId; });
  if (!user) throw new AppError_("ログインし直してください", "UNAUTHORIZED");
  return user;
}

// ====== トークン（userId と期限に HMAC 署名を付けたもの） ======

function tokenSecret_() {
  var props = PropertiesService.getScriptProperties();
  var s = props.getProperty("TOKEN_SECRET");
  if (!s) {
    s = Utilities.getUuid() + Utilities.getUuid();
    props.setProperty("TOKEN_SECRET", s);
  }
  return s;
}

function b64_(bytesOrString) {
  return Utilities.base64EncodeWebSafe(bytesOrString).replace(/=+$/, "");
}

function signToken_(userId) {
  var exp = Date.now() + TOKEN_TTL_DAYS * 24 * 3600 * 1000;
  var body = b64_(JSON.stringify({ u: userId, e: exp }));
  var sig = b64_(Utilities.computeHmacSha256Signature(body, tokenSecret_()));
  return body + "." + sig;
}

function verifyToken_(token) {
  token = str_(token);
  var parts = token.split(".");
  if (parts.length !== 2) return null;
  var expected = b64_(Utilities.computeHmacSha256Signature(parts[0], tokenSecret_()));
  if (expected !== parts[1]) return null;
  try {
    var json = Utilities.newBlob(Utilities.base64DecodeWebSafe(parts[0] + "==".slice(0, (4 - parts[0].length % 4) % 4))).getDataAsString();
    var payload = JSON.parse(json);
    if (!payload.e || payload.e < Date.now()) return null;
    return payload.u;
  } catch (e) {
    return null;
  }
}
