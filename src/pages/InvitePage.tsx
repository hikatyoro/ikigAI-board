import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth";
import Logo from "../components/Logo";
import ProfilePage from "./ProfilePage";
import { ErrorText, RELATION_LABEL, Spinner, errMsg } from "../ui";

export default function InvitePage() {
  const { token = "" } = useParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const [info, setInfo] = useState<{ ownerName: string; relation: string; valid: boolean } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<{ ownerName: string; relation: string; valid: boolean }>("getInviteInfo", { inviteToken: token })
      .then(setInfo)
      .catch((e) => setError(errMsg(e)));
  }, [token]);

  const accept = async () => {
    setBusy(true);
    setError("");
    try {
      const r = await api<{ ownerId: string }>("acceptInvite", { inviteToken: token });
      nav(`/view/${r.ownerId}`);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  if (user && !user.profileDone) return <ProfilePage />;

  return (
    <div className="login">
      <Logo welcome={false} />
      <div className="card">
        {!info && !error && <Spinner />}
        {info && (
          <>
            <h2 className="card-title">{info.ownerName}さんからの招待</h2>
            <p>
              {info.ownerName}さんが、あなたを「{RELATION_LABEL[info.relation]}」として招待しています。つながると、{info.ownerName}さんが「{RELATION_LABEL[info.relation]}」に見せている記録やボードが見られます。
            </p>
            {!info.valid ? (
              <p className="error">この招待リンクは使用済みか、期限が切れています。</p>
            ) : user?.profileDone ? (
              <button className="btn primary block" onClick={accept} disabled={busy}>
                {busy ? "つながっています…" : "つながる"}
              </button>
            ) : (
              <>
                <p className="muted small">つながるには、ログインしてからもう一度このリンクを開いてください。</p>
                <Link className="btn primary block" to="/login" state={{ from: `/invite/${token}` }}>
                  ログイン・はじめる
                </Link>
              </>
            )}
          </>
        )}
        <ErrorText error={error} />
      </div>
    </div>
  );
}
