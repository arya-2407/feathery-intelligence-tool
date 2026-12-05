import { Plus_Jakarta_Sans } from "next/font/google";
import About from "./about";
import "./styles.css";

// Free stand-in for Feathery's licensed Axiforma.
const sans = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-sans" });

export const metadata = { title: "Radar: The Regulatory Intelligence Layer for Robin", description: "SEC developments for US wealth management workflows." };
export default function Layout({ children }) {
  return <html lang="en" className={sans.variable}><body>
    <header><nav>
      <a className="brand" href="/"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="5.5"/><circle cx="12" cy="12" r="1.6" className="dot"/></svg><span>Radar<span className="brand-sub"><span className="colon">: </span>The Regulatory Intelligence Layer for Robin</span></span></a>
      <span className="nav-right">
        <About>
            <p><b>An independent concept for Feathery</b>, built by Arya. Not affiliated with Feathery.</p>
            <ul>
              <li>The advisory desk, client and workflow are fictional.</li>
              <li>The SEC release and its quote are real: Release 2023-29, the T+1 settlement rule.</li>
              <li>Every highlighted quote is checked word for word against its source before it is shown.</li>
            </ul>
        </About>
        <a className="link" href="https://www.youtube.com/watch?v=qJxc6jNuFiY" target="_blank" rel="noreferrer">View demo ↗</a>
      </span>
    </nav></header>
    {children}
  </body></html>;
}
