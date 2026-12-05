"use client";
import { useEffect, useRef } from "react";

export default function About({ children }) {
  const ref = useRef(null);
  useEffect(() => {
    const close = event => {
      if (ref.current?.open && (event.key === "Escape" || (event.type === "pointerdown" && !ref.current.contains(event.target)))) ref.current.open = false;
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", close); };
  }, []);
  return <details ref={ref} className="about"><summary>About this demo</summary><div className="about-panel">{children}</div></details>;
}
