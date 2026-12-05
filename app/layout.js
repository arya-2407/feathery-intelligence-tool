import { Plus_Jakarta_Sans } from "next/font/google";
import "./styles.css";

// Free stand-in for Feathery's licensed Axiforma.
const sans = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-sans" });

export const metadata = { title: "Regulatory Radar: Intelligence Layer for Robin", description: "SEC developments for US wealth management workflows." };
export default function Layout({ children }) {
  return <html lang="en" className={sans.variable}><body>
    <header><nav>
      <a className="brand" href="/"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="5.5"/><circle cx="12" cy="12" r="1.6" className="dot"/></svg><span>Regulatory Radar<span className="brand-sub">: Intelligence Layer for Robin</span></span></a>
      <span className="nav-right"><span>US wealth management</span><a className="link" href="/demo">View demo ↗</a></span>
    </nav></header>
    {children}
  </body></html>;
}
