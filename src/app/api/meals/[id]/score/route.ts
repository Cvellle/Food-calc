import {NextRequest, NextResponse} from 'next/server';
import {updateMealScoreSchema} from '@/lib/features/meals/schemas';
import {updateMealScore} from '@/services/meals.service';

export async function PATCH(
  req: NextRequest,
  {params}: {params: Promise<{id: string}>}
) {
  const {id} = await params;
  const mealId = parseInt(id, 10);

  if (isNaN(mealId)) {
    return NextResponse.json({error: 'Invalid meal id'}, {status: 400});
  }

  const body = updateMealScoreSchema.safeParse(
    await req.json().catch(() => null)
  );
  if (!body.success) {
    return NextResponse.json({error: 'Invalid score'}, {status: 400});
  }

  try {
    const meal = await updateMealScore(mealId, body.data.score);
    if (!meal) {
      return NextResponse.json({error: 'Meal not found'}, {status: 404});
    }
    return NextResponse.json(meal);
  } catch (err) {
    console.error('[PATCH /api/meals/:id/score]', err);
    return NextResponse.json({error: 'Failed to update score'}, {status: 500});
  }
}
