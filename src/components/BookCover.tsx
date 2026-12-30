import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { coverUrl } from '../api/openLibrary';
import { Book } from '../data/types';
import { GENRE_THEMES } from '../theme/genreThemes';

/** Real cover from Open Library; falls back to a soft generated cover if there is none. */
export function BookCover({ book, width, height }: { book: Book; width: number; height: number }) {
  const t = GENRE_THEMES[book.genre];
  const [failed, setFailed] = useState(false);
  const small = width < 120;
  const uri = coverUrl(book.coverId, small ? 'M' : 'L');
  const radius = small ? 8 : 14;

  return (
    <View style={[styles.wrap, { width, height, borderRadius: radius, backgroundColor: t.tint }]}>
      {uri && !failed ? (
        <Image
          source={{ uri }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={250}
          cachePolicy="memory-disk"
          onError={() => setFailed(true)}
          accessibilityLabel={`Cover of ${book.title}`}
        />
      ) : (
        <View style={styles.fallback}>
          <Text style={{ fontSize: small ? 20 : 40 }}>{t.emoji}</Text>
          <Text
            style={[styles.title, { color: t.accent, fontFamily: t.font, fontSize: small ? 10 : 22 }]}
            numberOfLines={small ? 3 : 4}
          >
            {book.title}
          </Text>
          {!small && <Text style={styles.author}>{book.author}</Text>}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { overflow: 'hidden' },
  fallback: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 12, gap: 6 },
  title: { fontWeight: '700', textAlign: 'center' },
  author: { color: '#6E6E73', fontSize: 13, textAlign: 'center' },
});
