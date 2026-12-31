import type { ImageSourcePropType } from 'react-native';
import type { Scene } from './cards';

// Each scene is one square picture with a clear background, so it can be replaced one by one (scripts/add-art.py).
export const ART: Record<Scene, ImageSourcePropType> = {
  walk: require('../assets/art/walk.png'), lift: require('../assets/art/lift.png'), think: require('../assets/art/think.png'),
  listen: require('../assets/art/listen.png'), ask: require('../assets/art/ask.png'), read: require('../assets/art/read.png'),
  speak: require('../assets/art/speak.png'), rest: require('../assets/art/rest.png'), 'week-09': require('../assets/art/week-09.png'),
  'week-10': require('../assets/art/week-10.png'), 'week-11': require('../assets/art/week-11.png'), 'week-12': require('../assets/art/week-12.png'),
  'week-13': require('../assets/art/week-13.png'), 'week-14': require('../assets/art/week-14.png'), 'week-15': require('../assets/art/week-15.png'),
  'week-16': require('../assets/art/week-16.png'), 'week-17': require('../assets/art/week-17.png'), 'week-18': require('../assets/art/week-18.png'),
  'week-19': require('../assets/art/week-19.png'), 'week-20': require('../assets/art/week-20.png'), 'week-21': require('../assets/art/week-21.png'),
  'week-22': require('../assets/art/week-22.png'), 'week-23': require('../assets/art/week-23.png'), 'week-24': require('../assets/art/week-24.png'),
  'week-25': require('../assets/art/week-25.png'), 'week-26': require('../assets/art/week-26.png'), 'week-27': require('../assets/art/week-27.png'),
  'week-28': require('../assets/art/week-28.png'), 'week-29': require('../assets/art/week-29.png'), 'week-30': require('../assets/art/week-30.png'),
  'week-31': require('../assets/art/week-31.png'), 'week-32': require('../assets/art/week-32.png'), 'week-33': require('../assets/art/week-33.png'),
  'week-34': require('../assets/art/week-34.png'), 'week-35': require('../assets/art/week-35.png'), 'week-36': require('../assets/art/week-36.png'), 'week-37': require('../assets/art/week-37.png'),
  'week-38': require('../assets/art/week-38.png'), 'week-39': require('../assets/art/week-39.png'), 'week-40': require('../assets/art/week-40.png'),
  'week-41': require('../assets/art/week-41.png'), 'week-42': require('../assets/art/week-42.png'), 'week-43': require('../assets/art/week-43.png'),
  'week-44': require('../assets/art/week-44.png'), 'week-45': require('../assets/art/week-45.png'), 'week-46': require('../assets/art/week-46.png'),
  'week-47': require('../assets/art/week-47.png'), 'week-48': require('../assets/art/week-48.png'), 'week-49': require('../assets/art/week-49.png'),
};
/** The same scenes as pale prints, for the weeks that are not won yet. */
export const PRINT: Record<Scene, ImageSourcePropType> = {
  walk: require('../assets/art/off/walk.png'), lift: require('../assets/art/off/lift.png'), think: require('../assets/art/off/think.png'),
  listen: require('../assets/art/off/listen.png'), ask: require('../assets/art/off/ask.png'), read: require('../assets/art/off/read.png'),
  speak: require('../assets/art/off/speak.png'), rest: require('../assets/art/off/rest.png'), 'week-09': require('../assets/art/off/week-09.png'),
  'week-10': require('../assets/art/off/week-10.png'), 'week-11': require('../assets/art/off/week-11.png'), 'week-12': require('../assets/art/off/week-12.png'),
  'week-13': require('../assets/art/off/week-13.png'), 'week-14': require('../assets/art/off/week-14.png'), 'week-15': require('../assets/art/off/week-15.png'),
  'week-16': require('../assets/art/off/week-16.png'), 'week-17': require('../assets/art/off/week-17.png'), 'week-18': require('../assets/art/off/week-18.png'),
  'week-19': require('../assets/art/off/week-19.png'), 'week-20': require('../assets/art/off/week-20.png'), 'week-21': require('../assets/art/off/week-21.png'),
  'week-22': require('../assets/art/off/week-22.png'), 'week-23': require('../assets/art/off/week-23.png'), 'week-24': require('../assets/art/off/week-24.png'),
  'week-25': require('../assets/art/off/week-25.png'), 'week-26': require('../assets/art/off/week-26.png'), 'week-27': require('../assets/art/off/week-27.png'),
  'week-28': require('../assets/art/off/week-28.png'), 'week-29': require('../assets/art/off/week-29.png'), 'week-30': require('../assets/art/off/week-30.png'),
  'week-31': require('../assets/art/off/week-31.png'), 'week-32': require('../assets/art/off/week-32.png'), 'week-33': require('../assets/art/off/week-33.png'),
  'week-34': require('../assets/art/off/week-34.png'), 'week-35': require('../assets/art/off/week-35.png'), 'week-36': require('../assets/art/off/week-36.png'), 'week-37': require('../assets/art/off/week-37.png'),
  'week-38': require('../assets/art/off/week-38.png'), 'week-39': require('../assets/art/off/week-39.png'), 'week-40': require('../assets/art/off/week-40.png'),
  'week-41': require('../assets/art/off/week-41.png'), 'week-42': require('../assets/art/off/week-42.png'), 'week-43': require('../assets/art/off/week-43.png'),
  'week-44': require('../assets/art/off/week-44.png'), 'week-45': require('../assets/art/off/week-45.png'), 'week-46': require('../assets/art/off/week-46.png'),
  'week-47': require('../assets/art/off/week-47.png'), 'week-48': require('../assets/art/off/week-48.png'), 'week-49': require('../assets/art/off/week-49.png'),
};
/** The face on the way to the person's own page, cut out of week-15. */
export const YOU = require('../assets/art/you.png');
