import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Heading } from '@/components/ui/heading';
import { RECIPES_DATA } from '@/data/mockRecipes';

export default function DataScreen() {
  const total = RECIPES_DATA.length;
  const pending = RECIPES_DATA.filter((r) => r.status === 'pending').length;
  const tried = RECIPES_DATA.filter((r) => r.status === 'tried').length;

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <Heading size="xl" style={styles.headerTitle}>
        關於與資料
      </Heading>

      <View style={styles.card}>
        <Text style={styles.appTitle}>美食烹飪食譜記錄本</Text>
        <Text style={styles.desc}>
          集中記錄食材、烹飪步驟、標籤與個人心得，方便整理待嘗試與已嘗試的菜式。
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>目前資料狀態</Text>
        <Text style={styles.row}>全部食譜：{total} 道</Text>
        <Text style={styles.row}>待嘗試：{pending} 道</Text>
        <Text style={styles.row}>已嘗試：{tried} 道</Text>
        <Text style={styles.note}>儲存方式：SQLite 本地資料庫（目前為假資料測試階段）</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F5EFE6',
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 14,
  },
  headerTitle: {
    color: '#3D3226',
    marginBottom: 4,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    gap: 8,
  },
  appTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#3D3226',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#3D3226',
    marginBottom: 2,
  },
  desc: {
    fontSize: 14,
    lineHeight: 20,
    color: '#6E6256',
  },
  row: {
    fontSize: 15,
    color: '#4A4036',
  },
  note: {
    fontSize: 13,
    color: '#8E8377',
    marginTop: 4,
  },
});
