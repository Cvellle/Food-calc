import type {ItemOption} from './types';

export async function fetchItems(): Promise<ItemOption[]> {
  const res = await fetch('/api/items');
  if (!res.ok) throw new Error('Failed to fetch items');
  return res.json();
}
