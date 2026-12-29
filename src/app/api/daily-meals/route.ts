import {NextResponse} from 'next/server';
import {getRequestUser} from '@/lib/auth/request-user';
import {safeErrorMessage} from '@/lib/db/safe-error-message';
import {getDailyMeals} from '@/services/daily-meals.service';

export async function GET() {
  try {
    const user = await getRequestUser();
    if (!user) {
      return NextResponse.json({error: 'Unauthorized'}, {status: 401});
    }
    return NextResponse.json(await getDailyMeals(user.id));
  } catch (err) {
    console.error('[GET /api/daily-meals]', safeErrorMessage(err));
    return NextResponse.json(
      {error: 'Failed to fetch daily meals'},
      {status: 500}
    );
  }
}
