import { Platform } from 'react-native';
import { Genre } from '../data/types';

/** Soft, mostly-white palette. Genres only add a gentle pastel tint. */
export const APP_COLORS = {
  bg: '#F7F6F3',
  card: '#FFFFFF',
  text: '#1D1D1F',
  muted: '#6E6E73',
  faint: '#A1A1A6',
  border: 'rgba(0,0,0,0.07)',
  primary: '#5B67D8',
  primarySoft: '#ECEEFD',
  like: '#2FBF71',
  likeSoft: '#E6F7EE',
  nope: '#F25F5C',
  nopeSoft: '#FDECEC',
  glass: 'rgba(255,255,255,0.62)',
  glassStrong: 'rgba(255,255,255,0.82)',
  glassBorder: 'rgba(255,255,255,0.95)',
  shadow: '#1D1D1F',
};

export type GenreTheme = {
  /** very light pastel, used for chips and backgrounds */
  tint: string;
  /** two pastel colours for the ambient background blobs */
  blobs: [string, string];
  /** muted mid-tone for icons, bars and small text */
  accent: string;
  font: string | undefined;
  emoji: string;
};

const serif = Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia, serif' });

export const GENRE_THEMES: Record<Genre, GenreTheme> = {
  Fantasy: { tint: '#F1EEFC', blobs: ['#D9D0FA', '#CDE4FB'], accent: '#7A68C9', font: serif, emoji: '🐉' },
  Romance: { tint: '#FDF0F2', blobs: ['#F9D3DC', '#FBE3CF'], accent: '#C9667E', font: serif, emoji: '💌' },
  Thriller: { tint: '#EFF1F4', blobs: ['#D5DAE3', '#E9D6D6'], accent: '#5C6677', font: undefined, emoji: '🔪' },
  'Sci-Fi': { tint: '#EDF6FB', blobs: ['#CBE6F5', '#D6DCFA'], accent: '#3F88B3', font: undefined, emoji: '🚀' },
  Mystery: { tint: '#F0F2F7', blobs: ['#D7DCEC', '#EEE3C9'], accent: '#5F6C93', font: serif, emoji: '🔍' },
  Classic: { tint: '#F8F3EC', blobs: ['#EEDFC9', '#E6E0D3'], accent: '#9A7350', font: serif, emoji: '🪶' },
  Horror: { tint: '#F3F1F1', blobs: ['#E0D6D6', '#D9D9E0'], accent: '#8E4F57', font: serif, emoji: '🕯️' },
  'Non-Fiction': { tint: '#EEF7F1', blobs: ['#CFEBD9', '#E4F1CF'], accent: '#3F8F63', font: undefined, emoji: '💡' },
};

export const SHADOW = {
  shadowColor: APP_COLORS.shadow,
  shadowOpacity: 0.08,
  shadowRadius: 18,
  shadowOffset: { width: 0, height: 8 },
  elevation: 4,
} as const;
