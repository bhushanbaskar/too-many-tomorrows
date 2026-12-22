import React from 'react';
import { TitleScreen } from './screens/TitleScreen';
import { IntroScreen } from './screens/IntroScreen';
import { GameScreen } from './screens/GameScreen';
import { ResultsScreen } from './screens/ResultsScreen';
import { useGameStore } from './store/gameStore';

export const App: React.FC = () => {
  const screen = useGameStore((s) => s.screen);

  return (
    <>
      <div className="grain-overlay" aria-hidden="true" />
      {screen === 'title' && <TitleScreen />}
      {screen === 'intro' && <IntroScreen />}
      {screen === 'game' && <GameScreen />}
      {screen === 'results' && <ResultsScreen />}
    </>
  );
};
export default App;
