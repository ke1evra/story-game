'use client'

import { useCallback, useEffect, useState, type CSSProperties } from 'react'

import { payloadRead } from '@/lib/editorClient'
import { editorPayloadJson } from '@/lib/editorPayload'

type Doc = { id: string; [k: string]: unknown }

type Props = {
  open: boolean
  onClose: () => void
  writable: boolean
  storyId: string | null
  onChanged: () => void
}

export function LogicModal({ open, onClose, writable, storyId, onChanged }: Props) {
  const [err, setErr] = useState<string | null>(null)

  const [flags, setFlags] = useState<Doc[]>([])
  const [skills, setSkills] = useState<Doc[]>([])
  const [groups, setGroups] = useState<Doc[]>([])
  const [effects, setEffects] = useState<Doc[]>([])
  const [conditions, setConditions] = useState<Doc[]>([])
  const [condGroupFilter, setCondGroupFilter] = useState('')

  const reloadAll = useCallback(async () => {
    if (!storyId) {
      setFlags([])
      setSkills([])
      setGroups([])
      setEffects([])
      setConditions([])
      return
    }
    const q = encodeURIComponent(storyId)
    const [f, sk, g, e] = await Promise.all([
      payloadRead(`flag-definitions?limit=200&where[story][equals]=${q}`),
      payloadRead(`skill-definitions?limit=200&where[story][equals]=${q}`),
      payloadRead(`condition-groups?limit=200&where[story][equals]=${q}`),
      payloadRead(`effects?limit=200&where[story][equals]=${q}`),
    ])
    if (f.ok) setFlags(((await f.json()) as { docs: Doc[] }).docs)
    if (sk.ok) setSkills(((await sk.json()) as { docs: Doc[] }).docs)
    if (g.ok) setGroups(((await g.json()) as { docs: Doc[] }).docs)
    if (e.ok) setEffects(((await e.json()) as { docs: Doc[] }).docs)
  }, [storyId])

  const reloadConditions = useCallback(async () => {
    if (!condGroupFilter) {
      setConditions([])
      return
    }
    const r = await payloadRead(
      `conditions?limit=200&where[group][equals]=${encodeURIComponent(condGroupFilter)}`,
    )
    if (r.ok) setConditions(((await r.json()) as { docs: Doc[] }).docs)
  }, [condGroupFilter])

  useEffect(() => {
    if (!open) return
    void reloadAll()
  }, [open, reloadAll])

  useEffect(() => {
    if (!open) return
    void reloadConditions()
  }, [open, reloadConditions])

  if (!open) return null

  return (
    <div style={overlay} role="dialog" aria-modal>
      <div style={{ ...card, maxWidth: 640 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <h2 style={{ margin: 0, fontSize: 18 }}>Логика истории</h2>
          <button type="button" onClick={onClose}>
            Закрыть
          </button>
        </div>
        {!storyId ? (
          <p style={{ color: '#b45309' }}>Выберите историю в фильтре.</p>
        ) : (
          <>
            {err ? <p style={{ color: '#c00', fontSize: 13 }}>{err}</p> : null}
            <FlagSection
              storyId={storyId}
              docs={flags}
              writable={writable}
              setErr={setErr}
              reload={() => void reloadAll()}
              onChanged={onChanged}
            />
            <SkillSection
              storyId={storyId}
              docs={skills}
              writable={writable}
              setErr={setErr}
              reload={() => void reloadAll()}
              onChanged={onChanged}
            />
            <GroupSection
              storyId={storyId}
              docs={groups}
              writable={writable}
              setErr={setErr}
              reload={() => void reloadAll()}
              onChanged={onChanged}
            />
            <EffectSection
              storyId={storyId}
              docs={effects}
              writable={writable}
              flags={flags}
              skills={skills}
              setErr={setErr}
              reload={() => void reloadAll()}
              onChanged={onChanged}
            />
            <section style={{ marginTop: 16 }}>
              <h3 style={{ fontSize: 14 }}>Условия (conditions)</h3>
              <label style={lbl}>
                Группа
                <select
                  style={inp}
                  value={condGroupFilter}
                  onChange={(e) => setCondGroupFilter(e.target.value)}
                >
                  <option value="">—</option>
                  {groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {(g.internalName as string) ?? g.id}
                    </option>
                  ))}
                </select>
              </label>
              {condGroupFilter ? (
                <ConditionSection
                  groupId={condGroupFilter}
                  docs={conditions}
                  writable={writable}
                  flags={flags}
                  skills={skills}
                  setErr={setErr}
                  reload={() => void reloadConditions()}
                  onChanged={onChanged}
                />
              ) : null}
            </section>
          </>
        )}
      </div>
    </div>
  )
}

