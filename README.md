# Radar

**The regulatory intelligence layer for Robin.** Radar reads a new SEC publication, checks it against every step of a workflow, and flags the step it affects, with the exact sentence as evidence.

## Demo

[![Watch the 90-second demo](docs/demo-thumbnail.png)](https://www.youtube.com/watch?v=qJxc6jNuFiY)

## What Radar is and why I built it

[Feathery](https://www.feathery.io/) helps insurance and wealth management firms run their operations on workflows, and Robin, its AI agent, builds and runs them. Those workflows encode the rules of a regulated industry, and the rules keep changing. When the SEC publishes something new, someone has to re-read every checklist to find what's now out of date. In practice, nobody does.

Radar does that reading. In the demo, an adviser's client needs $80,000 for a house closing on Friday. The firm's checklist assumes a stock sale settles in two business days. Radar reads the SEC's final rule moving settlement from T+2 to T+1 and:

- **flags the one step that's now wrong** and gives every other step its own verdict and reasoning;
- **quotes both sources word for word**, the line in the release and the phrase in the step. Code checks each quote against its source before anything is shown;
- **shows the consequence**: the checklist expects the money on closing day, when it actually arrives a day earlier;
- **proposes a rewrite**: one click updates the step, with the SEC release cited.

I built Radar as an independent concept to show how Robin could keep its customers' workflows current as regulations change. It isn't affiliated with Feathery. The client and workflow are fictional; the SEC release is real ([Release 2023-29](https://www.sec.gov/newsroom/press-releases/2023-29)).

**Under the hood:** Next.js, and Claude Opus 5.5 through the Anthropic SDK with structured outputs. The model gets the full press release and the workflow, and returns a typed assessment. `lib/analysis.js` then verifies it: every step reviewed, both quotes found verbatim, verdict consistent with the flag.

## Installation and setup

You need Node.js 20+ and, for live runs, an [Anthropic API key](https://console.anthropic.com/).

```bash
git clone https://github.com/arya-2407/feathery-intelligence-tool.git
cd feathery-intelligence-tool
npm install
cp .env.example .env.local   # then paste your key after ANTHROPIC_API_KEY=
npm run dev
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000) and click **Check this workflow with Radar**.

| Mode | When | What happens |
|---|---|---|
| Live | `ANTHROPIC_API_KEY` is set | Every check is a fresh Claude run, about 15–30 s and $0.03 |
| Mock | No key, or `?mode=mock` | A saved assessment replays instantly. Useful for UI work |

Run the tests with `npm test`.

## Future improvements

- **A live feed instead of a hardcoded publication.** Watch the SEC's press releases and the Federal Register, then FINRA and state regulators. Screen each new item, and only send the relevant ones to a full check.
- **A real update mechanism.** Send each proposed change to Robin as a draft workflow version. The step's owner reviews the diff and the cited source, then approves or rejects it. Every approved change keeps its citation, building a version history of why the workflow changed.
- **Changes that wait for the compliance date.** Schedule an approved update to take effect on the day the rule does, not the day it's published.
- **Every workflow, not one.** Check a publication against all of a customer's workflows at once, flag more than one step where needed, and rank the results by deadline.
- **Read workflows from Feathery** instead of a local JSON file.
- **An evaluation set.** Pair real publications with workflows whose correct answers are known, and use it to measure how often Radar flags the right step and how often it raises false alarms.
