import React from "react";
import type { Checkin, CheckItem, Mark } from "./api";

// ====== 表示用の言葉 ======

export const MARKS: { value: Exclude<Mark, "">; symbol: string; label: string }[] = [
  { value: "great", symbol: "◎", label: "とても良い" },
  { value: "good", symbol: "○", label: "良い" },
  { value: "soso", symbol: "△", label: "まあまあ" },
  { value: "bad", symbol: "×", label: "よくない" },
  { value: "skip", symbol: "ー", label: "記録なし" },
];

export const markSymbol = (m: string) => MARKS.find((x) => x.value === m)?.symbol || "・";

export const CHECK_ITEMS: { key: CheckItem; icon: string; label: string }[] = [
  { key: "sleep", icon: "🌙", label: "睡眠" },
  { key: "meal", icon: "🍴", label: "食事" },
  { key: "body", icon: "💪", label: "体" },
  { key: "hobby", icon: "🎨", label: "趣味・好きなこと" },
  { key: "people", icon: "💚", label: "大切な人との時間" },
];

export const CARD_CATEGORIES = [
  { key: "like", label: "好きなこと", color: "#f6b94a", bg: "#fff6e3" },
  { key: "strength", label: "強み", color: "#33b39b", bg: "#e6f7f2" },
  { key: "value", label: "大切にしたいこと", color: "#ef7f7f", bg: "#fdeeee" },
  { key: "future", label: "なりたい未来", color: "#6aa6e0", bg: "#eaf3fc" },
] as const;

export const VIS_OPTIONS = [
  { key: "family", label: "家族" },
  { key: "mentor", label: "メンター" },
  { key: "friend", label: "仲のいい友だち" },
  { key: "public", label: "みんな" },
] as const;

export const RELATION_LABEL: Record<string, string> = { family: "家族", mentor: "メンター", friend: "仲のいい友だち" };

export const MENTOR_TYPES = [
  { key: "mentor", label: "メンター", color: "#2f9e8f" },
  { key: "safe", label: "安心できる人", color: "#4f8fd1" },
  { key: "goal", label: "なりたい姿の人", color: "#e2735f" },
  { key: "spark", label: "火をつけてくれる人", color: "#e9a23b" },
  { key: "peer", label: "仲間", color: "#8a6fd1" },
];

export function visibilityText(v: string) {
  if (!v) return "自分だけ";
  return v
    .split(",")
    .map((k) => VIS_OPTIONS.find((o) => o.key === k)?.label || k)
    .join("・");
}

export function weekdayJa(d: string) {
  const [y, m, day] = d.split("-").map(Number);
  return "日月火水木金土"[new Date(Date.UTC(y, m - 1, day)).getUTCDay()];
}

export function formatDate(d: string) {
  const [, m, day] = d.split("-").map(Number);
  return `${m}月${day}日`;
}

// ====== 部品 ======

export function MarkRow({ value, onChange, disabled }: { value: Mark; onChange: (m: Mark) => void; disabled?: boolean }) {
  return (
    <div className="marks" role="radiogroup">
      {MARKS.map((m) => (
        <button
          key={m.value}
          type="button"
          className={"mark" + (value === m.value ? " on" : "")}
          aria-label={m.label}
          aria-pressed={value === m.value}
          disabled={disabled}
          onClick={() => onChange(value === m.value ? "" : m.value)}
        >
          {m.symbol}
        </button>
      ))}
    </div>
  );
}

export function CheckinForm({
  values,
  onChange,
}: {
  values: Record<CheckItem, Mark>;
  onChange: (key: CheckItem, m: Mark) => void;
}) {
  return (
    <div className="check-list">
      {CHECK_ITEMS.map((item) => (
        <div className="check-row" key={item.key}>
          <span className="check-label">
            <span aria-hidden>{item.icon}</span> {item.label}
          </span>
          <MarkRow value={values[item.key]} onChange={(m) => onChange(item.key, m)} />
        </div>
      ))}
    </div>
  );
}

/** 公開範囲の選択。何も選ばなければ「自分だけ」。 */
export function VisibilityPicker({ value, onChange, compact }: { value: string; onChange: (v: string) => void; compact?: boolean }) {
  const set = value ? value.split(",") : [];
  const toggle = (k: string) => {
    const next = set.includes(k) ? set.filter((x) => x !== k) : [...set, k];
    onChange(VIS_OPTIONS.filter((o) => next.includes(o.key)).map((o) => o.key).join(","));
  };
  return (
    <div className={"vis" + (compact ? " compact" : "")}>
      {!compact && <span className="vis-label">見られる人</span>}
      <button type="button" className={"chip" + (set.length === 0 ? " on" : "")} onClick={() => onChange("")}>
        自分だけ
      </button>
      {VIS_OPTIONS.map((o) => (
        <button key={o.key} type="button" className={"chip" + (set.includes(o.key) ? " on" : "")} onClick={() => toggle(o.key)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function CheckinCard({ c, actions }: { c: Checkin; actions?: React.ReactNode }) {
  return (
    <div className="record-card">
      {c.imageUrl ? <img src={c.imageUrl} alt={`${formatDate(c.date)}のイラスト`} loading="lazy" /> : <div className="record-noimg">🌱</div>}
      <div className="record-body">
        <div className="record-date">{formatDate(c.date)}</div>
        <div className="record-marks">
          {CHECK_ITEMS.map((i) => (
            <span key={i.key} title={i.label}>
              {i.icon}
              {markSymbol(c[i.key])}
            </span>
          ))}
        </div>
        {c.note && <p className="record-note">{c.note}</p>}
        {actions}
      </div>
    </div>
  );
}

export function Spinner({ text }: { text?: string }) {
  return (
    <div className="spinner">
      <span className="sprout" aria-hidden>
        🌱
      </span>
      {text && <span>{text}</span>}
    </div>
  );
}

export function ErrorText({ error }: { error: string }) {
  return error ? <p className="error">{error}</p> : null;
}

export function errMsg(e: unknown) {
  return e instanceof Error ? e.message : String(e);
}