function FlagSection({
  storyId,
  docs,
  writable,
  setErr,
  reload,
  onChanged,
}: {
  storyId: string
  docs: Doc[]
  writable: boolean
  setErr: (s: string | null) => void
  reload: () => void
  onChanged: () => void
}) {
  const [key, setKey] = useState('')
  const [label, setLabel] = useState('')
  const add = async () => {
    if (!writable || !key.trim() || !label.trim()) return
    setErr(null)
    try {
      await editorPayloadJson('flag-definitions', {
        method: 'POST',
        body: JSON.stringify({ story: storyId, key: key.trim(), label: label.trim(), description: '' }),
      })
      setKey('')
      setLabel('')
      reload()
      onChanged()
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e))
    }
  }
  return (
    <details open style={{ marginTop: 12 }}>
      <summary style={{ fontWeight: 600, cursor: 'pointer' }}>Флаги (flag-definitions)</summary>
      <ul style={{ fontSize: 12 }}>
        {docs.map((d) => (
          <li key={d.id}>
            {(d.key as string) ?? ''} — {d.label as string}
          </li>
        ))}
      </ul>
      <label style={lbl}>
        key
        <input style={inp} value={key} onChange={(e) => setKey(e.target.value)} disabled={!writable} />
      </label>
      <label style={lbl}>
        label
        <input style={inp} value={label} onChange={(e) => setLabel(e.target.value)} disabled={!writable} />
      </label>
      <button type="button" onClick={() => void add()} disabled={!writable}>
        Добавить флаг
      </button>
    </details>
  )
}

function SkillSection({
  storyId,
  docs,
  writable,
  setErr,
  reload,
  onChanged,
}: {
  storyId: string
  docs: Doc[]
  writable: boolean
  setErr: (s: string | null) => void
  reload: () => void
  onChanged: () => void
}) {
  const [key, setKey] = useState('')
  const [label, setLabel] = useState('')
  const add = async () => {
    if (!writable || !key.trim() || !label.trim()) return
    setErr(null)
    try {
      await editorPayloadJson('skill-definitions', {
        method: 'POST',
        body: JSON.stringify({
          story: storyId,
          key: key.trim(),
          label: label.trim(),
          maxLevel: 100,
          description: '',
        }),
      })
      setKey('')
      setLabel('')
      reload()
      onChanged()
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e))
    }
  }
  return (
    <details style={{ marginTop: 12 }}>
      <summary style={{ fontWeight: 600, cursor: 'pointer' }}>Навыки (skill-definitions)</summary>
      <ul style={{ fontSize: 12 }}>
        {docs.map((d) => (
          <li key={d.id}>
            {(d.key as string) ?? ''} — {d.label as string}
          </li>
        ))}
      </ul>
      <label style={lbl}>
        key
        <input style={inp} value={key} onChange={(e) => setKey(e.target.value)} disabled={!writable} />
      </label>
      <label style={lbl}>
        label
        <input style={inp} value={label} onChange={(e) => setLabel(e.target.value)} disabled={!writable} />
      </label>
      <button type="button" onClick={() => void add()} disabled={!writable}>
        Добавить навык
      </button>
    </details>
  )
}

