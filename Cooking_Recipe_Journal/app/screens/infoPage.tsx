import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Pressable,
  Image,
  StyleSheet,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { File } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import ImageView from 'react-native-image-viewing';
import {
  createTable,
  deleteRecipeById,
  getAllRecipes,
  getAllTags,
  updateRecipeStatus,
  updateRecipe,
} from '@/app/db/recipes';
import {
  copyMediaPermanently,
  deleteMediaPermanently,
} from '@/utils/media';

const deleteUnreferencedMedia = (uris: (string | null)[]) => {
  const referencedUris = new Set<string>();
  for (const recipe of getAllRecipes()) {
    if (recipe.image_path) referencedUris.add(recipe.image_path);
    if (recipe.video_path) referencedUris.add(recipe.video_path);
  }

  const uniqueUris = new Set(uris.filter((uri): uri is string => uri !== null));
  for (const uri of uniqueUris) {
    if (!referencedUris.has(uri)) {
      deleteMediaPermanently(uri);
    }
  }
};

const FALLBACK_LABELS: Record<string, string> = {
  id: '編號',
  title: '標題',
  cook_time_min: '烹調時長',
  status: '狀態',
  tags: '標籤',
  ingredients: '食材',
  steps: '烹調步驟',
  personal_notes: '個人備註',
  created_at: '建立時間',
  updated_at: '更新時間',
};

