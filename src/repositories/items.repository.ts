import {asc} from 'drizzle-orm';
import {db} from '@/lib/db';
import {items} from '@/lib/db/schema';
import type {ItemOption} from '@/lib/features/items/types';

export async function findAllItems(): Promise<ItemOption[]> {
  return db
    .select({id: items.id, name: items.name})
    .from(items)
    .orderBy(asc(items.name));
}
