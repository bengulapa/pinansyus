import { useState } from 'react'
import { db } from '../db/db'
import { saveTag } from '../db/entities'
import type { Refs } from './refs'
import { PlusIcon } from './Icons'

export function TagPicker({ refs, selected, onChange }: { refs: Refs; selected: string[]; onChange: (ids: string[]) => void }) {
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  // A deleted tag stays listed while this transaction has it, so it can still be taken off.
  const deleted = selected.flatMap((id) => {
    const tag = refs.tagById.get(id)
    return tag && !refs.tags.includes(tag) ? [tag] : []
  })
  const tags = [...refs.tags, ...deleted]

  async function add() {
    if (!name.trim()) return setAdding(false)
    const tag = await saveTag(db, { title: name })
    if (!selected.includes(tag.id)) onChange([...selected, tag.id])
    setName('')
    setAdding(false)
  }

  return (
    <>
      <div className="chips" role="group" aria-label="Tags">
        {tags.map((t) => {
          const on = selected.includes(t.id)
          return (
            <button key={t.id} aria-pressed={on} onClick={() => onChange(on ? selected.filter((id) => id !== t.id) : [...selected, t.id])}>
              #{t.title}
            </button>
          )
        })}
        <button aria-expanded={adding} onClick={() => setAdding(!adding)}><PlusIcon size={16} /> Tag</button>
      </div>
      {adding && (
        <div className="tagadd">
          <label>
            New tag
            <input autoFocus value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') void add() }} />
          </label>
          <button onClick={() => void add()}>Add</button>
        </div>
      )}
    </>
  )
}
