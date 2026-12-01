export default function Assessment({ result, step }) {
  return <section className="assessment">
    <small>{step ? "Flagged step · " + step.label : "No step flagged"}</small>
    <h2>{step ? result.summary : "No step warrants review"}</h2>
    <p>{result.rationale}</p>
    <h3>Publication evidence</h3><blockquote>{result.evidence}</blockquote>
    {step && <><h3>Question for the {step.owner.toLowerCase()}</h3><p>{result.question}</p></>}
  </section>;
}
