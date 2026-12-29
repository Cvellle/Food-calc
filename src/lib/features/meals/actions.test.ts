/** @jest-environment node */
import {getRequestUser} from '@/lib/auth/request-user';
import * as service from '@/services/meals.service';
import {createMealAction} from './actions';

jest.mock('@/services/meals.service');
jest.mock('@/lib/auth/request-user', () => ({getRequestUser: jest.fn()}));

const mocked = jest.mocked(service);
const input = {name: 'Soup', items: [{itemId: 3, quantity: 50}]};

describe('meal actions', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => jest.restoreAllMocks());

  it('creates a valid meal', async () => {
    mocked.createMeal.mockResolvedValue({id: 7, name: 'Soup', owner_id: 5});
    jest.mocked(getRequestUser).mockResolvedValue({
      id: 5,
      name: 'Test',
      email: 'test@example.com',
      roles: null,
      profile_image: null
    });

    const result = await createMealAction(input);

    expect(mocked.createMeal).toHaveBeenCalledWith(input, 5);
    expect(result).toEqual({success: true, meal: {id: 7, name: 'Soup'}});
  });

  it('creates a shared meal for a guest', async () => {
    mocked.createMeal.mockResolvedValue({id: 7, name: 'Soup', owner_id: null});
    jest.mocked(getRequestUser).mockResolvedValue(null);

    await createMealAction(input);

    expect(mocked.createMeal).toHaveBeenCalledWith(input, null);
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
});