function GroupSection({
  storyId,
  docs,
  writable,
  setErr,
  reload,
  onChanged,
}: {
  storyId: string
  docs: Doc[]
  writable: boolean
  setErr: (s: string | null) => void
  reload: () => void
  onChanged: () => void
}) {
  const [name, setName] = useState('')
  const [mode, setMode] = useState<'all' | 'any'>('all')
  const add = async () => {
    if (!writable || !name.trim()) return
    setErr(null)
    try {
      await editorPayloadJson('condition-groups', {
        method: 'POST',
        body: JSON.stringify({ story: storyId, internalName: name.trim(), mode }),
      })
      setName('')
      reload()
      onChanged()
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e))
    }
  }
  return (
    <details style={{ marginTop: 12 }}>
      <summary style={{ fontWeight: 600, cursor: 'pointer' }}>Группы условий</summary>
      <ul style={{ fontSize: 12 }}>
        {docs.map((d) => (
          <li key={d.id}>
            {(d.internalName as string) ?? ''} ({(d.mode as string) ?? ''})
          </li>
        ))}
      </ul>
      <label style={lbl}>
        internalName
        <input style={inp} value={name} onChange={(e) => setName(e.target.value)} disabled={!writable} />
      </label>
      <label style={lbl}>
        mode
        <select style={inp} value={mode} onChange={(e) => setMode(e.target.value as 'all' | 'any')} disabled={!writable}>
          <option value="all">all (AND)</option>
          <option value="any">any (OR)</option>
        </select>
      </label>
      <button type="button" onClick={() => void add()} disabled={!writable}>
        Добавить группу
      </button>
    </details>
  )
}

