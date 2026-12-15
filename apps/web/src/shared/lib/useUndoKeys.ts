'use client';

import { useEffect } from 'react';

interface Undoable {
  undo: () => void;
  redo: () => void;
}

/** Ctrl+Z 와 Cmd+Z 로 되돌리고 Shift 를 함께 누르면 다시 한다. 글자를 적는 칸에서는 브라우저에 맡긴다 */
export function useUndoKeys(store: Undoable) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const isTyping = event.target instanceof HTMLInputElement;
      if (isTyping || event.key.toLowerCase() !== 'z' || !(event.ctrlKey || event.metaKey)) return;
      event.preventDefault();
      if (event.shiftKey) store.redo();
      else store.undo();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [store]);
}
