/** @jest-environment node */
import * as service from '@/services/meals.service';
import {createMealAction, updateMealScoreAction} from './actions';

jest.mock('@/services/meals.service');

const mocked = jest.mocked(service);
const input = {name: 'Soup', items: [{itemId: 3, quantity: 50}]};

describe('meal actions', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => jest.restoreAllMocks());

  it('creates a valid meal', async () => {
    mocked.createMeal.mockResolvedValue({
      id: 7,
      name: 'Soup',
      health_score: null
    });

    const result = await createMealAction(input);

    expect(mocked.createMeal).toHaveBeenCalledWith(input);
    expect(result).toEqual({success: true, meal: {id: 7, name: 'Soup'}});
  });

  it('rejects an invalid meal without saving it', async () => {
    const result = await createMealAction({name: 'Soup', items: []});

    expect(result).toEqual({success: false, error: 'Invalid meal data'});
    expect(mocked.createMeal).not.toHaveBeenCalled();
  });

  it('returns a safe error when saving fails', async () => {
    mocked.createMeal.mockRejectedValue(new Error('db down'));

    const result = await createMealAction(input);

    expect(result).toEqual({success: false, error: 'Failed to create meal'});
  });

  it('passes a valid score to the service', async () => {
    mocked.updateMealScore.mockResolvedValue({
      id: 7,
      name: 'Soup',
      health_score: '0.5'
    });

    const result = await updateMealScoreAction({mealId: 7, score: 0.5});

    expect(result).toEqual({success: true});
    expect(mocked.updateMealScore).toHaveBeenCalledWith(7, 0.5);
  });

  it('rejects an invalid score without saving it', async () => {
    const result = await updateMealScoreAction({mealId: 7, score: NaN});

    expect(result).toEqual({success: false, error: 'Invalid score'});
    expect(mocked.updateMealScore).not.toHaveBeenCalled();
  });

  it('reports a missing meal when scoring', async () => {
    mocked.updateMealScore.mockResolvedValue(null);

    const result = await updateMealScoreAction({mealId: 7, score: 0.5});

    expect(result).toEqual({success: false, error: 'Meal not found'});
  });
});
