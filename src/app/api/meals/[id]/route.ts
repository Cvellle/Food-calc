import {NextRequest, NextResponse} from 'next/server';
import {getMealById} from '@/services/meals.service';

export async function GET(
  _req: NextRequest,
  {params}: {params: Promise<{id: string}>}
) {
  const {id} = await params;
  const mealId = parseInt(id, 10);

  if (isNaN(mealId)) {
    return NextResponse.json({error: 'Invalid meal id'}, {status: 400});
  }

  try {
    const meal = await getMealById(mealId);
    if (!meal) {
      return NextResponse.json({error: 'Meal not found'}, {status: 404});
    }
    return NextResponse.json(meal);
  } catch (err) {
    console.error('[GET /api/meals/:id]', err);
    return NextResponse.json({error: 'Failed to fetch meal'}, {status: 500});
  }
}
