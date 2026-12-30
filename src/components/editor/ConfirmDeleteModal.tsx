import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trash2, SelectionPlus, Layers, X } from '../icons';
import { useSymmetryStore } from '../../state/useSymmetryStore';

export const ConfirmDeleteModal: React.FC = () => {
  const { confirmDelete, cancelConfirmDelete, confirmDeleteAction } = useSymmetryStore();

  useEffect(() => {
    if (!confirmDelete) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        cancelConfirmDelete();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        confirmDeleteAction();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [confirmDelete, cancelConfirmDelete, confirmDeleteAction]);

  const isArtboard = confirmDelete?.kind === 'artboard';

  return (
    <AnimatePresence>
      {confirmDelete && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={cancelConfirmDelete}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 backdrop-blur-md p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 8 }}
            transition={{ type: 'spring', stiffness: 380, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="sym-panel w-full max-w-[340px] rounded-[26px] p-5 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-rose-500/15 text-rose-500 flex items-center justify-center shrink-0">
                  {isArtboard ? <SelectionPlus className="w-5 h-5" /> : <Layers className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="text-[14px] font-semibold leading-tight">
                    Delete {isArtboard ? 'Artboard' : 'Layer'}?
                  </h3>
                  <p className="text-[11px] text-[#8b95a5] mt-0.5 truncate max-w-[200px]">
                    “{confirmDelete.name}”
                  </p>
                </div>
              </div>
              <button
                onClick={cancelConfirmDelete}
                className="w-7 h-7 rounded-full bg-black/10 hover:bg-black/20 flex items-center justify-center text-[#8b95a5] shrink-0 transition"
                aria-label="Close"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <p className="text-[11.5px] leading-relaxed text-[#7c8797]">
              {isArtboard
                ? 'This will remove this artboard and all layers inside it from the document. Are you sure?'
                : 'Are you sure you want to delete this layer? You can restore it anytime with Undo.'}
            </p>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={cancelConfirmDelete}
                className="h-9 rounded-full sym-subcard hover:bg-black/10 text-[12px] font-medium transition active:scale-95"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteAction}
                className="h-9 rounded-full bg-rose-500 hover:bg-rose-600 text-white text-[12px] font-medium flex items-center justify-center gap-1.5 shadow-[0_6px_18px_rgba(244,63,94,0.35)] transition active:scale-95"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
