/**
 * ふりかえり・ボード・共有・メンター・チャット
 * ============================================================
 * 公開範囲（visibility）は、見せる相手をカンマ区切りで持つ。
 *   ""                 … 自分だけ
 *   "family,friend"    … 家族と友だち
 *   "public"           … みんな（ログインしていない人も公開ページで見られる）
 */

var VIS_GROUPS = ["family", "mentor", "friend", "public"];
var RELATIONS = ["family", "mentor", "friend"];
var MARKS = ["great", "good", "soso", "bad", "skip"]; // ◎ ○ △ × ー
var CHECK_ITEMS = ["sleep", "meal", "body", "hobby", "people"];
var CARD_CATEGORIES = ["like", "strength", "value", "future"]; // 好きなこと / 強み / 大切にしたいこと / なりたい未来
var MENTOR_TYPES = ["mentor", "safe", "goal", "spark", "peer"]; // メンター / 安心できる人 / なりたい姿の人 / 火をつけてくれる人 / 仲間

var WEEKLY_QUESTIONS = [
  "今週いちばん幸せだったことは？",
  "今週、時間を忘れて夢中になったことは？",
  "今週、誰かに「ありがとう」と思ったことは？",
  "今週、ちょっとだけ挑戦できたことは？",
  "今週、自分をほめたいところは？",
  "来週、楽しみにしていることは？",
  "最近、心が動いた言葉や場面は？",
  "今週、身体がよろこんだことは？"
];

function normVisibility_(v) {
  var list = Array.isArray(v) ? v : String(v || "").split(",");
  var out = [];
  list.forEach(function (g) { g = String(g).trim(); if (VIS_GROUPS.indexOf(g) >= 0 && out.indexOf(g) < 0) out.push(g); });
  return out.join(",");
}

function canSee_(visibility, allowed) {
  var vis = String(visibility || "").split(",");
  for (var i = 0; i < allowed.length; i++) if (vis.indexOf(allowed[i]) >= 0) return true;
  return false;
}

var EDITABLE_DAYS = 7; // ふりかえりを記録・編集できるのは今日から何日前まで

function addDays_(dateStr, n) {
  var p = dateStr.split("-").map(Number);
  var d = new Date(Date.UTC(p[0], p[1] - 1, p[2] + n));
  return d.toISOString().slice(0, 10);
}

function isEditableDate_(dateStr) {
  var today = todayJst_();
  return dateStr <= today && dateStr >= addDays_(today, -EDITABLE_DAYS);
}

function weekStart_(dateStr) {
  var p = dateStr.split("-").map(Number);
  var d = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
  var dow = (d.getUTCDay() + 6) % 7; // 月曜=0
  d.setUTCDate(d.getUTCDate() - dow);
  return d.toISOString().slice(0, 10);
}

function weeklyQuestion_(weekStart) {
  var days = Math.floor(Date.parse(weekStart + "T00:00:00Z") / 86400000);
  var idx = Math.floor(days / 7) % WEEKLY_QUESTIONS.length;
  return WEEKLY_QUESTIONS[idx];
}

function checkinOut_(c) {
  return {
    id: c.id, date: c.date, sleep: c.sleep, meal: c.meal, body: c.body, hobby: c.hobby, people: c.people,
    note: c.note, imageUrl: imageUrl_(c.imageFileId), visibility: c.visibility
  };
}

function myCheckins_(userId) {
  return dbFilter_("checkins", function (c) { return c.userId === userId; })
    .sort(function (a, b) { return a.date < b.date ? 1 : -1; });
}

// ====== ホーム・ふりかえり ======

function handleGetHome_(user) {
  var today = todayJst_();
  var list = myCheckins_(user.id);
  var todays = list.filter(function (c) { return c.date === today; })[0];
  var ws = weekStart_(today);
  return {
    today: today,
    todayCheckin: todays ? checkinOut_(todays) : null,
    checkins: list.slice(0, 30).map(checkinOut_),
    weeklyQuestion: weeklyQuestion_(ws),
    editableDays: EDITABLE_DAYS
  };
}

function handleListCheckins_(user) {
  return { checkins: myCheckins_(user.id).map(checkinOut_) };
}

