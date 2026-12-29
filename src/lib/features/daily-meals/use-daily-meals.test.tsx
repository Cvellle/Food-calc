import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import {act, renderHook, waitFor} from '@testing-library/react';
import type {ReactNode} from 'react';
import {useCurrentUser} from '@/lib/features/auth/use-auth';
import {fetchMealById} from '@/lib/features/meals/meals-api';
import {addDailyMealAction, removeDailyMealAction} from './actions';
import {fetchDailyMeals} from './daily-meals-api';
import type {DailyMeal} from './types';
import {
  useAddMealToDay,
  useDailyMeals,
  useRemoveMealFromDay
} from './use-daily-meals';

jest.mock('./actions', () => ({
  addDailyMealAction: jest.fn(),
  removeDailyMealAction: jest.fn()
}));
jest.mock('./daily-meals-api', () => ({fetchDailyMeals: jest.fn()}));
jest.mock('@/lib/features/meals/meals-api', () => ({fetchMealById: jest.fn()}));
jest.mock('@/lib/features/auth/use-auth', () => ({useCurrentUser: jest.fn()}));

const input = {mealId: 3, date: '2026-12-29'};
const saved: DailyMeal = {
  id: 1,
  name: 'Soup',
  date: '2026-12-29',
  nutrients: [],
  items: []
};

function setUser(user: {id: number} | null) {
  (useCurrentUser as jest.Mock).mockReturnValue({data: user});
}

function setup() {
  const client = new QueryClient({defaultOptions: {queries: {retry: false}}});
  const wrapper = ({children}: {children: ReactNode}) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(
    () => ({
      list: useDailyMeals(),
      add: useAddMealToDay(),
      remove: useRemoveMealFromDay()
    }),
    {wrapper}
  );
}

describe('daily meals hooks', () => {
  beforeEach(() => jest.resetAllMocks());

  it('saves for a logged-in user, then reloads the saved list', async () => {
    setUser({id: 5});
    jest.mocked(fetchDailyMeals).mockResolvedValueOnce([]);
    jest.mocked(fetchDailyMeals).mockResolvedValue([saved]);
    jest.mocked(addDailyMealAction).mockResolvedValue({success: true});
    const {result} = setup();
    await waitFor(() => expect(result.current.list.data).toEqual([]));

    await act(async () => {
      await result.current.add.mutateAsync(input);
    });

    expect(addDailyMealAction).toHaveBeenCalledWith(input);
    await waitFor(() => expect(result.current.list.data).toEqual([saved]));
  });

  it('reports an error when saving fails', async () => {
    setUser({id: 5});
    jest.mocked(fetchDailyMeals).mockResolvedValue([]);
    jest
      .mocked(addDailyMealAction)
      .mockResolvedValue({success: false, error: 'Unauthorized'});
    const {result} = setup();

    act(() => result.current.add.mutate(input));

    await waitFor(() => expect(result.current.add.isError).toBe(true));
  });

  it("keeps a guest's meals in memory and hides them after login", async () => {
    setUser(null);
    jest
      .mocked(fetchMealById)
      .mockResolvedValue({
        id: 3,
        name: 'Soup',
        image: null,
        is_mine: false,
        nutrients: [],
        items: []
      });
    const {result, rerender} = setup();
    await waitFor(() => expect(result.current.list.data).toEqual([]));

    for (let i = 0; i < 2; i++) {
      await act(async () => {
        await result.current.add.mutateAsync(input);
      });
    }
    await waitFor(() => expect(result.current.list.data).toHaveLength(2));
    await act(async () => {
      await result.current.remove.mutateAsync(1);
    });

    await waitFor(() =>
      expect(result.current.list.data?.map((m) => m.id)).toEqual([2])
    );
    expect(addDailyMealAction).not.toHaveBeenCalled();
    expect(removeDailyMealAction).not.toHaveBeenCalled();

    setUser({id: 5});
    jest.mocked(fetchDailyMeals).mockResolvedValue([saved]);
    rerender();
    await waitFor(() => expect(result.current.list.data).toEqual([saved]));
  });
});
