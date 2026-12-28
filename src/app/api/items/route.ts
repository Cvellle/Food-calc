import {NextResponse} from 'next/server';
import {getItems} from '@/services/items.service';

export async function GET() {
  try {
    const items = await getItems();
    return NextResponse.json(items);
  } catch (err) {
    console.error('[GET /api/items]', err);
    return NextResponse.json({error: 'Failed to fetch items'}, {status: 500});
  }
}