function handleSaveCheckin_(user, data) {
  var date = str_(data.date) || todayJst_();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new AppError_("日付の形式が正しくありません");
  if (!isEditableDate_(date)) throw new AppError_("ふりかえりは" + EDITABLE_DAYS + "日前までの日付で記録できます");
  var patch = {};
  CHECK_ITEMS.forEach(function (k) {
    if (data[k] == null) return;
    var v = str_(data[k]);
    if (v && MARKS.indexOf(v) < 0) throw new AppError_("記号の値が正しくありません: " + k);
    patch[k] = v;
  });
  if (data.note != null) patch.note = str_(data.note, 500);
  if (data.visibility != null) patch.visibility = normVisibility_(data.visibility);

  var existing = dbFind_("checkins", function (c) { return c.userId === user.id && c.date === date; });
  var saved;
  if (existing) {
    saved = dbUpdate_("checkins", existing.id, patch);
  } else {
    patch.userId = user.id;
    patch.date = date;
    if (patch.visibility == null) patch.visibility = "";
    saved = dbInsert_("checkins", patch);
  }
  return { checkin: checkinOut_(saved) };
}

var MARK_WORDS = { great: "とても良い", good: "良い", soso: "まあまあ", bad: "よくない", skip: "記録なし" };
var ITEM_WORDS = { sleep: "睡眠", meal: "食事", body: "体", hobby: "趣味・好きなこと", people: "大切な人との時間" };

function handleGenerateCheckinImage_(user, data) {
  var c = dbFind_("checkins", function (x) { return x.id === str_(data.id) && x.userId === user.id; });
  if (!c) throw new AppError_("ふりかえりが見つかりません", "NOT_FOUND");

  var good = CHECK_ITEMS.filter(function (k) { return c[k] === "great" || c[k] === "good"; }).map(function (k) { return ITEM_WORDS[k]; });
  var futures = dbFilter_("board_cards", function (b) { return b.userId === user.id && b.category === "future"; })
    .slice(0, 3).map(function (b) { return b.text; });

  var prompt = [
    "Soft hand-painted watercolor illustration, gentle pastel colors, cherry blossoms and rolling green hills,",
    "a warm, hopeful storybook mood. A young adult seen from a distance (no detailed face), enjoying a peaceful moment.",
    "Absolutely no text, letters, numbers or logos in the image.",
    "Theme of the day (in Japanese, interpret the meaning, do not write it):",
    c.note ? "『" + c.note + "』" : "穏やかな一日",
    good.length ? "Things that went well today: " + good.join("、") + "." : "",
    futures.length ? "Subtle hints of the person's hoped-for future: " + futures.join("、") + "." : ""
  ].join(" ");

  var fileId = generateImage_(prompt, "board_" + user.id.slice(0, 8) + "_" + c.date);
  var saved = dbUpdate_("checkins", c.id, { imageFileId: fileId });
  return { checkin: checkinOut_(saved) };
}

function handleGetReflection_(user) {
  var today = todayJst_();
  var ws = weekStart_(today);
  var r = dbFind_("reflections", function (x) { return x.userId === user.id && x.weekStart === ws; });
  var todays = dbFind_("checkins", function (c) { return c.userId === user.id && c.date === today; });
  var past = dbFilter_("reflections", function (x) { return x.userId === user.id && x.weekStart !== ws; })
    .sort(function (a, b) { return a.weekStart < b.weekStart ? 1 : -1; }).slice(0, 10);
  return {
    today: today,
    weekStart: ws,
    question: weeklyQuestion_(ws),
    reflection: r ? reflectionOut_(r) : null,
    todayCheckin: todays ? checkinOut_(todays) : null,
    recentCheckins: myCheckins_(user.id).filter(function (c) { return c.date >= addDays_(today, -EDITABLE_DAYS); }).map(checkinOut_),
    editableDays: EDITABLE_DAYS,
    past: past.map(reflectionOut_)
  };
}

function reflectionOut_(r) {
  return { id: r.id, weekStart: r.weekStart, question: r.question, answer: r.answer, visibility: r.visibility };
}

