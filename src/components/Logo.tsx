import React from "react";
import banner from "../assets/header.webp";

export function Banner() {
  return <div className="banner" style={{ backgroundImage: `url(${banner})` }} role="img" aria-label="ikigAI のイラスト" />;
}

export default function Logo({ welcome = true }: { welcome?: boolean }) {
  return (
    <div className="logo-block">
      <Banner />
      {welcome && <div className="welcome">ようこそ</div>}
      <div className="logo">
        <span className="logo-tree" aria-hidden>
          🌳
        </span>
        ikig<span className="logo-ai">AI</span>
      </div>
    </div>
  );
}
