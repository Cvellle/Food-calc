import {notFound} from 'next/navigation';
import {MealDetailSection} from './MealDetailSection';

export default async function MealPage({
  params
}: PageProps<'/[locale]/meals/[id]'>) {
  const {id} = await params;
  if (!/^[1-9]\d{0,8}$/.test(id)) notFound();

  return <MealDetailSection mealId={Number(id)} />;
}
