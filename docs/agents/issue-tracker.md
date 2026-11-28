# Issue tracker: GitHub

Issues and specs for this repo, its Tickets, live as GitHub issues in the Home repo, `trenddreamer/ship-it`, not in this repo. Each one carries the label `repo:marketplace`, which routes it here. Use the `gh` CLI for all operations. Pass `--repo trenddreamer/ship-it` to every `gh issue` command, and use `trenddreamer/ship-it` as `<owner>/<repo>` in every `gh api` call about an issue. Pull requests are the exception: they open in this repo, so `gh pr` needs no `--repo`. See [home-repo.md](./home-repo.md).

## Conventions

- **Create an issue**: `gh issue create --repo trenddreamer/ship-it --label repo:marketplace --title "..." --body "..."`. Use a heredoc for multi-line bodies.
- **Read an issue**: `gh issue view --repo trenddreamer/ship-it <number> --json number,title,body,labels,comments`.
- **List issues**: `gh issue list --state open --json number,title,body,labels,comments --jq '[.[] | {number, title, body, labels: [.labels[].name], comments: [.comments[].body]}]'` with `--repo trenddreamer/ship-it --label repo:marketplace`, plus any other `--label` and `--state` filters.
- **Make an issue a sub-issue of a parent**: `gh issue create --repo trenddreamer/ship-it --label repo:marketplace --parent <parent> ...`, or `gh issue edit --repo trenddreamer/ship-it <parent> --add-sub-issue <child>` afterwards (`gh` 2.94+). Older `gh`: `gh api --method POST repos/trenddreamer/ship-it/issues/<parent>/sub_issues -F sub_issue_id=<child-db-id>` (database id, as in **Blocking** below). Without sub-issues, put `Part of #<parent>` at the top of the child body.
- **Comment on an issue**: `gh issue comment --repo trenddreamer/ship-it <number> --body "..."`
- **Apply / remove labels**: `gh issue edit --repo trenddreamer/ship-it <number> --add-label "..."` / `--remove-label "..."`
- **Close**: `gh issue close --repo trenddreamer/ship-it <number> --comment "..."`

Don't infer the repo from `git remote -v`: inside this clone, `gh` defaults to this repo, which holds no Tickets. Always name `trenddreamer/ship-it`, and give every new issue the `repo:marketplace` label.

## Pull requests as a triage surface

**PRs as a request surface: no.** _(Set to `yes` if this repo treats external PRs as feature requests; `/triage` reads this flag.)_

When set to `yes`, PRs run through the same labels and states as issues, using the `gh pr` equivalents:

- **Read a PR**: `gh pr view <number> --comments` and `gh pr diff <number>` for the diff.
- **List external PRs for triage**: `gh api --paginate 'repos/{owner}/{repo}/pulls?state=open' --jq '.[] | select(.author_association | IN("OWNER","MEMBER","COLLABORATOR") | not) | {number, title, author: .user.login, author_association, labels: [.labels[].name]}'`.
- **Comment / label / close**: `gh pr comment`, `gh pr edit --add-label`/`--remove-label`, `gh pr close`.

Pull requests open in this repo and Tickets in the Home repo, so a bare `#42` names a pull request here and a Ticket there: read a pull request with `gh pr view 42`, and a Ticket with `gh issue view --repo trenddreamer/ship-it 42`.

## When a skill says "publish to the issue tracker"

Create a GitHub issue in `trenddreamer/ship-it`, labelled `repo:marketplace`.

## When a skill says "fetch the relevant ticket"

Read it as in **Read an issue** above.

## Wayfinding operations

Used by `/wayfinder`. The **map** is a single issue with **child** issues as tickets.

- **Map**: a single issue labelled `wayfinder:map`, holding the Notes / Decisions-so-far / Fog body. `gh issue create --repo trenddreamer/ship-it --label repo:marketplace --label wayfinder:map`.
- **Child ticket**: an issue linked to the map as a GitHub sub-issue (see **Make an issue a sub-issue of a parent**). Where sub-issues aren't enabled, add the child to a task list in the map body and put `Part of #<map>` at the top of the child body. Labels: `wayfinder:<type>` (`research`/`prototype`/`grilling`/`task`). Once claimed, the ticket is assigned to the driving dev.
- **Blocking**: GitHub's **native issue dependencies**, the canonical, UI-visible representation. Add an edge with `gh api --method POST repos/trenddreamer/ship-it/issues/<child>/dependencies/blocked_by -F issue_id=<blocker-db-id>`, where `<blocker-db-id>` is the blocker's numeric **database id** (`gh api repos/trenddreamer/ship-it/issues/<n> --jq .id`, _not_ the `#number` or `node_id`). GitHub reports `issue_dependencies_summary.blocked_by` (open blockers only, the live gate). Where dependencies aren't available, fall back to a `Blocked by: #<n>, #<n>` line at the top of the child body. A ticket is unblocked when every blocker is closed.
- **Frontier query**: list the map's open children (`gh issue list --repo trenddreamer/ship-it --label repo:marketplace --state open`, scoped to the map's sub-issues / task list), drop any with an open blocker (`issue_dependencies_summary.blocked_by > 0`, or an open issue in the `Blocked by` line) or an assignee; first in map order wins.
- **Claim**: `gh issue edit --repo trenddreamer/ship-it <n> --add-assignee @me`, the session's first write.
- **Resolve**: `gh issue comment --repo trenddreamer/ship-it <n> --body "<answer>"`, then `gh issue close --repo trenddreamer/ship-it <n>`, then append a context pointer (gist + link) to the map's Decisions-so-far.
