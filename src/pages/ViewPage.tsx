import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, ViewBundle } from "../api";
import Logo from "../components/Logo";
import { CARD_CATEGORIES, CheckinCard, ErrorText, RELATION_LABEL, Spinner, errMsg, formatDate } from "../ui";

/** つながっている人のボード（ログイン中） */
export function UserViewPage() {
  const { userId = "" } = useParams();
  return <View load={() => api<ViewBundle>("getUserView", { userId })} note={(b) => `${RELATION_LABEL[b.relation || ""] || ""}として見ています`} inApp />;
}

/** みんなに公開したもの（ログイン不要） */
export function PublicViewPage() {
  const { slug = "" } = useParams();
  return <View load={() => api<ViewBundle>("getPublicView", { slug })} note={() => "公開ページ"} />;
}

/** メンター用の閲覧リンク（ログイン不要） */
export function MentorViewPage() {
  const { token = "" } = useParams();
  return <View load={() => api<ViewBundle>("getMentorView", { viewToken: token })} note={(b) => `${b.mentorName}さんへ — メンターとして見ています`} />;
}

function View({ load, note, inApp }: { load: () => Promise<ViewBundle>; note: (b: ViewBundle) => string; inApp?: boolean }) {
  const [b, setB] = useState<ViewBundle | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    load()
      .then(setB)
      .catch((e) => setError(errMsg(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const empty = b && !b.cards.length && !b.checkins.length && !b.reflections.length;

  return (
    <div className={inApp ? "page" : "page standalone"}>
      {!inApp && <Logo welcome={false} />}
      {!b && !error && <Spinner text="読み込み中…" />}
      <ErrorText error={error} />
      {b && (
        <>
          <h1 className="page-title">{b.owner.displayName}さんのボード</h1>
          <p className="muted small">{note(b)}</p>
          {empty && <p className="muted">まだ見せている記録はありません。</p>}

          {b.cards.length > 0 && (
            <div className="board">
              {CARD_CATEGORIES.map((cat) => {
                const list = b.cards.filter((c) => c.category === cat.key);
                if (!list.length) return null;
                return (
                  <div className="board-col" key={cat.key} style={{ background: cat.bg }}>
                    <h3 style={{ color: cat.color }}>● {cat.label}</h3>
                    {list.map((c) => (
                      <div className="board-card" key={c.id}>
                        {c.text}
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          )}

          {b.reflections.length > 0 && (
            <section>
              <h2 className="section-title">今週の問い</h2>
              {b.reflections.map((r) => (
                <div className="card" key={r.id}>
                  <span className="eyebrow">{formatDate(r.weekStart)}の週</span>
                  <p className="bold">{r.question}</p>
                  <p>{r.answer}</p>
                </div>
              ))}
            </section>
          )}

          {b.checkins.length > 0 && (
            <section>
              <h2 className="section-title">ふりかえり</h2>
              <div className="records">
                {b.checkins.map((c) => (
                  <CheckinCard key={c.id} c={c} />
                ))}
              </div>
            </section>
          )}
        </>
      )}
      {!inApp && (
        <p className="center small muted">
          <Link to="/login">ikigAI をはじめる</Link>
        </p>
      )}
    </div>
  );
}
