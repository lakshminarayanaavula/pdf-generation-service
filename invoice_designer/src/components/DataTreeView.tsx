import React, { useState } from 'react';
import { ChevronRight, ChevronDown, GripVertical } from 'lucide-react';
import { DATA_PATH_DRAG_TYPE } from '../constants/drag';

type JsonValue = Record<string, unknown> | unknown[] | string | number | boolean | null;

interface TreeNodeProps {
  path: string;
  keyLabel: string;
  value: JsonValue;
  depth: number;
}

function getValueType(v: JsonValue): string {
  if (v === null) return 'null';
  if (Array.isArray(v)) return 'array';
  if (typeof v === 'object') return 'object';
  return typeof v;
}

function formatValue(v: JsonValue): string {
  if (v === null) return 'null';
  if (typeof v === 'string') return `"${v.length > 40 ? v.slice(0, 40) + '…' : v}"`;
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  if (Array.isArray(v)) return `[${v.length} items]`;
  return `{${Object.keys(v as Record<string, unknown>).length} keys}`;
}

function DraggableNode({
  path,
  children,
}: { path: string; children: React.ReactNode }) {
  const binding = `{{${path}}}`;
  function handleDragStart(e: React.DragEvent) {
    e.dataTransfer.setData(DATA_PATH_DRAG_TYPE, path);
    e.dataTransfer.setData('text/plain', binding);
    e.dataTransfer.effectAllowed = 'copy';
  }
  function handleDragEnd() {
    void navigator.clipboard.writeText(binding).catch(() => {});
  }
  return (
    <div
      className="flex items-center gap-1 py-0.5 pr-1 rounded group"
      draggable
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <span
        className="p-0.5 rounded text-gray-400 hover:text-blue-500 hover:bg-blue-50 cursor-grab active:cursor-grabbing touch-none"
        title="Drag to editor or drop on text to insert {{path}}"
      >
        <GripVertical className="w-3 h-3" />
      </span>
      {children}
    </div>
  );
}

function TreeNode({ path, keyLabel, value, depth }: TreeNodeProps) {
  const [expanded, setExpanded] = useState(depth < 2);
  const isObject = value !== null && typeof value === 'object' && !Array.isArray(value);
  const isArray = Array.isArray(value);
  const isExpandable = isObject || isArray;
  const hasChildren = isExpandable && (isArray ? (value as unknown[]).length > 0 : Object.keys(value as Record<string, unknown>).length > 0);

  const paddingLeft = 8 + depth * 12;

  if (!isExpandable) {
    return (
      <DraggableNode path={path}>
        <div
          className="flex-1 min-w-0 flex items-center gap-2 py-0.5 rounded hover:bg-gray-50"
          style={{ paddingLeft }}
        >
          <span className="text-[11px] font-medium text-gray-600 shrink-0">{keyLabel}:</span>
          <span className="text-[11px] text-gray-800 truncate font-mono">{formatValue(value)}</span>
          <span className="text-[10px] text-gray-400 shrink-0">{getValueType(value)}</span>
        </div>
      </DraggableNode>
    );
  }

  const keys = isObject ? Object.keys(value as Record<string, unknown>) : [];
  const len = isArray ? (value as unknown[]).length : 0;

  return (
    <div className="select-none">
      <DraggableNode path={path}>
        <div
          className="flex-1 flex items-center gap-0.5 py-0.5 rounded hover:bg-gray-50 cursor-pointer min-w-0"
          style={{ paddingLeft }}
          onClick={() => setExpanded((e) => !e)}
        >
          <span className="p-0.5 shrink-0 text-gray-500">
            {expanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
          </span>
          <span className="text-[11px] font-medium text-gray-700 truncate">{keyLabel}</span>
          <span className="text-[10px] text-gray-400 ml-1 shrink-0">
            {isArray ? `[${len}]` : `{${keys.length}}`}
          </span>
        </div>
      </DraggableNode>
      {expanded && hasChildren && (
        <div className="border-l border-gray-200 ml-2">
          {isArray
            ? (value as unknown[]).map((item, i) => (
                <TreeNode
                  key={`${path}-${i}`}
                  path={path ? `${path}[${i}]` : `[${i}]`}
                  keyLabel={String(i)}
                  value={item as JsonValue}
                  depth={depth + 1}
                />
              ))
            : keys.map((k) => (
                <TreeNode
                  key={`${path}-${k}`}
                  path={path ? `${path}.${k}` : k}
                  keyLabel={k}
                  value={(value as Record<string, unknown>)[k] as JsonValue}
                  depth={depth + 1}
                />
              ))}
        </div>
      )}
    </div>
  );
}

interface DataTreeViewProps {
  data: Record<string, unknown>;
}

export function DataTreeView({ data }: DataTreeViewProps) {
  return (
    <div className="flex flex-col h-full min-h-0 overflow-auto p-2 bg-gray-50/80 rounded border border-gray-100">
      <p className="text-[10px] text-gray-500 mb-2 px-1">
        Drag <GripVertical className="w-3 h-3 inline" /> onto a text block or the editor to insert {'{{path}}'}.
      </p>
      <div className="flex-1 min-h-0 overflow-auto space-y-0.5">
        {Object.keys(data).map((key) => (
          <TreeNode
            key={key}
            path={key}
            keyLabel={key}
            value={data[key] as JsonValue}
            depth={0}
          />
        ))}
      </div>
    </div>
  );
}
