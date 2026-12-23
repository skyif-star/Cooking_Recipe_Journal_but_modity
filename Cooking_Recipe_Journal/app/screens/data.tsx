import React, { useCallback, useState } from 'react';
import {View,Text,Pressable,StyleSheet,ScrollView,} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { createTable, getAllRecipes, getAllTags, returnlink} from '@/app/db/recipes';


export default function DataScreen() {
  const router = useRouter();
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    tried: 0,
    tags: 0,
    withNotes: 0,
  });
  const link = returnlink();

  useFocusEffect(
    useCallback(() => {
      createTable();
      const recipes = getAllRecipes();
      const tags = getAllTags();

      setStats({
        total: recipes.length,
        pending: recipes.filter((r) => r.status === 'pending').length,
        tried: recipes.filter((r) => r.status === 'tried').length,
        tags: tags.length,
        withNotes: recipes.filter((r) => r.notes && r.notes.trim() !== '').length,
      });
    }, [])
  );

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.pageTitle}>關於</Text>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.backText}>返回</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <Text style={styles.appTitle}>美食烹飪食譜記錄本</Text>
          <Text style={styles.subtitle}>

            使用本機 SQLite 離線儲存食譜與標籤。 {link}
            
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>目前資料統計</Text>
          <View style={styles.row}>
            <Text style={styles.label}>全部食譜</Text>
            <Text style={styles.value}>{stats.total} 道</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>待嘗試</Text>
            <Text style={styles.value}>{stats.pending} 道</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>已嘗試</Text>
            <Text style={styles.value}>{stats.tried} 道</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>含備註食譜</Text>
            <Text style={styles.value}>{stats.withNotes} 道</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>標籤數量</Text>
            <Text style={styles.value}>{stats.tags} 個</Text>
          </View>
        </View>
      </ScrollView>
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
  content: {
    paddingHorizontal: 16,
    paddingBottom: 24,
    gap: 12,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    gap: 10,
  },
  appTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#3D3226',
  },
  subtitle: {
    fontSize: 14,
    color: '#6E5F50',
    lineHeight: 20,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#3D3226',
    marginBottom: 4,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  label: {
    fontSize: 14,
    color: '#5C4F40',
  },
  value: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3D3226',
  },
});
