import { useState } from 'react'
import { NO_FILTER, UNCATEGORIZED, filterCount, type TxFilter } from '../domain/filter'
import { TransactionType } from '../domain/schema'
import { sortAccounts, type Refs } from './refs'

const TYPES = [
  { value: null, label: 'All' },
  { value: TransactionType.Expense, label: 'Expense' },
  { value: TransactionType.Income, label: 'Income' },
  { value: TransactionType.Transfer, label: 'Transfer' },
]

export function TransactionFilters({ refs, filter, onChange }: { refs: Refs; filter: TxFilter; onChange: (f: TxFilter) => void }) {
  const [open, setOpen] = useState(false)
  const count = filterCount(filter)
  const set = (patch: Partial<TxFilter>) => onChange({ ...filter, ...patch })
  const options = (type: number) =>
    refs.categories
      .filter((c) => c.transaction_type === type)
      .sort((a, b) => a.title.localeCompare(b.title))
      .map((c) => <option key={c.id} value={c.id}>{c.title}</option>)

  return (
    <div className="filters">
      <div className="searchrow">
        <input
          type="search"
          aria-label="Search transactions"
          placeholder="Search notes, categories"
          enterKeyHint="search"
          value={filter.text}
          onChange={(e) => set({ text: e.target.value })}
          onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }}
        />
        <button aria-expanded={open} className={count ? 'on' : ''} onClick={() => setOpen(!open)}>
          Filters{count ? ` (${count})` : ''}
        </button>
      </div>
      {open && (
        <div className="filterpanel">
          <div className="chips" role="group" aria-label="Type">
            {TYPES.map((t) => (
              <button key={t.label} aria-pressed={filter.type === t.value} onClick={() => set({ type: t.value, categoryId: '' })}>
                {t.label}
              </button>
            ))}
          </div>
          <div className="pair">
            <label>
              Account
              <select value={filter.accountId} onChange={(e) => set({ accountId: e.target.value })}>
                <option value="">Any account</option>
                {sortAccounts(refs.accounts).map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}
              </select>
            </label>
            {filter.type !== TransactionType.Transfer && (
              <label>
                Category
                <select value={filter.categoryId} onChange={(e) => set({ categoryId: e.target.value })}>
                  <option value="">Any category</option>
                  <option value={UNCATEGORIZED}>Uncategorized</option>
                  {filter.type === null ? (
                    <>
                      <optgroup label="Expense">{options(TransactionType.Expense)}</optgroup>
                      <optgroup label="Income">{options(TransactionType.Income)}</optgroup>
                    </>
                  ) : options(filter.type)}
                </select>
              </label>
            )}
          </div>
          {refs.tags.length > 0 && (
            <label>
              Tag
              <select value={filter.tagId} onChange={(e) => set({ tagId: e.target.value })}>
                <option value="">Any tag</option>
                {refs.tags.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
              </select>
            </label>
          )}
          <div className="pair">
            <label>
              Minimum amount
              <input inputMode="decimal" value={filter.min} onChange={(e) => set({ min: e.target.value })} />
            </label>
            <label>
              Maximum amount
              <input inputMode="decimal" value={filter.max} onChange={(e) => set({ max: e.target.value })} />
            </label>
          </div>
          <button disabled={!count} onClick={() => onChange({ ...NO_FILTER, text: filter.text })}>Reset filters</button>
        </div>
      )}
    </div>
  )
}
