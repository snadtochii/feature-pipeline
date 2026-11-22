#!/usr/bin/env bash
# Structural checks for the shared pipeline/runtime boundary. This does not
# replace real Claude/Codex smoke runs (see docs/plans/FP-82-runtime-compatibility.md).
set -euo pipefail

repo_root=$(cd "$(dirname "$0")/.." && pwd)
python3 - "$repo_root" <<'PY'
import pathlib
import re
import sys

root = pathlib.Path(sys.argv[1])
plugin = root / "plugins/feature"
refs = plugin / "skills/flow/references"
errors = []

for name in ("flow", "plan", "build", "review-stage", "close-stage", "ship"):
    path = plugin / "skills" / name / "SKILL.md"
    text = path.read_text()
    frontmatter = text.split("---", 2)[1]
    for tool in ("Agent", "Task"):
        if not re.search(rf"^  - {tool}$", frontmatter, re.M):
            errors.append(f"{name}: missing native spawn alias {tool}")
    if not re.search(r"^\*\*Runtime\.\*\*.*\]\([^)]*runtime\.md\)", text, re.M):
        errors.append(f"{name}: missing runtime dispatch")

for runtime in ("claude", "codex"):
    path = refs / f"runtime-{runtime}.md"
    if not path.is_file():
        errors.append(f"missing runtime file: {path.name}")
        continue
    headings = re.findall(r"^## (.+)$", path.read_text(), re.M)
    for operation in ("Invoke skill", "Spawn and models", "Wait and resume", "Capacity", "Tool results", "File edits"):
        if operation not in headings:
            errors.append(f"{path.name}: missing operation {operation}")

briefs = (refs / "stage-briefs.md").read_text()
declared = set(re.findall(r"^\| `(<[A-Z_]+>)` \|", briefs, re.M))
for number, name in ((4, "Plan"), (6, "Implement"), (9, "Review"), (10, "Close")):
    section = re.search(rf"^## §{number} {name} brief\n(.*?)(?=^## |\Z)", briefs, re.M | re.S)
    blocks = re.findall(r"^```\n(.*?)^```", section.group(1), re.M | re.S) if section else []
    if not blocks:
        errors.append(f"missing {name} template")
        continue
    template = blocks[0]
    for placeholder in ("<RUNTIME_BLOCK>", "<STAGE_INVOCATION>"):
        if template.count(placeholder) != 1:
            errors.append(f"{name}: expected exactly one {placeholder}")
    if not template.lstrip().startswith("<RUNTIME_BLOCK>"):
        errors.append(f"{name}: runtime block must precede stage instructions")
    unknown = set(re.findall(r"<[A-Z_]+>", template)) - declared
    if unknown:
        errors.append(f"{name}: undeclared placeholders {sorted(unknown)}")
    if re.search(r"invoke the [` ]*(Skill|Task|Agent)\b|subagent_type:", template, re.I):
        errors.append(f"{name}: shared template embeds a native invocation")

# Every stage return is keyed on one literal first line (§1); a stage whose key
# drops out of the list, or a leftover `verdict:` key, would make the sequencer
# read a valid report as a stage failure.
spawn_contract = re.search(r"^## §1 Spawn contract\n(.*?)(?=^## )", briefs, re.M | re.S)
spawn_text = spawn_contract.group(1) if spawn_contract else ""
for key in ("`PAUSED:", "`plan: saved`", "`implement: complete`", "`implement: stuck`", "`review:", "`close:", "`exit:"):
    if key not in spawn_text:
        errors.append(f"stage-briefs §1: missing first-line key {key}")
if "`verdict:" in spawn_text:
    errors.append("stage-briefs §1: `verdict:` is not a stage return key")
chain = re.search(r"^## §11 Stage chain\n(.*?)(?=^## |\Z)", briefs, re.M | re.S)
if not chain:
    errors.append("stage-briefs: missing §11 Stage chain")
