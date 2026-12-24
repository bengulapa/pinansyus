# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
A single person (the owner) tracking personal money. Primary device is a Redmi Note 13, used one-handed. Two situations: quick add right after paying, and a weekly review and cleanup of past transactions.

## Product Purpose
View, add to and update the owner's Financius v9 backup data in a modern, phone-first app. Success means every existing record can be browsed and corrected, new ones are quick to enter, and export returns the data losslessly. Transactions can be searched and filtered, and months compared.

## Positioning
Local-first and private: all data lives in the browser's IndexedDB, with no accounts, no automatic sync, no analytics and no network calls. The repository is public, but real data is never committed.

## Operating Context
Import and export of Financius v9 JSON backups is the data lifecycle; the device is the single source of truth and the owner exports manually and can merge a backup from a second device, by file or by direct phone-to-phone sync over the local network (no server). Installed as a PWA from Cloudflare. Currencies in use include PHP and JPY.

## Capabilities and Constraints
- Amounts are integers scaled by 100 for every currency; `decimal_count` affects display only.
- Balances are the sum of active, confirmed transactions; transfers can convert with an exchange rate.
- Deletes are soft (`model_state` 2) with undo.
- Unknown fields in imported data must survive export.
- Budgets are deferred.

## Brand Commitments
Name: Pinansyus. The icon is a white ₱ in a mango, pink and turquoise ring on violet, and the default color theme (Ube) matches it; Green is an alternative. No voice commitments.

## Evidence on Hand
No user testimonials or analytics. Only a synthetic fixture (`fixtures/synthetic-v9.json`) lives in the repo; the real export is private.

## Product Principles
1. Entering a transaction must take seconds, with recent accounts, categories and notes offered first.
2. The owner's data is never lost, leaked or silently changed.
3. Optimise for one-handed phone use before desktop.
4. Be honest about state: pending, hidden-from-reports and deleted items are visibly marked.

## Accessibility & Inclusion
One-handed phone use: primary actions within thumb reach, large touch targets.
