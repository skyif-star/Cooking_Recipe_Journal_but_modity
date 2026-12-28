import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  FlatList,
  Alert,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, useFocusEffect, useRouter } from 'expo-router';
import {
  createTable,
  getAllTags,
  addTag,
  renameTag,
  deleteTag,
  countRecipesByTag,
} from '@/app/db/recipes';

export default function EditTags() {
  const router = useRouter();
  const [tags, setTags] = useState<string[]>([]);
  const [query, setQuery] = useState('');
  const [editingTag, setEditingTag] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState('');

  const loadTags = useCallback(() => {
    createTable();
    setTags(getAllTags());
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadTags();
    }, [loadTags])
  );

  const trimmed = query.trim();
  const lowerQuery = trimmed.toLowerCase();

  // 篩選完全符合或包含關鍵字（相近）的標籤
  const filteredTags = trimmed
    ? tags.filter((t) => t.toLowerCase().includes(lowerQuery))
    : tags;

  // 是否已有「完全一致」的標籤（沒有才顯示新增按鈕）
  const hasExactMatch =
    trimmed.length > 0 &&
    tags.some((t) => t.trim().toLowerCase() === lowerQuery);

  const showAddButton = trimmed.length > 0 && !hasExactMatch;

  const handleAdd = () => {
    if (!trimmed) return;
    try {
      addTag(trimmed);
      setQuery('');
      loadTags();
    } catch (e) {
      Alert.alert('新增失敗', String(e));
    }
  };

  const startEdit = (tag: string) => {
    setEditingTag(tag);
    setEditingValue(tag);
  };

  const handleSaveEdit = () => {
    const nextName = editingValue.trim();
    if (!editingTag) return;
    if (!nextName) {
      Alert.alert('提醒', '標籤名稱不能空白。');
      return;
    }
    if (
      nextName !== editingTag &&
      tags.some((t) => t.toLowerCase() === nextName.toLowerCase())
    ) {
      Alert.alert('重複標籤', `「${nextName}」已經存在了。`);
      return;
    }

    try {
      renameTag(editingTag, nextName);
      setEditingTag(null);
      setEditingValue('');
      loadTags();
    } catch (e) {
      Alert.alert('修改失敗', String(e));
    }
  };

  const handleDelete = (tag: string) => {
    const usedCount = countRecipesByTag(tag);
    const message =
      usedCount > 0
        ? `目前有 ${usedCount} 道食譜正在使用「${tag}」，刪除後會一併從這些食譜中移除。確定要刪除嗎？`
        : `確定要刪除「${tag}」嗎？`;

    Alert.alert('刪除標籤', message, [
      { text: '取消', style: 'cancel' },
      {
        text: '刪除',
        style: 'destructive',
        onPress: () => {
          try {
            deleteTag(tag);
            if (editingTag === tag) {
              setEditingTag(null);
              setEditingValue('');
            }
            loadTags();
          } catch (e) {
            Alert.alert('刪除失敗', String(e));
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <Stack.Screen options={{ title: '標籤管理' }} />
      {/* 標題列 */}
      <View style={styles.header}>
        <Text style={styles.pageTitle}>標籤管理</Text>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.backText}>返回</Text>
        </Pressable>
      </View>

      {/* 智慧搜尋列（無完全符合時自動顯示新增按鈕） */}
      <View style={styles.searchSection}>
        <View style={styles.searchBox}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="搜尋或輸入新標籤..."
            placeholderTextColor="#9B8F82"
            value={query}
            onChangeText={setQuery}
            returnKeyType="done"
            onSubmitEditing={() => {
              if (showAddButton) handleAdd();
            }}
          />
          {query.length > 0 && (
            <Pressable
              onPress={() => setQuery('')}
              hitSlop={8}
              style={styles.clearBtn}
            >
              <Text style={styles.clearText}>✕</Text>
            </Pressable>
          )}
        </View>

        {showAddButton && (
          <Pressable style={styles.addBanner} onPress={handleAdd}>
            <Text style={styles.addBannerText}>＋ 新增標籤「{trimmed}」</Text>
          </Pressable>
        )}

        <Text style={styles.countHint}>
          {trimmed
            ? `符合 ${filteredTags.length} 個標籤（共 ${tags.length} 個）`
            : `共 ${tags.length} 個標籤`}
        </Text>
      </View>

      {/* 標籤列表 */}
      <FlatList
        data={filteredTags}
        keyExtractor={(item) => item}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>
              {trimmed
                ? `找不到「${trimmed}」，點上方按鈕即可新增`
                : '目前還沒有任何標籤，在上方輸入即可新增'}
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const isEditing = editingTag === item;
          const usedCount = countRecipesByTag(item);

          return (
            <View style={styles.card}>
              {isEditing ? (
                <View style={styles.editRow}>
                  <TextInput
                    style={styles.editInput}
                    value={editingValue}
                    onChangeText={setEditingValue}
                    autoFocus
                    placeholderTextColor="#9B8F82"
                  />
                  <Pressable style={styles.saveMiniBtn} onPress={handleSaveEdit}>
                    <Text style={styles.saveMiniText}>儲存</Text>
                  </Pressable>
                  <Pressable
                    style={styles.cancelMiniBtn}
                    onPress={() => {
                      setEditingTag(null);
                      setEditingValue('');
                    }}
                  >
                    <Text style={styles.cancelMiniText}>取消</Text>
                  </Pressable>
                </View>
              ) : (
                <View style={styles.itemRow}>
                  <View style={styles.itemInfo}>
                    <Text style={styles.tagName}>{item}</Text>
                    <Text style={styles.usageBadge}>{usedCount} 道食譜</Text>
                  </View>

                  <View style={styles.actionRow}>
                    <Pressable
                      style={styles.editBtn}
                      onPress={() => startEdit(item)}
                    >
                      <Text style={styles.editBtnText}>改名</Text>
                    </Pressable>
                    <Pressable
                      style={styles.deleteBtn}
                      onPress={() => handleDelete(item)}
                    >
                      <Text style={styles.deleteBtnText}>刪除</Text>
                    </Pressable>
                  </View>
                </View>
              )}
            </View>
          );
        }}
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
    fontWeight: '600',
    color: '#5C5044',
  },
  searchSection: {
    paddingHorizontal: 16,
    gap: 10,
    marginBottom: 8,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E8E0D5',
    paddingHorizontal: 12,
    height: 46,
  },
  searchIcon: {
    fontSize: 15,
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: '#3D3226',
    paddingVertical: 0,
  },
  clearBtn: {
    paddingLeft: 8,
  },
  clearText: {
    fontSize: 14,
    color: '#9B8F82',
    fontWeight: '600',
  },
  addBanner: {
    backgroundColor: '#F4B88A',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  addBannerText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#3D3226',
  },
  countHint: {
    fontSize: 12,
    color: '#8E8377',
    paddingHorizontal: 2,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 28,
    gap: 10,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E8E0D5',
    padding: 12,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  itemInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  tagName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#3D3226',
  },
  usageBadge: {
    fontSize: 12,
    color: '#3B6E47',
    backgroundColor: '#E8F3E8',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    overflow: 'hidden',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  editBtn: {
    backgroundColor: '#FBEAD4',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  editBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#5C5044',
  },
  deleteBtn: {
    backgroundColor: '#FBE4E4',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  deleteBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#B42318',
  },
  editRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  editInput: {
    flex: 1,
    backgroundColor: '#F5EFE6',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E8E0D5',
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 15,
    color: '#3D3226',
  },
  saveMiniBtn: {
    backgroundColor: '#16A34A',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  saveMiniText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  cancelMiniBtn: {
    backgroundColor: '#E8E0D5',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  cancelMiniText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#5C5044',
  },
  emptyBox: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: '#8E8377',
    textAlign: 'center',
  },
});
