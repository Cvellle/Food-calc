import type {ItemOption} from '@/lib/features/items/types';
import {findAllItems} from '@/repositories/items.repository';

export async function getItems(): Promise<ItemOption[]> {
  return findAllItems();
}
