import {NextResponse} from 'next/server';
import {getMeals} from '@/services/meals.service';

export async function GET() {
  try {
    return NextResponse.json(await getMeals());
  } catch (err) {
    console.error('[GET /api/meals]', err);
    return NextResponse.json({error: 'Failed to fetch meals'}, {status: 500});
  }
}

export async function OPTIONS() {
  return NextResponse.json(null, {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    }
  });
}
