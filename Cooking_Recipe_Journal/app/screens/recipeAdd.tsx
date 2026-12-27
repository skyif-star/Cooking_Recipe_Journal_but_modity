import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  Alert,
  Image,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Directory, File, Paths } from 'expo-file-system';
import { useVideoPlayer, VideoView } from 'expo-video';
import {
  addRecipe,
  addTag,
  createTable,
  getAllTags,
} from '@/app/db/recipes';



function VideoThumb({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = false;
  });

  return (
    <VideoView
      player={player}
      style={styles.videoPreview}
      nativeControls
      contentFit="contain"
    />
  );
}

const copyMediaPermanently = async (
  tempUri: string,
  type: 'photo' | 'video'
): Promise<string> => {
  try {
    const folderName = type === 'video' ? 'recipe_videos' : 'recipe_photos';
    const ext = type === 'video' ? 'mp4' : 'jpg';
    const targetDir = new Directory(Paths.document, folderName);

    if (!targetDir.exists) {
      targetDir.create({ intermediates: true });
    }

    const fileName = `recipe_${Date.now()}.${ext}`;
    const source = new File(tempUri);
    const destination = new File(targetDir, fileName);

    await source.copy(destination);
    console.log('Saved media permanently:', destination.uri);
    return destination.uri;
  } catch (e) {
    console.log('Copy media error:', e);
    return tempUri;
  }
};

