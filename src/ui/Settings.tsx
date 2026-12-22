import { db } from '../db/db'
import type { Refs } from './refs'
import { Backup } from './Backup'
import { Categories } from './EntityForms'
import type { Category } from '../domain/schema'
import { CheckIcon, ChevronIcon, PlusIcon } from './Icons'

export type SettingsPage = 'menu' | 'categories' | 'backup' | 'currency'

const TITLES: Record<SettingsPage, string> = {
  menu: 'Settings',
  categories: 'Categories',
  backup: 'Backup and restore',
  currency: 'Default currency',
}

export function Settings({
  refs, page, onPage, onClose, onEditCategory,
}: {
  refs: Refs
  page: SettingsPage
  onPage: (p: SettingsPage) => void
  onClose: () => void
  onEditCategory: (c: Category | null) => void
}) {
  const codes = [...refs.currencyByCode.keys()].sort()
  return (
    <>
      <div className="settingshead">
        <button className="back" onClick={() => (page === 'menu' ? onClose() : onPage('menu'))}><ChevronIcon direction="left" size={18} /> {page === 'menu' ? 'Back' : 'Settings'}</button>
        <h2>{TITLES[page]}</h2>
      </div>
      {page === 'menu' && (
        <ul className="list">
          <li><button className="rowbtn" onClick={() => onPage('currency')}><span>Default currency</span><span className="muted">{refs.defaultCurrency ?? 'Not set'}</span></button></li>
          <li><button className="rowbtn" onClick={() => onPage('categories')}><span>Categories</span><span className="muted">{refs.categories.length}</span></button></li>
          <li><button className="rowbtn" onClick={() => onPage('backup')}><span>Backup and restore</span><span className="muted"><ChevronIcon direction="right" size={18} /></span></button></li>
        </ul>
      )}
      {page === 'currency' && (
        <>
          <p className="muted">Used for new accounts and as the first currency shown on Overview.</p>
          <ul className="list">
            {codes.map((code) => (
              <li key={code}>
                <button className="rowbtn" aria-pressed={refs.defaultCurrency === code} onClick={() => void db.meta.put({ key: 'defaultCurrency', value: code }).then(() => onPage('menu'))}>
                  <span>{code} <span className="muted">{refs.currencyByCode.get(code)?.symbol}</span></span>
                  <span>{refs.defaultCurrency === code && <CheckIcon />}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      {page === 'categories' && (
        <>
          <Categories refs={refs} onEdit={onEditCategory} />
          <button className="fab" aria-label="Add category" onClick={() => onEditCategory(null)}><PlusIcon /></button>
        </>
      )}
      {page === 'backup' && <Backup />}
    </>
  )
}
