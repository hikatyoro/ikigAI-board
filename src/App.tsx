import React from "react";
import { HashRouter, Navigate, NavLink, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "./auth";
import { Spinner } from "./ui";
import LoginPage from "./pages/LoginPage";
import ProfilePage from "./pages/ProfilePage";
import HomePage from "./pages/HomePage";
import ReflectionPage from "./pages/ReflectionPage";
import BoardPage from "./pages/BoardPage";
import MentoringPage from "./pages/MentoringPage";
import ChatPage from "./pages/ChatPage";
import InvitePage from "./pages/InvitePage";
import { MentorViewPage, PublicViewPage, UserViewPage } from "./pages/ViewPage";

// GitHub Pages ではサーバー側でURLを振り分けられないため、#/ 付きのURL（HashRouter）にする。
export default function App() {
  return (
    <AuthProvider>
      <HashRouter>
        <Routes>
          <Route path="/u/:slug" element={<PublicViewPage />} />
          <Route path="/m/:token" element={<MentorViewPage />} />
          <Route path="/invite/:token" element={<InvitePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/*" element={<Private />} />
        </Routes>
      </HashRouter>
    </AuthProvider>
  );
}

function Private() {
  const { user, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <Spinner text="読み込み中…" />;
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  if (!user.profileDone) return <ProfilePage />;
  return (
    <div className="app">
      <main className="main">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/reflection" element={<ReflectionPage />} />
          <Route path="/board" element={<BoardPage />} />
          <Route path="/mentoring" element={<MentoringPage />} />
          <Route path="/chat" element={<ChatPage />} />
          <Route path="/view/:userId" element={<UserViewPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <BottomNav />
    </div>
  );
}

const NAV = [
  { to: "/", label: "ホーム", icon: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" },
  { to: "/reflection", label: "ふりかえり", icon: "M6 3h12v18H6zM9 8h6M9 12h6M9 16h4" },
  { to: "/board", label: "ボード", icon: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" },
  { to: "/mentoring", label: "メンタリング", icon: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21v-1a6 6 0 0 1 12 0v1M17 11a3 3 0 1 0 0-6M22 21v-1a5 5 0 0 0-4-4.9" },
  { to: "/chat", label: "チャット", icon: "M4 5h16v11H9l-5 4z" },
];

function BottomNav() {
  return (
    <nav className="bottom-nav" aria-label="メインメニュー">
      {NAV.map((n) => (
        <NavLink key={n.to} to={n.to} end={n.to === "/"} className={({ isActive }) => "nav-item" + (isActive ? " active" : "")}>
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d={n.icon} />
          </svg>
          <span>{n.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
