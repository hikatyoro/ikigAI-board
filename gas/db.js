/**
 * スプレッドシートの読み書き（DB の代わり）
 * ============================================================
 * 1タブ = 1テーブル、1行目 = 列名、1行 = 1件。全件 id を持つ。
 * AWS に移すときは、この5つの関数（dbAll_ / dbFind_ / dbInsert_ / dbUpdate_ / dbDelete_）を
 * DynamoDB や RDS 向けに書き換えれば、ほかのファイルはそのまま使える。
 * 値は文字列で保存する（日付が勝手に日付型に変わるのを防ぐため）。
 */

var DB_CACHE_ = {};

function dbSheet_(table) {
  var ss = SpreadsheetApp.openById(getProp_("DB_SPREADSHEET_ID"));
  var sheet = ss.getSheetByName(table);
  if (!sheet) throw new Error("テーブルがありません: " + table);
  return sheet;
}

function dbHeaders_(sheet) {
  return sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(String);
}

/** 全件を {列名: 値} の配列で返す（1リクエスト内ではキャッシュする） */
function dbAll_(table) {
  if (DB_CACHE_[table]) return DB_CACHE_[table];
  var sheet = dbSheet_(table);
  var values = sheet.getDataRange().getValues();
  var headers = values[0].map(String);
  var rows = [];
  for (var r = 1; r < values.length; r++) {
    if (!values[r][0]) continue;
    var obj = {};
    for (var c = 0; c < headers.length; c++) obj[headers[c]] = values[r][c] === "" ? "" : String(values[r][c]);
    rows.push(obj);
  }
  DB_CACHE_[table] = rows;
  return rows;
}

function dbFind_(table, pred) {
  var rows = dbAll_(table);
  for (var i = 0; i < rows.length; i++) if (pred(rows[i])) return rows[i];
  return null;
}

function dbFilter_(table, pred) { return dbAll_(table).filter(pred); }

function dbInsert_(table, obj) {
  return withLock_(function () {
    var sheet = dbSheet_(table);
    var headers = dbHeaders_(sheet);
    var t = now_();
    obj.id = obj.id || newId_();
    obj.createdAt = obj.createdAt || t;
    obj.updatedAt = t;
    var row = headers.map(function (h) { return obj[h] == null ? "" : String(obj[h]); });
    var range = sheet.getRange(sheet.getLastRow() + 1, 1, 1, headers.length);
    range.setNumberFormat("@").setValues([row]);
    delete DB_CACHE_[table];
    return obj;
  });
}

function dbUpdate_(table, id, patch) {
  return withLock_(function () {
    var sheet = dbSheet_(table);
    var headers = dbHeaders_(sheet);
    var rowIndex = dbRowIndex_(sheet, id);
    if (rowIndex < 0) throw new AppError_("データが見つかりません", "NOT_FOUND");
    var range = sheet.getRange(rowIndex, 1, 1, headers.length);
    var current = range.getValues()[0];
    patch.updatedAt = now_();
    var row = headers.map(function (h, i) {
      return Object.prototype.hasOwnProperty.call(patch, h) ? String(patch[h] == null ? "" : patch[h]) : String(current[i]);
    });
    range.setNumberFormat("@").setValues([row]);
    delete DB_CACHE_[table];
    var obj = {};
    headers.forEach(function (h, i) { obj[h] = row[i]; });
    return obj;
  });
}

function dbDelete_(table, id) {
  return withLock_(function () {
    var sheet = dbSheet_(table);
    var rowIndex = dbRowIndex_(sheet, id);
    if (rowIndex > 0) sheet.deleteRow(rowIndex);
    delete DB_CACHE_[table];
    return rowIndex > 0;
  });
}

function dbRowIndex_(sheet, id) {
  var last = sheet.getLastRow();
  if (last < 2) return -1;
  var ids = sheet.getRange(2, 1, last - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) if (String(ids[i][0]) === String(id)) return i + 2;
  return -1;
}

function withLock_(fn) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return fn(); } finally { lock.releaseLock(); }
}
