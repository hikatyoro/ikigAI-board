/**
 * Gemini（画像生成・チャット）
 * ============================================================
 * キーはビジョンボードと同じ「APIキー台帳」の gemini タブから読む。
 * 複数キーを順に使い、429 は待って次のキー、無効キーはしばらく避ける（ビジョンボードと同じ方式）。
 */

var VB_KEYS_SPREADSHEET_ID = "1CR0ZuheFtNLWf8-K0a9boSmelMji_BLWbO9XtIMzaQY"; // ikigAI_管理（キー・パスコード）
var GEMINI_IMAGE_MODEL = "gemini-3.1-flash-image";
var GEMINI_TEXT_MODELS = ["gemini-flash-latest", "gemini-2.5-flash"]; // GEMINI_TEXT_MODEL があればそれを優先
var GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta/models/";
var SKIP_SECONDS_DEAD = 3600;
var SKIP_SECONDS_RATE = 120;

function geminiKeys_() {
  var ssId = getProp_("KEYS_SPREADSHEET_ID") || VB_KEYS_SPREADSHEET_ID;
  var sh = SpreadsheetApp.openById(ssId).getSheetByName(getProp_("KEYS_SHEET_NAME") || "gemini");
  if (!sh) throw new Error("キー台帳に gemini タブがありません");
  var rows = sh.getDataRange().getValues();
  var keys = [], seen = {};
  rows.forEach(function (row) {
    for (var c = 0; c < row.length; c++) {
      var v = String(row[c]).trim();
      if (v.indexOf("AIza") === 0 && !seen[v]) { seen[v] = true; keys.push(v); break; }
    }
  });
  var usable = keys.filter(function (k) { return !isKeySkipped_(k); });
  return usable.length ? usable : keys;
}

function skipKey_(key, seconds) { try { CacheService.getScriptCache().put("skip_" + key.slice(-16), "1", seconds); } catch (e) {} }
function isKeySkipped_(key) { try { return CacheService.getScriptCache().get("skip_" + key.slice(-16)) === "1"; } catch (e) { return false; } }

/** model に payload を送る。成功したら JSON を返す。モデルが無い(404)ときは null。 */
function geminiCall_(model, payload, maxWaitRounds) {
  var keys = geminiKeys_();
  if (!keys.length) throw new Error("使えるGeminiキーがありません");
  var start = Math.floor(Math.random() * keys.length);
  var attempts = Math.max(keys.length * 2, maxWaitRounds || 4);
  var lastError = "";
  for (var i = 0; i < attempts; i++) {
    var key = keys[(start + i) % keys.length];
    try {
      var res = UrlFetchApp.fetch(GEMINI_BASE + model + ":generateContent", {
        method: "post",
        contentType: "application/json",
        headers: { "x-goog-api-key": key },
        payload: JSON.stringify(payload),
        muteHttpExceptions: true
      });
      var code = res.getResponseCode();
      var text = res.getContentText();
      if (code < 400) return JSON.parse(text);
      if (code === 404) return null;
      var parsed; try { parsed = JSON.parse(text); } catch (e) { parsed = {}; }
      var status = parsed.error && parsed.error.status ? parsed.error.status : "HTTP " + code;
      lastError = status;
      if (code === 429 || status === "RESOURCE_EXHAUSTED") { skipKey_(key, SKIP_SECONDS_RATE); Utilities.sleep(3000); continue; }
      if (code === 400 || code === 403) { skipKey_(key, SKIP_SECONDS_DEAD); continue; }
    } catch (e) {
      lastError = String(e);
      Utilities.sleep(1000);
    }
  }
  throw new Error("Geminiの呼び出しに失敗しました（" + lastError + "）");
}

/** 画像を生成して images フォルダに保存し、fileId を返す */
function generateImage_(prompt, fileName) {
  var res = geminiCall_(GEMINI_IMAGE_MODEL, {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: "4:3", imageSize: "1K" } }
  });
  if (!res) throw new Error("画像モデルが見つかりません: " + GEMINI_IMAGE_MODEL);
  var inline = null;
  (res.candidates || []).forEach(function (c) {
    ((c.content && c.content.parts) || []).forEach(function (p) { if (!inline && p.inlineData && p.inlineData.data) inline = p.inlineData; });
  });
  if (!inline) throw new Error("画像が返ってきませんでした");
  var mime = inline.mimeType || "image/png";
  var blob = Utilities.newBlob(Utilities.base64Decode(inline.data), mime, fileName + (mime === "image/jpeg" ? ".jpg" : ".png"));
  var file = DriveApp.getFolderById(getProp_("IMAGES_FOLDER_ID")).createFile(blob);
  // 表示用に「リンクを知っている人は閲覧可」にする（ビジョンボードと同じ）。ファイルIDは推測できない。
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return file.getId();
}

function imageUrl_(fileId) {
  return fileId ? "https://lh3.googleusercontent.com/d/" + fileId + "=w1200" : "";
}

/** 文章を生成する。history は [{role:"user"|"model", text}] */
function generateText_(systemPrompt, history) {
  var payload = {
    systemInstruction: { parts: [{ text: systemPrompt }] },
    contents: history.map(function (m) { return { role: m.role, parts: [{ text: m.text }] }; }),
    generationConfig: { temperature: 0.8, maxOutputTokens: 2048 }
  };
  var models = [];
  if (getProp_("GEMINI_TEXT_MODEL")) models.push(getProp_("GEMINI_TEXT_MODEL"));
  models = models.concat(GEMINI_TEXT_MODELS);
  for (var i = 0; i < models.length; i++) {
    var res = geminiCall_(models[i], payload);
    if (!res) continue;
    var parts = (res.candidates && res.candidates[0] && res.candidates[0].content && res.candidates[0].content.parts) || [];
    var text = parts.map(function (p) { return p.text || ""; }).join("").trim();
    if (text) return text;
  }
  throw new Error("AIから返事がありませんでした");
}