function handleSaveReflection_(user, data) {
  var ws = weekStart_(todayJst_());
  var answer = str_(data.answer, 1000);
  if (!answer) throw new AppError_("答えを入れてください");
  var existing = dbFind_("reflections", function (x) { return x.userId === user.id && x.weekStart === ws; });
  var patch = { answer: answer };
  if (data.visibility != null) patch.visibility = normVisibility_(data.visibility);
  var saved = existing
    ? dbUpdate_("reflections", existing.id, patch)
    : dbInsert_("reflections", { userId: user.id, weekStart: ws, question: weeklyQuestion_(ws), answer: answer, visibility: patch.visibility || "" });
  return { reflection: reflectionOut_(saved) };
}

/** 公開範囲だけを変える（kind: checkin / reflection / card） */
function handleUpdateVisibility_(user, data) {
  var table = { checkin: "checkins", reflection: "reflections", card: "board_cards" }[data.kind];
  if (!table) throw new AppError_("種類が正しくありません");
  var row = dbFind_(table, function (x) { return x.id === str_(data.id) && x.userId === user.id; });
  if (!row) throw new AppError_("見つかりません", "NOT_FOUND");
  var saved = dbUpdate_(table, row.id, { visibility: normVisibility_(data.visibility) });
  return { id: saved.id, visibility: saved.visibility };
}

// ====== ビジョンボード ======

function cardOut_(b) { return { id: b.id, category: b.category, text: b.text, visibility: b.visibility }; }

function handleListBoard_(user) {
  var cards = dbFilter_("board_cards", function (b) { return b.userId === user.id; })
    .sort(function (a, b) { return a.createdAt < b.createdAt ? -1 : 1; });
  return { cards: cards.map(cardOut_), publicSlug: user.publicSlug };
}

function handleAddCard_(user, data) {
  var category = str_(data.category);
  if (CARD_CATEGORIES.indexOf(category) < 0) throw new AppError_("カードの種類が正しくありません");
  var text = str_(data.text, 120);
  if (!text) throw new AppError_("カードの内容を入れてください");
  var saved = dbInsert_("board_cards", { userId: user.id, category: category, text: text, visibility: normVisibility_(data.visibility) });
  return { card: cardOut_(saved) };
}

function handleDeleteCard_(user, data) {
  var row = dbFind_("board_cards", function (x) { return x.id === str_(data.id) && x.userId === user.id; });
  if (!row) throw new AppError_("見つかりません", "NOT_FOUND");
  dbDelete_("board_cards", row.id);
  return {};
}

// ====== 共有（招待リンク・つながり・閲覧） ======

function userName_(id) {
  var u = dbFind_("users", function (x) { return x.id === id; });
  return u ? u.displayName : "（退会したユーザー）";
}

function handleCreateInvite_(user, data) {
  var relation = str_(data.relation);
  if (RELATIONS.indexOf(relation) < 0) throw new AppError_("関係の種類が正しくありません");
  var expires = new Date(Date.now() + 14 * 24 * 3600 * 1000).toISOString();
  var inv = dbInsert_("invites", { ownerId: user.id, token: randomToken_(24), relation: relation, expiresAt: expires, usedBy: "", usedAt: "" });
  return { token: inv.token, relation: relation, expiresAt: expires };
}

function findInvite_(token) {
  token = str_(token);
  if (!token) return null;
  return dbFind_("invites", function (x) { return x.token === token; });
}

function handleGetInviteInfo_(data) {
  var inv = findInvite_(data.inviteToken);
  if (!inv) throw new AppError_("招待リンクが見つかりません", "NOT_FOUND");
  var valid = !inv.usedBy && inv.expiresAt > now_();
  return { ownerName: userName_(inv.ownerId), relation: inv.relation, valid: valid };
}

