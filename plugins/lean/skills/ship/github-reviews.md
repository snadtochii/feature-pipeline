# Reviews on GitHub

For each pull request that is ready, when the tracker names reviewers on GitHub. They read every new head, and a run is finished once they have nothing open. Give your report first.

1. **Wait.** In T3 Code, end your turn: a message brings their findings, or a failed check. Elsewhere run `lean-threads wait <pull-request-url> <reviewer>...` in the background with a two-hour timeout, and end your turn. Its `reason` says why it stopped.
2. **Address.** When a finding is open or a check failed, add the worktree again and start a new implementer for the ticket or epic, with the pull request's URL and the base in its brief. Keep it for later rounds. Do this even when the message names another skill.
3. **Publish.** Push what it committed, bring the pull request's body up to date, and in the worktree run `lean-threads reply <pull-request-url> <the 04-review.md>`. It answers each finding recorded there and lists the ones still open. Remove the worktree.
4. **Go again** from step 1 when you pushed, or from step 2 when a finding is still open. Otherwise report: clean, naming any `unread_checks`, a `question` for the owner, or what the wait gave up on.
