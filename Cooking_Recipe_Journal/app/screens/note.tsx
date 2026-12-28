import React, { useCallback, useState } from 'react';
import {View,Text,FlatList,Pressable,StyleSheet,} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, useFocusEffect, useRouter } from 'expo-router';
import { createTable, getAllRecipes, type Recipe } from '@/app/db/recipes';

export default function NoteScreen() {
  const router = useRouter();
  const [notesList, setNotesList] = useState<Recipe[]>([]);

  useFocusEffect(
    useCallback(() => {
      createTable();
      const all = getAllRecipes();
      setNotesList(
        all.filter((recipe) => recipe.personal_notes.trim() !== '')
      );
    }, [])
  );

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <Stack.Screen options={{ title: '我的備註' }} />
      <View style={styles.header}>
        <Text style={styles.pageTitle}>我的備註</Text>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.backText}>返回</Text>
        </Pressable>
      </View>

      <FlatList
        data={notesList}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>目前還沒有任何食譜備註。</Text>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            style={styles.card}
          >
            <View style={styles.cardHeader}>
              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.status}>
                {item.status === 'tried' ? '已嘗試' : '待嘗試'}
              </Text>
            </View>
            <Text style={styles.noteText}>{item.personal_notes}</Text>
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F5EFE6',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  pageTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#3D3226',
  },
  backText: {
    fontSize: 15,
    color: '#6E7F5B',
    fontWeight: '600',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
    gap: 12,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    gap: 6,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#3D3226',
    flex: 1,
  },
  status: {
    fontSize: 12,
    color: '#6E7F5B',
    fontWeight: '600',
  },
  noteText: {
    fontSize: 14,
    color: '#5C4F40',
    lineHeight: 20,
  },
  emptyBox: {
    paddingVertical: 48,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: '#8C7A6B',
  },
});
