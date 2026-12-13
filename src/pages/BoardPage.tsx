import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, Card } from "../api";
import { Banner } from "../components/Logo";
import { CARD_CATEGORIES, ErrorText, RELATION_LABEL, Spinner, VisibilityPicker, errMsg, visibilityText } from "../ui";

interface Conn {
  id: string;
  userId: string;
  name: string;
  relation: string;
}

export function appUrl(path: string) {
  return `${window.location.origin}${window.location.pathname}#${path}`;
}

export default function BoardPage() {
  const [cards, setCards] = useState<Card[] | null>(null);
  const [slug, setSlug] = useState("");
  const [text, setText] = useState("");
  const [category, setCategory] = useState<Card["category"]>("like");
  const [visibility, setVisibility] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api<{ cards: Card[]; publicSlug: string }>("listBoard")
      .then((r) => {
        setCards(r.cards);
        setSlug(r.publicSlug);
      })
      .catch((e) => setError(errMsg(e)));
  }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await api<{ card: Card }>("addCard", { category, text, visibility });
      setCards((c) => [...(c || []), r.card]);
      setText("");
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm("このカードを消しますか？")) return;
    setCards((c) => (c || []).filter((x) => x.id !== id));
    api("deleteCard", { id }).catch((e) => setError(errMsg(e)));
  };

  const changeVis = async (card: Card, v: string) => {
    setCards((c) => (c || []).map((x) => (x.id === card.id ? { ...x, visibility: v } : x)));
    api("updateVisibility", { kind: "card", id: card.id, visibility: v }).catch((e) => setError(errMsg(e)));
  };

  return (
    <div className="page">
      <Banner />
      <h1 className="page-title">ビジョンボード</h1>

      <form className="card" onSubmit={add}>
        <div className="row gap wrap">
          <input className="input grow" placeholder="例：サッカー観戦、料理、人に教えること…" value={text} onChange={(e) => setText(e.target.value)} maxLength={120} />
          <select className="input" value={category} onChange={(e) => setCategory(e.target.value as Card["category"])}>
            {CARD_CATEGORIES.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
        <VisibilityPicker value={visibility} onChange={setVisibility} />
        <button className="btn primary" disabled={busy || !text.trim()}>
          ＋ カードを追加
        </button>
        <ErrorText error={error} />
      </form>

      {!cards ? (
        <Spinner />
      ) : (
        <div className="board">
          {CARD_CATEGORIES.map((cat) => (
            <div className="board-col" key={cat.key} style={{ background: cat.bg }}>
              <h3 style={{ color: cat.color }}>● {cat.label}</h3>
              {cards
                .filter((c) => c.category === cat.key)
                .map((c) => (
                  <BoardCard key={c.id} card={c} onDelete={() => remove(c.id)} onVis={(v) => changeVis(c, v)} />
                ))}
            </div>
          ))}
        </div>
      )}

      <SharePanel slug={slug} />
    </div>
  );
}

function BoardCard({ card, onDelete, onVis }: { card: Card; onDelete: () => void; onVis: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="board-card">
      <div className="row between">
        <span>{card.text}</span>
        <button className="x" aria-label="消す" onClick={onDelete}>
          ×
        </button>
      </div>
      <button className="link-btn small" onClick={() => setOpen(!open)}>
        👁 {visibilityText(card.visibility)}
      </button>
      {open && <VisibilityPicker compact value={card.visibility} onChange={onVis} />}
    </div>
  );
}

/** 招待リンク・つながり・公開ページ */
function SharePanel({ slug }: { slug: string }) {
  const [conns, setConns] = useState<{ sharingWith: Conn[]; sharedWithMe: Conn[] } | null>(null);
  const [relation, setRelation] = useState("family");
  const [link, setLink] = useState("");
  const [copied, setCopied] = useState("");
  const [error, setError] = useState("");

  const load = () => api<{ sharingWith: Conn[]; sharedWithMe: Conn[] }>("listConnections").then(setConns).catch((e) => setError(errMsg(e)));
  useEffect(() => {
    load();
  }, []);

  const createInvite = async () => {
    setError("");
    try {
      const r = await api<{ token: string }>("createInvite", { relation });
      setLink(appUrl(`/invite/${r.token}`));
    } catch (e) {
      setError(errMsg(e));
    }
  };

  const copy = (s: string) => {
    navigator.clipboard?.writeText(s);
    setCopied(s);
    setTimeout(() => setCopied(""), 2000);
  };

  const removeConn = async (id: string) => {
    if (!window.confirm("このつながりを外しますか？")) return;
    await api("removeConnection", { id }).catch((e) => setError(errMsg(e)));
    load();
  };

  const publicUrl = slug ? appUrl(`/u/${slug}`) : "";

  return (
    <section className="card">
      <h2 className="card-title">共有</h2>
      <p className="muted small">カードやふりかえりごとに「見られる人」を選べます。ここでは、見せる相手を招待します。</p>

      <div className="row gap wrap">
        <select className="input" value={relation} onChange={(e) => setRelation(e.target.value)}>
          <option value="family">家族</option>
          <option value="mentor">メンター</option>
          <option value="friend">仲のいい友だち</option>
        </select>
        <button className="btn primary" onClick={createInvite}>
          として招待リンクを作る
        </button>
      </div>
      {link && (
        <div className="linkbox">
          <code>{link}</code>
          <button className="btn small" onClick={() => copy(link)}>
            {copied === link ? "コピーしました" : "コピー"}
          </button>
          <p className="muted small">このリンクを相手に送ってください（1回だけ使えます・14日間有効）。</p>
        </div>
      )}

      <h3 className="sub-title">「みんな」に公開したものが見られるページ</h3>
      <div className="linkbox">
        <code>{publicUrl}</code>
        <button className="btn small" onClick={() => copy(publicUrl)}>
          {copied === publicUrl ? "コピーしました" : "コピー"}
        </button>
      </div>

      {conns && (
        <>
          <h3 className="sub-title">あなたの記録を見られる人</h3>
          {conns.sharingWith.length === 0 && <p className="muted small">まだいません</p>}
          {conns.sharingWith.map((c) => (
            <div className="row between conn" key={c.id}>
              <span>
                {c.name} <span className="tag">{RELATION_LABEL[c.relation]}</span>
              </span>
              <button className="link-btn small" onClick={() => removeConn(c.id)}>
                外す
              </button>
            </div>
          ))}
          <h3 className="sub-title">あなたに見せてくれている人</h3>
          {conns.sharedWithMe.length === 0 && <p className="muted small">まだいません</p>}
          {conns.sharedWithMe.map((c) => (
            <div className="row between conn" key={c.id}>
              <Link to={`/view/${c.userId}`}>
                {c.name}さんのボードを見る <span className="tag">{RELATION_LABEL[c.relation]}</span>
              </Link>
            </div>
          ))}
        </>
      )}
      <ErrorText error={error} />
    </section>
  );
}
