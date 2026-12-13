import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api, Checkin, CheckItem, Mark } from "../api";
import Logo from "../components/Logo";
import { recentDates, useCheckinEditor } from "../useCheckin";
import { CheckinCard, CheckinForm, ErrorText, Spinner, VisibilityPicker, errMsg, formatDate, weekdayJa } from "../ui";

interface HomeData {
  today: string;
  todayCheckin: Checkin | null;
  checkins: Checkin[];
  weeklyQuestion: string;
  editableDays: number;
}

export default function HomePage() {
  const [data, setData] = useState<HomeData | null>(null);
  const [date, setDate] = useState("");
  const [error, setError] = useState("");
  const editorRef = useRef<HTMLElement>(null);

  useEffect(() => {
    api<HomeData>("getHome")
      .then((d) => {
        setData(d);
        setDate(d.today);
      })
      .catch((e) => setError(errMsg(e)));
  }, []);

  const onSaved = (c: Checkin) =>
    setData((d) =>
      d ? { ...d, checkins: [c, ...d.checkins.filter((x) => x.id !== c.id)].sort((a, b) => (a.date < b.date ? 1 : -1)) } : d
    );

  const editDate = (d: string) => {
    setDate(d);
    editorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const editable = data ? new Set(recentDates(data.today, data.editableDays)) : new Set<string>();

  return (
    <div className="page">
      <Logo />
      {!data && !error && <Spinner text="読み込み中…" />}
      <ErrorText error={error} />
      {data && date && (
        <>
          <CheckinEditor
            ref={editorRef}
            today={data.today}
            editableDays={data.editableDays}
            date={date}
            onDateChange={setDate}
            checkins={data.checkins}
            onSaved={onSaved}
          />

          <Link to="/reflection" className="card question-link">
            <span className="eyebrow">今週の問い</span>
            <span className="question">{data.weeklyQuestion}</span>
            <span className="muted small">ふりかえりで答える →</span>
          </Link>

          <section>
            <h2 className="section-title">記録</h2>
            {data.checkins.length === 0 && <p className="muted">まだ記録はありません。今日のふりかえりから始めましょう。</p>}
            <div className="records">
              {data.checkins.map((c) => (
                <CheckinCard
                  key={c.id}
                  c={c}
                  actions={
                    editable.has(c.date) ? (
                      <button className="link-btn small" onClick={() => editDate(c.date)}>
                        ✎ 編集する
                      </button>
                    ) : null
                  }
                />
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

interface EditorProps {
  today: string;
  editableDays: number;
  date: string;
  onDateChange: (d: string) => void;
  checkins: Checkin[];
  onSaved: (c: Checkin) => void;
}

/** 日付を選んで、その日のふりかえりを記録・編集する（ホームとふりかえり画面で共通） */
export const CheckinEditor = React.forwardRef<HTMLElement, EditorProps>(function CheckinEditor(
  { today, editableDays, date, onDateChange, checkins, onSaved },
  ref
) {
  const initial = checkins.find((c) => c.date === date) || null;
  const ed = useCheckinEditor(date, initial, onSaved);
  const dates = recentDates(today, editableDays);
  const recorded = new Set(checkins.map((c) => c.date));
  const label = date === today ? "今日" : `${formatDate(date)}（${weekdayJa(date)}）`;

  return (
    <section className="card" ref={ref}>
      <h2 className="card-title">{label}のふりかえり</h2>
      <div className="date-chips" role="tablist" aria-label="ふりかえる日">
        {dates.map((d, i) => (
          <button
            key={d}
            type="button"
            role="tab"
            aria-selected={d === date}
            className={"date-chip" + (d === date ? " on" : "")}
            onClick={() => onDateChange(d)}
          >
            <span className="dc-main">{i === 0 ? "今日" : i === 1 ? "昨日" : formatDate(d).replace("月", "/").replace("日", "")}</span>
            <span className="dc-sub">
              {weekdayJa(d)}
              {recorded.has(d) && <span className="dc-dot" aria-label="記録あり" />}
            </span>
          </button>
        ))}
      </div>
      <p className="muted small">{editableDays}日前までさかのぼって、記録したり直したりできます。</p>

      <CheckinForm values={ed.values} onChange={(k: CheckItem, m: Mark) => ed.setValue(k, m)} />
      {ed.showNote ? (
        <textarea className="input" rows={2} placeholder="その日いちばん良かったことを一言（例：朝の散歩で頭がすっきりした）" value={ed.note} onChange={(e) => ed.setNote(e.target.value)} maxLength={500} />
      ) : (
        <button type="button" className="link-btn" onClick={() => ed.setShowNote(true)}>
          ＋ 一言も書く
        </button>
      )}
      <VisibilityPicker value={ed.visibility} onChange={ed.setVisibility} />
      <div className="row gap wrap">
        <button className="btn primary" onClick={() => ed.save(true)} disabled={ed.busy || !ed.hasAny}>
          {ed.busy ? ed.busyText : ed.saved?.imageUrl ? "保存してイラストを作り直す" : "保存してイラストを作る"}
        </button>
        {ed.saved?.imageUrl && (
          <button className="btn" onClick={() => ed.save(false)} disabled={ed.busy || !ed.hasAny}>
            保存だけする
          </button>
        )}
      </div>
      {ed.busy && ed.generating && <Spinner text="イラストを描いています（20秒ほど）…" />}
      <ErrorText error={ed.error} />
      {ed.saved?.imageUrl && !ed.busy && <img className="today-img" src={ed.saved.imageUrl} alt={`${label}のイラスト`} />}
    </section>
  );
});