else:
    # Every §1 first-line key needs a chain row, or the sequencer has no next
    # step for a valid report.
    chain_keys = " ".join(re.findall(r"^\| ([^|]+) \|", chain.group(1), re.M))
    for key in ("`PAUSED:", "`plan: saved`", "`implement: complete`", "`implement: stuck`", "`review:", "`close:", "`exit:"):
        if key not in chain_keys:
            errors.append(f"stage-briefs §11: no chain row for first-line key {key}")
for name in ("flow", "build"):
    text = (plugin / "skills" / name / "SKILL.md").read_text()
    if "stage-briefs.md" not in text or "§11" not in text:
        errors.append(f"{name}: must cite stage-briefs.md and its §11 stage chain")

close = (plugin / "skills/close-stage/SKILL.md").read_text()
review_stage = (plugin / "skills/review-stage/SKILL.md").read_text()
roles = re.findall(r"\*\*[a-d]\. `feature:([^`]+)`", review_stage)
expected = {"code-reviewer", "security-engineer", "performance-engineer", "code-architect"}
if len(roles) != 4 or set(roles) != expected:
    errors.append("review-stage: independent review roster must contain each of the four roles once")

for role in expected:
    path = plugin / "agents" / f"{role}.md"
    if not path.is_file():
        errors.append(f"missing shared role definition: {role}")
        continue
    frontmatter = path.read_text().split("---", 2)[1]
    if re.search(r"^  - (?:Bash|Write|Edit|Agent|Task)$", frontmatter, re.M):
        errors.append(f"{role}: read-only role has a mutating/delegating tool")

# The confidence scale is stated once and injected into every reviewer prompt;
# a stage that stops naming it, or a missing file, silently drops the rubric.
if not (plugin / "skills/review-stage/references/confidence-scale.md").is_file():
    errors.append("missing reviewer rubric: skills/review-stage/references/confidence-scale.md")
if "references/confidence-scale.md" not in review_stage:
    errors.append("review-stage: shared base must inject references/confidence-scale.md")

# The post-gate finalizer is the mirror image of the reviewer block above: the close stage
# must name it, its definition must exist, and it must KEEP the mutating tool the
# reviewers must not have — the tail is git work, and a budget that lost `Bash`
# would leave the child unable to commit while still reporting success.
if "feature:finalizer" not in close:
    errors.append("close-stage: verdict gate must spawn feature:finalizer")
finalizer = plugin / "agents/finalizer.md"
if not finalizer.is_file():
    errors.append("missing shared role definition: finalizer")
else:
    frontmatter = finalizer.read_text().split("---", 2)[1]
    if not re.search(r"^  - Bash$", frontmatter, re.M):
        errors.append("finalizer: mutating role must keep Bash in its tool budget")
    # Upper bound as well as lower: the unchanged `flow -> stage -> role` depth
    # count in runtime-claude.md holds only while this stays a leaf that never
    # delegates, and the role decides nothing and looks nothing up.
    forbidden = re.findall(r"^  - (Agent|Task|TodoWrite|WebFetch|WebSearch)$", frontmatter, re.M)
    if forbidden:
        errors.append(f"finalizer: leaf role must not hold {sorted(set(forbidden))}")

# The finalizer reads named sections of the state-transitions reference only, so
# every shared section an epic child's transitions apply by name must be in its
# read set and defined in both mode files — a section the brief omits reaches the
# child as a bare name with no rule behind it.
for section in ("## Epic-completion predicate", "## Epic-review condition"):
    if f"`{section}`" not in close:
        errors.append(f"close-stage: finalizer brief must name `{section}` for an epic child")
    for mode in ("fs", "server"):
        if not re.search(rf"^{re.escape(section)} \(shared\)$", (refs / f"state-transitions-{mode}.md").read_text(), re.M):
            errors.append(f"state-transitions-{mode}.md: missing `{section} (shared)`")

