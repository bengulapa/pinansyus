# User guide

Pinansyus keeps your expenses on your own device. There is no sign-up and no automatic sync (you can merge backups between devices), so **your backup file is the only copy outside the device**.

## Install

Open the app's URL in Safari (iPhone) or Chrome (Android), then use **Add to Home Screen** or **Install app**. Install first, then import or enter data in the installed app. It works offline.

When **A new version is ready** appears, tap **Update**. Nothing changes until you do.

## First run

A new install starts with four accounts (Cash, Savings, Payroll and Credit Card) in USD, plus default categories and currencies. If you already have a Financius backup, import it from **Settings → Backup and restore**; it replaces the starter data.

Each account has one currency, chosen when you add it and fixed afterwards. **Settings → Default currency** sets which one is preselected.

## Add a transaction

Tap **+** on Overview or Transactions.

1. Choose **Expense**, **Income** or **Transfer**.
2. Type the amount. The keypad also calculates, for example `120+45×2`. Tap **Done**.
3. Check the account. The last one you used is already selected.
4. Optionally pick a category, add a note and add tags. Recent categories and notes are suggested.
5. Tap **Save**.

**More options** holds the date and time, **Pending** and **Include in reports**.

- **Pending** transactions don't change balances or reports until you untick it.
- Turning off **Include in reports** still changes the balance but leaves it out of spending totals.
- A **transfer** between currencies asks for an exchange rate. The last rate used for that pair is filled in as a suggestion.

To edit, tap a transaction. **Delete transaction** shows an **Undo** button for a few seconds. After that there is no screen to restore it.

## Overview

Shows one month at a time: what you spent and earned, account balances with a total per currency, a spending trend and the last six months. Tap a month in the list to open it.

Tap the spending ring to see spending by category, the top notes in each, and the change from the previous month. For the current month, the comparison covers the same days of the previous month.

If you used several currencies, switch between them with the chips under the total. Amounts in different currencies are never added together.

## Transactions

Browse by **Week** (starting Monday), **Month**, **Year** or **All**. Tap the period name to jump back to the current one.

Search matches notes, categories, tags and account names; every word must match. **Filters** narrows by type, account, category, tag and amount. If nothing matches, **Search all time** widens the search.

## Accounts

Lists balances and a total per currency, largest number first (without converting between currencies). Tap a total to open **Net worth**, which shows assets, debts and the difference for each currency, with accounts listed under **Assets** and **Debts**.

An account counts as a debt when its balance is negative, or when it is marked **Debt account** in its settings. New and imported accounts with "Credit" or "CC" in the name are marked automatically until you change the box. Record what you owe as a negative balance: an expense on a credit card does this for you.

Turn off **Include in totals** to keep an account out of net worth and totals. Deleting an account keeps its transactions, which still show its name.

## Categories

**Settings → Categories** adds, renames, recolors and deletes expense and income categories. Deleted categories can no longer be picked. Past transactions that used one still show its name.

## Tags

A transaction has one category but can have several tags, so tags suit things that cut across categories, such as a trip or a reimbursable expense. Add one from the transaction form with **+ Tag**. **Settings → Tags** adds, renames and deletes them. Past transactions that used a deleted tag still show it.

## Back up and restore

**Settings → Backup and restore**

- **Share backup** (phones) sends a `.txt` file to apps such as Drive or Files. It contains JSON and can be imported as it is.
- **Export backup** or **Save to Downloads** saves a `.json` file.
- **Import backup** replaces **all** current data. You're asked to confirm, and a snapshot of the old data is downloaded.
- **Merge backup from another device** combines a backup with this device's data instead of replacing it. Records are matched by id and the most recently edited copy wins; deletes carry across. Nothing is removed.

### Using two phones

Export on one phone, share the file to the other (AirDrop, Nearby Share, Drive, messaging) and choose **Merge backup**. Do the same in the other direction to finish. Merging is safe to repeat. If both phones edited the same record, the later edit wins, so merge often. Records edited before this feature existed have no edit time and lose to any newer edit.

**Sync with another phone** (below the backup buttons) does both directions at once, directly between the phones with no server:

1. Put both phones on the same Wi-Fi and open **Settings → Backup and restore** on each.
2. Phone 1: **Start on this phone**, then copy or share the code to phone 2 (any chat app works).
3. Phone 2: **I have a code from the other phone**, paste it, **Continue**, then send the reply code back to phone 1.
4. Phone 1: paste the reply code and tap **Connect and sync**. Keep both screens open until both say **Synced.**

Codes are single-use and only work while phone 1 stays on its screen. It needs the phones to reach each other on the local network, so guest Wi-Fi or "client isolation" routers can block it; use merge-by-file then.

A reminder appears when you have never exported or the last export is 7 or more days old. Uninstalling the app or clearing browser data deletes your records, so export regularly.

## Theme

**Settings → Theme** chooses Ube or Green, and light, dark or the phone's setting. It applies to this device only and isn't part of a backup.
