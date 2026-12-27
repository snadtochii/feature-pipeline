# The tests folder

`skill-tests/<plugin>-<skill>/` holds everything about one skill. The kit reads only `test.mjs`; how the rest is split into files is free.

| File | Holds |
|---|---|
| `rules.md` | The numbered rules, where each stands in the skill, and what is not scored |
| `test.mjs` | The default export below |
| `runs/` | Recordings, scores and frozen versions. The kit writes it and keeps it out of Git |

Everything in the folder is made up. No name, path or text comes from a real project, because the folder is committed.

## `test.mjs`

| Field | Value |
|---|---|
| `plugins` | Plugin folders to load, relative to the repository root. The first owns the skill |
| `projectName` | The folder name a session sees |
| `model`, `effort` | What every session runs with |
| `tools` | The built-in tools a session has. Leave out web tools and `AskUserQuestion`: nobody can answer a dialog, so the skill asks in text |
| `rules` | `{ 1: 'Short name', … }`, the numbers of `rules.md` |
| `projects` | `{ name: { files: { path: text }, repos: ['.'] } }`. Each entry of `repos` becomes a Git repository with one commit |
| `cases` | See below |
| `score` | `(record, case) => ({ rules: { 1: 'pass', 2: 'fail' }, notes: { 2: ['what went wrong'] } })`. Leave out a rule the case cannot reach |
| `proof` | `({ conversation }) => ({ correct: [{ caseId, record }], wrong: [{ caseId, record, breaks: [3] }] })` |
| `text` | `{ folder, statements: { 1: [[file, /pattern/]] } }`, the sentences that carry each rule. `'*'` as the file finds a sentence wherever it moved. Every run of spaces and line breaks counts as one space |
| `blind` | Optional, `{ caseId: { content: (record) => text, items: [{ text, core }] } }` |

`conversation({ files, turns, calls, day })` builds a record for the proof. A turn is `[owner's words, what the skill said, files written]`, and a file set to `undefined` is deleted.

## A case

| Field | Value |
|---|---|
| `project` | A name from `projects` |
| `prompt` | The first message, starting with the skill's command |
| `reply` | `({ text, turn, before, after, memo, folder }) => string`, or `null` to end. `text` is what the skill just said, `before` and `after` list the project's files, `memo` keeps notes between turns, and `folder` is the project |
| `agents` | `{ 'plugin:agent': { report, reads } }`. The stand-in reads the files in `reads`, then answers with `report` |
| `files` | Extra files for this case, or a function that gets the project's folder and returns them |
| `pluginFiles` | Files that replace the plugin's own, by their path in the repository. A function gets the original text and returns the new one |
| `standInPlugins` | `{ name: { path: text } }`, whole plugins the skill calls, replaced by small ones |
| `programs` | `{ name: text }`, commands that come before the machine's own, such as a `curl` that talks to a stand-in. Text that starts with `#!` can be run |
| `actsWhileWaiting` | `true` when the skill leaves a program running and ends its turn. Then `reply` is also asked while that program runs |

The owner answers what the skill asked, not a turn number, because two versions rarely ask in the same order. Limit every kind of answer, so a conversation that goes in circles ends.

An owner who works in the skill's own program instead of the chat returns `{ does, act }`: `does` says what happens, for the record, and `act` does it. The session reacts when its program does. `undefined` means nothing yet, and `reply` is asked again.

A session has no network, not even to a program on the same machine, because opening one local port would open them all. Keep the skill's program and replace only its network, for example with requests that travel through files in the project's `.git/` folder, which `before` and `after` leave out.

Give a stand-in agent something to read, and let a stand-in plugin write what the real one would. A skill distrusts one that answers without a trace, and does the work again itself.

## A record

`score` gets the saved session: `before` and `after` (path to hash, folders end in `/`), `contents` (the text of new and changed files), `turns` (`owner`, `texts`, and `after` at the end of that turn), `calls` (`turn`, `name`, `input`, `text`, `failed`), `usage`, `startedOn` and `endedOn`.

Score what happened, not how it was worded. When a rule needs words, accept every form a real session has used, and add each new form to the proof.
