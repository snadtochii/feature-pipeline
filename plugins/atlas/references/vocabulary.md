# Vocabulary

The words a structural answer uses for modules and what they hide. They are the deep-module
terms the `deepen` plugin uses, restated here so that a finding from this plugin and a
`deepen` candidate describe the same thing in the same words, and so that this plugin needs
no other plugin installed. The skills of this plugin that draw or assess structure load this
file.

---

## §1 Terms

- **Module** — anything with an interface and an implementation: a function, a class, a file,
  a folder, a package.
- **Interface** — everything a caller must know to use the module correctly: signatures,
  invariants, ordering, error modes, configuration.
- **Implementation** — what the module hides behind its interface.
- **Depth** — how much behavior sits behind how small an interface. A deep module hides a lot
  behind a little; a shallow one's interface is nearly as complex as its implementation.
- **Seam** — the place where a module's behavior can be substituted without editing it; the
  interface is the seam.
- **Adapter** — one concrete implementation behind a seam. One adapter is a hypothetical seam;
  two make it real.
- **Leverage** — what callers gain from depth: more capability per unit of interface learned.
- **Locality** — what maintainers gain from depth: change, bugs and knowledge concentrated in
  one place.
- **Deletion test** — delete the module in thought: complexity that vanishes marks a
  pass-through; complexity that reappears across callers marks a module earning its keep.

## §2 Using them

- Say what a module hides in these terms: the knowledge, the decision or the mechanism a
  caller does not have to know about. A module whose interface hides nothing is shallow, and
  that is a finding, not a description.
- Use the words exactly, and the project's own domain terms from its glossary where it has
  one. "Component" and "API" are not substitutes for module and interface.
- A seam is named only where substitution happens or is planned; a single adapter behind an
  interface is reported as a hypothetical seam.