export default function InfoPage() {
  const router = useRouter();
  const { data } = useLocalSearchParams<{ data?: string }>();

  let item: Record<string, unknown> | null = null;
  if (data) {
    try {
      item = JSON.parse(data);
    } catch (e) {
      console.error('infoPage JSON parse error:', e);
    }
  }

  const initialStatus: 'tried' | 'pending' =
    item && item.status === 'tried' ? 'tried' : 'pending';

  const [resolvedImageUri, setResolvedImageUri] = useState<string | null>(null);
  const [currentStatus, setCurrentStatus] = useState<'tried' | 'pending'>(
    initialStatus
  );
  const [latestItem, setLatestItem] = useState<Record<string, unknown> | null>(
    item
  );
  const [zoomVisible, setZoomVisible] = useState(false);
  const [allTags, setAllTags] = useState<string[]>([]);

  // 原地編輯狀態
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editImageUri, setEditImageUri] = useState<string | null>(null);
  const [editTags, setEditTags] = useState<string[]>([]);
  const [editCookTime, setEditCookTime] = useState('');
  const [editIngredients, setEditIngredients] = useState('');
  const [editSteps, setEditSteps] = useState('');
  const [editPersonalNotes, setEditPersonalNotes] = useState('');

  const itemId = item?.id;
  const imagePath =
    item && typeof item.image_path === 'string' ? item.image_path : null;
  const title =
    typeof latestItem?.title === 'string'
      ? latestItem.title
      : typeof item?.title === 'string'
        ? item.title
        : '詳細資料';

  useEffect(() => {
    if (!item) {
      setResolvedImageUri(null);
      return;
    }

    try {
      createTable();
      setAllTags(getAllTags());
      let dbImageUri = imagePath;

      if (itemId !== undefined && itemId !== null) {
        const latest = getAllRecipes().find((r) => r.id === Number(itemId));
        if (latest) {
          if (latest.image_path) dbImageUri = latest.image_path;
          setCurrentStatus(latest.status);
          setLatestItem(latest as unknown as Record<string, unknown>);
        }
      }

      if (dbImageUri) {
        const photoFile = new File(dbImageUri);
        console.log('infoPage photo path:', dbImageUri, 'exists:', photoFile.exists);
        setResolvedImageUri(photoFile.exists ? dbImageUri : null);
      } else {
        setResolvedImageUri(null);
      }
    } catch (e) {
      console.log('Check media file error:', e);
      setResolvedImageUri(imagePath);
    }
  }, [imagePath, itemId]);

  if (!item) {
    return (
      <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
        <Stack.Screen
        options={{
          title,
          headerStyle: { backgroundColor: '#8B6A4B' },
          headerTintColor: '#FFFFFF',
          headerTitleStyle: { color: '#FFFFFF', fontWeight: '700' },
        }}
      />
        <View style={styles.emptyWrap}>
          <Text style={styles.emptyText}>沒有收到任何資料。</Text>
          <Pressable style={styles.bottomBtn} onPress={() => router.back()}>
            <Text style={styles.bottomBtnText}>返回</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const displayItem = latestItem ?? item;
  const isRecipe =
    'cook_time_min' in displayItem ||
    'status' in displayItem ||
    'ingredients' in displayItem ||
    'steps' in displayItem ||
    'personal_notes' in displayItem;
  const tags = Array.isArray(displayItem.tags)
    ? displayItem.tags.map(String)
    : [];
  const cookTimeMin =
    typeof displayItem.cook_time_min === 'number'
      ? displayItem.cook_time_min
      : null;
  const ingredients =
    typeof displayItem.ingredients === 'string' ? displayItem.ingredients : '';
  const steps = typeof displayItem.steps === 'string' ? displayItem.steps : '';
  const personalNotes =
    typeof displayItem.personal_notes === 'string'
      ? displayItem.personal_notes
      : '';
  const editableTags = [...new Set([...allTags, ...tags])];
  const displayImageUri = isEditing
    ? editImageUri ?? resolvedImageUri
    : resolvedImageUri;

  const fallbackEntries = Object.entries(displayItem).filter(
    ([key]) => !['title', 'image_path', 'video_path', 'tags'].includes(key)
  );

  const handleToggleStatus = () => {
    if (itemId === undefined || itemId === null) {
      Alert.alert('無法更新', '這筆資料缺少編號（id）。');
      return;
    }

    const nextStatus = currentStatus === 'tried' ? 'pending' : 'tried';
    try {
      createTable();
      updateRecipeStatus(Number(itemId), nextStatus);
      setCurrentStatus(nextStatus);
    } catch (e) {
      console.error('Update status error:', e);
      Alert.alert('更新失敗', String(e));
    }
  };

  const handleStartEdit = () => {
    setEditTitle(title);
    setEditImageUri(null);
    setEditTags(tags);
    setEditCookTime(cookTimeMin !== null ? String(cookTimeMin) : '');
    setEditIngredients(ingredients);
    setEditSteps(steps);
    setEditPersonalNotes(personalNotes);
    setIsEditing(true);
  };

  const toggleEditTag = (tag: string) => {
    setEditTags((current) =>
      current.includes(tag)
        ? current.filter((value) => value !== tag)
        : [...current, tag]
    );
  };

  const choosePhoto = async (source: 'camera' | 'library') => {
    try {
      if (source === 'camera') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          Alert.alert('需要權限', '請允許相機權限才能拍照。');
          return;
        }
      }

      const result =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync({
              mediaTypes: ['images'],
              quality: 0.8,
            })
          : await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ['images'],
              quality: 0.8,
            });

      if (!result.canceled && result.assets[0]) {
        setEditImageUri(result.assets[0].uri);
      }
    } catch (e) {
      console.error('Choose recipe photo error:', e);
      Alert.alert('選擇照片失敗', String(e));
    }
  };

  const openPhotoSource = () => {
    Alert.alert('更換食譜照片', '請選擇照片來源', [
      { text: '拍照', onPress: () => choosePhoto('camera') },
      { text: '從相簿選擇', onPress: () => choosePhoto('library') },
      { text: '取消', style: 'cancel' },
    ]);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
  };

  const handleSaveEdit = async () => {
    const trimmedTitle = editTitle.trim();
    if (!trimmedTitle) {
      Alert.alert('請輸入標題', '食譜標題不能留空。');
      return;
    }

    const parsedTime = editCookTime.trim()
      ? Number(editCookTime.trim())
      : null;
    if (parsedTime !== null && Number.isNaN(parsedTime)) {
      Alert.alert('格式錯誤', '烹調時長請輸入數字（分鐘）。');
      return;
    }

    if (itemId === undefined || itemId === null) {
      Alert.alert('無法更新', '這筆資料缺少編號（id）。');
      return;
    }

    let copiedImagePath: string | null = null;
    try {
      const oldImagePath =
        typeof displayItem.image_path === 'string'
          ? displayItem.image_path
          : null;
      const imagePath = editImageUri
        ? (copiedImagePath = await copyMediaPermanently(
            editImageUri,
            'photo'
          ))
        : oldImagePath;

      createTable();
      updateRecipe(Number(itemId), {
        title: trimmedTitle,
        image_path: imagePath,
        cook_time_min: parsedTime,
        tags: editTags,
        ingredients: editIngredients.trim(),
        steps: editSteps.trim(),
        personal_notes: editPersonalNotes.trim(),
      });

      setLatestItem({
        ...displayItem,
        title: trimmedTitle,
        image_path: imagePath,
        cook_time_min: parsedTime,
        tags: editTags,
        ingredients: editIngredients.trim(),
        steps: editSteps.trim(),
        personal_notes: editPersonalNotes.trim(),
      });
      if (editImageUri) {
        setResolvedImageUri(imagePath);
      }
      setEditImageUri(null);
      setIsEditing(false);

      if (oldImagePath && oldImagePath !== imagePath) {
        try {
          deleteUnreferencedMedia([oldImagePath]);
        } catch (e) {
          console.error('Delete replaced recipe photo error:', e);
          Alert.alert('食譜已更新，但舊照片未能清理', String(e));
        }
      }
    } catch (e) {
      if (copiedImagePath) {
        try {
          deleteMediaPermanently(copiedImagePath);
        } catch (cleanupError) {
          console.error('Cleanup failed photo copy error:', cleanupError);
        }
      }
      console.error('Update recipe error:', e);
      Alert.alert('儲存失敗', String(e));
    }
  };

  const handleDelete = () => {
    if (itemId === undefined || itemId === null) {
      Alert.alert('無法刪除', '這筆資料缺少編號（id）。');
      return;
    }

    Alert.alert(
      '刪除確認',
      `確定要刪除「${title}」嗎？刪除後將無法復原。`,
      [
        {
          text: '取消',
          style: 'cancel',
        },
        {
          text: '刪除',
          style: 'destructive',
          onPress: () => {
            try {
              createTable();
              const mediaPaths = [displayItem.image_path, displayItem.video_path]
                .filter((path): path is string => typeof path === 'string');
              deleteRecipeById(Number(itemId));
              try {
                deleteUnreferencedMedia(mediaPaths);
              } catch (e) {
                console.error('Delete recipe media error:', e);
                Alert.alert('食譜已刪除，但部分媒體檔案未能清理', String(e));
              }
              console.log('Deleted recipe id:', Number(itemId));
              router.back();
            } catch (e) {
              console.error('Delete recipe error:', e);
              Alert.alert('刪除失敗', String(e));
            }
          },
        },
      ]
    );
  };

  const isTried = currentStatus === 'tried';

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <Stack.Screen
        options={{
          title,
          headerStyle: { backgroundColor: '#8B6A4B' },
          headerTintColor: '#FFFFFF',
          headerTitleStyle: { color: '#FFFFFF', fontWeight: '700' },
        }}
      />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* 頂部照片 / Placeholder（可點擊放大） */}
        <Pressable
          style={styles.heroBox}
          disabled={!displayImageUri}
          onPress={() => setZoomVisible(true)}
        >
          {displayImageUri ? (
            <Image
              source={{ uri: displayImageUri }}
              style={styles.heroImage}
              resizeMode="cover"
            />
          ) : (
            <Text style={styles.heroEmoji}>🍳</Text>
          )}
        </Pressable>
        {isEditing && (
          <Pressable style={styles.changePhotoBtn} onPress={openPhotoSource}>
            <Text style={styles.changePhotoText}>
              {displayImageUri ? '更換照片' : '新增照片'}
            </Text>
          </Pressable>
        )}

        {/* 標題 */}
        {isEditing ? (
          <TextInput
            style={[styles.title, styles.inputBox]}
            value={editTitle}
            onChangeText={setEditTitle}
            placeholder="輸入食譜標題"
          />
        ) : (
          <Text style={styles.title}>{title}</Text>
        )}

        {/* 綠色標籤列 */}
        {isEditing && <Text style={styles.editTagsLabel}>標籤（多選）</Text>}
        {(isEditing || tags.length > 0) && (
          <View style={styles.tagRow}>
            {(isEditing ? editableTags : tags).map((tag) =>
              isEditing ? (
                <Pressable
                  key={tag}
                  style={[
                    styles.editTagChip,
                    editTags.includes(tag) && styles.editTagChipSelected,
                  ]}
                  onPress={() => toggleEditTag(tag)}
                >
                  <Text
                    style={[
                      styles.editTagText,
                      editTags.includes(tag) && styles.editTagTextSelected,
                    ]}
                  >
                    {tag}
                  </Text>
                </Pressable>
              ) : (
                <Text key={tag} style={styles.tagBadge}>
                  {tag}
                </Text>
              )
            )}
            {isEditing && editableTags.length === 0 && (
              <Text style={styles.emptyTagsText}>目前沒有可選標籤</Text>
            )}
          </View>
        )}

        {isRecipe ? (
          <>
            {/* 同一列：左側狀態膠囊 + 右側編輯 / 取消與儲存按鈕 */}
            <View style={styles.statusRow}>
              <Pressable
                style={[
                  styles.statusPill,
                  isTried ? styles.statusPillTried : styles.statusPillPending,
                ]}
                onPress={handleToggleStatus}
              >
                <Text
                  style={[
                    styles.statusText,
                    isTried ? styles.statusTextTried : styles.statusTextPending,
                  ]}
                >
                  {isTried
                    ? '✓ 已嘗試（點擊改為待嘗試）'
                    : '○ 待嘗試（點擊標記已嘗試）'}
                </Text>
              </Pressable>

              {isEditing ? (
                <View style={styles.editActions}>
                  <Pressable
                    style={styles.cancelPill}
                    onPress={handleCancelEdit}
                  >
                    <Text style={styles.cancelPillText}>取消</Text>
                  </Pressable>
                  <Pressable style={styles.savePill} onPress={handleSaveEdit}>
                    <Text style={styles.savePillText}>儲存</Text>
                  </Pressable>
                </View>
              ) : (
                <Pressable style={styles.editPill} onPress={handleStartEdit}>
                  <Text style={styles.editPillText}>編輯</Text>
                </Pressable>
              )}
            </View>

            {/* 1. 烹調時長卡片 */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>🕒 烹調時長</Text>
              {isEditing ? (
                <TextInput
                  style={[styles.cardBody, styles.inputBox]}
                  value={editCookTime}
                  onChangeText={setEditCookTime}
                  keyboardType="numeric"
                  placeholder="輸入分鐘數"
                />
              ) : (
                <Text style={styles.cardBody}>
                  {cookTimeMin !== null ? `${cookTimeMin} 分鐘` : '（未填寫）'}
                </Text>
              )}
            </View>

            {/* 2. 食材卡片 */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>食材</Text>
              {isEditing ? (
                <TextInput
                  style={[
                    styles.cardBody,
                    styles.inputBox,
                    styles.multilineInput,
                  ]}
                  value={editIngredients}
                  onChangeText={setEditIngredients}
                  multiline
                  textAlignVertical="top"
                  placeholder="輸入食材..."
                />
              ) : (
                <Text style={styles.cardBody}>
                  {ingredients !== '' ? ingredients : '（未填寫）'}
                </Text>
              )}
            </View>

            {/* 3. 步驟卡片 */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>步驟</Text>
              {isEditing ? (
                <TextInput
                  style={[
                    styles.cardBody,
                    styles.inputBox,
                    styles.multilineInput,
                  ]}
                  value={editSteps}
                  onChangeText={setEditSteps}
                  multiline
                  textAlignVertical="top"
                  placeholder="輸入烹調步驟..."
                />
              ) : (
                <Text style={styles.cardBody}>
                  {steps !== '' ? steps : '（未填寫）'}
                </Text>
              )}
            </View>

            {/* 4. 個人備註卡片 */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>個人備註</Text>
              {isEditing ? (
                <TextInput
                  style={[
                    styles.cardBody,
                    styles.inputBox,
                    styles.multilineInput,
                  ]}
                  value={editPersonalNotes}
                  onChangeText={setEditPersonalNotes}
                  multiline
                  textAlignVertical="top"
                  placeholder="輸入個人備註..."
                />
              ) : (
                <Text style={styles.cardBody}>
                  {personalNotes !== '' ? personalNotes : '（未填寫）'}
                </Text>
              )}
            </View>
          </>
        ) : (
          /* 其他非食譜資料：自動逐列顯示 */
          fallbackEntries.map(([key, value]) => (
            <View key={key} style={styles.card}>
              <Text style={styles.cardTitle}>
                {FALLBACK_LABELS[key] ?? key}
              </Text>
              <Text style={styles.cardBody}>
                {value === null || value === undefined || value === ''
                  ? '（無）'
                  : Array.isArray(value)
                    ? value.join('、')
                    : typeof value === 'object'
                      ? JSON.stringify(value, null, 2)
                      : String(value)}
              </Text>
            </View>
          ))
        )}

        {/* 底部操作按鈕列 */}
        <View style={styles.actionRow}>
          <Pressable
            style={[styles.bottomBtn, styles.actionBtn]}
            onPress={() => router.back()}
          >
            <Text style={styles.bottomBtnText}>返回</Text>
          </Pressable>

          {isRecipe && (
            <Pressable
              style={[styles.deleteBtn, styles.actionBtn]}
              onPress={handleDelete}
            >
              <Text style={styles.deleteBtnText}>刪除</Text>
            </Pressable>
          )}
        </View>
      </ScrollView>

      <ImageView
        images={displayImageUri ? [{ uri: displayImageUri }] : []}
        imageIndex={0}
        visible={zoomVisible}
        onRequestClose={() => setZoomVisible(false)}
      />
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
    paddingBottom: 28,
    gap: 12,
  },
  heroBox: {
    width: '100%',
    height: 190,
    backgroundColor: '#FBEAD4',
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  changePhotoBtn: {
    alignSelf: 'flex-start',
    backgroundColor: '#F4B88A',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  changePhotoText: {
    color: '#3D3226',
    fontSize: 14,
    fontWeight: '700',
  },
  heroEmoji: {
    fontSize: 64,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#3D3226',
    marginTop: 4,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  editTagsLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#5C5044',
  },
  tagBadge: {
    backgroundColor: '#E8F3E8',
    color: '#3B6E47',
    fontSize: 13,
    fontWeight: '500',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  editTagChip: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D6CBBF',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  editTagChipSelected: {
    backgroundColor: '#E8F3E8',
    borderColor: '#3B6E47',
  },
  editTagText: {
    color: '#5C5044',
    fontSize: 13,
  },
  editTagTextSelected: {
    color: '#3B6E47',
    fontWeight: '700',
  },
  emptyTagsText: {
    color: '#8E8377',
    fontSize: 13,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  statusPill: {
    flexShrink: 1,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusPillTried: {
    backgroundColor: '#E8F3E8',
    borderColor: '#3B6E47',
  },
  statusPillPending: {
    backgroundColor: '#FFF3EB',
    borderColor: '#B45A2B',
  },
  statusText: {
    fontSize: 13,
    fontWeight: '700',
  },
  statusTextTried: {
    color: '#3B6E47',
  },
  statusTextPending: {
    color: '#B45A2B',
  },
  editActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  editPill: {
    backgroundColor: '#FFFFFF',
    borderColor: '#D6CBBF',
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  editPillText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#5C5044',
  },
  cancelPill: {
    backgroundColor: '#EFEAE3',
    borderColor: '#D6CBBF',
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  cancelPillText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#5C5044',
  },
  savePill: {
    backgroundColor: '#3B6E47',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  savePillText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    gap: 6,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#5C5044',
  },
  cardBody: {
    fontSize: 15,
    color: '#3D3226',
    lineHeight: 23,
  },
  inputBox: {
    backgroundColor: '#FAF7F2',
    borderColor: '#D6CBBF',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  multilineInput: {
    minHeight: 88,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 6,
  },
  actionBtn: {
    flex: 1,
    marginTop: 0,
  },
  bottomBtn: {
    backgroundColor: '#F4B88A',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 6,
  },
  bottomBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#3D3226',
  },
  deleteBtn: {
    backgroundColor: '#FBE4E4',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  deleteBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#B42318',
  },
  emptyWrap: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
    gap: 16,
  },
  emptyText: {
    textAlign: 'center',
    fontSize: 15,
    color: '#8E8377',
  },
});
