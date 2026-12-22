import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Card } from '@/components/ui/card';
import { HStack } from '@/components/ui/hstack';
import { createTable, getAllRecipes } from '@/app/db/recipes';

export default function StateDetail() {
  const router = useRouter();
  const [counts, setCounts] = useState({
    all: 0,
    pending: 0,
    tried: 0,
  });

  useFocusEffect(
    useCallback(() => {
      createTable();
      const recipes = getAllRecipes();
      setCounts({
        all: recipes.length,
        pending: recipes.filter((r) => r.status === 'pending').length,
        tried: recipes.filter((r) => r.status === 'tried').length,
      });
    }, [])
  );

const goToHome = (status: 'all' | 'pending' | 'tried') => {
  console.log('StateDetail pressed status:', status);
  router.push({
    pathname: '/(tabs)/homescreen',
    params: { status },
  });
};


  return (
    <HStack space="md" style={styles.container}>
      <Pressable style={styles.pressable} onPress={() => goToHome('all')}>
        <Card style={styles.card}>
          <Text style={styles.count}>{counts.all}</Text>
          <Text style={styles.label}>全部食譜</Text>
        </Card>
      </Pressable>

      <Pressable style={styles.pressable} onPress={() => goToHome('pending')}>
        <Card style={styles.card}>
          <Text style={styles.count}>{counts.pending}</Text>
          <Text style={styles.label}>待嘗試</Text>
        </Card>
      </Pressable>

      <Pressable style={styles.pressable} onPress={() => goToHome('tried')}>
        <Card style={styles.card}>
          <Text style={styles.count}>{counts.tried}</Text>
          <Text style={styles.label}>已嘗試</Text>
        </Card>
      </Pressable>
    </HStack>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    paddingHorizontal: 16,
  },
  pressable: {
    flex: 1,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  count: {
    fontSize: 22,
    fontWeight: '700',
    color: '#3D3226',
  },
  label: {
    fontSize: 12,
    color: '#6E5F50',
    marginTop: 4,
  },
});