function handleAcceptInvite_(user, data) {
  var inv = findInvite_(data.inviteToken);
  if (!inv) throw new AppError_("招待リンクが見つかりません", "NOT_FOUND");
  if (inv.usedBy || inv.expiresAt <= now_()) throw new AppError_("この招待リンクは使えません（使用済みか期限切れ）");
  if (inv.ownerId === user.id) throw new AppError_("自分の招待リンクです。相手に送ってください");
  var existing = dbFind_("connections", function (c) { return c.ownerId === inv.ownerId && c.viewerId === user.id; });
  if (existing) dbUpdate_("connections", existing.id, { relation: inv.relation });
  else dbInsert_("connections", { ownerId: inv.ownerId, viewerId: user.id, relation: inv.relation });
  dbUpdate_("invites", inv.id, { usedBy: user.id, usedAt: now_() });
  return { ownerId: inv.ownerId, ownerName: userName_(inv.ownerId), relation: inv.relation };
}

function handleListConnections_(user) {
  var sharingWith = dbFilter_("connections", function (c) { return c.ownerId === user.id; })
    .map(function (c) { return { id: c.id, userId: c.viewerId, name: userName_(c.viewerId), relation: c.relation }; });
  var sharedWithMe = dbFilter_("connections", function (c) { return c.viewerId === user.id; })
    .map(function (c) { return { id: c.id, userId: c.ownerId, name: userName_(c.ownerId), relation: c.relation }; });
  return { sharingWith: sharingWith, sharedWithMe: sharedWithMe };
}

function handleRemoveConnection_(user, data) {
  var c = dbFind_("connections", function (x) { return x.id === str_(data.id) && (x.ownerId === user.id || x.viewerId === user.id); });
  if (!c) throw new AppError_("見つかりません", "NOT_FOUND");
  dbDelete_("connections", c.id);
  return {};
}

/** ownerId の記録のうち、allowed のどれかに公開されているものをまとめて返す */
function viewBundle_(ownerId, allowed) {
  var owner = dbFind_("users", function (u) { return u.id === ownerId; });
  if (!owner) throw new AppError_("見つかりません", "NOT_FOUND");
  return {
    owner: { displayName: owner.displayName },
    cards: dbFilter_("board_cards", function (b) { return b.userId === ownerId && canSee_(b.visibility, allowed); }).map(cardOut_),
    checkins: myCheckins_(ownerId).filter(function (c) { return canSee_(c.visibility, allowed); }).slice(0, 30).map(checkinOut_),
    reflections: dbFilter_("reflections", function (r) { return r.userId === ownerId && canSee_(r.visibility, allowed); })
      .sort(function (a, b) { return a.weekStart < b.weekStart ? 1 : -1; }).map(reflectionOut_)
  };
}

function handleGetUserView_(user, data) {
  var ownerId = str_(data.userId);
  var c = dbFind_("connections", function (x) { return x.ownerId === ownerId && x.viewerId === user.id; });
  if (!c) throw new AppError_("この人の記録を見る権限がありません", "FORBIDDEN");
  var bundle = viewBundle_(ownerId, [c.relation, "public"]);
  bundle.relation = c.relation;
  return bundle;
}

function handleGetPublicView_(data) {
  var slug = str_(data.slug);
  var owner = slug && dbFind_("users", function (u) { return u.publicSlug === slug; });
  if (!owner) throw new AppError_("ページが見つかりません", "NOT_FOUND");
  return viewBundle_(owner.id, ["public"]);
}

function handleGetMentorView_(data) {
  var token = str_(data.viewToken);
  var m = token && dbFind_("mentors", function (x) { return x.viewToken === token; });
  if (!m) throw new AppError_("リンクが見つかりません", "NOT_FOUND");
  var bundle = viewBundle_(m.userId, ["mentor", "public"]);
  bundle.mentorName = m.name;
  return bundle;
}

// ====== メンタリング ======

function mentorOut_(m) {
  return { id: m.id, name: m.name, type: m.type, relationship: m.relationship, admire: m.admire, imitate: m.imitate, nextStep: m.nextStep, viewToken: m.viewToken };
}

function handleListMentors_(user) {
  return { mentors: dbFilter_("mentors", function (m) { return m.userId === user.id; }).map(mentorOut_) };
}

function handleAddMentor_(user, data) {
  var name = str_(data.name, 40);
  if (!name) throw new AppError_("名前を入れてください");
  var type = str_(data.type);
  if (MENTOR_TYPES.indexOf(type) < 0) throw new AppError_("タイプを選んでください");
  var saved = dbInsert_("mentors", {
    userId: user.id, name: name, type: type,
    relationship: str_(data.relationship, 60), admire: str_(data.admire, 300),
    imitate: str_(data.imitate, 300), nextStep: str_(data.nextStep, 300),
    linkedUserId: "", viewToken: randomToken_(24)
  });
  return { mentor: mentorOut_(saved) };
}

