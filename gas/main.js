/**
 * ikigAI board — API の入口
 * ============================================================
 * 画面からは text/plain の POST で {action, token, ...} を送る（CORS の事前確認を避けるため）。
 * 返り値はいつも {ok: true, ...} か {ok: false, error: "..."}。
 *
 * 構成（AWS に移すときは db.js の中身を差し替える）
 *   main.js     … 入口と振り分け
 *   auth.js     … ログイン・トークン・プロフィール
 *   features.js … ふりかえり・ボード・共有・メンター・チャット
 *   gemini.js   … Gemini（画像・文章）
 *   db.js       … スプレッドシートの読み書き
 *   setup.js    … 初期設定
 *
 * ■ スクリプト プロパティ
 *   DB_SPREADSHEET_ID / IMAGES_FOLDER_ID / APP_FOLDER_ID … setup() が保存
 *   KEYS_SPREADSHEET_ID … Gemini キー台帳（省略時はビジョンボードの台帳）
 *   GOOGLE_CLIENT_ID    … Google ログインのクライアントID（未設定なら Google ログインは使えない）
 *   ALLOW_DEMO_LOGIN    … "false" にすると、名前だけで入れるお試しログインを止める
 *   GEMINI_TEXT_MODEL   … チャットに使うモデル（省略時は自動で選ぶ）
 *   TOKEN_SECRET        … ログイントークンの署名鍵（初回に自動で作る）
 * ============================================================
 */

var BACKEND_VERSION = "2026-12-14-1";

/** 認証なしで呼べる action */
var PUBLIC_ACTIONS = {
  health: handleHealth_,
  config: handleConfig_,
  loginGoogle: handleLoginGoogle_,
  loginDemo: handleLoginDemo_,
  getInviteInfo: handleGetInviteInfo_,
  getPublicView: handleGetPublicView_,
  getMentorView: handleGetMentorView_
};

/** ログインが必要な action（第1引数はログイン中のユーザー） */
var PRIVATE_ACTIONS = {
  me: handleMe_,
  saveProfile: handleSaveProfile_,
  getHome: handleGetHome_,
  saveCheckin: handleSaveCheckin_,
  generateCheckinImage: handleGenerateCheckinImage_,
  listCheckins: handleListCheckins_,
  updateVisibility: handleUpdateVisibility_,
  getReflection: handleGetReflection_,
  saveReflection: handleSaveReflection_,
  listBoard: handleListBoard_,
  addCard: handleAddCard_,
  deleteCard: handleDeleteCard_,
  createInvite: handleCreateInvite_,
  acceptInvite: handleAcceptInvite_,
  listConnections: handleListConnections_,
  removeConnection: handleRemoveConnection_,
  getUserView: handleGetUserView_,
  listMentors: handleListMentors_,
  addMentor: handleAddMentor_,
  deleteMentor: handleDeleteMentor_,
  listChat: handleListChat_,
  sendChat: handleSendChat_
};

function doGet(e) {
  var action = (e && e.parameter && e.parameter.action) || "health";
  if (action === "health") return json_({ ok: true, version: BACKEND_VERSION });
  return json_({ ok: false, error: "GET では health だけ使えます" });
}

function doPost(e) {
  var data;
  try {
    data = JSON.parse((e && e.postData && e.postData.contents) || "{}");
  } catch (err) {
    return json_({ ok: false, error: "リクエストの形式が正しくありません" });
  }
  try {
    var action = data.action;
    if (PUBLIC_ACTIONS[action]) return json_(ok_(PUBLIC_ACTIONS[action](data)));
    if (PRIVATE_ACTIONS[action]) {
      var user = requireUser_(data.token);
      if (action !== "me" && action !== "saveProfile" && !user.birthDate) {
        throw new AppError_("プロフィールの登録が必要です", "PROFILE_REQUIRED");
      }
      return json_(ok_(PRIVATE_ACTIONS[action](user, data)));
    }
    return json_({ ok: false, error: "不明な action: " + action });
  } catch (err) {
    var code = err && err.code ? err.code : "ERROR";
    if (code === "ERROR") console.error(err && err.stack ? err.stack : err);
    return json_({ ok: false, error: String(err && err.message ? err.message : err), code: code });
  }
}

function handleHealth_() { return { version: BACKEND_VERSION }; }

function handleConfig_() {
  return {
    googleLogin: !!getProp_("GOOGLE_CLIENT_ID"),
    demoLogin: getProp_("ALLOW_DEMO_LOGIN") !== "false"
  };
}

// ====== 共通 ======

function AppError_(message, code) {
  this.message = message;
  this.code = code || "BAD_REQUEST";
}
AppError_.prototype = Object.create(Error.prototype);

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function ok_(result) {
  var out = { ok: true };
  if (result) Object.keys(result).forEach(function (k) { out[k] = result[k]; });
  return out;
}

function getProp_(name) { return PropertiesService.getScriptProperties().getProperty(name); }

function now_() { return new Date().toISOString(); }

function newId_() { return Utilities.getUuid(); }

function randomToken_(len) {
  var chars = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  var out = "";
  for (var i = 0; i < len; i++) out += chars.charAt(Math.floor(Math.random() * chars.length));
  return out;
}

function str_(v, max) {
  var s = v == null ? "" : String(v).trim();
  return max && s.length > max ? s.slice(0, max) : s;
}

function todayJst_() { return Utilities.formatDate(new Date(), "Asia/Tokyo", "yyyy-MM-dd"); }
