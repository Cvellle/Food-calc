'use client';

import {useQuery} from '@tanstack/react-query';
import {itemsKeys} from './items-keys';
import {fetchItems} from './items-api';
import {STALE_TIMES, GC_TIMES} from '@/lib/query-config';

export function useItems() {
  return useQuery({
    queryKey: itemsKeys.list(),
    queryFn: fetchItems,
    staleTime: STALE_TIMES.static,
    gcTime: GC_TIMES.static
  });
}
