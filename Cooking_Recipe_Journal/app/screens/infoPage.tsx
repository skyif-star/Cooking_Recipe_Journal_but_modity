import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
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
import { useVideoPlayer, VideoView } from 'expo-video';
import {
  createTable,
  deleteRecipeById,
  getAllRecipes,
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

function RecipeVideoCard({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = false;
  });

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>🎬 烹調影片</Text>
      <VideoView
        player={player}
        style={styles.videoPlayer}
        nativeControls
        contentFit="contain"
      />
    </View>
  );
}

export default function InfoPage() {
  const router = useRouter();
  const { data } = useLocalSearchParams<{ data?: string }>();

  const [resolvedImageUri, setResolvedImageUri] = useState<string | null>(null);
  const [resolvedVideoUri, setResolvedVideoUri] = useState<string | null>(null);
  const [zoomVisible, setZoomVisible] = useState(false);

  let item: Record<string, unknown> | null = null;
  if (data) {
    try {
      item = JSON.parse(data);
    } catch (e) {
      console.error('infoPage JSON parse error:', e);
    }
  }

  const itemId = item?.id;
  const imagePath =
    item && typeof item.image_path === 'string' ? item.image_path : null;
  const videoPath =
    item && typeof item.video_path === 'string' ? item.video_path : null;

  useEffect(() => {
    if (!item) {
      setResolvedImageUri(null);
      setResolvedVideoUri(null);
      return;
    }

    try {
      createTable();
      let dbImageUri = imagePath;
      let dbVideoUri = videoPath;

      if (itemId !== undefined && itemId !== null) {
        const latest = getAllRecipes().find((r) => r.id === Number(itemId));
        if (latest) {
          if (latest.image_path) dbImageUri = latest.image_path;
          if (latest.video_path) dbVideoUri = latest.video_path;
        }
      }

      if (dbImageUri) {
        const photoFile = new File(dbImageUri);
        console.log('infoPage photo path:', dbImageUri, 'exists:', photoFile.exists);
        setResolvedImageUri(photoFile.exists ? dbImageUri : null);
      } else {
        setResolvedImageUri(null);
      }

      if (dbVideoUri) {
        const videoFile = new File(dbVideoUri);
        console.log('infoPage video path:', dbVideoUri, 'exists:', videoFile.exists);
        setResolvedVideoUri(videoFile.exists ? dbVideoUri : null);
      } else {
        setResolvedVideoUri(null);
      }
    } catch (e) {
      console.log('Check media file error:', e);
      setResolvedImageUri(imagePath);
      setResolvedVideoUri(videoPath);
    }
  }, [imagePath, videoPath, itemId]);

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

  const isRecipe =
    'cook_time_min' in item || 'status' in item || 'notes' in item;
  const title = typeof item.title === 'string' ? item.title : '詳細資料';
  const tags = Array.isArray(item.tags) ? item.tags.map(String) : [];
  const status = item.status === 'tried' ? 'tried' : 'pending';
  const cookTimeMin =
    typeof item.cook_time_min === 'number' ? item.cook_time_min : null;
  const notesRaw = typeof item.notes === 'string' ? item.notes : '';
  const sections = parseCombinedNotes(notesRaw);

  const fallbackEntries = Object.entries(item).filter(
    ([key]) => !['title', 'image_path', 'video_path', 'tags'].includes(key)
  );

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

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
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
        <Text style={styles.title}>{title}</Text>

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
            {/* 狀態膠囊 */}
            <View style={styles.statusPill}>
              <Text style={styles.statusText}>
                {status === 'tried' ? '✓ 已嘗試' : '✓ 待嘗試'}
              </Text>
            </View>

            {/* 烹調時長卡片 */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>🕒 烹調時長</Text>
              <Text style={styles.cardBody}>
                {cookTimeMin !== null ? `${cookTimeMin} 分鐘` : '（未填寫）'}
              </Text>
            </View>

            {/* 烹調影片卡片（若有錄製） */}
            {resolvedVideoUri && <RecipeVideoCard uri={resolvedVideoUri} />}

            {/* 食材卡片 */}
            {sections.ingredients !== '' && (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>食材</Text>
                <Text style={styles.cardBody}>{sections.ingredients}</Text>
              </View>
            )}

            {/* 步驟卡片 */}
            {sections.steps !== '' && (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>步驟</Text>
                <Text style={styles.cardBody}>{sections.steps}</Text>
              </View>
            )}

            {/* 個人備註卡片 */}
            {sections.personalNotes !== '' && (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>個人備註</Text>
                <Text style={styles.cardBody}>{sections.personalNotes}</Text>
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
  statusPill: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFF3EB',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  statusText: {
    color: '#B45A2B',
    fontSize: 13,
    fontWeight: '700',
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
  videoPlayer: {
    width: '100%',
    height: 220,
    borderRadius: 12,
    backgroundColor: '#000',
    marginTop: 4,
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
