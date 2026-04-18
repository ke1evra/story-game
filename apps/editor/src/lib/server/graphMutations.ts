import { payloadWritableFetch, payloadWritableJson } from '@/lib/server/payloadWritable'

type Doc = { id: string }

/** Payload 3 REST POST возвращает `{ doc: { id, ... } }`; корневой `id` оставляем для совместимости. */
function idFromPayloadCreateResponse(json: unknown): string {
  if (json && typeof json === 'object') {
    const o = json as Record<string, unknown>
    const doc = o.doc
    if (doc && typeof doc === 'object' && doc !== null && 'id' in doc) {
      return String((doc as { id: unknown }).id)
    }
    if (o.id != null) return String(o.id)
  }
  throw new Error('Ответ Payload при создании документа не содержит id.')
}

function idOf(val: unknown): string | undefined {
  if (val == null) return undefined
  if (typeof val === 'string' || typeof val === 'number') return String(val)
  if (typeof val === 'object' && val !== null && 'id' in val) {
    return String((val as { id: string | number }).id)
  }
  return undefined
}

async function pJson<T>(auth: string, path: string, init?: RequestInit): Promise<T> {
  return payloadWritableJson<T>(path, init, auth)
}

async function pFetch(auth: string, path: string, init?: RequestInit): Promise<Response> {
  return payloadWritableFetch(path, init, auth)
}

export async function findOrCreateGraphAnchorNode(sceneId: string, auth: string): Promise<string> {
  const q =
    `/api/dialogue-nodes?limit=1&depth=0&where[and][0][scene][equals]=${encodeURIComponent(sceneId)}` +
    `&where[and][1][graphAnchor][equals]=true`
  const found = await pJson<{ docs: Doc[] }>(auth, q)
  if (found.docs[0]?.id) return found.docs[0].id

  const created = await pJson<unknown>(auth, '/api/dialogue-nodes', {
    method: 'POST',
    body: JSON.stringify({
      scene: sceneId,
      order: 9999,
      title: 'Ветки (граф)',
      body: 'Сюда редактор графа добавляет выборы при соединении узлов. Можно перенести строки в другие узлы в админке.',
      graphAnchor: true,
      _status: 'published',
    }),
  })
  return idFromPayloadCreateResponse(created)
}

export async function createGraphEdge(
  auth: string,
  input: {
    sourceSceneId: string
    /** Если не задан — выбор вешается на служебный якорь «ветки графа». */
    sourceDialogueNodeId?: string
    targetSceneId?: string
    targetDialogueNodeId?: string
    choiceLabel?: string
    transitionLabel?: string
  },
): Promise<{ choiceId: string; transitionId: string }> {
  const {
    sourceSceneId,
    sourceDialogueNodeId,
    targetSceneId,
    targetDialogueNodeId,
    choiceLabel,
    transitionLabel,
  } = input

  const hasScene = Boolean(targetSceneId)
  const hasDn = Boolean(targetDialogueNodeId)
  const nTargets = [hasScene, hasDn].filter(Boolean).length
  if (nTargets !== 1) {
    throw new Error('Укажите ровно одну цель: targetSceneId или targetDialogueNodeId.')
  }

  if (hasScene && sourceSceneId === targetSceneId) {
    throw new Error(
      'Переход «сцена → та же сцена» без узла: потяните от точки у реплики к точке входа другого узла в этой сцене.',
    )
  }

  let choiceDialogueNodeId: string
  if (sourceDialogueNodeId) {
    const nodeDoc = await pJson<{ scene: unknown }>(
      auth,
      `/api/dialogue-nodes/${encodeURIComponent(sourceDialogueNodeId)}?depth=0`,
    )
    const sid = idOf(nodeDoc.scene)
    if (sid !== sourceSceneId) {
      throw new Error('Исходный узел диалога не принадлежит исходной сцене.')
    }
    choiceDialogueNodeId = sourceDialogueNodeId
  } else {
    choiceDialogueNodeId = await findOrCreateGraphAnchorNode(sourceSceneId, auth)
  }

  const choicesList = await pJson<{ docs: { order: number }[] }>(
    auth,
    `/api/choices?limit=500&depth=0&where[dialogueNode][equals]=${encodeURIComponent(choiceDialogueNodeId)}`,
  )
  const maxOrder = choicesList.docs.reduce((m, d) => Math.max(m, Number(d.order) || 0), -1)
  const order = maxOrder + 1

  const transitionPayload: Record<string, unknown> = {
    editorLabel: transitionLabel ?? choiceLabel ?? 'переход',
    _status: 'published',
  }
  if (targetSceneId) {
    transitionPayload.targetScene = targetSceneId
    transitionPayload.targetDialogueNode = null
  } else {
    transitionPayload.targetDialogueNode = targetDialogueNodeId
    transitionPayload.targetScene = null
  }

  const transitionRes = await pJson<unknown>(auth, '/api/transitions', {
    method: 'POST',
    body: JSON.stringify(transitionPayload),
  })
  const transitionId = idFromPayloadCreateResponse(transitionRes)

  const choiceRes = await pJson<unknown>(auth, '/api/choices', {
    method: 'POST',
    body: JSON.stringify({
      dialogueNode: choiceDialogueNodeId,
      label: choiceLabel ?? 'Выбор',
      order,
      transition: transitionId,
      _status: 'published',
    }),
  })
  const choiceId = idFromPayloadCreateResponse(choiceRes)

  return { choiceId, transitionId }
}

export async function deleteChoiceCascade(choiceId: string, auth: string): Promise<void> {
  const choice = await pJson<{
    id: string
    transition: unknown
  }>(auth, `/api/choices/${encodeURIComponent(choiceId)}?depth=0`)

  const transitionId = idOf(choice.transition)
  await pFetch(auth, `/api/choices/${encodeURIComponent(choiceId)}`, {
    method: 'DELETE',
  })

  if (!transitionId) return

  const rest = await pJson<{ docs: unknown[] }>(
    auth,
    `/api/choices?limit=20&depth=0&where[transition][equals]=${encodeURIComponent(transitionId)}`,
  )
  if (rest.docs.length === 0) {
    await pFetch(auth, `/api/transitions/${encodeURIComponent(transitionId)}`, {
      method: 'DELETE',
    })
  }
}

export async function deleteSceneCascade(sceneId: string, auth: string): Promise<void> {
  const nodes = await pJson<{ docs: Doc[] }>(
    auth,
    `/api/dialogue-nodes?limit=500&depth=0&where[scene][equals]=${encodeURIComponent(sceneId)}`,
  )

  for (const node of nodes.docs) {
    const choices = await pJson<{ docs: Doc[] }>(
      auth,
      `/api/choices?limit=500&depth=0&where[dialogueNode][equals]=${encodeURIComponent(node.id)}`,
    )
    for (const ch of choices.docs) {
      await deleteChoiceCascade(ch.id, auth)
    }
    await pFetch(auth, `/api/dialogue-nodes/${encodeURIComponent(node.id)}`, {
      method: 'DELETE',
    })
  }

  await pFetch(auth, `/api/scenes/${encodeURIComponent(sceneId)}`, { method: 'DELETE' })
}
