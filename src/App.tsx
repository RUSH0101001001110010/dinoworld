import { useEffect, useState } from 'react';
import { Welcome } from './pages/Welcome';
import { Story } from './pages/Story';
import { Mission } from './pages/Mission';
import { ExploreMap } from './pages/ExploreMap';
import { ARScreen } from './pages/ARScreen';
import { Collection } from './pages/Collection';
import { Profile } from './pages/Profile';
import { Reunion } from './pages/Reunion';
import { Complete } from './pages/Complete';
import { Markers } from './pages/Markers';
import { DevMarkers } from './pages/DevMarkers';
import { DINO_BY_ID, DINOSAURS, type DinoId } from './data/dinosaurs';

/**
 * Hash routes (storyboard screen numbers in brackets):
 *   #/            welcome      [1]
 *   #/story       meet mama    [2]
 *   #/mission     mission      [3]
 *   #/ar          AR camera    [4–7: found egg, hatching, new friend are overlays]
 *   #/collection  dino family  [8]
 *   #/profile/<id> profile     [9]
 *   #/explore     map          [10]
 *   #/reunion     reunion      [11]
 *   #/complete    complete     [12]
 */
export type Screen = 'welcome' | 'story' | 'mission' | 'explore' | 'ar' | 'collection' | 'profile' | 'reunion' | 'complete' | 'markers' | 'dev-markers';
const SCREENS: Screen[] = ['welcome', 'story', 'mission', 'explore', 'ar', 'collection', 'profile', 'reunion', 'complete', 'markers', 'dev-markers'];

type Route = { screen: Screen; param?: string };

function fromHash(): Route {
  const parts = window.location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (parts[0] === 'dev' && parts[1] === 'markers') return { screen: 'dev-markers' };
  if (parts[0] === 'profile') return { screen: 'profile', param: parts[1] && DINO_BY_ID[parts[1] as DinoId] ? parts[1] : DINOSAURS[0].id };
  return (SCREENS as string[]).includes(parts[0]) ? { screen: parts[0] as Screen } : { screen: 'welcome' };
}

export type Go = (s: Screen, param?: string) => void;

export function App() {
  const [route, setRoute] = useState<Route>(fromHash);
  useEffect(() => {
    const on = () => setRoute(fromHash());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const go: Go = (s, param) => {
    const hash = s === 'welcome' ? '#/' : s === 'dev-markers' ? '#/dev/markers' : `#/${s}${param ? `/${param}` : ''}`;
    if (window.location.hash !== hash) window.location.hash = hash;
    setRoute({ screen: s, param });
  };
  const { screen, param } = route;

  return (
    <div className="app">
      {screen === 'welcome' && <Welcome go={go} />}
      {screen === 'story' && <Story go={go} />}
      {screen === 'mission' && <Mission go={go} />}
      {screen === 'explore' && <ExploreMap go={go} />}
      {screen === 'ar' && <ARScreen go={go} />}
      {screen === 'collection' && <Collection go={go} />}
      {screen === 'profile' && <Profile key={param} go={go} id={(param ?? DINOSAURS[0].id) as DinoId} />}
      {screen === 'reunion' && <Reunion go={go} />}
      {screen === 'complete' && <Complete go={go} />}
      {screen === 'markers' && <Markers go={go} />}
      {screen === 'dev-markers' && <DevMarkers go={go} />}
    </div>
  );
}
