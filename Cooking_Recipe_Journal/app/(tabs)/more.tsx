import { View, Text, Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Heading } from '@/components/ui/heading';
import StateDetail from '@/app/screens/stateDetail';

const MENU_ITEMS = [
  {
    key: 'add',
    icon: '➕',
    title: '新增食譜',
    subtitle: '記錄一道新菜式',
    route: '/screens/recipeAdd' as const,
  },
  {
    key: 'tags',
    icon: '🏷️',
    title: '標籤管理',
    subtitle: '目前 4 個標籤：中餐、甜品、煲湯、麵飯',
    route: '/screens/EditTypes' as const,
  },
  {
    key: 'about',
    icon: 'ℹ️',
    title: '關於',
    subtitle: '美食烹飪食譜記錄本',
    route: '/screens/data' as const,
  },
    {
    key: 'notes',
    icon: '📝',
    title: '我的備註',
    subtitle: '查看各食譜的個人心得',
    route: '/screens/note' as const,
  }
];

export default function MoreScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <Heading size="xl" style={styles.headerTitle}>
        更多
      </Heading>

      <StateDetail />

      <View style={styles.menuList}>
        {MENU_ITEMS.map((item) => (
          <Pressable
            key={item.key}
            onPress={() => router.push(item.route)}
            style={({ pressed }) => [
              styles.menuCard,
              pressed && styles.menuCardPressed,
            ]}
          >
            <Text style={styles.menuIcon}>{item.icon}</Text>

            <View style={styles.menuTextWrap}>
              <Text style={styles.menuTitle}>{item.title}</Text>
              <Text style={styles.menuSubtitle}>{item.subtitle}</Text>
            </View>

            <Text style={styles.arrow}>›</Text>
          </Pressable>
        ))}
      </View>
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
  headerTitle: {
    color: '#3D3226',
    marginBottom: 16,
  },
  menuList: {
    marginTop: 18,
    gap: 12,
  },
  menuCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingVertical: 18,
    paddingHorizontal: 16,
    gap: 14,
  },
  menuCardPressed: {
    opacity: 0.7,
  },
  menuIcon: {
    fontSize: 22,
    width: 30,
    textAlign: 'center',
  },
  menuTextWrap: {
    flex: 1,
    gap: 3,
  },
  menuTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#3D3226',
  },
  menuSubtitle: {
    fontSize: 13,
    color: '#8E8377',
  },
  arrow: {
    fontSize: 22,
    color: '#B4ABA5',
  },
});
