# Finishing a write-up

How a run that wrote a document ends: the write-up is completed, the viewer opens, and copies
are offered. Show, New and a Fit run at rung 2 follow this file. `<root>`, `<dir>`, `<server>` and
`<maps>` are bound in [SKILL.md](../SKILL.md).

---

## §1 Complete the write-up

After every `Write` of the write-up — `architecture.md`, `fit.md` or `new.md` in `<dir>`:

```bash
node "${CLAUDE_PLUGIN_ROOT}/skills/architecture/scripts/maps.mjs" write-up "<dir>"
```

It puts the date and revision on the first line, `Drawn <date> at revision <rev>`, with
`, with uncommitted changes` when there are any outside `claudedocs/atlas/`, or
`Drawn <date>, no git revision` outside git and in a repository with no commit. It puts the facts
table in the place of the line `[facts]`, compiles the shown diagrams to Mermaid, and rewrites the
last section, `## Diagrams in Mermaid`, from them. Running it again changes nothing else.

You never write or edit Mermaid — not in the write-up, the terminal or a reply: a changed diagram
is compiled again, never patched. A line saying `no Mermaid copy` → relay it, and say so where the
write-up names that diagram. An `Edit` of the write-up never touches the last section.

## §2 The viewer

Only when the module map passed its check. On a Fit run the viewer shows the comparison, and only
when the proposal passed its check too and §1 compiled the comparison; otherwise the write-up says
that the comparison is not shown.

1. **Log file.** `mktemp "${TMPDIR:-/tmp}/atlas.XXXXXX"`, in the same command as §1's; write the
   path it prints literally into every later command. `mktemp` fails → report its error and skip
   to step 5; never fall back to a fixed path, since the file receives the URL with its token.
2. **Start** the session **in the background with the maximum timeout** — it runs until the human
   presses Finish. For Show and New:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/server/cli.mjs" diagram "<dir>/module-map.diagram.json" --root "<root>" 2> "<log>"
   ```

   For Fit:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/server/cli.mjs" diagram "<dir>/proposal.diagram.json" --against "<dir>/module-map.diagram.json" --root "<root>" 2> "<log>"
   ```

3. **Wait for the URL** in the same message, up to 60 s, in one foreground command with a
   `timeout` of 90000 ms. It deletes the log once it has printed it:

   ```bash
   for i in $(seq 1 300); do grep -q '^atlas: http://127.0.0.1:' "<log>" && { cat "<log>"; rm -f "<log>"; break; }; sleep 0.2; done
   ```

   The block printed → announce it in two lines: the URL exactly as printed — the server also
   opens it; it answers on `127.0.0.1` only, and the `#<token>` fragment is required — and that an
   edit in the viewer saves to the diagram file as it is made, and Finish ends the session. On a
   Fit run, say instead that the comparison is read-only and Finish ends the session. Do not wait
   for the session to end.
4. **No block** within the wait → check whether the background command has exited.
   - **Still running** → run the wait once more; still none → stop the background command and
     report that the viewer did not start within two minutes.
   - **Exited** → report its stdout error document verbatim; `could not listen on port <n>`
     names a port already in use.

   Then `rm -f "<log>"`.
5. **Notes.** Print, for a round of notes once this session is finished:

   ```
   /atlas:annotate --diagram <dir>/module-map.diagram.json
   ```

   and the same line for `<dir>/context.diagram.json` when it exists. A Fit run prints
   `/atlas:annotate --diagram <dir>/proposal.diagram.json` alone. When the background command
   exits later, relay its end document in one line.

## §3 Keep copies

Ask once, at the end, whether to keep copies; nothing is written unless asked. Name what would be
kept: each shown diagram — on a Fit run the proposal and the current map — under
`docs/diagrams/`, and the write-up under `docs/design/`. The human may name other paths, relative
to `<root>`, or fewer files. The compiled `.mermaid.md` files are working files and are not
copied.

1. A path the human names is read as text before any command carries it. One holding a character
   [SKILL.md](../SKILL.md) §1 refuses, starting with `/`, or with a `..` segment → say
   `path not usable: <path>` and ask for another; it is never copied to.
2. Copy with one command. With nothing after `<dir>` it keeps every file under its own name,
   `<scope or repository>-<view>-<date>-<rev>`; name the parts to keep fewer, or a part with its
   path — `module-map`, `context`, `proposal`, `write-up`:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/skills/architecture/scripts/maps.mjs" keep "<dir>" [<part>["=<path>"] ...]
   ```

   It compiles the diagrams again first, since a viewer session may have changed one, copies the
   files and points the kept write-up at the kept diagrams.
   - `exists already: <path>` → nothing was copied. Ask before overwriting it; a yes adds
     `--overwrite`.
   - `renamed in the viewer:` → the write-up's own text still has the old name. Change it in the
     kept write-up with `Edit`, above its last section.
3. Name the copies and print the `git -C … add` line it gives as the human's next step. The skill
   never commits. A copy that fails is reported, and nothing else is undone.
