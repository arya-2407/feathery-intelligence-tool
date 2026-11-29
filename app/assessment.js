export default function Assessment({ result }) {
  return <section className="assessment"><small>{result.relevant ? result.workflow : "No workflow alert"}</small><h2>{result.relevant ? result.summary : "Outside the workflow watchlist"}</h2><p>{result.rationale}</p><blockquote>{result.evidence}</blockquote>{result.relevant && <><h3>Question for review</h3><p>{result.question}</p></>}</section>;
}
