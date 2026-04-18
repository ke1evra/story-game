import type { CharacterNameRef } from '@/domain/graph-draft.types'
import { payloadRead } from '@/lib/editorClient'

import { mapPayloadToGraphSnapshot } from './mapPayloadToGraphSnapshot'

function relStoryId(val: unknown): string | undefined {
  if (val == null) return undefined
  if (typeof val === 'string' || typeof val === 'number') return String(val)
  if (typeof val === 'object' && val !== null && 'id' in val) {
    return String((val as { id: string | number }).id)
  }
  return undefined
}

export async function loadGraphSnapshot(): Promise<{
  snapshot: ReturnType<typeof mapPayloadToGraphSnapshot>
  error?: string
}> {
  try {
    const [scenesR, choicesR, dialogueR, skillsR, flagsR, groupsR, conditionsR, effectsR, charactersR] =
      await Promise.all([
        payloadRead('scenes?limit=200&depth=2'),
        payloadRead('choices?limit=500&depth=2'),
        payloadRead('dialogue-nodes?limit=1000&depth=0&sort=order'),
        payloadRead('skill-definitions?limit=300&depth=0'),
        payloadRead('flag-definitions?limit=300&depth=0'),
        payloadRead('condition-groups?limit=300&depth=0'),
        payloadRead('conditions?limit=2000&depth=1'),
        payloadRead('effects?limit=500&depth=0'),
        payloadRead('characters?limit=500&depth=0'),
      ])

    const empty: ReturnType<typeof mapPayloadToGraphSnapshot> = {
      scenes: [],
      transitions: [],
      dialogueNodes: [],
      characters: [],
      skillDefinitions: [],
      flagDefinitions: [],
      conditionGroups: [],
      conditions: [],
      effects: [],
    }

    if (!scenesR.ok) {
      return { snapshot: empty, error: await errText(scenesR) }
    }
    if (!choicesR.ok) {
      return { snapshot: empty, error: await errText(choicesR) }
    }

    const [scenesJson, choicesJson] = await Promise.all([scenesR.json(), choicesR.json()])

    const dialogueJson = dialogueR.ok
      ? ((await dialogueR.json()) as { docs: Record<string, unknown>[] })
      : { docs: [] as Record<string, unknown>[] }

    const logic = {
      skillDefinitions: skillsR.ok ? await skillsR.json() : { docs: [] },
      flagDefinitions: flagsR.ok ? await flagsR.json() : { docs: [] },
      conditionGroups: groupsR.ok ? await groupsR.json() : { docs: [] },
      conditions: conditionsR.ok ? await conditionsR.json() : { docs: [] },
      effects: effectsR.ok ? await effectsR.json() : { docs: [] },
    }

    const charsJson = charactersR.ok
      ? ((await charactersR.json()) as { docs: Record<string, unknown>[] })
      : { docs: [] as Record<string, unknown>[] }

    const characters: CharacterNameRef[] = charsJson.docs
      .map((d) => {
        const name = typeof d.name === 'string' ? d.name.trim() : ''
        const sid = relStoryId(d.story)
        return {
          id: String(d.id),
          name: name.length > 0 ? name : '—',
          ...(sid ? { storyId: sid } : {}),
        }
      })
      .filter((c) => c.id.length > 0)

    const base = mapPayloadToGraphSnapshot(
      scenesJson as Parameters<typeof mapPayloadToGraphSnapshot>[0],
      choicesJson as Parameters<typeof mapPayloadToGraphSnapshot>[1],
      dialogueJson as Parameters<typeof mapPayloadToGraphSnapshot>[2],
      logic as Parameters<typeof mapPayloadToGraphSnapshot>[3],
    )

    return {
      snapshot: { ...base, characters },
    }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    return {
      snapshot: {
        scenes: [],
        transitions: [],
        dialogueNodes: [],
        characters: [],
        skillDefinitions: [],
        flagDefinitions: [],
        conditionGroups: [],
        conditions: [],
        effects: [],
      },
      error: msg,
    }
  }
}

async function errText(r: Response): Promise<string> {
  try {
    const t = await r.text()
    return `${r.status} ${r.statusText}${t ? `: ${t.slice(0, 200)}` : ''}`
  } catch {
    return `${r.status} ${r.statusText}`
  }
}
