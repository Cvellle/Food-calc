/** @jest-environment node */
import {NextRequest} from 'next/server';
import * as service from '@/services/meals.service';
import {PATCH} from './[id]/score/route';
import {POST} from './create/route';

jest.mock('@/services/meals.service');

function request(method: string, body: unknown): NextRequest {
  return new NextRequest('http://localhost/api/meals', {
    method,
    body: JSON.stringify(body)
  });
}

const params = {params: Promise.resolve({id: '7'})};

describe('meal write routes', () => {
  beforeEach(() => jest.resetAllMocks());

  it('rejects an invalid meal without saving it', async () => {
    const res = await POST(request('POST', {name: 'Soup', items: []}));

    expect(res.status).toBe(400);
    expect(service.createMeal).not.toHaveBeenCalled();
  });

  it('passes a valid score to the service', async () => {
    jest
      .mocked(service.updateMealScore)
      .mockResolvedValue({id: 7, name: 'Soup', health_score: '0.5'});

    const res = await PATCH(request('PATCH', {score: 0.5}), params);

    expect(res.status).toBe(200);
    expect(service.updateMealScore).toHaveBeenCalledWith(7, 0.5);
  });

  it('returns 404 when scoring a missing meal', async () => {
    jest.mocked(service.updateMealScore).mockResolvedValue(null);

    const res = await PATCH(request('PATCH', {score: 0.5}), params);

    expect(res.status).toBe(404);
  });
});
