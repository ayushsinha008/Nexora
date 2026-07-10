'use client';

import { Editor } from '@tiptap/react';
import { useEffect, useState } from 'react';

export interface RemoteCursor {
  userId: string;
  name: string;
  color: string;
  from: number;
  to: number;
}

interface PositionedCursor extends RemoteCursor {
  top: number;
  left: number;
  height: number;
}

interface LiveCursorsProps {
  editor: Editor;
  cursors: RemoteCursor[];
  currentUserId?: string;
}

export function LiveCursors({ editor, cursors, currentUserId }: LiveCursorsProps) {
  const [positions, setPositions] = useState<PositionedCursor[]>([]);

  useEffect(() => {
    const updatePositions = () => {
      const editorDom = editor.view.dom as HTMLElement;
      const editorRect = editorDom.getBoundingClientRect();

      const next: PositionedCursor[] = [];
      for (const cursor of cursors) {
        if (cursor.userId === currentUserId) continue;
        try {
          const coords = editor.view.coordsAtPos(Math.min(cursor.from, editor.state.doc.content.size));
          next.push({
            ...cursor,
            top: coords.top - editorRect.top + editorDom.scrollTop,
            left: coords.left - editorRect.left,
            height: Math.max(coords.bottom - coords.top, 18),
          });
        } catch {
          /* position out of range */
        }
      }
      setPositions(next);
    };

    updatePositions();
    const scrollParent = editor.view.dom.closest('.overflow-y-auto');
    scrollParent?.addEventListener('scroll', updatePositions, { passive: true });
    window.addEventListener('resize', updatePositions);
    const interval = setInterval(updatePositions, 120);

    return () => {
      scrollParent?.removeEventListener('scroll', updatePositions);
      window.removeEventListener('resize', updatePositions);
      clearInterval(interval);
    };
  }, [editor, cursors, currentUserId]);

  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-visible">
      {positions.map((c) => (
        <div
          key={c.userId}
          className="absolute flex flex-col items-start"
          style={{ top: c.top, left: c.left, height: c.height }}
        >
          <span
            className="text-[10px] font-semibold text-white px-1.5 py-0.5 rounded-md whitespace-nowrap -translate-y-full mb-0.5 shadow-sm"
            style={{ backgroundColor: c.color }}
          >
            {c.name}
          </span>
          <div className="w-0.5 flex-1 rounded-full opacity-90" style={{ backgroundColor: c.color }} />
        </div>
      ))}
    </div>
  );
}
