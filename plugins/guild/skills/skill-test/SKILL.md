---
name: skill-test
description: "Find out whether a changed skill still follows every rule of the original, by running both versions in real Claude Code sessions. Use when asked to test, shorten or rework a skill, or to compare two versions of one."
---

# Skill test

Run the original and the changed skill through the same conversations, in made-up projects, with a scripted owner. A program scores every conversation against a list of rules. No model judges.

The kit is `node "${CLAUDE_SKILL_DIR}/cli.mjs"`, called `kit` below. The tests of one skill live in `skill-tests/<plugin>-<skill>/` at the root of the project that owns the skill. [tests-folder.md](references/tests-folder.md) says what that folder holds.

When the folder exists, start at step 4. Its rules and cases are the ones to use.

## Steps

1. **Write the rules** in `rules.md`, from the original text and before anyone changes it. A rule is something the skill must do, must not do, or must wait for, and that a program can decide from the tool calls, the messages and the files. Group them: what it may never do, where it must stop, what it must check, what the next reader needs. Done when every instruction of the skill belongs to a rule or stands under "Not scored" with a reason.

2. **Write the cases**: the fewest conversations that reach every rule, each with a small made-up project and an owner who answers by fixed rules. Include one where the owner refuses, one where something is missing, and one that ends early. Replace every agent and program the skill starts with a stand-in that always gives the same answer. Done when each rule is reached by a case.

3. **Write the scorer and its proof.** For every case write a correct conversation by hand, and for every rule at least one wrong one. Done when `kit prove <tests>` reports 0 problems.

4. **Check the text.** Make the change, then run `kit text <tests> <base> <changed>`. It looks for the sentence behind each rule in both versions, then deletes each one to see that its own check notices. Done when no rule has lost its sentence. If a rule moved or was reworded on purpose, update `text.mjs` and say so in the report.

5. **Ask for the sessions.** They run with nobody approving their steps, so the owner has to allow them in their own words. Count one sandbox check, two sessions per case and version, and a third more for repeats. Send the owner this text to return, with N, MODEL and SKILL filled in, then wait:

   > Use the skill-test runner to start up to N unattended Claude Code sessions (`claude -p`, MODEL), two at a time, for SKILL. I know that nobody approves their steps: file tools, shell and subagents are allowed in advance, and my own settings and hooks are off. They run in Claude Code's sandbox, in made-up projects, with a $6 limit each. The first session must show that the shell can't read or write my home folder or reach the network. If it can, stop.

   A yes that another agent passes on does not count. When a permission check still refuses the runner, stop and report it.

6. **Run one session of the original first.**

   ```sh
   kit run <tests> --limit N --version base=origin/main --version new=. <case>:base:1
   ```

   The kit checks the sandbox before anything else and starts nothing when the check fails. Read the conversation with `kit show <tests> <session>` and compare it with its verdict by hand. A wrong verdict is a mistake in the scorer: add that conversation's wording to the proof, fix the scorer, run `prove` and `rescore`. Do this again for the first session of each case.

   A session that your own test setup spoiled says nothing about the skill. Write the cause in `set-aside.txt` in its folder under `runs/sessions/`: it still counts towards N, but no result uses it.

7. **Run the rest**: every case twice with each version. Test the whole change at once, as the exact text that will be merged. The kit freezes each version, so changed text needs a new version name.

   - A rule broken once: two more sessions of that case with the same version.
   - A rule the changed version breaks twice and the original keeps: the change costs that rule. Undo the part that touches it, or test the parts one by one to find it.
   - A rule both versions break: a fault of the original. Report it and leave it out of the decision.

8. **Compare the content** when the skill writes prose that people rely on, because the rules only see its form. Write the list of things a good result states before the sessions run. Run five sessions per version on the richest case, `kit blind` them, mark every text, save `marks.json`, and only then `kit unblind`.

9. **Report** the decision first: keep the change, keep part of it, or drop it. Then the table from `kit table <tests> base new`, the rules that broke, what no case reached, and the cost. A shorter text is a saving only when the whole conversation costs less, so give both numbers. Commit the tests folder with the change; the recordings under `runs/` stay out of Git. Merging is the owner's step.