function handleDeleteMentor_(user, data) {
  var m = dbFind_("mentors", function (x) { return x.id === str_(data.id) && x.userId === user.id; });
  if (!m) throw new AppError_("見つかりません", "NOT_FOUND");
  dbDelete_("mentors", m.id);
  return {};
}

// ====== チャット ======

function handleListChat_(user) {
  var msgs = dbFilter_("chat_messages", function (m) { return m.userId === user.id; })
    .sort(function (a, b) { return a.createdAt < b.createdAt ? -1 : 1; });
  return { messages: msgs.slice(-50).map(function (m) { return { id: m.id, role: m.role, text: m.text, createdAt: m.createdAt }; }) };
}

function handleSendChat_(user, data) {
  var text = str_(data.text, 1000);
  if (!text) throw new AppError_("メッセージを入れてください");
  dbInsert_("chat_messages", { userId: user.id, role: "user", text: text });

  var history = dbFilter_("chat_messages", function (m) { return m.userId === user.id; })
    .sort(function (a, b) { return a.createdAt < b.createdAt ? -1 : 1; })
    .slice(-16)
    .map(function (m) { return { role: m.role === "model" ? "model" : "user", text: m.text }; });
  while (history.length && history[0].role !== "user") history.shift();

  var reply = generateText_(chatSystemPrompt_(user), history);
  var saved = dbInsert_("chat_messages", { userId: user.id, role: "model", text: reply });
  return { reply: { id: saved.id, role: "model", text: reply, createdAt: saved.createdAt } };
}

function chatSystemPrompt_(user) {
  var markJa = { great: "◎", good: "○", soso: "△", bad: "×", skip: "ー" };
  var recent = myCheckins_(user.id).slice(0, 7).map(function (c) {
    return c.date + " 睡眠" + (markJa[c.sleep] || "-") + " 食事" + (markJa[c.meal] || "-") + " 体" + (markJa[c.body] || "-") +
      " 趣味" + (markJa[c.hobby] || "-") + " 人" + (markJa[c.people] || "-") + (c.note ? "「" + c.note + "」" : "");
  });
  var catJa = { like: "好きなこと", strength: "強み", value: "大切にしたいこと", future: "なりたい未来" };
  var cards = dbFilter_("board_cards", function (b) { return b.userId === user.id; })
    .map(function (b) { return (catJa[b.category] || b.category) + ": " + b.text; });
  var mentors = dbFilter_("mentors", function (m) { return m.userId === user.id; })
    .map(function (m) { return m.name + "（" + (m.relationship || "") + "）" + (m.nextStep ? " 今週の一歩: " + m.nextStep : ""); });

  return [
    "あなたは「ikigAI」というアプリの、落ち着いた対話パートナーです。ユーザーの名前は「" + user.displayName + "」さんです。",
    "目的: 毎日のふりかえりを手伝い、その人の好きなこと・強み・大切にしたいことに気づけるようにすること。",
    "話し方: 日本語の「です・ます」調で、短く（2〜4文）、落ち着いた丁寧な言葉づかいにする。くだけた言い方（〜だよ、〜だね、〜OK など）や絵文字、過度な励ましは使わない。相手を「〇〇さん」と呼ぶ。質問は一度に1つだけ。説教やアドバイスの押しつけはしない。",
    "「今週の一歩」を決めるときは、小さくて具体的な行動を1つ一緒に考える。",
    "医療・法律などの専門的な判断はしない。つらさが強そうなときは、身近な信頼できる人や専門の相談窓口に話すことをやさしく勧める。",
    "",
    "【最近のふりかえり】",
    recent.length ? recent.join("\n") : "まだありません",
    "【ビジョンボード】",
    cards.length ? cards.join("\n") : "まだありません",
    "【ロールモデル・先輩】",
    mentors.length ? mentors.join("\n") : "まだありません"
  ].join("\n");
}