function EffectSection({
  storyId,
  docs,
  writable,
  flags,
  skills,
  setErr,
  reload,
  onChanged,
}: {
  storyId: string
  docs: Doc[]
  writable: boolean
  flags: Doc[]
  skills: Doc[]
  setErr: (s: string | null) => void
  reload: () => void
  onChanged: () => void
}) {
  const [internalName, setInternalName] = useState('')
  const [kind, setKind] = useState('set_flag')
  const [flagDef, setFlagDef] = useState('')
  const [flagVal, setFlagVal] = useState(false)
  const [skillDef, setSkillDef] = useState('')
  const [skillDelta, setSkillDelta] = useState('1')
  const [charId, setCharId] = useState('')
  const [relVal, setRelVal] = useState('0')

  const [charList, setCharList] = useState<Doc[]>([])
  useEffect(() => {
    void (async () => {
      const r = await payloadRead(
        `characters?limit=200&where[story][equals]=${encodeURIComponent(storyId)}`,
      )
      if (!r.ok) return
      const list = ((await r.json()) as { docs: Doc[] }).docs
      setCharList(list)
      setCharId((prev) => prev || (list[0] ? String(list[0].id) : ''))
    })()
  }, [storyId])

  const add = async () => {
    if (!writable || !internalName.trim()) return
    setErr(null)
    try {
      const body: Record<string, unknown> = {
        story: storyId,
        internalName: internalName.trim(),
        kind,
      }
      if (kind === 'set_flag') {
        body.flagDefinition = flagDef || null
        body.flagValue = flagVal
      } else if (kind === 'delta_skill') {
        body.skillDefinition = skillDef || null
        body.skillDelta = Number(skillDelta) || 0
      } else if (kind === 'set_relationship') {
        body.character = charId || null
        body.relationshipValue = Number(relVal) || 0
      }
      await editorPayloadJson('effects', { method: 'POST', body: JSON.stringify(body) })
      setInternalName('')
      reload()
      onChanged()
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e))
    }
  }

  return (
    <details style={{ marginTop: 12 }}>
      <summary style={{ fontWeight: 600, cursor: 'pointer' }}>Эффекты</summary>
      <ul style={{ fontSize: 11 }}>
        {docs.map((d) => (
          <li key={d.id}>
            {(d.internalName as string) ?? ''} — {d.kind as string}
          </li>
        ))}
      </ul>
      <label style={lbl}>
        internalName
        <input style={inp} value={internalName} onChange={(e) => setInternalName(e.target.value)} disabled={!writable} />
      </label>
      <label style={lbl}>
        kind
        <select style={inp} value={kind} onChange={(e) => setKind(e.target.value)} disabled={!writable}>
          <option value="set_flag">set_flag</option>
          <option value="delta_skill">delta_skill</option>
          <option value="set_relationship">set_relationship</option>
        </select>
      </label>
      {kind === 'set_flag' ? (
        <>
          <label style={lbl}>
            flagDefinition
            <select style={inp} value={flagDef} onChange={(e) => setFlagDef(e.target.value)} disabled={!writable}>
              <option value="">—</option>
              {flags.map((f) => (
                <option key={f.id} value={f.id}>
                  {(f.key as string) ?? f.id}
                </option>
              ))}
            </select>
          </label>
          <label style={{ ...lbl, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <input type="checkbox" checked={flagVal} onChange={(e) => setFlagVal(e.target.checked)} disabled={!writable} />
            flagValue
          </label>
        </>
      ) : null}
      {kind === 'delta_skill' ? (
        <>
          <label style={lbl}>
            skillDefinition
            <select style={inp} value={skillDef} onChange={(e) => setSkillDef(e.target.value)} disabled={!writable}>
              <option value="">—</option>
              {skills.map((s) => (
                <option key={s.id} value={s.id}>
                  {(s.key as string) ?? s.id}
                </option>
              ))}
            </select>
          </label>
          <label style={lbl}>
            skillDelta
            <input style={inp} value={skillDelta} onChange={(e) => setSkillDelta(e.target.value)} disabled={!writable} />
          </label>
        </>
      ) : null}
      {kind === 'set_relationship' ? (
        <>
          <label style={lbl}>
            character
            <select style={inp} value={charId} onChange={(e) => setCharId(e.target.value)} disabled={!writable}>
              {charList.map((c) => (
                <option key={c.id} value={c.id}>
                  {(c.name as string) ?? c.id}
                </option>
              ))}
            </select>
          </label>
          <label style={lbl}>
            relationshipValue
            <input style={inp} value={relVal} onChange={(e) => setRelVal(e.target.value)} disabled={!writable} />
          </label>
        </>
      ) : null}
      <button type="button" onClick={() => void add()} disabled={!writable} style={{ marginTop: 8 }}>
        Добавить эффект
      </button>
    </details>
  )
}

function ConditionSection({
  groupId,
  docs,
  writable,
  flags,
  skills,
  setErr,
  reload,
  onChanged,
}: {
  groupId: string
  docs: Doc[]
  writable: boolean
  flags: Doc[]
  skills: Doc[]
  setErr: (s: string | null) => void
  reload: () => void
  onChanged: () => void
}) {
  const [kind, setKind] = useState('flag')
  const [op, setOp] = useState('eq')
  const [flagDef, setFlagDef] = useState('')
  const [skillDef, setSkillDef] = useState('')
  const [charId, setCharId] = useState('')
  const [valueJson, setValueJson] = useState('true')
  const [storyId, setStoryId] = useState('')

  const [charList, setCharList] = useState<Doc[]>([])
  useEffect(() => {
    void (async () => {
      const g = await payloadRead(`condition-groups/${encodeURIComponent(groupId)}?depth=0`)
      if (!g.ok) return
      const gj = (await g.json()) as { story?: string | { id: string } }
      const sid = typeof gj.story === 'object' && gj.story ? gj.story.id : (gj.story as string)
      setStoryId(sid ?? '')
    })()
  }, [groupId])

  useEffect(() => {
    if (!storyId) return
    void (async () => {
      const r = await payloadRead(
        `characters?limit=200&where[story][equals]=${encodeURIComponent(storyId)}`,
      )
      if (r.ok) setCharList(((await r.json()) as { docs: Doc[] }).docs)
    })()
  }, [storyId])

  const add = async () => {
    if (!writable) return
    let value: unknown
    try {
      value = JSON.parse(valueJson) as unknown
    } catch {
      setErr('value: невалидный JSON')
      return
    }
    setErr(null)
    try {
      const body: Record<string, unknown> = { group: groupId, kind, operator: op, value }
      if (kind === 'flag') body.flagDefinition = flagDef || null
      if (kind === 'skill') body.skillDefinition = skillDef || null
      if (kind === 'relationship') body.character = charId || null
      await editorPayloadJson('conditions', { method: 'POST', body: JSON.stringify(body) })
      reload()
      onChanged()
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e))
    }
  }

  const del = async (id: string) => {
    if (!writable || !window.confirm('Удалить условие?')) return
    setErr(null)
    try {
      await editorPayloadJson(`conditions/${encodeURIComponent(id)}`, { method: 'DELETE' })
      reload()
      onChanged()
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e))
    }
  }

  return (
    <div style={{ marginTop: 8 }}>
      <ul style={{ fontSize: 11 }}>
        {docs.map((d) => (
          <li key={d.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <span>
              {d.kind as string} {d.operator as string} {JSON.stringify(d.value)}
            </span>
            <button type="button" onClick={() => void del(d.id)} disabled={!writable} style={{ color: '#b91c1c' }}>
              ×
            </button>
          </li>
        ))}
      </ul>
      <label style={lbl}>
        kind
        <select style={inp} value={kind} onChange={(e) => setKind(e.target.value)} disabled={!writable}>
          <option value="flag">flag</option>
          <option value="skill">skill</option>
          <option value="relationship">relationship</option>
        </select>
      </label>
      <label style={lbl}>
        operator
        <select style={inp} value={op} onChange={(e) => setOp(e.target.value)} disabled={!writable}>
          {['eq', 'neq', 'gte', 'lte', 'gt', 'lt'].map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      </label>
      {kind === 'flag' ? (
        <label style={lbl}>
          flagDefinition
          <select style={inp} value={flagDef} onChange={(e) => setFlagDef(e.target.value)} disabled={!writable}>
            <option value="">—</option>
            {flags.map((f) => (
              <option key={f.id} value={f.id}>
                {(f.key as string) ?? f.id}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      {kind === 'skill' ? (
        <label style={lbl}>
          skillDefinition
          <select style={inp} value={skillDef} onChange={(e) => setSkillDef(e.target.value)} disabled={!writable}>
            <option value="">—</option>
            {skills.map((s) => (
              <option key={s.id} value={s.id}>
                {(s.key as string) ?? s.id}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      {kind === 'relationship' ? (
        <label style={lbl}>
          character
          <select style={inp} value={charId} onChange={(e) => setCharId(e.target.value)} disabled={!writable}>
            {charList.map((c) => (
              <option key={c.id} value={c.id}>
                {(c.name as string) ?? c.id}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      <label style={lbl}>
        value (JSON)
        <input style={inp} value={valueJson} onChange={(e) => setValueJson(e.target.value)} disabled={!writable} />
      </label>
      <button type="button" onClick={() => void add()} disabled={!writable}>
        Добавить условие
      </button>
    </div>
  )
}

const overlay: CSSProperties = {
  position: 'fixed',
  inset: 0,
  background: 'rgba(15,23,42,0.45)',
  zIndex: 50,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 16,
}

const card: CSSProperties = {
  background: '#fff',
  borderRadius: 12,
  maxWidth: 560,
  width: '100%',
  maxHeight: '90vh',
  overflow: 'auto',
  padding: 20,
}

const lbl: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 4,
  fontSize: 12,
  marginTop: 6,
}

const inp: CSSProperties = {
  padding: '6px 8px',
  border: '1px solid #cbd5e1',
  borderRadius: 6,
  fontSize: 13,
}
