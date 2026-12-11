import React, { useEffect } from 'react';
import { App as CapApp } from '@capacitor/app';
import { BattleWindow } from './components/BattleWindow';
import { ModalsOverlay } from './components/ModalsOverlay';
import { TabPanels } from './components/TabPanels';
import { HouseSelectScreen, TitleScreen } from './components/TitleAndSelect';
import { TopBarAndDock } from './components/TopBarAndDock';
import { UKMapCanvas } from './components/UKMapCanvas';
import { saveGameToSlot } from './engine/actions';
import { useGameStore } from './store/gameStore';

interface ErrorBoundaryState {
  errorMsg: string | null;
}

class GameErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { errorMsg: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { errorMsg: error?.message || '알 수 없는 화면 오류가 발생했습니다.' };
  }

  render() {
    if (this.state.errorMsg) {
      return (
        <div
          style={{
            width: '100%',
            height: '100%',
            background: '#0d1015',
            color: '#efe5cf',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}
        >
          <div className="ck-panel" style={{ maxWidth: 480, padding: 18, textAlign: 'center' }}>
            <h3 style={{ margin: '0 0 8px', color: '#e4c37b' }}>오류 복구 안내</h3>
            <p style={{ margin: '0 0 12px', fontSize: 12, color: '#ff9ea7' }}>{this.state.errorMsg}</p>
            <button
              className="ck-btn ck-btn-gold"
              onClick={() => {
                this.setState({ errorMsg: null });
                useGameStore.getState().goToTitle();
              }}
            >
              타이틀 화면으로 안전 복구
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export const App: React.FC = () => {
  const { screen, game, closeTopLayer, goToTitle } = useGameStore();

  // Android Hardware Back Button hierarchy & Pause Autosave
  // (Native Android FLAG_KEEP_SCREEN_ON handles Wake Lock safely without crashing WebView!)
  useEffect(() => {
    let removeBack: (() => void) | undefined;
    let removeState: (() => void) | undefined;

    try {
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
    } catch {
      // ignore on pure web environments
    }

    return () => {
      removeBack?.();
      removeState?.();
    };
  }, [closeTopLayer, goToTitle]);

  const fontSize = game?.settings.fontSize ?? 'normal';

  return (
    <GameErrorBoundary>
      <div data-font={fontSize} style={{ width: '100%', height: '100%', overflow: 'hidden' }}>
        {screen === 'title' && <TitleScreen />}
        {screen === 'select' && <HouseSelectScreen />}
        {screen === 'game' && (
          <div className="game-shell">
            <UKMapCanvas />
            <TopBarAndDock />
            <TabPanels />
            <ModalsOverlay />
            <BattleWindow />
          </div>
        )}
      </div>
    </GameErrorBoundary>
  );
};

export default App;
