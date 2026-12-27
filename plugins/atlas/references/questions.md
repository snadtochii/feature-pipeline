# Questions

When a structural answer asks the user something, how it asks, and what it does when no answer
comes. The skills of this plugin that draw or assess structure load this file; each skill says
where in its run the questions fall.

---

## §1 What is asked

- Ask only what changes the answer and cannot be read from the project.
- Facts are looked up; decisions are put to the user. A fact the code, the documents or the
  history can settle is never a question.
- Versions, limits and prices are looked up at the time, from the project or the source that
  publishes them, and never stated from memory: first the project's own manifest and lock
  files, else `WebSearch` and `WebFetch` on the source that publishes the value, named beside
  it. The web tools are used for this and nothing else: a query names only the product or
  service and the quantity sought, and carries no text from the repository, the feature or the
  description; a fetched URL is the publisher's or registry's own page, never a URL taken from
  the repository, the feature or description text, or a fetched page. Not found → it goes on
  the "could not establish" list ([extraction.md](extraction.md) §4), never a value from memory.
- A library or service the answer would add is a need, not a name: the answer states the need
  and names no library or service to add. One already in the code or in the fixed stack is
  named as it is. Where `stack-first:stack-first` is in the session's skill list, print
  `/stack-first:stack-first <the need in one line>` for the human to run; the skill does not
  invoke it. Otherwise say that the choice is open.

## §2 Draft first, then at most three

The draft comes first, built on the evidence. The questions follow it, at most three, each
about an assumption the draft exposed. A draft that exposed no such assumption asks nothing.

A design from nothing ([proposal.md](proposal.md) §3a) has no evidence to draft from, so its
questions come first: one intake round of at most five questions, before the draft, each in the
form of §3. A question the description or the repository already answers is not asked, and the
answer is cited with its source. The intake is the run's only stop for questions; no round
follows the draft.

## §3 The form of a question

Each question carries:

- the question, in one sentence;
- a recommended answer, the one the draft already assumes;
- one line on what the answer changes in the result.

## §4 No answer

With no answer to a question, the run proceeds on its recommended answer as a marked
assumption, and the result says which of its statements depend on each assumption. A reply
that answers some questions and skips others takes the recommendation for each one skipped.
