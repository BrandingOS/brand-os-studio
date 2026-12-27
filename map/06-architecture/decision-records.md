---
status: in-progress
guidance: 1
---

## Decision

Decision records exist for the access architecture (`docs/access-architecture/adr/ADR-001…008`: workspace is the tenant, roles, capabilities with overrides, brand workspace not null, denormalised workspace id, hard brand delete, no CRDT, local-only resources) and for the target architecture (`docs/target-architecture/05-OWNER-DECISIONS.md`, owner answers 2026-08-09 + challenges C1–C4). Day-to-day rules and rejected approaches live in CLAUDE.md. The map's Decisions can serve as records from here on.

## Tasks

- [ ] Record the hard-to-change decisions that have no record naming rejected options: technology-selection (Lovable-era stack kept), architecture-pattern (BaaS + direct PostgREST instead of an API server), authentication (Supabase Auth, e-mailed code over link), personal-data / regulations (not yet decided), information-architecture (Studio vs Classic dual namespace).

## Evidence

- docs/access-architecture/adr/ (8 ADRs), docs/target-architecture/05-OWNER-DECISIONS.md
- CLAUDE.md (e.g. "dependency-cruiser was evaluated and not adopted" → docs/dev-architecture/README.md)
