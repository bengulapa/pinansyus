# Backup format

Pinansyus reads and writes Financius version 9 JSON backups. The source of truth is the Zod schema in [`src/domain/schema.ts`](../src/domain/schema.ts). A fake example file is in [`fixtures/synthetic-v9.json`](../fixtures/synthetic-v9.json).

## Top level

| Key | Type | Notes |
|---|---|---|
| `version` | number | Must be `9`; other versions are rejected. |
| `timestamp` | number, optional | Epoch milliseconds, set on every export. |
| `currencies` | array | Required. |
| `categories` | array | Required. |
| `tags` | array | Optional on import, defaults to empty. |
| `accounts` | array | Required. |
| `transactions` | array | Required. |

## Records

Every record has `id` (string) and `model_state` (1 active, 2 deleted), and may have `sync_state` (number).

| Record | Fields |
|---|---|
| Currency | `code`, `symbol`, `symbol_position`, `decimal_separator`, `group_separator`, `decimal_count` |
| Account | `currency_code`, `title`, `note?`, `balance`, `include_in_totals`, `is_debt` (optional) |
| Category | `title`, `color`, `transaction_type`, `sort_order` |
| Tag | `title` |
| Transaction | `account_from_id?`, `account_to_id?`, `category_id?`, `tag_ids`, `date`, `amount`, `exchange_rate`, `note?`, `transaction_state`, `transaction_type`, `include_in_reports` |

`?` marks fields that may be missing or `null`. `tag_ids` defaults to empty.

`is_debt` is added by Pinansyus, not Financius. It is written only after the debt box is changed on an account; without it, the app guesses from the name.

## Values

| Field | Meaning |
|---|---|
| `transaction_type` | 1 expense, 2 income, 3 transfer |
| `transaction_state` | 1 confirmed, 2 pending |
| `amount` | Integer, scaled by 100 for **every** currency, including JPY |
| `decimal_count` | Display precision only |
| `symbol_position` | 0 before, 1 before with a space, 2 after, 3 after with a space |
| `exchange_rate` | Transfers: destination amount = `amount × exchange_rate` |
| `date` | Epoch milliseconds |
| `color` | Android ARGB integer |
| `balance` | Kept as is; the app computes balances from transactions instead |

An expense uses `account_from_id`, income uses `account_to_id`, and a transfer uses both.

## Import

1. The whole file is validated first. An invalid file changes nothing.
2. Currencies with the same `code` are merged into one (for JPY, the one with the `¥` symbol is kept).
3. All existing data is replaced in one database transaction.
4. The default currency is set to the one used by the most transactions.
5. Stock currencies and categories that are missing are added.

## Merge

Settings has a non-destructive merge for keeping two devices in step. It validates the file like an import, then for each table:

- a record whose `id` is not on this device is added,
- a record present on both is replaced only if the file's `updated_at` is greater (missing counts as 0; ties keep the local one),
- a currency whose `code` already exists under another `id` is skipped.

Nothing is removed, since deletes travel as soft-deleted records. Edits in the app set `updated_at` (epoch ms) on every record they touch. It is an unknown field to Financius and survives there.

## Round-trip guarantees

Records are preserved, including soft-deleted rows and fields the app doesn't know about inside a record. An exported file can still differ from the imported one:

- duplicate currencies are merged,
- missing stock currencies and categories are added,
- missing `tags` and `tag_ids` are written as empty arrays,
- `timestamp`, record order and formatting can change.

Unknown top-level keys are kept from the last imported file and written back on export.

Edits made in the app set `sync_state` to 1 on accounts, categories and tags, and keep other unknown fields.

## Files

Exports are named `Pinansyus <UTC date-time>.json`. Shared backups use a `.txt` extension with the same contents, because browsers can't share `.json` files. Backup files hold real financial data: never commit one to this repository.
