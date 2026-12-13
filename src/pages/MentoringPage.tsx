import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, Mentor } from "../api";
import { ErrorText, MENTOR_TYPES, Spinner, errMsg } from "../ui";
import { appUrl } from "./BoardPage";

const EMPTY = { name: "", type: "", relationship: "", admire: "", imitate: "", nextStep: "" };

export default function MentoringPage() {
  const [mentors, setMentors] = useState<Mentor[] | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");

  useEffect(() => {
    api<{ mentors: Mentor[] }>("listMentors")
      .then((r) => setMentors(r.mentors))
      .catch((e) => setError(errMsg(e)));
  }, []);

  const set = (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [k]: e.target.value });

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await api<{ mentor: Mentor }>("addMentor", form);
      setMentors((m) => [...(m || []), r.mentor]);
      setForm(EMPTY);
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm("この人を一覧から外しますか？")) return;
    setMentors((m) => (m || []).filter((x) => x.id !== id));
    api("deleteMentor", { id }).catch((e) => setError(errMsg(e)));
  };

  const copy = (s: string) => {
    navigator.clipboard?.writeText(s);
    setCopied(s);
    setTimeout(() => setCopied(""), 2000);
  };

  return (
    <div className="page">
      <section className="hero">
        <h1>メンタリング</h1>
        <p>身近な先輩とのつながりを育てます。</p>
      </section>

      <div className="steps">
        <div className="card step">
          <span className="num">1</span>ロールモデルを描く
        </div>
        <Link to="/chat" className="card step">
          <span className="num">2</span>AIと「次の一歩」を考える
        </Link>
      </div>

      <form className="card" onSubmit={add}>
        <h2 className="card-title">身近な人を描く</h2>
        <p className="sub-title">① タイプを選ぶ</p>
        <div className="types">
          {MENTOR_TYPES.map((t, i) => (
            <button type="button" key={t.key} className={"type" + (form.type === t.key ? " on" : "")} style={{ ["--c" as string]: t.color }} onClick={() => setForm({ ...form, type: t.key })}>
              <span className="num" style={{ background: t.color }}>
                {i + 1}
              </span>
              {t.label}
            </button>
          ))}
        </div>
        <p className="sub-title">② その人のことを書く</p>
        <div className="grid2">
          <input className="input" placeholder="名前（ニックネームでもかまいません）" value={form.name} onChange={set("name")} maxLength={40} />
          <input className="input" placeholder="関係（例：部活の先輩、叔母）" value={form.relationship} onChange={set("relationship")} maxLength={60} />
        </div>
        <textarea className="input" rows={2} placeholder="すごいと思うところ" value={form.admire} onChange={set("admire")} maxLength={300} />
        <textarea className="input" rows={2} placeholder="真似したいところ" value={form.imitate} onChange={set("imitate")} maxLength={300} />
        <textarea className="input" rows={2} placeholder="今週の一歩（例：近況を聞いてみる）" value={form.nextStep} onChange={set("nextStep")} maxLength={300} />
        <button className="btn primary" disabled={busy || !form.name.trim() || !form.type}>
          {busy ? "登録しています…" : "登録する"}
        </button>
        <ErrorText error={error} />
      </form>

      <section>
        <h2 className="section-title">あなたのロールモデル</h2>
        {!mentors && <Spinner />}
        {mentors && mentors.length === 0 && <p className="muted">まだいません。上のフォームから登録しましょう。</p>}
        {mentors?.map((m) => {
          const t = MENTOR_TYPES.find((x) => x.key === m.type);
          const url = appUrl(`/m/${m.viewToken}`);
          return (
            <div className="card mentor" key={m.id} style={{ borderLeftColor: t?.color }}>
              <div className="row between">
                <h3>
                  {m.name} <span className="tag">{t?.label}</span> <span className="muted small">{m.relationship}</span>
                </h3>
                <button className="x" aria-label="外す" onClick={() => remove(m.id)}>
                  ×
                </button>
              </div>
              {m.admire && <p><b>すごいところ：</b>{m.admire}</p>}
              {m.imitate && <p><b>真似したいところ：</b>{m.imitate}</p>}
              {m.nextStep && <p><b>今週の一歩：</b>{m.nextStep}</p>}
              <details>
                <summary className="small">この人にボードを見てもらう</summary>
                <p className="muted small">アプリを使っていない人にも渡せるリンクです。「メンター」か「みんな」にした項目だけが見えます。</p>
                <div className="linkbox">
                  <code>{url}</code>
                  <button className="btn small" onClick={() => copy(url)}>
                    {copied === url ? "コピーしました" : "コピー"}
                  </button>
                </div>
                <p className="muted small">アプリを使っている人なら、ボード画面の「招待リンク」でメンターとしてつながることもできます。</p>
              </details>
            </div>
          );
        })}
      </section>
    </div>
  );
}
