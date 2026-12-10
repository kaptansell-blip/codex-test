import { useLocalSearchParams } from 'expo-router';

import { ItemEditor } from '@/components/item-editor';
import type { Category } from '@/lib/types';

export default function AddItem() {
  const { category } = useLocalSearchParams<{ category?: Category }>();
  return <ItemEditor category={category} />;
}
