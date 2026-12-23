import React, { useCallback, useState } from 'react';
import {View,Text,TextInput,Pressable,FlatList,Alert,StyleSheet} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import {createTable,getAllTags,addTag,renameTag,deleteTag,countRecipesByTag,} from '@/app/db/recipes';

export default function EditTypes() {
  const router = useRouter();
  const [tags, setTags] = useState<string[]>([]);
  const [newTag, setNewTag] = useState('');
  const [editingTag, setEditingTag] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState('');

  const loadTags = useCallback(() => {
    createTable();
    setTags(getAllTags());
  }, []);

  useFocusEffect(loadTags);

  // 新增標籤
  const handleAdd = () => {
    const trimmed = newTag.trim();
    if (!trimmed) {
      Alert.alert('提醒', '請輸入標籤名稱。');
      return;
    }
    if (tags.includes(trimmed)) {
      Alert.alert('重複標籤', `「${trimmed}」已經存在了。`);
      return;
    }
    addTag(trimmed);
    setNewTag('');
    loadTags();
  };

  // 開始編輯
  const startEdit = (tag: string) => {
    setEditingTag(tag);
    setEditingValue(tag);
  };

  // 儲存改名
  const handleSaveEdit = () => {
    const trimmed = editingValue.trim();
    if (!trimmed) {
      Alert.alert('提醒', '標籤名稱不能空白。');
      return;
    }
    if (trimmed !== editingTag && tags.includes(trimmed)) {
      Alert.alert('重複標籤', `「${trimmed}」已經存在了。`);
      return;
    }
    if (editingTag && trimmed !== editingTag) {
      renameTag(editingTag, trimmed);
      loadTags();
    }
    setEditingTag(null);
    setEditingValue('');
  };

  // 刪除標籤（若該標籤下已有食譜，跳出筆數警告確認）
  const handleDelete = (tag: string) => {
    const count = countRecipesByTag(tag);

    const message =
      count > 0
        ? `「${tag}」目前有 ${count} 道食譜使用中。\n刪除後會從這些食譜中移除此標籤，確定要刪除嗎？`
        : `確定要刪除「${tag}」嗎？`;

    Alert.alert(count > 0 ? '⚠️ 標籤尚有資料' : '刪除標籤', message, [
      { text: '取消', style: 'cancel' },
      {
        text: '確定刪除',
        style: 'destructive',
        onPress: () => {
          deleteTag(tag);
          loadTags();
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.pageTitle}>標籤管理</Text>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.backText}>返回</Text>
        </Pressable>
      </View>

      {/* 新增標籤輸入區 */}
      <View style={styles.addRow}>
        <TextInput
          style={styles.input}
          placeholder="輸入新標籤（例如：日式）"
          placeholderTextColor="#9B8F82"
          value={newTag}
          onChangeText={setNewTag}
          onSubmitEditing={handleAdd}
          returnKeyType="done"
        />
        <Pressable style={styles.addBtn} onPress={handleAdd}>
          <Text style={styles.addBtnText}>新增</Text>
        </Pressable>
      </View>

      {/* 標籤列表（含食譜數量） */}
      <FlatList
        data={tags}
        keyExtractor={(item) => item}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<Text style={styles.empty}>目前沒有任何標籤</Text>}
        renderItem={({ item }) => {
          const isEditing = editingTag === item;
          const usedCount = countRecipesByTag(item);

          return (
            <View style={styles.tagCard}>
              {isEditing ? (
                <TextInput
                  style={styles.editInput}
                  value={editingValue}
                  onChangeText={setEditingValue}
                  autoFocus
                />
              ) : (
                <View style={styles.tagInfo}>
                  <Text style={styles.tagName}>🏷️ {item}</Text>
                  <Text style={styles.tagCount}>{usedCount} 道食譜</Text>
                </View>
              )}

              <View style={styles.btnGroup}>
                {isEditing ? (
                  <>
                    <Pressable style={styles.saveBtn} onPress={handleSaveEdit}>
                      <Text style={styles.saveBtnText}>儲存</Text>
                    </Pressable>
                    <Pressable
                      style={styles.cancelBtn}
                      onPress={() => setEditingTag(null)}
                    >
                      <Text style={styles.cancelBtnText}>取消</Text>
                    </Pressable>
                  </>
                ) : (
                  <>
                    <Pressable
                      style={styles.editBtn}
                      onPress={() => startEdit(item)}
                    >
                      <Text style={styles.editBtnText}>編輯</Text>
                    </Pressable>
                    <Pressable
                      style={styles.deleteBtn}
                      onPress={() => handleDelete(item)}
                    >
                      <Text style={styles.deleteBtnText}>刪除</Text>
                    </Pressable>
                  </>
                )}
              </View>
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
    color: '#3D3226' 
  },
  backText: {
  fontSize: 15, 
  color: '#7A6F63', 
  fontWeight: '600' 
  },
  addRow: { 
  flexDirection: 'row', 
  gap: 10, 
  marginBottom: 16 
  },
  input: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E8E0D5',
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    color: '#3D3226',
  },
  addBtn: {
    backgroundColor: '#F4B88A',
    borderRadius: 12,
    paddingHorizontal: 18,
    justifyContent: 'center',
  },
  addBtnText: { 
  color: '#3D3226', 
  fontWeight: '700', 
  fontSize: 15 
  },
  list: { 
  gap: 10, 
  paddingBottom: 24 
  },
  tagCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: 8,
  },
  tagInfo: { 
    flex: 1, 
    gap: 2 
  },
  tagName: {
    fontSize: 16, 
    color: '#3D3226', 
    fontWeight: '600'
  },
  tagCount: { 
  fontSize: 12, 
  color: '#8E8377' 
  },
  editInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#E8E0D5',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 15,
    color: '#3D3226',
  },
  btnGroup: { 
  flexDirection: 'row', 
  gap: 6 
  },
  editBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#E8F3E8',
  },
  editBtnText: { 
    color: '#3B6E47', 
    fontSize: 13, 
    fontWeight: '600' 
  },
  saveBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#16A34A',
  },
  saveBtnText: { 
    color: '#FFFFFF', 
    fontSize: 13, 
    fontWeight: '600' 
  },
  cancelBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#E5E7EB',
  },
  cancelBtnText: { 
    color: '#374151', 
    fontSize: 13, 
    fontWeight: '600' 
  },
  deleteBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#FEE2E2',
  },
  deleteBtnText: { color: '#B91C1C', fontSize: 13, fontWeight: '600' },
  deleteBtnText: { 
    color: '#B91C1C', 
    fontSize: 13, 
    fontWeight: '600' 
  },
  empty: { 
    textAlign: 'center', 
    color: '#8E8377', 
    marginTop: 40 
  },
});
