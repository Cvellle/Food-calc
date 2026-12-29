import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import {act, renderHook} from '@testing-library/react';
import type {ReactNode} from 'react';
import {useCurrentUser} from '@/lib/features/auth/use-auth';
import {dailyMealsKeys} from '@/lib/features/daily-meals/daily-meals-keys';
import {createMealAction, updateMealAction} from './actions';
import {mealsKeys} from './meals-keys';
import {useCreateMeal, useUpdateMeal} from './use-meals';

jest.mock('./actions', () => ({
  createMealAction: jest.fn(),
  updateMealAction: jest.fn()
}));
jest.mock('@/lib/features/auth/use-auth', () => ({useCurrentUser: jest.fn()}));

const meal = {id: 7, name: 'Soup'};
const input = {name: 'Soup', items: [{itemId: 3, quantity: 50}]};

function setup() {
  const queryClient = new QueryClient();
  const invalidate = jest.spyOn(queryClient, 'invalidateQueries');
  const wrapper = ({children}: {children: ReactNode}) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const {result} = renderHook(
    () => ({create: useCreateMeal(), update: useUpdateMeal(7)}),
    {wrapper}
  );
  // async, because act() returns a thenable that `resolves` doesn't wait for
  const create = async () =>
    act(() => result.current.create.mutateAsync(input));
  const update = async () =>
    act(() => result.current.update.mutateAsync(input));
  return {invalidate, create, update};
}

describe('useCreateMeal', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    (useCurrentUser as jest.Mock).mockReturnValue({data: {id: 5}});
    jest.mocked(createMealAction).mockResolvedValue({success: true, meal});
  });
  afterEach(() => jest.restoreAllMocks());

  it('creates a meal, then refreshes the list', async () => {
    const {create, invalidate} = setup();

    await expect(create()).resolves.toEqual(meal);

    expect(invalidate).toHaveBeenCalledWith({queryKey: mealsKeys.lists()});
  });

  it('fails without refreshing the list when the meal is not saved', async () => {
    jest
      .mocked(createMealAction)
      .mockResolvedValue({success: false, error: 'Failed to create meal'});
    const {create, invalidate} = setup();

    await expect(create()).rejects.toThrow('Failed to create meal');

    expect(invalidate).not.toHaveBeenCalled();
  });
});

describe('useUpdateMeal', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    (useCurrentUser as jest.Mock).mockReturnValue({data: {id: 5}});
  });
  afterEach(() => jest.restoreAllMocks());

  it('refreshes meals and daily meals after an edit', async () => {
    jest.mocked(updateMealAction).mockResolvedValue({success: true});
    const {update, invalidate} = setup();

    await update();

    expect(updateMealAction).toHaveBeenCalledWith(7, input);
    expect(invalidate.mock.calls.map(([filters]) => filters)).toEqual([
      {queryKey: mealsKeys.all},
      {queryKey: dailyMealsKeys.list(5)}
    ]);
  });

  it('reports why an edit was rejected', async () => {
    jest
      .mocked(updateMealAction)
      .mockResolvedValue({success: false, error: 'forbidden'});
    const {update, invalidate} = setup();

    await expect(update()).rejects.toMatchObject({code: 'forbidden'});
    expect(invalidate).not.toHaveBeenCalled();
  });
});
