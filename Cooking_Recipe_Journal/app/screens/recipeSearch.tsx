import React from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet } from 'react-native';
import { Input, InputField, InputSlot } from '@/components/ui/input';

export type RecipeStatus = 'all' | 'pending' | 'tried';

type RecipeSearchProps = {
  keyword: string;
  setKeyword: (text: string) => void;
  selectedTag: string;
  setSelectedTag: (tag: string) => void;
  selectedStatus: RecipeStatus;
  setSelectedStatus: (status: RecipeStatus) => void;
};

const DEFAULT_TAGS = ['全部', '中餐', '甜品', '煲湯', '麵飯'];

const STATUS_TABS: { key: RecipeStatus; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'pending', label: '待嘗試' },
  { key: 'tried', label: '已嘗試' },
];

export default function RecipeSearch({
  keyword,
  setKeyword,
  selectedTag,
  setSelectedTag,
  selectedStatus,
  setSelectedStatus,
}: RecipeSearchProps) {
  return (
    <View style={styles.container}>
      {/* 1. 圓角白底搜尋框 */}
      <Input style={styles.searchBox}>
        <InputSlot style={styles.iconSlot}>
          <Text style={styles.searchEmoji}>🔍</Text>
        </InputSlot>
        <InputField
          placeholder="搜尋菜名或食材"
          placeholderTextColor="#A0958A"
          value={keyword}
          onChangeText={setKeyword}
          returnKeyType="search"
          style={styles.inputText}
        />
        {keyword.length > 0 && (
          <InputSlot style={styles.clearSlot} onPress={() => setKeyword('')}>
            <Text style={styles.clearText}>✕</Text>
          </InputSlot>
        )}
      </Input>

      {/* 2. 分類膠囊列（可橫向滑動） */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tagRow}
      >
        {DEFAULT_TAGS.map((tag) => {
          const isActive = selectedTag === tag;
          return (
            <Pressable
              key={tag}
              onPress={() => setSelectedTag(tag)}
              style={[styles.tagChip, isActive && styles.tagChipActive]}
            >
              <Text style={[styles.tagText, isActive && styles.tagTextActive]}>
                {tag}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* 3. 底線式狀態 Tab 列 */}
      <View style={styles.statusRow}>
        {STATUS_TABS.map((item) => {
          const isActive = selectedStatus === item.key;
          return (
            <Pressable
              key={item.key}
              onPress={() => setSelectedStatus(item.key)}
              style={styles.statusTab}
            >
              <Text
                style={[styles.statusText, isActive && styles.statusTextActive]}
              >
                {item.label}
              </Text>
              <View
                style={[styles.underline, isActive && styles.underlineActive]}
              />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 14,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 6,
  },
  searchBox: {
    height: 48,
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    borderWidth: 0,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  iconSlot: { marginRight: 8 },
  searchEmoji: { fontSize: 16 },
  inputText: { fontSize: 15, color: '#3D3226' },
  clearSlot: { paddingLeft: 8 },
  clearText: { fontSize: 15, color: '#A0958A' },
  tagRow: { flexDirection: 'row', gap: 10 },
  tagChip: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E0D5',
  },
  tagChipActive: { backgroundColor: '#F4B88A', borderColor: '#F4B88A' },
  tagText: { fontSize: 14, color: '#5C5044', fontWeight: '500' },
  tagTextActive: { color: '#3D3226', fontWeight: '700' },
  statusRow: { flexDirection: 'row', gap: 24, paddingLeft: 4 },
  statusTab: { alignItems: 'center', gap: 6 },
  statusText: { fontSize: 16, color: '#8E8377', fontWeight: '600' },
  statusTextActive: { color: '#3D3226', fontWeight: '700' },
  underline: {
    width: '100%',
    height: 3,
    borderRadius: 2,
    backgroundColor: 'transparent',
  },
  underlineActive: { backgroundColor: '#F4B88A' },
});
