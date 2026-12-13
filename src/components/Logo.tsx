import React from "react";
import banner from "../assets/header.webp";
import logo from "../assets/ikigai-logo.png";

export function Banner() {
  return <div className="banner" style={{ backgroundImage: `url(${banner})` }} role="img" aria-label="ikigAI のイラスト" />;
}

export default function Logo({ welcome = true }: { welcome?: boolean }) {
  return (
    <div className="logo-block">
      <Banner />
      {welcome && <div className="welcome">ようこそ</div>}
      <img className="logo-img" src={logo} alt="ikigAI" />
    </div>
  );
}
