import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  Alert,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { RECIPES_DATA, type Recipe } from '@/data/mockRecipes';

const ALL_TAGS = ['中餐', '甜品', '煲湯', '麵飯'];

export default function RecipeAdd() {
  const router = useRouter();

  const [title, setTitle] = useState('');
  const [ingredients, setIngredients] = useState('');
  const [steps, setSteps] = useState('');
  const [cookTime, setCookTime] = useState('');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<'pending' | 'tried'>('pending');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSave = () => {
    if (!title.trim() || !ingredients.trim() || !steps.trim()) {
      Alert.alert('欄位未填完', '請填寫菜名、食材與烹調步驟（* 為必填）。');
      return;
    }

    const now = new Date().toISOString();
    const minutes = parseInt(cookTime.replace(/\D/g, ''), 10) || 0;

    const newRecipe: Recipe = {
      id: Date.now(),
      title: title.trim(),
      image_path: null,
      cook_time_min: minutes,
      status,
      notes: notes.trim(),
      created_at: now,
      updated_at: now,
      tags: selectedTags,
    };

    RECIPES_DATA.push(newRecipe);

    Alert.alert('已儲存', `已新增「${newRecipe.title}」`, [
      { text: '確定', onPress: () => router.back() },
    ]);
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.pageTitle}>新增食譜</Text>

        {/* 菜名 */}
        <Text style={styles.label}>菜名 *</Text>
        <TextInput
          style={styles.input}
          placeholder="例如：番茄炒蛋"
          placeholderTextColor="#9B8F82"
          value={title}
          onChangeText={setTitle}
        />

        {/* 食材 */}
        <Text style={styles.label}>食材 *</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="逐行寫入食材與份量"
          placeholderTextColor="#9B8F82"
          value={ingredients}
          onChangeText={setIngredients}
          multiline
          textAlignVertical="top"
        />

        {/* 烹調步驟 */}
        <Text style={styles.label}>烹調步驟 *</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder={'1. ...\n2. ...\n3. ...'}
          placeholderTextColor="#9B8F82"
          value={steps}
          onChangeText={setSteps}
          multiline
          textAlignVertical="top"
        />

        {/* 烹調時長 */}
        <Text style={styles.label}>烹調時長</Text>
        <TextInput
          style={styles.input}
          placeholder="例如：30 分鐘"
          placeholderTextColor="#9B8F82"
          value={cookTime}
          onChangeText={setCookTime}
          keyboardType="numeric"
        />

        {/* 個人備註 */}
        <Text style={styles.label}>個人備註</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="心得、秘訣、下次要改進的地方"
          placeholderTextColor="#9B8F82"
          value={notes}
          onChangeText={setNotes}
          multiline
          textAlignVertical="top"
        />

        {/* 狀態 */}
        <Text style={styles.label}>狀態</Text>
        <View style={styles.row}>
          <Pressable
            onPress={() => setStatus('pending')}
            style={[
              styles.statusBtn,
              status === 'pending' && styles.statusBtnActive,
            ]}
          >
            <Text
              style={[
                styles.statusText,
                status === 'pending' && styles.statusTextActive,
              ]}
            >
              ⏳ 待嘗試
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setStatus('tried')}
            style={[
              styles.statusBtn,
              status === 'tried' && styles.statusBtnActive,
            ]}
          >
            <Text
              style={[
                styles.statusText,
                status === 'tried' && styles.statusTextActive,
              ]}
            >
              ✅ 已嘗試
            </Text>
          </Pressable>
        </View>

        {/* 標籤（多選） */}
        <Text style={styles.label}>標籤（多選）</Text>
        <View style={styles.tagWrap}>
          {ALL_TAGS.map((tag) => {
            const active = selectedTags.includes(tag);
            return (
              <Pressable
                key={tag}
                onPress={() => toggleTag(tag)}
                style={[styles.tagChip, active && styles.tagChipActive]}
              >
                <Text style={[styles.tagText, active && styles.tagTextActive]}>
                  {tag}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* 相片（預留拍照功能） */}
        <Text style={styles.label}>相片</Text>
        <Pressable
          style={styles.photoBox}
          onPress={() => Alert.alert('提醒', '拍照功能將於下一步接入。')}
        >
          <Text style={styles.photoText}>📷 上傳成品相片（待接入拍照）</Text>
        </Pressable>

        {/* 底部按鈕 */}
        <View style={styles.actionRow}>
          <Pressable style={styles.saveBtn} onPress={handleSave}>
            <Text style={styles.actionBtnText}>儲存</Text>
          </Pressable>
          <Pressable style={styles.cancelBtn} onPress={() => router.back()}>
            <Text style={styles.actionBtnText}>取消</Text>
          </Pressable>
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
  content: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 32,
  },
  pageTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#3D3226',
    marginBottom: 14,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: '#4A4036',
    marginTop: 12,
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E8E0D5',
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: '#3D3226',
  },
  textArea: {
    minHeight: 96,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  statusBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E0D5',
  },
  statusBtnActive: {
    backgroundColor: '#F4B88A',
    borderColor: '#F4B88A',
  },
  statusText: {
    fontSize: 14,
    color: '#5C5044',
    fontWeight: '600',
  },
  statusTextActive: {
    color: '#3D3226',
    fontWeight: '700',
  },
  tagWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tagChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E0D5',
  },
  tagChipActive: {
    backgroundColor: '#F4B88A',
    borderColor: '#F4B88A',
  },
  tagText: {
    fontSize: 14,
    color: '#5C5044',
  },
  tagTextActive: {
    color: '#3D3226',
    fontWeight: '700',
  },
  photoBox: {
    height: 120,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#D8CFC2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoText: {
    fontSize: 14,
    color: '#7A6F63',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 22,
  },
  saveBtn: {
    backgroundColor: '#16A34A',
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 10,
  },
  cancelBtn: {
    backgroundColor: '#6B7280',
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 10,
  },
  actionBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
