import React from 'react';
import { View, Text, FlatList, Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { RECIPES_DATA } from '@/data/mockRecipes';

export default function NoteScreen() {
  const router = useRouter();

  const recipesWithNotes = RECIPES_DATA.filter(
    (item) => item.notes && item.notes.trim().length > 0
  );

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.pageTitle}>我的備註</Text>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.backText}>返回</Text>
        </Pressable>
      </View>

      <FlatList
        data={recipesWithNotes}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<Text style={styles.empty}>目前還沒有任何食譜備註</Text>}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.cardTop}>
              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.status}>
                {item.status === 'tried' ? '✅ 已嘗試' : '⏳ 待嘗試'}
              </Text>
            </View>
            <Text style={styles.note}>{item.notes}</Text>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F5EFE6',
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  pageTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#3D3226',
  },
  backText: {
    fontSize: 15,
    color: '#7A6F63',
    fontWeight: '600',
  },
  list: {
    gap: 12,
    paddingBottom: 24,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    gap: 8,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#3D3226',
  },
  status: {
    fontSize: 12,
    color: '#7A6F63',
  },
  note: {
    fontSize: 14,
    lineHeight: 20,
    color: '#5C5044',
  },
  empty: {
    textAlign: 'center',
    color: '#8E8377',
    marginTop: 40,
  },
});
