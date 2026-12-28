import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Alert,
  View,
  Text,
  Image,
  FlatList,
  TouchableOpacity,
  Pressable,
  Modal,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Calendar, type DateData } from 'react-native-calendars';
import { Ionicons } from '@expo/vector-icons';
import {
  addRecipeActivity,
  createTable,
  deleteRecipeActivity,
  getAllRecipeActivities,
  getAllRecipes,
  syncCompletedRecipeActivities,
  type Recipe,
  type RecipeActivity,
} from '@/app/db/recipes';

const toLocalDateKey = (date: Date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

function ActivityCount({ count }: { count: number }) {
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.18,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [pulse]);

  return (
    <Animated.View
      style={[styles.activityCount, { transform: [{ scale: pulse }] }]}
    >
      <Ionicons name="restaurant" size={9} color="#FFFFFF" />
      <Text style={styles.activityCountText}>{count}</Text>
    </Animated.View>
  );
}

export default function CalendarScreen() {
  const router = useRouter();
  const [selectedDate, setSelectedDate] = useState(toLocalDateKey(new Date()));
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [activities, setActivities] = useState<RecipeActivity[]>([]);
  const [showAddActivity, setShowAddActivity] = useState(false);
  const [photoIndex, setPhotoIndex] = useState(0);
  const fadeAnim = useRef(new Animated.Value(1)).current;

  const refreshCalendar = useCallback(() => {
    setRecipes(getAllRecipes());
    setActivities(getAllRecipeActivities());
  }, []);

  useFocusEffect(
    useCallback(() => {
      createTable();
      syncCompletedRecipeActivities();
      refreshCalendar();
    }, [refreshCalendar])
  );

  const activitiesByDate = useMemo(() => {
    const map: Record<string, RecipeActivity[]> = {};
    for (const activity of activities) {
      if (!map[activity.activity_date]) map[activity.activity_date] = [];
      map[activity.activity_date].push(activity);
    }
    return map;
  }, [activities]);

  const dayActivities = activitiesByDate[selectedDate] ?? [];
  const selectedPhotos = useMemo(
    () =>
      dayActivities
        .map((activity) => activity.recipe.image_path)
        .filter((uri): uri is string => !!uri),
    [dayActivities]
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
  }, [selectedDate, selectedPhotos, fadeAnim]);

  const activePhotoUri =
    selectedPhotos.length > 0
      ? selectedPhotos[photoIndex % selectedPhotos.length]
      : null;

  const handleAddActivity = (recipe: Recipe) => {
    addRecipeActivity(recipe.id, selectedDate);
    refreshCalendar();
    setShowAddActivity(false);
  };

  const handleDeleteActivity = (activityId: number) => {
    Alert.alert('刪除活動', '確定刪除這筆日曆活動？', [
      { text: '取消', style: 'cancel' },
      {
        text: '刪除',
        style: 'destructive',
        onPress: () => {
          deleteRecipeActivity(activityId);
          refreshCalendar();
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.pageTitle}>日曆回顧</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => setShowAddActivity(true)}
          style={styles.addButton}
        >
          <Ionicons name="add" size={20} color="#FFFFFF" />
          <Text style={styles.addButtonText}>新增活動</Text>
        </Pressable>
      </View>

      <View style={styles.calendarWrap}>
        <Calendar
          current={selectedDate}
          onDayPress={(day: DateData) => setSelectedDate(day.dateString)}
          enableSwipeMonths
          dayComponent={({ date, state }) => {
            if (!date) return null;
            const list = activitiesByDate[date.dateString] ?? [];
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
                  <View style={styles.photoClip}>
                    <Animated.Image
                      source={{ uri: activePhotoUri }}
                      style={[styles.dayThumb, { opacity: fadeAnim }]}
                    />
                    <View style={styles.thumbBadge}>
                      <Text style={styles.thumbBadgeText}>{date.day}</Text>
                    </View>
                    <View style={styles.photoDayDot} />
                  </View>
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
                {list.length > 1 && <ActivityCount count={list.length} />}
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
        {selectedDate}（{dayActivities.length} 項活動）
      </Text>

      <FlatList
        data={dayActivities}
        numColumns={2}
        keyExtractor={(item) => String(item.id)}
        columnWrapperStyle={styles.gridRow}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <Text style={styles.empty}>這一天沒有活動，按「新增活動」記錄食譜。</Text>
        }
        renderItem={({ item }) => (
          <View style={styles.photoCard}>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() =>
                router.push({
                  pathname: '/screens/infoPage',
                  params: { data: JSON.stringify(item.recipe) },
                })
              }
            >
              {item.recipe.image_path ? (
                <Image
                  source={{ uri: item.recipe.image_path }}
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
                  {item.recipe.title}
                </Text>
                <Text style={styles.cardMeta}>
                  已完成 · {item.recipe.cook_time_min} 分鐘
                </Text>
              </View>
            </TouchableOpacity>
            <View style={styles.activityActions}>
              <Text style={styles.activityDate}>{item.activity_date}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="刪除活動"
                onPress={() => handleDeleteActivity(item.id)}
                hitSlop={8}
              >
                <Ionicons name="trash-outline" size={17} color="#9B5B4D" />
              </Pressable>
            </View>
          </View>
        )}
      />

      <Modal
        visible={showAddActivity}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAddActivity(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalPanel}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>新增活動</Text>
                <Text style={styles.modalDate}>{selectedDate}</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="關閉"
                onPress={() => setShowAddActivity(false)}
                hitSlop={8}
              >
                <Ionicons name="close" size={26} color="#5C5044" />
              </Pressable>
            </View>
            <FlatList
              data={recipes}
              keyExtractor={(item) => String(item.id)}
              ListEmptyComponent={
                <Text style={styles.empty}>請先新增食譜，才可以記錄活動。</Text>
              }
              renderItem={({ item }) => (
                <Pressable
                  style={styles.recipeOption}
                  onPress={() => handleAddActivity(item)}
                >
                  {item.image_path ? (
                    <Image
                      source={{ uri: item.image_path }}
                      style={styles.recipeOptionImage}
                    />
                  ) : (
                    <View style={styles.recipeOptionPlaceholder}>
                      <Text>🍳</Text>
                    </View>
                  )}
                  <View style={styles.recipeOptionInfo}>
                    <Text style={styles.recipeOptionTitle}>{item.title}</Text>
                    <Text style={styles.recipeOptionMeta}>
                      {item.status === 'tried' ? '已完成' : '未嘗試'} ·{' '}
                      {item.cook_time_min} 分鐘
                    </Text>
                  </View>
                  <Ionicons name="add-circle-outline" size={22} color="#B45A2B" />
                </Pressable>
              )}
            />
          </View>
        </View>
      </Modal>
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pageTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#3D3226',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: '#B45A2B',
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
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
  },
  activityCount: {
    position: 'absolute',
    top: 0,
    right: 0,
    minWidth: 18,
    height: 15,
    paddingHorizontal: 3,
    borderRadius: 8,
    backgroundColor: '#B45A2B',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
  },
  activityCountText: {
    color: '#FFFFFF',
    fontSize: 8,
    fontWeight: '700',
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
  photoClip: {
    width: '100%',
    height: '100%',
    borderRadius: 19,
    overflow: 'hidden',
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
  photoDayDot: {
    position: 'absolute',
    bottom: 3,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#34b42b',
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
  activityActions: {
    paddingHorizontal: 10,
    paddingBottom: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  activityDate: {
    fontSize: 11,
    color: '#8E8377',
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
  },
  modalPanel: {
    maxHeight: '78%',
    minHeight: '45%',
    paddingTop: 18,
    paddingHorizontal: 18,
    paddingBottom: 24,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    backgroundColor: '#F5EFE6',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalTitle: {
    color: '#3D3226',
    fontSize: 20,
    fontWeight: '700',
  },
  modalDate: {
    marginTop: 2,
    color: '#8E8377',
    fontSize: 13,
  },
  recipeOption: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#DED4C8',
  },
  recipeOptionImage: {
    width: 48,
    height: 48,
    borderRadius: 10,
  },
  recipeOptionPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FBEAD4',
  },
  recipeOptionInfo: {
    flex: 1,
  },
  recipeOptionTitle: {
    color: '#3D3226',
    fontSize: 15,
    fontWeight: '600',
  },
  recipeOptionMeta: {
    marginTop: 3,
    color: '#8E8377',
    fontSize: 12,
  },
  empty: {
    textAlign: 'center',
    color: '#8E8377',
    marginTop: 24,
    fontSize: 14,
  },
});
