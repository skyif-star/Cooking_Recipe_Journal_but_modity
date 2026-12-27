import React, { useMemo } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Pressable,
  StyleSheet,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Image } from '@/components/ui/image';
import { updateRecipeStatus, type Recipe } from '@/app/db/recipes';

type RecipeListProps = {
  data: Recipe[];
  onStatusChanged?: () => void;
};

export default function RecipeList({ data, onStatusChanged }: RecipeListProps) {
  const router = useRouter();

  const sortedData = useMemo(() => {
    return [...data].sort((a, b) => {
      const aDone = a.status === 'tried' ? 0 : 1;
      const bDone = b.status === 'tried' ? 0 : 1;
      return aDone - bDone;
    });
  }, [data]);

  const pressHandler = (item: Recipe) => {
    console.log(item.id, item);
    router.push({
      pathname: '/screens/infoPage' as any,
      params: { data: JSON.stringify(item) },
    });
  };

  const handleQuickMarkTried = (id: number) => {
    updateRecipeStatus(id, 'tried');
    onStatusChanged?.();
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={sortedData}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={<Text style={styles.empty}>未有符合的食譜</Text>}
        renderItem={({ item }) => {
          const isDone = item.status === 'tried';

          return (
            <View style={styles.card}>
              <TouchableOpacity
                style={styles.cardMain}
                activeOpacity={0.7}
                onPress={() => pressHandler(item)}
              >
                {/* 左側照片 / Placeholder */}
                {item.image_path ? (
                  <Image
                    source={{ uri: item.image_path }}
                    alt={item.title}
                    size="none"
                    style={styles.photo}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={styles.placeholder}>
                    <Text style={styles.placeholderIcon}>🍳</Text>
                  </View>
                )}

                {/* 右側資訊 */}
                <View style={styles.info}>
                  <Text style={styles.title}>{item.title}</Text>
                  <View style={styles.tagList}>
                    {item.tags.map((tag) => (
                      <Text key={tag} style={styles.tagBadge}>
                        {tag}
                      </Text>
                    ))}
                  </View>
                  <Text style={styles.meta}>
                    {item.cook_time_min} 分鐘 · {isDone ? '已嘗試' : '待嘗試'}
                  </Text>
                </View>

                <Text style={styles.chevron}>{'>'}</Text>
              </TouchableOpacity>

              {!isDone && (
                <Pressable
                  style={styles.quickDoneBtn}
                  onPress={() => handleQuickMarkTried(item.id)}
                >
                  <Text style={styles.quickDoneText}>✓ 標記已嘗試</Text>
                </Pressable>
              )}
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  listContent: {
    gap: 12,
    paddingBottom: 24,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
  },
  cardMain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  photo: {
    width: 84,
    height: 84,
    borderRadius: 14,
  },
  placeholder: {
    width: 84,
    height: 84,
    borderRadius: 14,
    backgroundColor: '#F2E7D5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderIcon: {
    fontSize: 32,
  },
  info: {
    flex: 1,
    gap: 6,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#3D3226',
  },
  tagList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tagBadge: {
    backgroundColor: '#E8F3E8',
    color: '#3B6E47',
    fontSize: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  meta: {
    fontSize: 13,
    color: '#7A6F63',
  },
  chevron: {
    fontSize: 20,
    fontWeight: '600',
    color: '#9B8F82',
    marginLeft: 4,
  },
  quickDoneBtn: {
    alignSelf: 'flex-end',
    marginTop: 8,
    backgroundColor: '#E8F3E8',
    borderWidth: 1,
    borderColor: '#3B6E47',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  quickDoneText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#3B6E47',
  },
  empty: {
    textAlign: 'center',
    color: '#8E8377',
    marginTop: 40,
  },
});
