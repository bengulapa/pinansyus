import Dexie, { type EntityTable } from 'dexie'
import type { Account, Category, Currency, Tag, Transaction } from '../domain/schema'

export interface Meta {
  key: string
  value: unknown
}

export class PinansyusDB extends Dexie {
  currencies!: EntityTable<Currency, 'id'>
  categories!: EntityTable<Category, 'id'>
  tags!: EntityTable<Tag, 'id'>
  accounts!: EntityTable<Account, 'id'>
  transactions!: EntityTable<Transaction, 'id'>
  meta!: EntityTable<Meta, 'key'>

  constructor(name = 'pinansyus') {
    super(name)
    this.version(1).stores({
      currencies: 'id, code',
      categories: 'id, transaction_type',
      tags: 'id',
      accounts: 'id, currency_code',
      transactions: 'id, date, account_from_id, account_to_id, category_id, note',
      meta: 'key',
    })
  }
}

export const db = new PinansyusDB()
