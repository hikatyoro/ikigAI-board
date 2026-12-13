import React, { useEffect, useRef, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { api, User } from "../api";
import { useAuth } from "../auth";
import { GOOGLE_CLIENT_ID } from "../config";
import { ErrorText, errMsg } from "../ui";
import Logo from "../components/Logo";

declare global {
  interface Window {
    google?: any;
  }
}

export default function LoginPage() {
  const { user, login } = useAuth();
  const loc = useLocation();
  const from = (loc.state as { from?: string } | null)?.from || "/";
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const googleBtn = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;
    let tries = 0;
    const timer = setInterval(() => {
      tries++;
      if (window.google?.accounts?.id && googleBtn.current) {
        clearInterval(timer);
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: async (resp: { credential: string }) => {
            setBusy(true);
            setError("");
            try {
              const r = await api<{ token: string; user: User }>("loginGoogle", { idToken: resp.credential });
              login(r.token, r.user);
            } catch (e) {
              setError(errMsg(e));
            } finally {
              setBusy(false);
            }
          },
        });
        window.google.accounts.id.renderButton(googleBtn.current, { theme: "outline", size: "large", shape: "pill", text: "signin_with", locale: "ja" });
      }
      if (tries > 50) clearInterval(timer);
    }, 200);
    return () => clearInterval(timer);
  }, [login]);

  if (user) return <Navigate to={from} replace />;

  const demoLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await api<{ token: string; user: User }>("loginDemo", { name });
      login(r.token, r.user);
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login">
      <Logo />
      <p className="login-lead">
        毎日のふりかえりから、
        <br />
        自分らしい未来を見つけるために。
      </p>

      {GOOGLE_CLIENT_ID && (
        <div className="card center">
          <div ref={googleBtn} />
        </div>
      )}

      <form className="card" onSubmit={demoLogin}>
        <h2 className="card-title">お試しではじめる</h2>
        <p className="muted small">名前だけで使えます。この端末にログイン情報が保存されます。</p>
        <input className="input" placeholder="呼ばれたい名前" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} />
        <button className="btn primary block" disabled={busy || !name.trim()}>
          {busy ? "はじめています…" : "はじめる"}
        </button>
      </form>
      <ErrorText error={error} />
    </div>
  );
}
