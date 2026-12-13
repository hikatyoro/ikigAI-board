import React, { useEffect, useRef, useState } from "react";
import { api, Checkin } from "../api";
import { useCheckinEditor } from "../useCheckin";
import { CheckinForm, ErrorText, Spinner, errMsg } from "../ui";

interface Msg {
  id: string;
  role: "user" | "model";
  text: string;
}

const QUICK = [
  { label: "今日について話す", text: "今日のことを少し話したいです。" },
  { label: "今週の一歩を決める", text: "今週の小さな一歩を一緒に決めたいです。" },
  { label: "ボードに足すものを探す", text: "私のビジョンボードに足せそうなこと（好きなこと・強み・大切にしたいこと）を、一緒に探したいです。" },
  { label: "メンターに相談する準備", text: "ロールモデルの先輩に相談したいことを整理したいです。" },
];

const GREETING: Msg[] = [
  { id: "g1", role: "model", text: "こんにちは。今日のことを、話せる範囲でお聞かせください。" },
  { id: "g2", role: "model", text: "下の記号を選ぶだけでも、ふりかえりとして記録できます。" },
];

export default function ChatPage() {
  const [msgs, setMsgs] = useState<Msg[] | null>(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [home, setHome] = useState<{ today: string; todayCheckin: Checkin | null } | null>(null);
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api<{ messages: Msg[] }>("listChat")
      .then((r) => setMsgs(r.messages))
      .catch((e) => setError(errMsg(e)));
    api<{ today: string; todayCheckin: Checkin | null }>("getHome")
      .then(setHome)
      .catch(() => {});
  }, []);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs, sending]);

  const send = async (t: string) => {
    const body = t.trim();
    if (!body || sending) return;
    setText("");
    setError("");
    setSending(true);
    setMsgs((m) => [...(m || []), { id: "tmp" + Date.now(), role: "user", text: body }]);
    try {
      const r = await api<{ reply: Msg }>("sendChat", { text: body });
      setMsgs((m) => [...(m || []), r.reply]);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="page">
      <h1 className="page-title">チャット</h1>
      <section className="card chat">
        <div className="chat-log">
          {[...GREETING, ...(msgs || [])].map((m) => (
            <div key={m.id} className={"bubble-row " + m.role}>
              {m.role === "model" && <span className="avatar">AI</span>}
              <div className="bubble">{m.text}</div>
            </div>
          ))}
          {!msgs && <Spinner />}
          {sending && (
            <div className="bubble-row model">
              <span className="avatar">AI</span>
              <div className="bubble typing">…</div>
            </div>
          )}
          <div ref={bottom} />
        </div>

        {home && <QuickCheckin today={home.today} initial={home.todayCheckin} />}

        <div className="quick">
          {QUICK.map((q) => (
            <button key={q.label} className="chip outline" onClick={() => send(q.text)} disabled={sending}>
              {q.label}
            </button>
          ))}
        </div>
        <form
          className="chat-input"
          onSubmit={(e) => {
            e.preventDefault();
            send(text);
          }}
        >
          <input className="input" placeholder="短い一言でもかまいません（例：今日は散歩に出られた）" value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} />
          <button className="btn primary" disabled={sending || !text.trim()}>
            送信
          </button>
        </form>
        <ErrorText error={error} />
      </section>
    </div>
  );
}

function QuickCheckin({ today, initial }: { today: string; initial: Checkin | null }) {
  const [done, setDone] = useState(false);
  const ed = useCheckinEditor(today, initial, () => setDone(true));
  return (
    <div className="quick-check">
      <div className="eyebrow">今日の調子</div>
      <CheckinForm values={ed.values} onChange={ed.setValue} />
      <button className="btn primary" disabled={ed.busy || !ed.hasAny} onClick={() => ed.save(false)}>
        {ed.busy ? "保存しています…" : "ふりかえりに追加"}
      </button>
      {done && !ed.busy && <span className="ok"> 記録しました（イラストはホームで作れます）</span>}
      <ErrorText error={ed.error} />
    </div>
  );
}
