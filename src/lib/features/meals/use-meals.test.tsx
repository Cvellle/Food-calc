import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import {act, renderHook} from '@testing-library/react';
import type {ReactNode} from 'react';
import {runPrediction} from '@/lib/nutrition/runPrediction';
import {createMealAction, updateMealScoreAction} from './actions';
import {mealsKeys} from './meals-keys';
import {useCreateMeal} from './use-meals';

jest.mock('./actions', () => ({
  createMealAction: jest.fn(),
  updateMealScoreAction: jest.fn()
}));
jest.mock('@/lib/nutrition/runPrediction', () => ({runPrediction: jest.fn()}));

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
    jest.spyOn(console, 'error').mockImplementation(() => {});
    jest.mocked(createMealAction).mockResolvedValue({success: true, meal});
    jest.mocked(updateMealScoreAction).mockResolvedValue({success: true});
    jest.mocked(runPrediction).mockResolvedValue(0.5);
  });
  afterEach(() => jest.restoreAllMocks());

  it('creates and scores a meal, then refreshes the list', async () => {
    const {create, invalidate} = setup();

    await expect(create()).resolves.toEqual(meal);

    expect(updateMealScoreAction).toHaveBeenCalledWith({mealId: 7, score: 0.5});
    expect(invalidate).toHaveBeenCalledWith({queryKey: mealsKeys.lists()});
  });

  it('still succeeds when the prediction fails', async () => {
    jest.mocked(runPrediction).mockRejectedValue(new Error('no model'));
    const {create, invalidate} = setup();

    await expect(create()).resolves.toEqual(meal);

    expect(invalidate).toHaveBeenCalled();
  });

  it('still succeeds when saving the score fails', async () => {
    jest
      .mocked(updateMealScoreAction)
      .mockResolvedValue({success: false, error: 'Failed to update score'});
    const {create} = setup();

    await expect(create()).resolves.toEqual(meal);
  });

  it('fails without scoring when the meal is not saved', async () => {
    jest
      .mocked(createMealAction)
      .mockResolvedValue({success: false, error: 'Failed to create meal'});
    const {create} = setup();

    await expect(create()).rejects.toThrow('Failed to create meal');

    expect(runPrediction).not.toHaveBeenCalled();
  });
});
