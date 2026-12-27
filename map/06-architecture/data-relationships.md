---
status: in-progress
guidance: 1
---

## Decision

Tenancy is enforced by composite foreign keys (`brand_id` + `workspace_id`, ADR-005 denormalised workspace id) and deleting a folder never deletes its contents (composite `ON DELETE SET NULL (folder_id)`, migrations 017/032). Deleting a brand is a hard delete (ADR-006). Account deletion is a 7-day grace request (`account_deletion_requests`) then a daily purge (`purge-deleted-accounts`) that erases the user, removes their storage blobs, archives invoices to `billing_archive`, and hands workspaces to a successor or soft-deletes them (A36/A37).

## Tasks

- [ ] List the references that have no FK by design and say what happens on delete: asset ids inside JSONB (`brands.identity` logo refs, `brands.workspace_card.coverAssetId`, `brand_kit_state` item `folderId`) — they resolve at read time; a deleted asset leaves a dangling id.
- [ ] Run the purge for a test user outside production and confirm it removes exactly what 029 says, storage included (029_account_deletion.test.sql runs on SQL only; the blob removal is in the Edge Function).

## Evidence

- supabase/migrations/20260819000000_029_account_deletion.sql (header lists every FK and what deleting the user does)
- supabase/functions/purge-deleted-accounts/index.ts (storage `remove()` per bucket)
- supabase/tests/029_account_deletion.test.sql, supabase/tests/045_versioning.test.sql (succession)
- docs/access-architecture/adr/ADR-005-denormalised-workspace-id.md, ADR-006-brand-delete-is-hard.md