export default function RecipeAdd() {
  const router = useRouter();

  const [title, setTitle] = useState('');
  const [ingredients, setIngredients] = useState('');
  const [steps, setSteps] = useState('');
  const [cookTime, setCookTime] = useState('');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<'pending' | 'tried'>('pending');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  const [allTags, setAllTags] = useState<string[]>([]);
  const [tagSearch, setTagSearch] = useState('');

  const [imageUri, setImageUri] = useState<string | null>(null);
  const [videoUri, setVideoUri] = useState<string | null>(null);

  const MAX_VISIBLE_TAGS = 5;

  useFocusEffect(
    useCallback(() => {
      createTable();
      setAllTags(getAllTags());
    }, [])
  );

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleAssetPicked = async (asset: ImagePicker.ImagePickerAsset) => {
    const isVideo = asset.type === 'video';
    const savedUri = await copyMediaPermanently(
      asset.uri,
      isVideo ? 'video' : 'photo'
    );
    if (isVideo) {
      setVideoUri(savedUri);
    } else {
      setImageUri(savedUri);
    }
  };

  const launchSystemCamera = async (kind: 'photo' | 'video') => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('需要權限', '請允許相機權限才能拍照或錄影。');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: kind === 'video' ? ['videos'] : ['images'],
      quality: 0.8,
      videoMaxDuration: 60,
    });

    if (!result.canceled && result.assets[0]) {
      await handleAssetPicked(result.assets[0]);
    }
  };

  const launchLibrary = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images', 'videos'],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      await handleAssetPicked(result.assets[0]);
    }
  };

  const openMediaMenu = () => {
    Alert.alert('新增相片或影片', '請選擇來源', [
      { text: '拍照', onPress: () => launchSystemCamera('photo') },
      { text: '錄影', onPress: () => launchSystemCamera('video') },
      { text: '從相簿選擇', onPress: launchLibrary },
      { text: '取消', style: 'cancel' },
    ]);
  };

  const trimmedTagSearch = tagSearch.trim();
  const filteredTags = allTags.filter((tag) =>
    tag.toLowerCase().includes(trimmedTagSearch.toLowerCase())
  );
  const visibleTags = filteredTags.slice(0, MAX_VISIBLE_TAGS);
  const hiddenCount = filteredTags.length - visibleTags.length;
  const canCreateTag =
    trimmedTagSearch.length > 0 && !allTags.includes(trimmedTagSearch);

  const handleQuickAddTag = () => {
    try {
      addTag(trimmedTagSearch);
      const nextTags = getAllTags();
      setAllTags(nextTags);
      setSelectedTags((prev) =>
        prev.includes(trimmedTagSearch) ? prev : [...prev, trimmedTagSearch]
      );
      setTagSearch('');
    } catch (e) {
      console.error('addTag error:', e);
      Alert.alert('新增標籤失敗', String(e));
    }
  };

  const handleSave = () => {
    if (!title.trim() || !ingredients.trim() || !steps.trim()) {
      Alert.alert('欄位未填完', '請填寫菜名、食材與烹調步驟（* 為必填）。');
      return;
    }

    try {
      createTable();

      const minutes = parseInt(cookTime.replace(/\D/g, ''), 10) || 0;
      const combinedNotes = [
        `【食材】\n${ingredients.trim()}`,
        `【烹調步驟】\n${steps.trim()}`,
        notes.trim() ? `【個人備註】\n${notes.trim()}` : '',
      ]
        .filter(Boolean)
        .join('\n\n');

      const result = addRecipe({
        title: title.trim(),
        image_path: imageUri,
        video_path: videoUri,
        cook_time_min: minutes,
        status,
        notes: combinedNotes,
        tags: selectedTags,
      });

      console.log('addRecipe result:', result);

      Alert.alert('已儲存', `已將「${title.trim()}」存入 SQLite！`, [
        { text: '確定', onPress: () => router.back() },
      ]);
    } catch (e) {
      console.error('addRecipe error:', e);
      Alert.alert('儲存失敗', String(e));
    }
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.pageTitle}>新增食譜</Text>

        <Text style={styles.label}>菜名 *</Text>
        <TextInput
          style={styles.input}
          placeholder="例如：番茄炒蛋"
          placeholderTextColor="#9B8F82"
          value={title}
          onChangeText={setTitle}
        />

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

        <Text style={styles.label}>烹調時長</Text>
        <TextInput
          style={styles.input}
          placeholder="例如：30 分鐘"
          placeholderTextColor="#9B8F82"
          value={cookTime}
          onChangeText={setCookTime}
          keyboardType="numeric"
        />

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

        <Text style={styles.label}>標籤（多選）</Text>
        <TextInput
          style={[styles.input, styles.tagSearchInput]}
          placeholder="搜尋標籤（沒有的話可直接新增）"
          placeholderTextColor="#9B8F82"
          value={tagSearch}
          onChangeText={setTagSearch}
        />

        {canCreateTag && (
          <Pressable style={styles.quickAddBtn} onPress={handleQuickAddTag}>
            <Text style={styles.tagTextActive}>
              ＋ 新增並選取「{trimmedTagSearch}」
            </Text>
          </Pressable>
        )}

        <View style={styles.tagWrap}>
          {visibleTags.length === 0 ? (
            <Text style={styles.emptyTagText}>找不到符合的標籤</Text>
          ) : (
            visibleTags.map((tag) => {
              const active = selectedTags.includes(tag);
              return (
                <Pressable
                  key={tag}
                  onPress={() => toggleTag(tag)}
                  style={[styles.tagChip, active && styles.tagChipActive]}
                >
                  <Text
                    style={[styles.tagText, active && styles.tagTextActive]}
                  >
                    {tag}
                  </Text>
                </Pressable>
              );
            })
          )}
        </View>

        {hiddenCount > 0 && (
          <Text style={styles.emptyTagText}>
            還有 {hiddenCount} 個標籤，請輸入關鍵字搜尋。
          </Text>
        )}

        <Text style={styles.label}>相片 / 影片</Text>
        <Pressable style={styles.photoBox} onPress={openMediaMenu}>
          {imageUri ? (
            <Image
              source={{ uri: imageUri }}
              style={styles.photoPreview}
              resizeMode="cover"
            />
          ) : (
            <Text style={styles.photoText}>
              📷 點此拍照、錄影或從相簿選擇
            </Text>
          )}
        </Pressable>

        {videoUri && (
          <View style={styles.videoWrap}>
            <VideoThumb uri={videoUri} />
            <Pressable
              style={styles.removeMediaBtn}
              onPress={() => setVideoUri(null)}
            >
              <Text style={styles.removeMediaText}>移除影片</Text>
            </Pressable>
          </View>
        )}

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
  screen: { flex: 1, backgroundColor: '#F5EFE6' },
  content: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 32 },
  pageTitle: { fontSize: 22, fontWeight: '700', color: '#3D3226', marginBottom: 14 },
  label: { fontSize: 14, fontWeight: '700', color: '#4A4036', marginTop: 12, marginBottom: 6 },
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
  textArea: { minHeight: 96 },
  tagSearchInput: { marginBottom: 8 },
  quickAddBtn: {
    alignSelf: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#F4B88A',
    marginBottom: 8,
  },
  emptyTagText: { fontSize: 13, color: '#9B8F82', paddingVertical: 4 },
  row: { flexDirection: 'row', gap: 10 },
  statusBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E0D5',
  },
  statusBtnActive: { backgroundColor: '#F4B88A', borderColor: '#F4B88A' },
  statusText: { fontSize: 14, color: '#5C5044', fontWeight: '600' },
  statusTextActive: { color: '#3D3226', fontWeight: '700' },
  tagWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tagChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E0D5',
  },
  tagChipActive: { backgroundColor: '#F4B88A', borderColor: '#F4B88A' },
  tagText: { fontSize: 14, color: '#5C5044' },
  tagTextActive: { color: '#3D3226', fontWeight: '700' },
  photoBox: {
    height: 120,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#D8CFC2',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  photoPreview: { width: '100%', height: '100%', borderRadius: 12 },
  photoText: { fontSize: 14, color: '#7A6F63' },
  videoWrap: { marginTop: 10, gap: 6 },
  videoPreview: { width: '100%', height: 200, borderRadius: 12, backgroundColor: '#000' },
  removeMediaBtn: { alignSelf: 'flex-end', paddingHorizontal: 10, paddingVertical: 4 },
  removeMediaText: { color: '#B42318', fontSize: 13, fontWeight: '600' },
  actionRow: { flexDirection: 'row', gap: 12, marginTop: 22 },
  saveBtn: { backgroundColor: '#16A34A', paddingHorizontal: 22, paddingVertical: 12, borderRadius: 10 },
  cancelBtn: { backgroundColor: '#6B7280', paddingHorizontal: 22, paddingVertical: 12, borderRadius: 10 },
  actionBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});
