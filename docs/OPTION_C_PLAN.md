# Option C: encrypted cloud sync

Future work; not implemented. Options A (merge backup files) and B (direct
phone-to-phone sync) remain available independently.

## Goal

Keep a person's devices in sync without requiring them to be online together.
Support multiple independent users with isolated vaults. Sharing one vault
between people, roles and invitations are separate future features.

Sync is opt-in and off by default. Local records remain usable offline.

## Cloudflare configuration

- A private R2 Standard bucket, for example `pinansyus-sync`, with public access
  disabled.
- A Worker binding named `SYNC_BUCKET` granting access to that bucket. Storage
  credentials must never be shipped in the frontend.
- An authenticated sync API, preferably on the app's origin at `/api/sync`.
  A separate origin requires CORS restricted to the app's exact origin.
- Separate vault credentials for each user; no global shared password.
- Upload-size limits, request rate limits and bounded storage retention.
- Conditional uploads to reject writes based on stale revisions.

KV, a paid Workers plan and a custom domain are not required for the initial
design. R2 billing activation may require payment details. Free allowances are
not a hard spending cap; verify pricing and configure usage monitoring before
deployment.

## Encryption and access

Encrypt and decrypt on the device using authenticated encryption. Generate the
encryption key on the device and never send it to the Worker. Authentication
credentials must be separate from the encryption key.

Pairing transfers the vault access credentials and encryption key securely to
another device. Design secure provisioning, credential storage, revocation and
recovery before implementation. Do not log credentials, keys, pairing codes or
backup contents.

Cloudflare can observe request metadata and encrypted object sizes, but should
not receive plaintext financial records. Losing all copies of the encryption key
makes the stored ciphertext unrecoverable. A device retaining local records can
create a new vault and upload them again.

## Sync cycle

1. Download the encrypted snapshot and its revision.
2. Decrypt and validate it locally.
3. Merge it with local records using the shared merge functionality.
4. Encrypt the combined snapshot and upload conditionally against the revision.
5. If another device uploaded first, download again and retry with a bounded
   retry policy; surface unresolved errors.

Handle simultaneous creation of an empty vault atomically as well as updates.
Never unconditionally overwrite the remote snapshot.

Run sync when the app opens, returns to the foreground and after edits, with
debouncing and a manual retry action. Do not promise background sync while an
iPhone PWA is closed. Show pending, syncing, last successful sync and error
states; local edits must remain available during network failures.

## Decisions required before implementation

- Define conflict behavior for concurrent edits, equal timestamps and inaccurate
  device clocks. The current merge chooses the later timestamp for a whole
  record and keeps local data on ties; ties can leave devices divergent.
- Define how legacy records without edit timestamps enter a vault.
- Define replace-all import behavior while sync is enabled so replaced records
  are not unexpectedly restored on the next sync.
- Preserve soft-deleted records across sync; determine safe tombstone retention.
- Decide whether unknown top-level backup fields participate in sync.
- Keep theme and default currency per device unless deliberately changing that
  behavior.
- Design isolated vault provisioning and authorization for unrelated users,
  including protection against unauthorized creation and storage abuse.
- Define backup/export, disconnect, revoke-device and delete-vault behavior.

## Verification and documentation

Test isolated vault access, wrong keys, tampered ciphertext, offline edits,
simultaneous uploads, initial-vault races, deletes, retry exhaustion and restore
behavior. Verify Android and iPhone foreground sync using separate devices.

Update PRODUCT.md, README.md, AGENTS.md, DESIGN.md, ARCHITECTURE.md,
BACKUP_FORMAT.md and USER_GUIDE.md as applicable. Replace the existing
no-network-data claim with a precise explanation of optional encrypted sync.

## Pricing references

Checked on 2026-12-27; recheck before deployment:

- [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/):
  Free plan includes 100,000 requests per day.
- [R2 pricing](https://developers.cloudflare.com/r2/pricing/):
  Standard free allowance includes 10 GB-month of storage, 1 million Class A
  operations and 10 million Class B operations per month; egress is free.

Personal usage should fit these allowances, but total account usage, abuse and
retention growth can change the cost.
