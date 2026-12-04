import { loadFont as loadInter } from '@remotion/google-fonts/Inter';
import { loadFont as loadMontserrat } from '@remotion/google-fonts/Montserrat';
import { loadFont as loadPlayfair } from '@remotion/google-fonts/PlayfairDisplay';
import { loadFont as loadBebas } from '@remotion/google-fonts/BebasNeue';
import { loadFont as loadOswald } from '@remotion/google-fonts/Oswald';

// Add more families here if a style needs them.
const loaders: Record<string, () => { fontFamily: string }> = {
  Inter: () => loadInter('normal', { weights: ['400', '700', '800'], subsets: ['latin'] }),
  Montserrat: () => loadMontserrat('normal', { weights: ['700', '900'], subsets: ['latin'] }),
  'Playfair Display': () => loadPlayfair('normal', { weights: ['400', '700'], subsets: ['latin'] }),
  'Bebas Neue': () => loadBebas('normal', { weights: ['400'], subsets: ['latin'] }),
  Oswald: () => loadOswald('normal', { weights: ['500', '700'], subsets: ['latin'] }),
};

const cache: Record<string, string> = {};

export const useFontFamily = (name: string): string => {
  if (cache[name]) return cache[name];
  const loader = loaders[name] ?? loaders.Inter;
  cache[name] = loader().fontFamily;
  return cache[name];
};
