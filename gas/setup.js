/**
 * ikigAI board — 初期設定
 *
 * setup() を1回実行すると、次のものを作ってスクリプト プロパティに ID を保存する。
 * 何度実行しても、すでにあるものは作り直さない。
 *
 *   VB_program/（いまの置き場所。あとで「新井光さん」直下へ移す予定）
 *   └─ Board_program/
 *       ├─ ikigAI-board_API   … このGAS自体（ここへ移動する）
 *       ├─ ikigAI-board_DB    … データ用スプレッドシート
 *       └─ images/            … 生成した画像
 *
 * 別のアカウントや別の場所に作り直すときは、PARENT_FOLDER_ID を変えて
 * スクリプト プロパティを消してから setup() を実行する。
 */

// いまは VB_program の中に作る（新井光さん直下に追加する権限がないため）。
// あとで Board_program をフォルダごと「新井光さん」へ移動してよい（ID は変わらない）。
var PARENT_FOLDER_ID = "1qyxMUbhEHkXDCqPCmi3Y01OnL6I81BG-"; // 新井光さん/VB_program
var APP_FOLDER_NAME = "Board_program";
var DB_NAME = "ikigAI-board_DB";
var IMAGES_FOLDER_NAME = "images";

/** データのタブと見出し。全タブに id / createdAt / updatedAt を持たせる（DB移行しやすくするため）。 */
var SHEETS = {
  users: ["id", "googleSub", "email", "displayName", "birthDate", "publicSlug", "createdAt", "updatedAt"],
  checkins: ["id", "userId", "date", "sleep", "meal", "body", "hobby", "people", "note", "imageFileId", "visibility", "createdAt", "updatedAt"],
  reflections: ["id", "userId", "weekStart", "question", "answer", "visibility", "createdAt", "updatedAt"],
  board_cards: ["id", "userId", "category", "text", "visibility", "createdAt", "updatedAt"],
  connections: ["id", "ownerId", "viewerId", "relation", "createdAt", "updatedAt"],
  invites: ["id", "ownerId", "token", "relation", "expiresAt", "usedBy", "usedAt", "createdAt", "updatedAt"],
  mentors: ["id", "userId", "name", "type", "relationship", "admire", "imitate", "nextStep", "linkedUserId", "viewToken", "createdAt", "updatedAt"],
  chat_messages: ["id", "userId", "role", "text", "createdAt", "updatedAt"]
};

function setup() {
  var props = PropertiesService.getScriptProperties();
  var parent = DriveApp.getFolderById(PARENT_FOLDER_ID);

  var appFolder = getOrCreateFolder_(parent, APP_FOLDER_NAME, props.getProperty("APP_FOLDER_ID"));
  props.setProperty("APP_FOLDER_ID", appFolder.getId());

  var imagesFolder = getOrCreateFolder_(appFolder, IMAGES_FOLDER_NAME, props.getProperty("IMAGES_FOLDER_ID"));
  props.setProperty("IMAGES_FOLDER_ID", imagesFolder.getId());

  var ss = getOrCreateDb_(appFolder, props.getProperty("DB_SPREADSHEET_ID"));
  props.setProperty("DB_SPREADSHEET_ID", ss.getId());
  ensureSheets_(ss);

  // このGAS自体も Board_program に移す
  var scriptFile = DriveApp.getFileById(ScriptApp.getScriptId());
  if (!isInFolder_(scriptFile, appFolder)) scriptFile.moveTo(appFolder);

  var result = {
    appFolder: appFolder.getUrl(),
    imagesFolder: imagesFolder.getUrl(),
    db: ss.getUrl()
  };
  Logger.log(JSON.stringify(result, null, 2));
  return result;
}

function getOrCreateFolder_(parent, name, savedId) {
  if (savedId) {
    try {
      var f = DriveApp.getFolderById(savedId);
      if (!f.isTrashed()) return f;
    } catch (e) { /* 消えていたら作り直す */ }
  }
  var it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}

function getOrCreateDb_(folder, savedId) {
  if (savedId) {
    try {
      var file = DriveApp.getFileById(savedId);
      if (!file.isTrashed()) return SpreadsheetApp.openById(savedId);
    } catch (e) { /* 消えていたら作り直す */ }
  }
  var it = folder.getFilesByName(DB_NAME);
  if (it.hasNext()) return SpreadsheetApp.openById(it.next().getId());
  var ss = SpreadsheetApp.create(DB_NAME);
  DriveApp.getFileById(ss.getId()).moveTo(folder);
  return ss;
}

function ensureSheets_(ss) {
  Object.keys(SHEETS).forEach(function (name) {
    var sheet = ss.getSheetByName(name) || ss.insertSheet(name);
    var headers = SHEETS[name];
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight("bold");
    sheet.setFrozenRows(1);
  });
  var blank = ss.getSheetByName("シート1") || ss.getSheetByName("Sheet1");
  if (blank && ss.getSheets().length > 1) ss.deleteSheet(blank);
}

function isInFolder_(file, folder) {
  var parents = file.getParents();
  while (parents.hasNext()) {
    if (parents.next().getId() === folder.getId()) return true;
  }
  return false;
}
