import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';

import { ItemEditor } from '@/components/item-editor';
import { useStore } from '@/state/store';

export default function EditItem() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { items } = useStore();
  const item = items.find((i) => i.id === id);
  // Parça silindiyse (ör. bu ekrandan) geri dön.
  useEffect(() => {
    if (!item && router.canGoBack()) router.back();
  }, [item]);
  // key: başka bir parçaya geçilirse form sıfırdan kurulsun.
  return item ? <ItemEditor key={item.id} item={item} /> : null;
}