# The required UI checks are stated once and injected at both ui-tester spawn
# sites; the tester needs the resize tool the checks' two widths depend on. A
# spawn site that stops naming the contract, or a budget that loses the tool,
# would silently drop the checks from every browser pass.
if not (plugin / "skills/build/references/ui-checks.md").is_file():
    errors.append("missing required UI checks contract: skills/build/references/ui-checks.md")
if "references/ui-checks.md" not in close:
    errors.append("close-stage: test checkpoint must inject references/ui-checks.md")
ship_ui = plugin / "skills/ship/references/ui-verification.md"
if not ship_ui.is_file() or "build/references/ui-checks.md" not in ship_ui.read_text():
    errors.append("ship: ui-verification.md must inject build/references/ui-checks.md")
tester = plugin / "agents/ui-tester.md"
tester_frontmatter = tester.read_text().split("---", 2)[1] if tester.is_file() else ""
for resize_tool in ("mcp__playwright__browser_resize", "mcp__chrome-devtools__resize_page"):
    if not re.search(rf"^  - {re.escape(resize_tool)}$", tester_frontmatter, re.M):
        errors.append(f"ui-tester: tool budget must list {resize_tool}")

# The browser-driver seam: a pass whose entry declares `driver` gets the driver
# block in place of the MCP recipe. The tester must keep its branch for that
# block, the pre-flight must keep its §5 hand-off line to driver-pass.md, and
# driver-pass.md's driver block must carry the driver equivalents of the
# required UI checks. ui-checks.md is injected verbatim into every ui-tester
# prompt, so it stays free of driver text — the equivalents live in the driver
# block instead.
tester_text = tester.read_text(encoding="utf-8") if tester.is_file() else ""
if "1.5. Driver session" not in tester_text or "never run `launch`, `cleanup` or `install`" not in tester_text:
    errors.append("ui-tester.md: missing the browser-driver branch")
preflight_path = plugin / "skills/close-stage/references/test-preflight.md"
preflight = preflight_path.read_text(encoding="utf-8") if preflight_path.is_file() else ""
if "A driver pass injects the driver block instead of this recipe — [`driver-pass.md`](driver-pass.md#driver-block)" not in preflight:
    errors.append("test-preflight.md §5: missing the driver line pointing at driver-pass.md")
driver_pass_path = plugin / "skills/close-stage/references/driver-pass.md"
driver_pass = driver_pass_path.read_text(encoding="utf-8") if driver_pass_path.is_file() else ""
if ("a resize is a `viewport` step — 1280×800 desktop, 390×844 mobile" not in driver_pass
        or "a capture is a `screenshot` step" not in driver_pass):
    errors.append("driver-pass.md driver block: missing the ui-checks driver equivalents")
if "`viewport` step" in preflight or "never launch, clean up or install" in preflight:
    errors.append("test-preflight.md: carries driver-pass text — it is read by every pass; the driver pass belongs in driver-pass.md")
ui_checks_path = plugin / "skills/build/references/ui-checks.md"
ui_checks = ui_checks_path.read_text(encoding="utf-8") if ui_checks_path.is_file() else ""
driver_markers = ("browser driver", "browser-cli", "cli.mjs", "`viewport` step", "`screenshot` step")
leaked = [marker for marker in driver_markers if marker in ui_checks.lower()]
if leaked:
    errors.append(f"ui-checks.md: carries driver text ({', '.join(leaked)}) — it is injected into every ui-tester prompt; the driver equivalents belong in driver-pass.md's driver block")

