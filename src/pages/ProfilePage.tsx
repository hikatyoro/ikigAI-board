import React, { useState } from "react";
import { api, User } from "../api";
import { useAuth } from "../auth";
import { ErrorText, errMsg } from "../ui";
import Logo from "../components/Logo";

/** 初回だけ: 表示名と生年月日（18歳未満は今は登録できない） */
export default function ProfilePage() {
  const { user, setUser, logout } = useAuth();
  const [displayName, setDisplayName] = useState(user?.displayName || "");
  const [birthDate, setBirthDate] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [underAge, setUnderAge] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await api<{ user: User }>("saveProfile", { displayName, birthDate });
      setUser(r.user);
    } catch (err) {
      const code = (err as { code?: string }).code;
      if (code === "UNDER_AGE") setUnderAge(true);
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  if (underAge) {
    return (
      <div className="login">
        <Logo welcome={false} />
        <div className="card">
          <h2 className="card-title">ご利用いただけません</h2>
          <p>ikigAI は、現在18歳以上の方を対象としています。18歳になりましたら、あらためてご利用ください。</p>
          <button className="btn block" onClick={logout}>
            はじめの画面にもどる
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="login">
      <Logo welcome={false} />
      <form className="card" onSubmit={submit}>
        <h2 className="card-title">はじめに教えてください</h2>
        <label className="field">
          <span>表示名</span>
          <input className="input" value={displayName} onChange={(e) => setDisplayName(e.target.value)} maxLength={40} required />
        </label>
        <label className="field">
          <span>生年月日</span>
          <input className="input" type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} required max={new Date().toISOString().slice(0, 10)} />
          <small className="muted">いまは18歳以上の方が対象です。生年月日はほかの人には見えません。</small>
        </label>
        <button className="btn primary block" disabled={busy || !displayName.trim() || !birthDate}>
          {busy ? "保存しています…" : "はじめる"}
        </button>
        <ErrorText error={error} />
      </form>
    </div>
  );
}
