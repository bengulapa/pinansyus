import { useState } from 'react'
import { db } from '../db/db'
import type { Refs } from './refs'
import { Backup } from './Backup'
import { SyncDevices } from './SyncDevices'
import { Categories, Tags } from './EntityForms'
import type { Category, Tag } from '../domain/schema'
import { CheckIcon, ChevronIcon, PlusIcon } from './Icons'
import { COLORS, getColor, getMode, MODES, setColor, setMode, type ColorId, type ModeId } from './theme'

export type SettingsPage = 'menu' | 'categories' | 'tags' | 'backup' | 'currency' | 'theme'

const TITLES: Record<SettingsPage, string> = {
  menu: 'Settings',
  categories: 'Categories',
  tags: 'Tags',
  backup: 'Backup and restore',
  currency: 'Default currency',
  theme: 'Theme',
}

export function Settings({
  refs, page, onPage, onClose, onEditCategory, onEditTag,
}: {
  refs: Refs
  page: SettingsPage
  onPage: (p: SettingsPage) => void
  onClose: () => void
  onEditCategory: (c: Category | null) => void
  onEditTag: (t: Tag | null) => void
}) {
  const codes = [...refs.currencyByCode.keys()].sort()
  const [mode, setChosenMode] = useState(getMode)
  const [color, setChosenColor] = useState(getColor)
  const chooseMode = (id: ModeId) => {
    setMode(id)
    setChosenMode(id)
  }
  const chooseColor = (id: ColorId) => {
    setColor(id)
    setChosenColor(id)
  }
  const themeOption = (name: string, chosen: boolean, choose: () => void, previews: { mode: string; color: ColorId }[]) => (
    <li key={name}>
      <button className="rowbtn" aria-pressed={chosen} onClick={choose}>
        <span className="themename">
          <span className="themeswatch" aria-hidden="true">
            {previews.map((p) => <span key={p.mode} data-theme={p.mode} data-color={p.color} />)}
          </span>
          {name}
        </span>
        <span>{chosen && <CheckIcon />}</span>
      </button>
    </li>
  )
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
          <li><button className="rowbtn" onClick={() => onPage('tags')}><span>Tags</span><span className="muted">{refs.tags.length}</span></button></li>
          <li><button className="rowbtn" onClick={() => onPage('theme')}><span>Theme</span><span className="muted">{COLORS.find((c) => c.id === color)?.name}, {MODES.find((m) => m.id === mode)?.name.toLowerCase()}</span></button></li>
          <li><button className="rowbtn" onClick={() => onPage('backup')}><span>Backup and restore</span><span className="muted"><ChevronIcon direction="right" size={18} /></span></button></li>
        </ul>
      )}
      {page === 'theme' && (
        <>
          <h3 className="themegroup">Color</h3>
          <ul className="list">
            {COLORS.map((c) => themeOption(c.name, color === c.id, () => chooseColor(c.id), [{ mode: 'light', color: c.id }, { mode: 'dark', color: c.id }]))}
          </ul>
          <h3 className="themegroup">Appearance</h3>
          <ul className="list">
            {MODES.map((m) => themeOption(m.name, mode === m.id, () => chooseMode(m.id), (m.id === 'system' ? ['light', 'dark'] : [m.id]).map((id) => ({ mode: id, color }))))}
          </ul>
        </>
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
      {page === 'tags' && (
        <>
          <Tags refs={refs} onEdit={onEditTag} />
          <button className="fab" aria-label="Add tag" onClick={() => onEditTag(null)}><PlusIcon /></button>
        </>
      )}
      {page === 'backup' && (
        <>
          <Backup />
          <SyncDevices />
        </>
      )}
    </>
  )
}
