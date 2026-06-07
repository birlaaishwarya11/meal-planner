# 0000. Record architecture decisions

- Status: Accepted
- Date: 2026-06-07
- Deciders: Project owner

## Context

We need a lightweight, durable record of the significant technical decisions made
while building this meal planner, so future contributors understand the *why*,
not just the *what*.

## Decision

We will use Architecture Decision Records (ADRs), one Markdown file per decision,
in `docs/adr/`, using the MADR-flavored `template.md`. ADRs are committed to the
repository (unlike `CLAUDE.md`/`.claude/`, which are local-only working notes).

## Consequences

- Positive: decisions and their reasoning are versioned alongside the code.
- Negative: small ongoing discipline cost to write them.

## References

- https://adr.github.io/
