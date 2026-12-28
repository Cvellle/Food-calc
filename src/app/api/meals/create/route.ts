import {NextRequest, NextResponse} from 'next/server';
import {createMealSchema} from '@/lib/features/meals/schemas';
import {createMeal} from '@/services/meals.service';

export async function POST(req: NextRequest) {
  const body = createMealSchema.safeParse(await req.json().catch(() => null));
  if (!body.success) {
    return NextResponse.json({error: 'Invalid meal data'}, {status: 400});
  }

  try {
    const meal = await createMeal(body.data);
    return NextResponse.json(meal, {status: 201});
  } catch (err) {
    console.error('[POST /api/meals/create]', err);
    return NextResponse.json({error: 'Failed to create meal'}, {status: 500});
  }
}
