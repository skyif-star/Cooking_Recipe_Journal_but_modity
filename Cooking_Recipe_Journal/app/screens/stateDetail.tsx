import React from 'react';
import { Text } from 'react-native';
import { HStack } from '@/components/ui/hstack';
import { Card } from '@/components/ui/card';
import { RECIPES_DATA } from '@/data/mockRecipes';

export default function StateDetail() {
  const totalCount = RECIPES_DATA.length;
  const pendingCount = RECIPES_DATA.filter((r) => r.status === 'pending').length;
  const triedCount = RECIPES_DATA.filter((r) => r.status === 'tried').length;

  return (
    <HStack space="md" className="w-full">
      <Card className="flex-1 items-center rounded-2xl bg-white py-4">
        <Text style={{ fontSize: 24 }}>📖</Text>
        <Text style={{ fontSize: 22, fontWeight: '700', color: '#3D3226' }}>
          {totalCount}
        </Text>
        <Text style={{ fontSize: 13, color: '#7A6F63' }}>全部食譜</Text>
      </Card>

      <Card className="flex-1 items-center rounded-2xl bg-white py-4">
        <Text style={{ fontSize: 24 }}>⏳</Text>
        <Text style={{ fontSize: 22, fontWeight: '700', color: '#C96A2C' }}>
          {pendingCount}
        </Text>
        <Text style={{ fontSize: 13, color: '#7A6F63' }}>待嘗試</Text>
      </Card>

      <Card className="flex-1 items-center rounded-2xl bg-white py-4">
        <Text style={{ fontSize: 24 }}>✅</Text>
        <Text style={{ fontSize: 22, fontWeight: '700', color: '#2F8A4E' }}>
          {triedCount}
        </Text>
        <Text style={{ fontSize: 13, color: '#7A6F63' }}>已嘗試</Text>
      </Card>
    </HStack>
  );
}
