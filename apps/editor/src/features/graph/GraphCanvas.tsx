'use client'

import { useCallback, useEffect, useMemo, useRef } from 'react'
import type { MouseEvent } from 'react'
import ReactFlow, {
  Background,
  ConnectionLineType,
  Controls,
  type Connection,
  type Edge,
  type Node,
  type NodeChange,
  type OnEdgesDelete,
  useEdgesState,
  useNodesState,
} from 'reactflow'

import 'reactflow/dist/style.css'

import './graph-canvas.css'

import type { SelectedGraphEntity } from '@/domain/editor-ui.types'

import { editorJson } from '@/lib/editorClient'

import {
  applyEdgeSelectionHighlight,
  applyNodeSelectionHighlight,
  mapSnapshotToFlow,
} from './mapSnapshotToFlow'
import { SceneFlowNode } from './nodes'

import type { GraphSnapshot } from '@/domain/graph-draft.types'

const nodeTypes = { scene: SceneFlowNode }

const defaultEdgeOptions = {
  type: 'smoothstep' as const,
  pathOptions: { borderRadius: 14 },
  style: { strokeWidth: 2 },
  /** Уже чем раньше: при рёбрах поверх нод меньше перекрывают ручки у мини-карточек. */
  interactionWidth: 14,
}

const fitViewOptions = { padding: 0.2, minZoom: 0.12, maxZoom: 1.35 }

type GraphCanvasProps = {
  snapshot: GraphSnapshot
  selected: SelectedGraphEntity
  onSelectEntity: (selected: SelectedGraphEntity) => void
  /** После мутации графа — перезагрузка snapshot (await, чтобы ребро не пропало до прихода данных). */
  onGraphChanged?: () => void | Promise<void>
  writable: boolean
}

export function GraphCanvas({
  snapshot,
  selected,
  onSelectEntity,
  onGraphChanged,
  writable,
}: GraphCanvasProps) {
  const sceneIds = useMemo(() => new Set(snapshot.scenes.map((s) => s.id)), [snapshot.scenes])

  const { nodes: initialNodes, edges: initialEdges } = useMemo(
    () => mapSnapshotToFlow(snapshot, selected),
    [snapshot, selected],
  )

  const [nodes, setNodes, onNodesChangeBase] = useNodesState(initialNodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges)

  const prevSnapshotRef = useRef(snapshot)

  const onNodesChange = useCallback(
    (changes: NodeChange[]) => {
      onNodesChangeBase(changes.filter((c) => c.type !== 'remove'))
    },
    [onNodesChangeBase],
  )

  useEffect(() => {
    const snapChanged = prevSnapshotRef.current !== snapshot
    prevSnapshotRef.current = snapshot
    if (snapChanged) {
      const next = mapSnapshotToFlow(snapshot, selected)
      setNodes(next.nodes)
      setEdges(next.edges)
    } else {
      setNodes((nds) => applyNodeSelectionHighlight(nds, selected, snapshot))
      setEdges((eds) => applyEdgeSelectionHighlight(eds, selected))
    }
  }, [snapshot, selected, setNodes, setEdges])

  const onNodeClick = useCallback(
    (_: MouseEvent, node: Node) => {
      if (node.type === 'scene') {
        onSelectEntity({ kind: 'scene', id: node.id })
      }
    },
    [onSelectEntity],
  )

  const onEdgeClick = useCallback(
    (_: MouseEvent, edge: Edge) => {
      onSelectEntity({ kind: 'choice', id: edge.id })
    },
    [onSelectEntity],
  )

  const onPaneClick = useCallback(() => {
    onSelectEntity(null)
  }, [onSelectEntity])

  const onNodeDragStop = useCallback(
    async (_: MouseEvent, node: Node) => {
      if (!writable) return
      const pos = { x: node.position.x, y: node.position.y }
      try {
        if (node.type === 'scene') {
          await editorJson(`/api/editor/scenes/${node.id}`, {
            method: 'PATCH',
            body: JSON.stringify({ editorPosition: pos }),
          })
        } else {
          return
        }
        await onGraphChanged?.()
      } catch (e) {
        console.error(e)
        window.alert(e instanceof Error ? e.message : String(e))
      }
    },
    [writable, onGraphChanged],
  )

  const isValidConnection = useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target) return false
      const sh = connection.sourceHandle ?? 'out'
      const th = connection.targetHandle ?? 'in'

      if (!sceneIds.has(connection.source)) return false

      const fromSceneOrDnStub = sh === 'out' || sh.startsWith('dn-out-')

      if (!sceneIds.has(connection.target)) return false

      if (connection.source === connection.target) {
        return sh.startsWith('dn-out-') && th.startsWith('dn-in-')
      }

      if (th === 'in') {
        return fromSceneOrDnStub
      }

      if (th.startsWith('dn-in-')) {
        return fromSceneOrDnStub
      }

      return false
    },
    [sceneIds],
  )

  const onConnect = useCallback(
    async (connection: Connection) => {
      if (!writable || !connection.source || !connection.target) return
      try {
        const sh = connection.sourceHandle ?? 'out'
        const th = connection.targetHandle ?? 'in'
        const sourceDialogueNodeId = sh.startsWith('dn-out-') ? sh.slice('dn-out-'.length) : undefined

        let targetSceneId: string | undefined
        let targetDialogueNodeId: string | undefined

        if (th.startsWith('dn-in-')) {
          targetDialogueNodeId = th.slice('dn-in-'.length)
        } else {
          targetSceneId = connection.target
        }

        await editorJson<{ choiceId: string; transitionId: string }>('/api/editor/graph/edge', {
          method: 'POST',
          body: JSON.stringify({
            sourceSceneId: connection.source,
            sourceDialogueNodeId,
            targetSceneId,
            targetDialogueNodeId,
            choiceLabel: 'Выбор',
          }),
        })
        await onGraphChanged?.()
      } catch (e) {
        window.alert(e instanceof Error ? e.message : String(e))
      }
    },
    [writable, onGraphChanged],
  )

  const onEdgesDelete: OnEdgesDelete = useCallback(
    async (toRemove) => {
      if (!writable) return
      for (const edge of toRemove) {
        try {
          await editorJson(`/api/editor/choices/${edge.id}`, { method: 'DELETE' })
        } catch (e) {
          window.alert(e instanceof Error ? e.message : String(e))
          return
        }
      }
      await onGraphChanged?.()
    },
    [writable, onGraphChanged],
  )

  return (
    <div className="graph-canvas h-full w-full bg-muted/15">
      <ReactFlow
        className="bg-transparent"
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        defaultEdgeOptions={defaultEdgeOptions}
        connectionLineType={ConnectionLineType.SmoothStep}
        elevateEdgesOnSelect
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={onNodeClick}
        onEdgeClick={onEdgeClick}
        onPaneClick={onPaneClick}
        onNodeDragStop={onNodeDragStop}
        onConnect={writable ? onConnect : undefined}
        onEdgesDelete={writable ? onEdgesDelete : undefined}
        isValidConnection={writable ? isValidConnection : () => false}
        nodesConnectable={writable}
        connectionRadius={28}
        nodesDraggable={writable}
        deleteKeyCode={writable ? ['Backspace', 'Delete'] : null}
        fitView
        fitViewOptions={fitViewOptions}
        proOptions={{ hideAttribution: true }}
      >
        <Background />
        <Controls />
      </ReactFlow>
    </div>
  )
}
