import { describe, expect, it } from 'vitest'
import { NO_FILTER, UNCATEGORIZED, matcher, type TxFilter } from './filter'
import { TransactionType, type Transaction } from './schema'

const tx = (id: string, over: Partial<Transaction>) =>
  ({ id, note: '', amount: 10000, transaction_type: TransactionType.Expense, account_from_id: 'cash', account_to_id: null, category_id: 'food', ...over }) as Transaction

const rows = [
  tx('lunch', { note: 'Lunch with Ana', amount: 25000 }),
  tx('loose', { category_id: null, amount: 5000, tag_ids: ['trip'] }),
  tx('move', { transaction_type: TransactionType.Transfer, account_to_id: 'bank', category_id: null, amount: 100000 }),
]

const titles = {
  category: (id: string) => ({ food: 'Groceries' })[id],
  account: (id: string) => ({ cash: 'Cash', bank: 'BPI' })[id],
  tag: (id: string) => ({ trip: 'Japan' })[id],
}

const ids = (over: Partial<TxFilter>) => rows.filter(matcher({ ...NO_FILTER, ...over }, titles)).map((t) => t.id)

describe('transaction filter', () => {
  it('matches every word against note, category and account names, ignoring case', () => {
    expect(ids({ text: 'ana LUNCH' })).toEqual(['lunch'])
    expect(ids({ text: 'grocer' })).toEqual(['lunch'])
    expect(ids({ text: 'bpi' })).toEqual(['move'])
    expect(ids({ text: 'ana bpi' })).toEqual([])
  })

  it('filters by tag and searches tag names', () => {
    expect(ids({ tagId: 'trip' })).toEqual(['loose'])
    expect(ids({ text: 'japan' })).toEqual(['loose'])
  })

  it('matches either side of a transfer and leaves transfers out of uncategorized', () => {
    expect(ids({ accountId: 'bank' })).toEqual(['move'])
    expect(ids({ categoryId: UNCATEGORIZED })).toEqual(['loose'])
  })

  it('composes type with an inclusive amount range and ignores unreadable bounds', () => {
    expect(ids({ type: TransactionType.Expense, min: '50', max: '250' })).toEqual(['lunch', 'loose'])
    expect(ids({ min: '1,000' })).toEqual(['move'])
    expect(ids({ min: '.', max: 'abc' })).toEqual(['lunch', 'loose', 'move'])
  })
})
