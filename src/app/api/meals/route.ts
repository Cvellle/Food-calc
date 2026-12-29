import {NextResponse} from 'next/server';
import {getRequestUser} from '@/lib/auth/request-user';
import {safeErrorMessage} from '@/lib/db/safe-error-message';
import {getMeals} from '@/services/meals.service';

export async function GET() {
  try {
    const user = await getRequestUser();
    return NextResponse.json(await getMeals(user?.id ?? null));
  } catch (err) {
    console.error('[GET /api/meals]', safeErrorMessage(err));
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
