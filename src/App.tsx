import React from 'react';
import { useSymmetryStore } from './state/useSymmetryStore';
import { HomeView } from './components/home/HomeView';
import { EditorView } from './components/editor/EditorView';
import { Overlays } from './components/editor/Overlays';
import { ImportPreflightModal } from './components/editor/ImportPreflightModal';
import { ExportModal } from './components/editor/ExportModal';
import { ProfileModal } from './components/editor/ProfileModal';
import { ConfirmDeleteModal } from './components/editor/ConfirmDeleteModal';
import { UnityInterstitialPopup } from './ads/UnityInterstitialPopup';

export const App: React.FC = () => {
  const view = useSymmetryStore((s) => s.view);

  return (
    <div className="w-full h-full overflow-hidden bg-[var(--sym-bg)] transition-colors duration-300">
      {view === 'home' ? <HomeView /> : <EditorView />}
      <ImportPreflightModal />
      <ExportModal />
      <ProfileModal />
      <ConfirmDeleteModal />
      <UnityInterstitialPopup />
      <Overlays />
    </div>
  );
};

export default App;