# Every acceptance criterion ends with one of three results, and a criterion
# users should see that the pass cannot confirm is a failed criterion — never a
# not-verified line or an observation. The contract lives in ui-checks.md §6;
# the tester points at it, and no tester instruction may invite "not verified".
# Out-of-scope observations and n/a criteria reach the owner as suggestions.
for literal in (
    "## 6. Acceptance-criterion results",
    "`PASS`",
    "`FAIL`",
    "`n/a (no browser surface)`",
    "Such a criterion is never recorded as not-tested, not verified, unit-covered or an observation.",
    "A functional gap — behaviour missing, wrong or not shown — is never an observation",
    "## Out-of-scope observations",
):
    if literal not in ui_checks:
        errors.append(f"ui-checks.md: missing criterion-result contract text {literal!r}")
# The savers' hold lives in ui-report-hold.md, which no tester prompt carries:
# kept out of ui-checks.md, it never reaches the tester's injected block.
report_hold_path = plugin / "skills/build/references/ui-report-hold.md"
report_hold = report_hold_path.read_text(encoding="utf-8") if report_hold_path.is_file() else ""
if "# Holding a tester report" not in report_hold:
    errors.append("ui-report-hold.md: missing the savers' report hold")
if "Holding the report" in ui_checks or "Before the save, hold the report" in ui_checks:
    errors.append("ui-checks.md: carries the savers' report hold — it is injected into every ui-tester prompt; the hold belongs in ui-report-hold.md")
ship_ui_text = ship_ui.read_text(encoding="utf-8") if ship_ui.is_file() else ""
for site, text, citation in (
    ("close-stage/SKILL.md", close, "held per [`ui-report-hold.md`](../build/references/ui-report-hold.md)"),
    ("ship ui-verification.md", ship_ui_text, "held per [`ui-report-hold.md`](../../build/references/ui-report-hold.md)"),
):
    if citation not in text:
        errors.append(f"{site}: must hold the tester report per ui-report-hold.md ({citation!r})")
if "`n/a (no browser surface)`" not in tester_text or "injected block's §6" not in tester_text:
    errors.append("ui-tester.md: must name `n/a (no browser surface)` and point at the injected block's §6")
if "Per-criterion PASS/FAIL" in tester_text:
    errors.append("ui-tester.md: results are the injected block's three, not PASS/FAIL")
for site, text in (("close-stage/SKILL.md", close), ("driver-pass.md", driver_pass), ("ship ui-verification.md", ship_ui_text)):
    if "as not verified" in text:
        errors.append(f"{site}: a tester instruction reports criteria as not verified — an unconfirmable criterion is a failed criterion")
close_auth = re.search(r"^ *> \*\*Auth — the driver session carries it\.\*\*.*$", close, re.M)
if not close_auth or close_auth.group(0).strip() not in ship_ui_text:
    errors.append("ship ui-verification.md: driver Auth paragraph must match close-stage/SKILL.md's verbatim")
owner_questions = (refs / "owner-questions.md").read_text(encoding="utf-8")
if not re.search(r"^- \*\*`origin:`\*\*.*`test-observation`", owner_questions, re.M):
    errors.append("owner-questions.md §1: origin enum must list `test-observation`")
if not re.search(r"^\| .*`05-tests\.md`.* \| suggestion \| `test-observation` \|$", owner_questions, re.M):
    errors.append("owner-questions.md §3: missing the `test-observation` suggestion source")

if errors:
    print("\n".join(f"FAIL: {error}" for error in errors), file=sys.stderr)
    sys.exit(1)
print("OK: 6 runtime consumers, 2 runtime implementations, 4 neutral stage templates, 1 stage chain, 4 read-only reviewer roles, 1 confidence-scale injection site, 1 mutating finalizer role, 2 shared epic sections in the finalizer read set, 2 ui-checks injection sites, 1 browser-driver seam (ui-tester branch, preflight §5 line, driver-pass.md driver-block equivalents), 1 criterion-result contract (3 results in ui-checks.md §6, ui-tester pointer, 3 tester-instruction sites free of \"as not verified\", 1 verbatim ship Auth copy, 1 test-observation origin, 1 report hold in ui-report-hold.md, kept out of ui-checks.md and cited by 2 sites)")
PY
