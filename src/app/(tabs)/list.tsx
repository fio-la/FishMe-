import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AmbientBackground } from '../../components/AmbientBackground';
import { BookCover } from '../../components/BookCover';
import { Glass } from '../../components/Glass';
import { ALL_GENRES, Book, Genre } from '../../data/types';
import { useAppStore } from '../../store/AppStore';
import { APP_COLORS, GENRE_THEMES } from '../../theme/genreThemes';

/** All right-swiped books, rankable, filterable by genre, with a "finished" button. */
export default function ListScreen() {
  const { saved, books: bookData, moveSaved, markFinished, user, logout } = useAppStore();
  const [filter, setFilter] = useState<Genre | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);

  const books = useMemo(
    () => saved.map((id) => bookData[id]).filter((b): b is Book => !!b),
    [saved, bookData],
  );
  const visible = filter ? books.filter((b) => b.genre === filter) : books;
  const genresInList = ALL_GENRES.filter((g) => books.some((b) => b.genre === g));

  const finish = (book: Book) => {
    markFinished(book.id);
    router.push({ pathname: '/rate/[id]', params: { id: book.id } });
  };

  return (
    <AmbientBackground>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>My list</Text>
            <Text style={styles.sub}>
              {user?.nickname} · {books.length} {books.length === 1 ? 'book' : 'books'}
            </Text>
          </View>
          <Pressable onPress={() => setFilterOpen(true)} accessibilityLabel="Filter by genre">
            <Glass radius={20} style={[styles.filterBtn, filter && { backgroundColor: GENRE_THEMES[filter].tint }]}>
              <Text style={[styles.filterText, filter && { color: GENRE_THEMES[filter].accent }]}>
                {filter ? `${GENRE_THEMES[filter].emoji}  ${filter}` : 'Filter'}
              </Text>
            </Glass>
          </Pressable>
        </View>

        <FlatList
          data={visible}
          keyExtractor={(b) => b.id}
          contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 12 }}
          ListEmptyComponent={
            <Glass style={styles.empty}>
              <Text style={{ fontSize: 40 }}>📚</Text>
              <Text style={styles.emptyText}>
                {filter ? `No ${filter} books in your list.` : 'Swipe right on a book to save it here.'}
              </Text>
            </Glass>
          }
          ListFooterComponent={
            <Pressable onPress={logout} style={{ alignSelf: 'center', marginTop: 24 }}>
              <Text style={{ color: APP_COLORS.faint }}>Log out & reset</Text>
            </Pressable>
          }
          renderItem={({ item }) => {
            const rank = saved.indexOf(item.id);
            const t = GENRE_THEMES[item.genre];
            return (
              <Glass style={styles.item}>
                <Text style={styles.rank}>{rank + 1}</Text>
                <BookCover book={item} width={66} height={99} />
                <View style={styles.info}>
                  <Text style={styles.bookTitle} numberOfLines={2}>
                    {item.title}
                  </Text>
                  <Text style={styles.author} numberOfLines={1}>
                    {item.author}
                  </Text>
                  <View style={[styles.genreChip, { backgroundColor: t.tint }]}>
                    <Text style={[styles.genre, { color: t.accent }]}>
                      {t.emoji} {item.genre}
                    </Text>
                  </View>
                  <Pressable style={styles.finishBtn} onPress={() => finish(item)}>
                    <Text style={styles.finishText}>✓  Finished</Text>
                  </Pressable>
                </View>
                <View style={styles.rankBtns}>
                  <Pressable
                    onPress={() => moveSaved(item.id, -1)}
                    disabled={rank === 0}
                    style={[styles.arrow, rank === 0 && { opacity: 0.3 }]}
                    accessibilityLabel="Rank up"
                  >
                    <Text style={styles.arrowText}>▲</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => moveSaved(item.id, 1)}
                    disabled={rank === saved.length - 1}
                    style={[styles.arrow, rank === saved.length - 1 && { opacity: 0.3 }]}
                    accessibilityLabel="Rank down"
                  >
                    <Text style={styles.arrowText}>▼</Text>
                  </Pressable>
                </View>
              </Glass>
            );
          }}
        />

        <Modal visible={filterOpen} transparent animationType="fade" onRequestClose={() => setFilterOpen(false)}>
          <Pressable style={styles.modalBg} onPress={() => setFilterOpen(false)}>
            <Glass strong radius={28} style={styles.sheet}>
              <View style={styles.sheetGrabber} />
              <Text style={styles.sheetTitle}>Filter by genre</Text>
              {[null, ...genresInList].map((g) => (
                <Pressable
                  key={g ?? 'all'}
                  style={[styles.sheetRow, filter === g && { backgroundColor: 'rgba(0,0,0,0.04)' }]}
                  onPress={() => {
                    setFilter(g);
                    setFilterOpen(false);
                  }}
                >
                  <Text style={styles.sheetText}>{g ? `${GENRE_THEMES[g].emoji}   ${g}` : '✨   All genres'}</Text>
                  {filter === g && <Text style={{ color: APP_COLORS.primary, fontWeight: '700' }}>✓</Text>}
                </Pressable>
              ))}
            </Glass>
          </Pressable>
        </Modal>
      </SafeAreaView>
    </AmbientBackground>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 4,
  },
  title: { fontSize: 32, fontWeight: '800', color: APP_COLORS.text, letterSpacing: -0.5 },
  sub: { color: APP_COLORS.muted, fontSize: 14 },
  filterBtn: { paddingHorizontal: 16, paddingVertical: 9 },
  filterText: { fontWeight: '600', color: APP_COLORS.text },
  item: { flexDirection: 'row', alignItems: 'center', padding: 12, gap: 12 },
  rank: { fontSize: 18, fontWeight: '800', width: 22, textAlign: 'center', color: APP_COLORS.faint },
  info: { flex: 1, alignSelf: 'stretch', gap: 3 },
  bookTitle: { fontSize: 16, fontWeight: '700', color: APP_COLORS.text },
  author: { fontSize: 13, color: APP_COLORS.muted },
  genreChip: { alignSelf: 'flex-start', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2, marginTop: 2 },
  genre: { fontSize: 11, fontWeight: '600' },
  finishBtn: {
    marginTop: 'auto',
    alignSelf: 'flex-start',
    backgroundColor: APP_COLORS.likeSoft,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  finishText: { color: APP_COLORS.like, fontWeight: '700', fontSize: 13 },
  rankBtns: { gap: 8 },
  arrow: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.8)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowText: { fontSize: 12, color: APP_COLORS.muted },
  empty: { alignItems: 'center', marginTop: 60, gap: 10, padding: 28 },
  emptyText: { color: APP_COLORS.muted, fontSize: 15, textAlign: 'center' },
  modalBg: { flex: 1, backgroundColor: 'rgba(29,29,31,0.2)', justifyContent: 'flex-end', padding: 10 },
  sheet: { padding: 20, paddingBottom: 30 },
  sheetGrabber: {
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(0,0,0,0.15)',
    alignSelf: 'center',
    marginBottom: 12,
  },
  sheetTitle: { fontSize: 18, fontWeight: '800', marginBottom: 8, color: APP_COLORS.text },
  sheetRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 14,
  },
  sheetText: { fontSize: 16, color: APP_COLORS.text },
});
