# Sizing the answer

How large a structural answer is allowed to be, decided before it is produced. The skills of
this plugin that draw or assess structure load this file; each skill says which questions it
answers.

---

## §1 Rungs

A question about a change is sized by what the change touches:

| Rung | What the change touches | What the answer is |
|---|---|---|
| 0 | An existing pattern, in one module. | A few lines in the terminal: it fits, and there is no structural decision to make. No document and no diagram. |
| 1 | An interface, or two or three modules. | A short note: the edit sites, the change at each, and the reason. |
| 2 | A new module, a changed dependency rule, or a design from nothing. | A design document of one to three pages, with views. |

## §2 Starting low

- Start at the lowest rung the evidence allows. Step up only on a reason found in the code or
  the question, and name that reason in the answer.
- "It fits as it is" is an ordinary answer, not a failure to find something.

## §3 Small codebases get small answers

A description of the current structure, with no change asked about, is sized by the code it
describes: the view budget of [views.md](views.md) §1 is a ceiling, and the write-up is as
short as its facts allow. A single-folder command-line tool gets a few boxes and a page, not
the full set of sections filled with little.
