import React from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Image } from '@/components/ui/image';
import { type Recipe } from '@/app/db/recipes';

type RecipeListProps = {
  data: Recipe[];
};

export default function RecipeList({ data }: RecipeListProps) {
  const router = useRouter();

  const pressHandler = (item: Recipe) => {
    console.log(item.id, item);
    router.push({
      pathname: '/screens/infoPage' as any,
      params: { data: JSON.stringify(item) },
    });
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={data}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={<Text style={styles.empty}>未有符合的食譜</Text>}
        renderItem={({ item }) => (
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => pressHandler(item)}
          >
            <View style={styles.card}>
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
                  {item.cook_time_min} 分鐘 ·{' '}
                  {item.status === 'tried' ? '已嘗試' : '待嘗試'}
                </Text>
              </View>
            </View>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    paddingHorizontal: 16, 
    paddingTop: 12 
  },
  listContent: { 
    gap: 12, 
    paddingBottom: 24 
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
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
    color: '#3D3226' 
  },
  tagList: { 
    flexDirection: 'row', 
    flexWrap: 'wrap', 
    gap: 6 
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
    color: '#7A6F63' 
  },
  empty: { 
    textAlign: 'center', 
    color: '#8E8377', 
    marginTop: 40 
  },
});
