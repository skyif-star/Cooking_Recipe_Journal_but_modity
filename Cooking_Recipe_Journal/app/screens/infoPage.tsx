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
import { useLocalSearchParams, useRouter } from 'expo-router';
import { File } from 'expo-file-system';
import ImageView from 'react-native-image-viewing';
import {
  createTable,
  deleteRecipeById,
  getAllRecipes,
  updateRecipeStatus,
  updateRecipe,
} from '@/app/db/recipes';

type ParsedSections = {
  ingredients: string;
  steps: string;
  personalNotes: string;
};

const parseCombinedNotes = (raw: string): ParsedSections => {
  const text = raw.trim();
  if (!text) {
    return { ingredients: '', steps: '', personalNotes: '' };
  }

  const hasMarkers =
    text.includes('【食材】') ||
    text.includes('【烹調步驟】') ||
    text.includes('【個人備註】');

  if (!hasMarkers) {
    return { ingredients: '', steps: '', personalNotes: text };
  }

  const extract = (label: string) => {
    const regex = new RegExp(`【${label}】\\s*([\\s\\S]*?)(?=\\n*【|$)`);
    const match = text.match(regex);
    return match ? match[1].trim() : '';
  };

  return {
    ingredients: extract('食材'),
    steps: extract('烹調步驟'),
    personalNotes: extract('個人備註'),
  };
};

const FALLBACK_LABELS: Record<string, string> = {
  id: '編號',
  title: '標題',
  cook_time_min: '烹調時長',
  status: '狀態',
  tags: '標籤',
  notes: '備註',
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

  // 原地編輯狀態
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editCookTime, setEditCookTime] = useState('');
  const [editIngredients, setEditIngredients] = useState('');
  const [editSteps, setEditSteps] = useState('');
  const [editPersonalNotes, setEditPersonalNotes] = useState('');

  const itemId = item?.id;
  const imagePath =
    item && typeof item.image_path === 'string' ? item.image_path : null;

  useEffect(() => {
    if (!item) {
      setResolvedImageUri(null);
      return;
    }

    try {
      createTable();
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
    'notes' in displayItem;
  const title =
    typeof displayItem.title === 'string' ? displayItem.title : '詳細資料';
  const tags = Array.isArray(displayItem.tags)
    ? displayItem.tags.map(String)
    : [];
  const cookTimeMin =
    typeof displayItem.cook_time_min === 'number'
      ? displayItem.cook_time_min
      : null;
  const notesRaw =
    typeof displayItem.notes === 'string' ? displayItem.notes : '';
  const sections = parseCombinedNotes(notesRaw);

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
    setEditCookTime(cookTimeMin !== null ? String(cookTimeMin) : '');
    setEditIngredients(sections.ingredients);
    setEditSteps(sections.steps);
    setEditPersonalNotes(sections.personalNotes);
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
  };

  const handleSaveEdit = () => {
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

    const combinedNotes = [
      editIngredients.trim() ? `【食材】\n${editIngredients.trim()}` : '',
      editSteps.trim() ? `【烹調步驟】\n${editSteps.trim()}` : '',
      editPersonalNotes.trim()
        ? `【個人備註】\n${editPersonalNotes.trim()}`
        : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    createTable();
    updateRecipe(Number(itemId), {
      title: trimmedTitle,
      cook_time_min: parsedTime,
      notes: combinedNotes,
    });

    setLatestItem({
      ...displayItem,
      title: trimmedTitle,
      cook_time_min: parsedTime,
      notes: combinedNotes,
    });
    setIsEditing(false);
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
              deleteRecipeById(Number(itemId));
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
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* 頂部照片 / Placeholder（可點擊放大） */}
        <Pressable
          style={styles.heroBox}
          disabled={!resolvedImageUri}
          onPress={() => setZoomVisible(true)}
        >
          {resolvedImageUri ? (
            <Image
              source={{ uri: resolvedImageUri }}
              style={styles.heroImage}
              resizeMode="cover"
            />
          ) : (
            <Text style={styles.heroEmoji}>🍳</Text>
          )}
        </Pressable>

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
        {tags.length > 0 && (
          <View style={styles.tagRow}>
            {tags.map((tag) => (
              <Text key={tag} style={styles.tagBadge}>
                {tag}
              </Text>
            ))}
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

            {/* 烹調時長卡片 */}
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

            {/* 食材卡片 */}
            {(isEditing || sections.ingredients !== '') && (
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
                  <Text style={styles.cardBody}>{sections.ingredients}</Text>
                )}
              </View>
            )}

            {/* 步驟卡片 */}
            {(isEditing || sections.steps !== '') && (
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
                  <Text style={styles.cardBody}>{sections.steps}</Text>
                )}
              </View>
            )}

            {/* 個人備註卡片 */}
            {(isEditing || sections.personalNotes !== '') && (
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
                  <Text style={styles.cardBody}>{sections.personalNotes}</Text>
                )}
              </View>
            )}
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
        images={resolvedImageUri ? [{ uri: resolvedImageUri }] : []}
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
  tagBadge: {
    backgroundColor: '#E8F3E8',
    color: '#3B6E47',
    fontSize: 13,
    fontWeight: '500',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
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
