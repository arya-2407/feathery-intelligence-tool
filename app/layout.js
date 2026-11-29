import "./styles.css";
export const metadata = { title: "Regulatory Radar", description: "SEC developments for US wealth management workflows." };
export default function Layout({ children }) {
  return <html lang="en"><body><header><nav><a className="brand" href="/"><i aria-hidden="true">◉</i> Regulatory Radar</a><span>US wealth management</span></nav></header>{children}</body></html>;
}
