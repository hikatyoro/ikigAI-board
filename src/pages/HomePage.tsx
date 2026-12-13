import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, Checkin, CheckItem, Mark } from "../api";
import Logo from "../components/Logo";
import { useCheckinEditor } from "../useCheckin";
import { CheckinCard, CheckinForm, ErrorText, Spinner, VisibilityPicker, errMsg } from "../ui";

interface HomeData {
  today: string;
  todayCheckin: Checkin | null;
  checkins: Checkin[];
  weeklyQuestion: string;
}

export default function HomePage() {
  const [data, setData] = useState<HomeData | null>(null);
  const [error, setError] = useState("");

  const load = () =>
    api<HomeData>("getHome")
      .then(setData)
      .catch((e) => setError(errMsg(e)));

  useEffect(() => {
    load();
  }, []);

  const onSaved = (c: Checkin) =>
    setData((d) => (d ? { ...d, todayCheckin: c, checkins: [c, ...d.checkins.filter((x) => x.id !== c.id)] } : d));

  return (
    <div className="page">
      <Logo />
      {!data && !error && <Spinner text="読み込み中…" />}
      <ErrorText error={error} />
      {data && (
        <>
          <TodayCheckin initial={data.todayCheckin} onSaved={onSaved} />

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
                <CheckinCard key={c.id} c={c} />
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

export function TodayCheckin({ initial, onSaved, title = "今日のふりかえり" }: { initial: Checkin | null; onSaved: (c: Checkin) => void; title?: string }) {
  const ed = useCheckinEditor(initial, onSaved);
  return (
    <section className="card">
      <h2 className="card-title">{title}</h2>
      <CheckinForm values={ed.values} onChange={(k: CheckItem, m: Mark) => ed.setValue(k, m)} />
      {ed.showNote ? (
        <textarea className="input" rows={2} placeholder="今日いちばん良かったことを一言（例：朝の散歩で頭がすっきりした）" value={ed.note} onChange={(e) => ed.setNote(e.target.value)} maxLength={500} />
      ) : (
        <button type="button" className="link-btn" onClick={() => ed.setShowNote(true)}>
          ＋ 一言も書く
        </button>
      )}
      <VisibilityPicker value={ed.visibility} onChange={ed.setVisibility} />
      <div className="row gap">
        <button className="btn primary" onClick={() => ed.save(true)} disabled={ed.busy || !ed.hasAny}>
          {ed.busy ? ed.busyText : ed.saved ? "保存しなおす" : "保存してイラストを作る"}
        </button>
      </div>
      {ed.busy && ed.generating && <Spinner text="今日のイラストを描いています（20秒ほど）…" />}
      <ErrorText error={ed.error} />
      {ed.saved?.imageUrl && !ed.busy && <img className="today-img" src={ed.saved.imageUrl} alt="今日のイラスト" />}
    </section>
  );
}
