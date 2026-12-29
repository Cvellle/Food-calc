import {fireEvent, render, screen} from '@testing-library/react';
import {useCurrentUser} from '@/lib/features/auth/use-auth';
import {useMeals} from '@/lib/features/meals/use-meals';
import {MyMealsSection} from './MyMealsSection';

const mockAdd = jest.fn();

jest.mock('next-intl', () => ({useTranslations: () => (key: string) => key}));
jest.mock('@/lib/features/auth/use-auth', () => ({useCurrentUser: jest.fn()}));
jest.mock('@/lib/features/meals/use-meals', () => ({useMeals: jest.fn()}));
jest.mock('@/lib/features/daily-meals/use-daily-meals', () => ({
  useSelectedDate: () => ({data: new Date(2026, 11, 29).toISOString()}),
  useSetSelectedDate: () => jest.fn(),
  useAddMealToDay: () => ({mutate: mockAdd})
}));

const shared = {id: 1, name: 'Shared', ingredients_preview: '', is_mine: false};
const mine = {id: 2, name: 'Mine', ingredients_preview: '', is_mine: true};

function show(user: {id: number} | null, meals: Record<string, unknown>) {
  (useCurrentUser as jest.Mock).mockReturnValue({data: user});
  (useMeals as jest.Mock).mockReturnValue(meals);
  render(<MyMealsSection />);
}

describe('MyMealsSection', () => {
  it("lists only the user's meals and adds one to the selected day", () => {
    show({id: 5}, {data: [shared, mine]});

    expect(screen.queryByText('Shared')).not.toBeInTheDocument();
    expect(screen.getByLabelText('date')).toHaveValue('2026-12-29');
    fireEvent.click(screen.getByRole('button', {name: 'MealCard.add'}));

    expect(mockAdd).toHaveBeenCalledWith({mealId: 2, date: '2026-12-29'});
  });

  it('asks guests to log in', () => {
    show(null, {data: [shared]});

    expect(screen.getByRole('link', {name: 'login'})).toHaveAttribute(
      'href',
      '/login'
    );
  });

  it('shows the empty, loading and error states', () => {
    show({id: 5}, {data: [shared]});
    expect(screen.getByText(/empty/)).toBeInTheDocument();

    show({id: 5}, {isPending: true});
    expect(screen.getByText('loading')).toBeInTheDocument();

    show({id: 5}, {isError: true, isPending: false});
    expect(screen.getByRole('alert')).toHaveTextContent('error');
  });
});
