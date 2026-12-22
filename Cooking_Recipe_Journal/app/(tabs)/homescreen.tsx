import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import RecipeSearch, { RecipeStatus } from '@/app/screens/recipeSearch';
import RecipeList from '@/app/screens/recipeList';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RECIPES_DATA } from '@/data/mockRecipes';
import { Heading } from '@/components/ui/heading';


export default function HomeScreen() {
  const [keyword, setKeyword] = useState('');
  const [selectedTag, setSelectedTag] = useState('全部');
  const [selectedStatus, setSelectedStatus] = useState<RecipeStatus>('all');

  const filteredRecipes = RECIPES_DATA.filter((item) => {
    const matchKeyword =
      keyword.trim() === '' ||
      item.title.toLowerCase().includes(keyword.trim().toLowerCase()) ||
      item.notes.toLowerCase().includes(keyword.trim().toLowerCase());

    const matchTag =
      selectedTag === '全部' || item.tags.includes(selectedTag);

    const matchStatus =
      selectedStatus === 'all' || item.status === selectedStatus;

    return matchKeyword && matchTag && matchStatus;
  });

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
    <View style={styles.screen}>

    <Heading size="xl" style={styles.headerTitle}>
      美食烹飪食譜記錄本
    </Heading>
      <RecipeSearch
        keyword={keyword}
        setKeyword={setKeyword}
        selectedTag={selectedTag}
        setSelectedTag={setSelectedTag}
        selectedStatus={selectedStatus}
        setSelectedStatus={setSelectedStatus}
      />
      <RecipeList data={filteredRecipes} />
    </View>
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
headerBtn: {
  backgroundColor: '#FFFFFF',
  paddingHorizontal: 16,
  paddingVertical: 8,
  borderRadius: 999,
  borderWidth: 1,
  borderColor: '#E8E0D5',
},
headerBtnText: {
  fontSize: 14,
  fontWeight: '600',
  color: '#3D3226',
},

});


