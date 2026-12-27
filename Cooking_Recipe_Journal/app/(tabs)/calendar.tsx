import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  View,
  Text,
  Image,
  FlatList,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Calendar, type DateData } from 'react-native-calendars';
import { createTable, getAllRecipes, type Recipe } from '@/app/db/recipes';

const toLocalDateKey = (date: Date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

// 優先從拍照檔名 recipe_<timestamp>.jpg 取拍照日期，否則退回 created_at
const getRecipeDateKey = (recipe: Recipe): string => {
  if (recipe.image_path) {
    const match = recipe.image_path.match(/recipe_(\d+)\.jpg/i);
    if (match) {
      const ts = Number(match[1]);
      if (!Number.isNaN(ts)) {
        return toLocalDateKey(new Date(ts));
      }
    }
  }

  if (recipe.created_at) {
    const d = new Date(recipe.created_at);
    if (!Number.isNaN(d.getTime())) {
      return toLocalDateKey(d);
    }
    return recipe.created_at.slice(0, 10);
  }

  return '';
};

export default function CalendarScreen() {
  const router = useRouter();
  const [selectedDate, setSelectedDate] = useState(toLocalDateKey(new Date()));
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [photoIndex, setPhotoIndex] = useState(0);
  const fadeAnim = useRef(new Animated.Value(1)).current;

  useFocusEffect(
    useCallback(() => {
      createTable();
      // 只顯示已完成（已嘗試）的食譜
      setRecipes(getAllRecipes().filter((r) => r.status === 'tried'));
    }, [])
  );

  // 依日期分組
  const recipesByDate = useMemo(() => {
    const map: Record<string, Recipe[]> = {};
    for (const r of recipes) {
      const key = getRecipeDateKey(r);
      if (!key) continue;
      if (!map[key]) map[key] = [];
      map[key].push(r);
    }
    return map;
  }, [recipes]);

  const dayRecipes = recipesByDate[selectedDate] ?? [];
  const selectedPhotos = useMemo(
    () =>
      dayRecipes
        .map((r) => r.image_path)
        .filter((uri): uri is string => !!uri),
    [dayRecipes]
  );

  // 切換日期時歸零；若當天有 2 張以上照片，每停留 5 秒淡入淡出切換下一張
  useEffect(() => {
    setPhotoIndex(0);
    fadeAnim.setValue(1);

    if (selectedPhotos.length <= 1) return;

    let cancelled = false;
    const interval = setInterval(() => {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 400,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (!finished || cancelled) return;
        setPhotoIndex((prev) => (prev + 1) % selectedPhotos.length);
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }).start();
      });
    }, 5000);

    return () => {
      cancelled = true;
      clearInterval(interval);
      fadeAnim.stopAnimation();
    };
  }, [selectedDate, selectedPhotos.length, fadeAnim]);

  const activePhotoUri =
    selectedPhotos.length > 0
      ? selectedPhotos[photoIndex % selectedPhotos.length]
      : null;

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.pageTitle}>日曆回顧</Text>
      </View>

      <View style={styles.calendarWrap}>
        <Calendar
          current={selectedDate}
          onDayPress={(day: DateData) => setSelectedDate(day.dateString)}
          enableSwipeMonths
          dayComponent={({ date, state }) => {
            if (!date) return null;
            const list = recipesByDate[date.dateString] ?? [];
            const isSelected = date.dateString === selectedDate;
            const isDisabled = state === 'disabled';
            const showPhoto = isSelected && !!activePhotoUri;

            return (
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setSelectedDate(date.dateString)}
                style={[styles.dayCell, isSelected && styles.dayCellSelected]}
              >
                {showPhoto ? (
                  <>
                    <Animated.Image
                      source={{ uri: activePhotoUri }}
                      style={[styles.dayThumb, { opacity: fadeAnim }]}
                    />
                    <View style={styles.thumbBadge}>
                      <Text style={styles.thumbBadgeText}>{date.day}</Text>
                    </View>
                  </>
                ) : (
                  <>
                    <Text
                      style={[
                        styles.dayText,
                        isDisabled && styles.dayTextDisabled,
                        isSelected && styles.dayTextSelected,
                      ]}
                    >
                      {date.day}
                    </Text>
                    {list.length > 0 && <View style={styles.dayDot} />}
                  </>
                )}
              </TouchableOpacity>
            );
          }}
          theme={{
            backgroundColor: '#FFFFFF',
            calendarBackground: '#FFFFFF',
            arrowColor: '#5C5044',
            monthTextColor: '#3D3226',
            textMonthFontWeight: '700',
          }}
          style={styles.calendar}
        />
      </View>

      <Text style={styles.sectionTitle}>
        {selectedDate}（{dayRecipes.length} 筆已完成）
      </Text>

      <FlatList
        data={dayRecipes}
        numColumns={2}
        keyExtractor={(item) => String(item.id)}
        columnWrapperStyle={styles.gridRow}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <Text style={styles.empty}>這一天沒有已完成的食譜紀錄</Text>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            activeOpacity={0.75}
            style={styles.photoCard}
            onPress={() =>
              router.push({
                pathname: '/screens/infoPage',
                params: { data: JSON.stringify(item) },
              })
            }
          >
            {item.image_path ? (
              <Image
                source={{ uri: item.image_path }}
                style={styles.cardImage}
                resizeMode="cover"
              />
            ) : (
              <View style={styles.cardPlaceholder}>
                <Text style={styles.placeholderEmoji}>🍳</Text>
              </View>
            )}
            <View style={styles.cardInfo}>
              <Text style={styles.cardTitle} numberOfLines={1}>
                {item.title}
              </Text>
              <Text style={styles.cardMeta}>
                已嘗試 · {item.cook_time_min} 分鐘
              </Text>
            </View>
          </TouchableOpacity>
        )}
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
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 10,
  },
  pageTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#3D3226',
  },
  calendarWrap: {
    paddingHorizontal: 16,
  },
  calendar: {
    borderRadius: 16,
    overflow: 'hidden',
    paddingBottom: 8,
  },
  dayCell: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  dayCellSelected: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: '#B45A2B',
  },
  dayThumb: {
    width: '100%',
    height: '100%',
  },
  thumbBadge: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(180, 91, 43, 0.52)',
    alignItems: 'center',
  },
  thumbBadgeText: {
    fontSize: 9,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  dayText: {
    fontSize: 14,
    color: '#3D3226',
    fontWeight: '500',
  },
  dayTextDisabled: {
    color: '#C9BFB2',
  },
  dayTextSelected: {
    fontWeight: '700',
  },
  dayDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#34b42b',
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#5C5044',
    paddingHorizontal: 16,
    marginTop: 14,
    marginBottom: 8,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
    gap: 10,
  },
  gridRow: {
    gap: 10,
  },
  photoCard: {
    flex: 1,
    maxWidth: '48.5%',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    overflow: 'hidden',
  },
  cardImage: {
    width: '100%',
    height: 120,
  },
  cardPlaceholder: {
    width: '100%',
    height: 120,
    backgroundColor: '#FBEAD4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderEmoji: {
    fontSize: 36,
  },
  cardInfo: {
    padding: 10,
    gap: 3,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#3D3226',
  },
  cardMeta: {
    fontSize: 12,
    color: '#7A6F63',
  },
  empty: {
    textAlign: 'center',
    color: '#8E8377',
    marginTop: 24,
    fontSize: 14,
  },
});
