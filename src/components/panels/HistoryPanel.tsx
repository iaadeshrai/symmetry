import React from 'react';
import { Undo2, Redo2 } from '../icons';
import { useSymmetryStore } from '../../state/useSymmetryStore';

export const HistoryPanel: React.FC = () => {
  const { history, historyIndex, undo, redo, jumpToHistory } = useSymmetryStore();

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-1.5">
        <button
          onClick={undo}
          disabled={historyIndex <= 0}
          className="flex-1 h-8 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-xs text-white flex items-center justify-center gap-1.5 disabled:opacity-35 transition"
        >
          <Undo2 className="w-3.5 h-3.5" /> Undo
        </button>
        <button
          onClick={redo}
          disabled={historyIndex >= history.length - 1}
          className="flex-1 h-8 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-xs text-white flex items-center justify-center gap-1.5 disabled:opacity-35 transition"
        >
          <Redo2 className="w-3.5 h-3.5" /> Redo
        </button>
      </div>

      <div className="space-y-1 max-h-[360px] overflow-y-auto sym-scroll pr-0.5">
        {[...history].reverse().map((snap, rev) => {
          const idx = history.length - 1 - rev;
          const active = idx === historyIndex;
          const future = idx > historyIndex;
          return (
            <button
              key={snap.id}
              onClick={() => jumpToHistory(idx)}
              className={`w-full px-3 py-2 rounded-xl text-left text-[11.5px] flex items-center justify-between transition ${
                active
                  ? 'bg-[#58EEFF] text-white'
                  : future
                    ? 'bg-white/[0.03] text-[#6d7788] hover:bg-white/[0.07]'
                    : 'bg-white/[0.05] text-[#d6dce6] hover:bg-white/[0.1]'
              }`}
            >
              <span className="truncate">{snap.label}</span>
              <span className="text-[9.5px] font-mono opacity-75">#{idx + 1}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
