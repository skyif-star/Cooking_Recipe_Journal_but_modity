import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Input, InputField, InputSlot } from '@/components/ui/input';
import { createTable, getAllTags } from '@/app/db/recipes';

export type RecipeStatus = 'all' | 'pending' | 'tried';

type RecipeSearchProps = {
  keyword: string;
  setKeyword: (value: string) => void;
  selectedTag: string;
  setSelectedTag: (value: string) => void;
  selectedStatus: RecipeStatus;
  setSelectedStatus: (value: RecipeStatus) => void;
};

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
  const [tags, setTags] = useState<string[]>(['全部']);

  useFocusEffect(
    useCallback(() => {
      createTable();
      const dbTags = getAllTags();
      setTags(['全部', ...dbTags]);

      if (selectedTag !== '全部' && !dbTags.includes(selectedTag)) {
        setSelectedTag('全部');
      }
    }, [selectedTag, setSelectedTag])
  );

  return (
    <View style={styles.container}>
      {/* 搜尋框 */}
      <View style={styles.searchWrap}>
        <Input style={styles.inputBox}>
          <InputSlot style={styles.iconSlot}>
            <Text style={styles.searchIcon}>🔍</Text>
          </InputSlot>
          <InputField
            placeholder="搜尋菜名或備註..."
            value={keyword}
            onChangeText={setKeyword}
            style={styles.inputField}
          />
          {keyword.length > 0 && (
            <InputSlot style={styles.clearSlot}>
              <Pressable onPress={() => setKeyword('')}>
                <Text style={styles.clearText}>✕</Text>
              </Pressable>
            </InputSlot>
          )}
        </Input>
      </View>

      {/* 標籤篩選（來自 SQLite tags 表） */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tagRow}
      >
        {tags.map((tag) => {
          const active = selectedTag === tag;
          return (
            <Pressable
              key={tag}
              style={[styles.tagChip, active && styles.tagChipActive]}
              onPress={() => setSelectedTag(tag)}
            >
              <Text style={[styles.tagText, active && styles.tagTextActive]}>
                {tag}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* 狀態分頁 */}
      <View style={styles.statusRow}>
        {STATUS_TABS.map((tab) => {
          const active = selectedStatus === tab.key;
          return (
            <Pressable
              key={tab.key}
              style={[styles.statusTab, active && styles.statusTabActive]}
              onPress={() => setSelectedStatus(tab.key)}
            >
              <Text
                style={[styles.statusText, active && styles.statusTextActive]}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: 8,
    gap: 10,
  },
  searchWrap: {
    paddingHorizontal: 16,
  },
  inputBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#E5DCCE',
    height: 44,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  iconSlot: {
    marginRight: 6,
  },
  searchIcon: {
    fontSize: 15,
  },
  inputField: {
    fontSize: 14,
    color: '#3D3226',
  },
  clearSlot: {
    paddingLeft: 8,
  },
  clearText: {
    fontSize: 14,
    color: '#8C7A6B',
  },
  tagRow: {
    paddingHorizontal: 16,
    gap: 8,
  },
  tagChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
  },
  tagChipActive: {
    backgroundColor: '#6E7F5B',
  },
  tagText: {
    fontSize: 13,
    color: '#5C4F40',
    fontWeight: '500',
  },
  tagTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  statusRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#887e6e',
    paddingHorizontal: 16,
  },
  statusTab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  statusTabActive: {
    borderBottomColor: '#6E7F5B',
  },
  statusText: {
    fontSize: 14,
    color: '#78685a',
    fontWeight: '500',
  },
  statusTextActive: {
    color: '#3D3226',
    fontWeight: '700',
  },
});
