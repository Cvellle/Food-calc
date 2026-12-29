import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import {act, renderHook} from '@testing-library/react';
import type {ReactNode} from 'react';
import {createMealAction} from './actions';
import {mealsKeys} from './meals-keys';
import {useCreateMeal} from './use-meals';

jest.mock('./actions', () => ({createMealAction: jest.fn()}));

const meal = {id: 7, name: 'Soup'};
const input = {name: 'Soup', items: [{itemId: 3, quantity: 50}]};

function setup() {
  const queryClient = new QueryClient();
  const invalidate = jest.spyOn(queryClient, 'invalidateQueries');
  const wrapper = ({children}: {children: ReactNode}) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const {result} = renderHook(() => useCreateMeal(), {wrapper});
  // async, because act() returns a thenable that `resolves` doesn't wait for
  const create = async () => act(() => result.current.mutateAsync(input));
  return {invalidate, create};
}

describe('useCreateMeal', () => {
  beforeEach(() => {
    jest.resetAllMocks();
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
