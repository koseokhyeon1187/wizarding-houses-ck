import React, { useEffect } from 'react';
import { App as CapApp } from '@capacitor/app';
import { ModalsOverlay } from './components/ModalsOverlay';
import { TabPanels } from './components/TabPanels';
import { HouseSelectScreen, TitleScreen } from './components/TitleAndSelect';
import { TopBarAndDock } from './components/TopBarAndDock';
import { UKMapCanvas } from './components/UKMapCanvas';
import { saveGameToSlot } from './engine/actions';
import { useGameStore } from './store/gameStore';

export const App: React.FC = () => {
  const { screen, game, closeTopLayer, goToTitle } = useGameStore();

  // Android Hardware Back Button hierarchy & Pause Autosave
  useEffect(() => {
    let removeBack: (() => void) | undefined;
    let removeState: (() => void) | undefined;

    CapApp.addListener('backButton', () => {
      const closed = closeTopLayer();
      if (!closed && useGameStore.getState().screen === 'select') {
        goToTitle();
      }
    })
      .then((h) => {
        removeBack = () => h.remove();
      })
      .catch(() => {});

    CapApp.addListener('appStateChange', ({ isActive }) => {
      if (!isActive) {
        const g = useGameStore.getState().game;
        if (g) saveGameToSlot(g, 'autosave');
      }
    })
      .then((h) => {
        removeState = () => h.remove();
      })
      .catch(() => {});

    return () => {
      removeBack?.();
      removeState?.();
    };
  }, [closeTopLayer, goToTitle]);

  // Browser Wake Lock API when enabled
  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null;
    if (game?.settings.wakeLock && 'wakeLock' in navigator) {
      (navigator as unknown as { wakeLock: { request: (t: string) => Promise<{ release: () => Promise<void> }> } }).wakeLock
        .request('screen')
        .then((l) => {
          lock = l;
        })
        .catch(() => {});
    }
    return () => {
      lock?.release().catch(() => {});
    };
  }, [game?.settings.wakeLock]);

  const fontSize = game?.settings.fontSize ?? 'normal';

  return (
    <div data-font={fontSize} style={{ width: '100vw', height: '100vh', overflow: 'hidden' }}>
      {screen === 'title' && <TitleScreen />}
      {screen === 'select' && <HouseSelectScreen />}
      {screen === 'game' && (
        <div className="game-shell">
          <UKMapCanvas />
          <TopBarAndDock />
          <TabPanels />
          <ModalsOverlay />
        </div>
      )}
    </div>
  );
};

export default App;
