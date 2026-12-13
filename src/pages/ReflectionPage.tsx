import React, { useEffect, useState } from "react";
import { api, Checkin, Reflection } from "../api";
import { CHECK_ITEMS, ErrorText, MARKS, Spinner, VisibilityPicker, errMsg, formatDate, visibilityText } from "../ui";
import { CheckinEditor } from "./HomePage";

interface Data {
  today: string;
  question: string;
  reflection: Reflection | null;
  todayCheckin: Checkin | null;
  recentCheckins: Checkin[];
  editableDays: number;
  past: Reflection[];
}

export default function ReflectionPage() {
  const [data, setData] = useState<Data | null>(null);
  const [date, setDate] = useState("");
  const [answer, setAnswer] = useState("");
  const [visibility, setVisibility] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    api<Data>("getReflection")
      .then((d) => {
        setData(d);
        setDate(d.today);
        setAnswer(d.reflection?.answer || "");
        setVisibility(d.reflection?.visibility || "");
      })
      .catch((e) => setError(errMsg(e)));
  }, []);

  const save = async () => {
    setBusy(true);
    setError("");
    setMsg("");
    try {
      const r = await api<{ reflection: Reflection }>("saveReflection", { answer, visibility });
      setData((d) => (d ? { ...d, reflection: r.reflection } : d));
      setMsg("保存しました");
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  if (!data) return <div className="page">{error ? <ErrorText error={error} /> : <Spinner text="読み込み中…" />}</div>;

  return (
    <div className="page">
      <h1 className="page-title">ふりかえり</h1>
      <div className="two-col">
        <div>
          <section className="card highlight">
            <span className="eyebrow">今週の問い</span>
            <h2 className="question">{data.question}</h2>
            <textarea className="input" rows={3} placeholder="短い一言でもかまいません（例：友だちとランチで笑った）" value={answer} onChange={(e) => setAnswer(e.target.value)} maxLength={1000} />
            <VisibilityPicker value={visibility} onChange={setVisibility} />
            <button className="btn primary" onClick={save} disabled={busy || !answer.trim()}>
              {busy ? "保存しています…" : "答えを保存"}
            </button>
            {msg && <p className="ok">{msg}</p>}
            <ErrorText error={error} />
          </section>

          <CheckinEditor
            today={data.today}
            editableDays={data.editableDays}
            date={date}
            onDateChange={setDate}
            checkins={data.recentCheckins}
            onSaved={(c) => setData((d) => (d ? { ...d, recentCheckins: [c, ...d.recentCheckins.filter((x) => x.id !== c.id)] } : d))}
          />
        </div>

        <Summary date={date} isToday={date === data.today} checkin={data.recentCheckins.find((c) => c.date === date) || null} />
      </div>

      {data.past.length > 0 && (
        <section>
          <h2 className="section-title">これまでの問い</h2>
          {data.past.map((r) => (
            <div className="card" key={r.id}>
              <span className="eyebrow">{formatDate(r.weekStart)}の週 ・ {visibilityText(r.visibility)}</span>
              <p className="bold">{r.question}</p>
              <p>{r.answer}</p>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}

function Summary({ date, isToday, checkin }: { date: string; isToday: boolean; checkin: Checkin | null }) {
  return (
    <section className="summary">
      <div className="summary-stripes" aria-hidden />
      <h2 className="summary-title">
        {formatDate(date)} — {isToday ? "今日" : "この日"}のまとめ
      </h2>
      {checkin?.imageUrl ? <img src={checkin.imageUrl} alt="今日のイラスト" /> : <div className="summary-noimg">ふりかえりを保存すると、ここにイラストができます</div>}
      <div className="pill">いちばん良かったこと</div>
      <p className="summary-note">{checkin?.note || "まだ書いていません"}</p>
      <div className="pill">調子</div>
      <div className="summary-marks">
        {CHECK_ITEMS.map((i) => {
          const m = MARKS.find((x) => x.value === checkin?.[i.key]);
          return (
            <div key={i.key}>
              <span className="big">{m?.symbol || "・"}</span>
              <span className="small">{i.label}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
