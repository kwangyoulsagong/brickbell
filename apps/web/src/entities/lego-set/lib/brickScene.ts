import { BRICK_TONES } from './brickTone';
import type { DrawingName } from './sceneDrawings';
import { sumLetters } from './sumLetters';

interface Scene {
  /** 앞의 것이 대표 그림이다. 이름의 단어로 정해지면 늘 대표 그림을 쓴다. */
  drawings: readonly [DrawingName, ...DrawingName[]];
  words: readonly string[];
  themeSlugs: readonly string[];
}

// 사진이 없는 세트에만 쓴다. 엉뚱한 세트까지 잡는 단어(police, falcon)는 일부러 뺐다
const SCENES: readonly Scene[] = [
  {
    drawings: ['castle', 'watchtower'],
    words: ['castle', 'fortress', 'fort', 'palace', 'temple', 'citadel', 'dungeon'],
    themeSlugs: [
      'castle',
      'nexo-knights',
      'vikings',
      'the-hobbit-and-lord-of-the-rings',
      'harry-potter',
      'disney',
      'super-mario',
      'ninjago',
      'ninja',
      'monkie-kid',
      'adventurers',
      'pharaohs-quest',
      'indiana-jones',
      'the-legend-of-zelda',
      'wicked',
      'shrek',
      'monster-fighters',
      'belville',
    ],
  },
  {
    drawings: ['rocket', 'planet'],
    words: [
      'space',
      'rocket',
      'shuttle',
      'lunar',
      'starfighter',
      'spaceship',
      'starship',
      'satellite',
      'x-wing',
      'y-wing',
      'a-wing',
      'b-wing',
      'tie fighter',
      'tie interceptor',
      'millennium falcon',
      'star destroyer',
    ],
    themeSlugs: ['star-wars', 'space'],
  },
  {
    drawings: ['ship'],
    words: ['ship', 'boat', 'submarine', 'yacht', 'ferry', 'sailboat', 'speedboat', 'lifeboat', 'tugboat', 'raft'],
    themeSlugs: ['pirates', 'boat', 'atlantis', 'aquazone', 'one-piece'],
  },
  {
    drawings: ['train'],
    words: ['train', 'locomotive', 'railway', 'tram', 'monorail'],
    themeSlugs: ['train'],
  },
  {
    drawings: ['flowerPot', 'sunflower'],
    words: [
      'flower',
      'flowers',
      'rose',
      'roses',
      'orchid',
      'bouquet',
      'tulip',
      'tulips',
      'sunflower',
      'sunflowers',
      'blossom',
      'lotus',
      'daffodils',
      'succulents',
      'poinsettia',
      'wreath',
    ],
    themeSlugs: ['botanicals'],
  },
  {
    drawings: ['car', 'truck'],
    words: [
      'car',
      'cars',
      'racer',
      'truck',
      'jeep',
      'van',
      'bus',
      'roadster',
      'ferrari',
      'porsche',
      'lamborghini',
      'mclaren',
      'buggy',
      'taxi',
      'tractor',
      'dragster',
      'bulldozer',
      'excavator',
    ],
    themeSlugs: [
      'technic',
      'racers',
      'speed-champions',
      'cars',
      'speed-racer',
      'model-team',
      'power-miners',
      'rock-raiders',
    ],
  },
  {
    drawings: ['tree'],
    words: ['tree house', 'tree', 'trees', 'treehouse', 'forest', 'jungle', 'bonsai'],
    themeSlugs: [
      'jurassic-world',
      'dinosaurs',
      'dino',
      'dino-attack-dino-2010',
      'animal-crossing',
      'minecraft',
      'elves',
      'avatar',
      'legends-of-chima',
    ],
  },
  {
    drawings: ['town', 'house'],
    words: [
      'house',
      'shop',
      'cafe',
      'café',
      'store',
      'hospital',
      'school',
      'station',
      'restaurant',
      'market',
      'hotel',
      'bank',
      'bakery',
      'museum',
      'headquarters',
      'garage',
      'farm',
    ],
    themeSlugs: [
      'city',
      'town',
      'legoland',
      'friends',
      'modular-buildings',
      'architecture',
      'fabuland',
      'homemaker',
      'super-heroes-marvel',
      'super-heroes-dc',
      'teenage-mutant-ninja-turtles',
      'ghostbusters',
      'western',
      'hidden-side',
    ],
  },
];

const PLAIN_DRAWINGS: Scene['drawings'] = ['wideStack', 'stairs', 'gate'];

const sceneByWord = new Map(SCENES.flatMap((scene) => scene.words.map((word) => [word, scene] as const)));
const sceneByTheme = new Map(SCENES.flatMap((scene) => scene.themeSlugs.map((slug) => [slug, scene] as const)));

// 긴 말을 앞에 둬야 "tree house"가 "house"보다 먼저 걸린다
const wordsLongestFirst = [...sceneByWord.keys()].sort((first, second) => second.length - first.length);
const SCENE_WORD = new RegExp(`(?:^|[^\\p{L}\\p{N}_-])(${wordsLongestFirst.join('|')})(?![\\p{L}\\p{N}_-])`, 'giu');

function findSceneInName(name: string): Scene | undefined {
  // 영어 이름은 뒤쪽이 본체다: "Train Ferry"는 배다
  const lastWord = [...name.matchAll(SCENE_WORD)].at(-1)?.[1];
  return lastWord ? sceneByWord.get(lastWord.toLowerCase()) : undefined;
}

interface PictureSource {
  setNumber: string;
  name: string;
  themeSlug: string;
}

export function pickDrawing({ setNumber, name, themeSlug }: PictureSource): DrawingName {
  const namedScene = findSceneInName(name);
  if (namedScene) return namedScene.drawings[0];

  const drawings = sceneByTheme.get(themeSlug)?.drawings ?? PLAIN_DRAWINGS;
  // 나머지는 색을 고르는 데 썼다. 몫으로 골라야 그림과 색이 따로 섞인다.
  const turn = Math.floor(sumLetters(setNumber) / BRICK_TONES.length);
  return drawings[turn % drawings.length] ?? drawings[0];
}
