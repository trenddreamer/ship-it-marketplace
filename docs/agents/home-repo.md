# The Home repo

This repo, `trenddreamer/ship-it-marketplace`, holds only the Marketplace. The Home repo, [`trenddreamer/ship-it`](https://github.com/trenddreamer/ship-it), holds the agents that work on it and every Ticket for it.

- **Tickets** for this repo live in the Home repo, labelled `repo:marketplace`. Open, read and label them there (see [issue-tracker.md](./issue-tracker.md)), never in this repo.
- **Feedback** given in the Marketplace opens a Ticket there too, with the same label: `FEEDBACK_GITHUB_REPO` and `FEEDBACK_REPO_LABEL` in `app/config.server.ts`.
- **The caller workflow**, `.github/workflows/factory.yml`, is the one agent workflow this repo keeps. The Home repo starts it, and it calls the Home repo's shared workflows. Don't copy those workflows, or the agent scripts, back here.
- **CI**, `.github/workflows/ci.yml`, keeps to the Home repo's lean-CI rules: it runs on pull requests only, a new push cancels a run still going, and it is one job.
- **Evidence**: the Home repo's agents push their screenshots to this repo's `factory-evidence` branch. `vercel.json` turns off deployments for that branch; keep it that way.
- **Enrolment**, rotating the agents' secrets, and the lean-CI rules themselves are documented in the Home repo, in [`docs/enrolment/README.md`](https://github.com/trenddreamer/ship-it/blob/main/docs/enrolment/README.md). Change them there, not here.
