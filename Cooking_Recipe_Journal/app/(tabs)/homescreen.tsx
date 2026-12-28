import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, Text, View, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Heading } from '@/components/ui/heading';

import RecipeSearch, { type RecipeStatus } from '@/app/screens/recipeSearch';
import RecipeList from '@/app/screens/recipeList';
import { createTable, getAllRecipes, type Recipe } from '@/app/db/recipes';

export default function HomeScreen() {
  const router = useRouter();
  const { status } = useLocalSearchParams<{ status?: string }>();
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [keyword, setKeyword] = useState('');
  const [selectedTag, setSelectedTag] = useState('全部');
  const [selectedStatus, setSelectedStatus] = useState<RecipeStatus>('all');

  const loadRecipes = useCallback(() => {
    createTable();
    setRecipes(getAllRecipes());
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadRecipes();
    }, [loadRecipes])
  );

  useEffect(() => {
    if (status === 'all' || status === 'pending' || status === 'tried') {
      console.log('HomeScreen received status:', status);
      setSelectedStatus(status);
    }
  }, [status]);

  const filteredRecipes = recipes.filter((item) => {
    const searchTerm = keyword.trim().toLowerCase();
    const matchKeyword =
      searchTerm === '' ||
      [
        item.title,
        item.ingredients,
        item.steps,
        item.personal_notes,
      ].some((field) => field.toLowerCase().includes(searchTerm));

    const matchTag =
      selectedTag === '全部' || item.tags.includes(selectedTag);

    const matchStatus =
      selectedStatus === 'all' || item.status === selectedStatus;

    return matchKeyword && matchTag && matchStatus;
  });

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.header}>
        <Heading size="xl" style={styles.headerTitle}>
          美食烹飪食譜記錄本
        </Heading>
      </View>

      <RecipeSearch
        keyword={keyword}
        setKeyword={setKeyword}
        selectedTag={selectedTag}
        setSelectedTag={setSelectedTag}
        selectedStatus={selectedStatus}
        setSelectedStatus={setSelectedStatus}
      />

      <RecipeList data={filteredRecipes} onStatusChanged={loadRecipes} />

      {/* 左下角圓形新增按鈕 */}
      <Pressable
        onPress={() => router.push('/screens/recipeAdd')}
        style={({ pressed }) => [styles.fab, pressed && styles.fabPressed]}
        accessibilityLabel="新增食譜"
      >
        <Text style={styles.fabIcon}>＋</Text>
      </Pressable>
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
    paddingTop: 8,
    paddingBottom: 4,
  },
  headerTitle: {
    color: '#3D3226',
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 24,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#6E7F5B',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  fabPressed: {
    opacity: 0.75,
  },
  fabIcon: {
    fontSize: 30,
    lineHeight: 34,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center',
  },
});