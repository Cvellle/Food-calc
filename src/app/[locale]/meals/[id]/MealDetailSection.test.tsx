import {fireEvent, render, screen, waitFor} from '@testing-library/react';
import {toast} from 'sonner';
import type {MealDetails} from '@/lib/features/meals/types';
import {useMealById} from '@/lib/features/meals/use-meals';
import {MealDetailSection} from './MealDetailSection';

const mockUpdate = jest.fn();
const mockUpdateImage = jest.fn();

jest.mock('next-intl', () => ({useTranslations: () => (key: string) => key}));
jest.mock('sonner', () => ({
  toast: {success: jest.fn(), error: jest.fn(), promise: jest.fn()}
}));
jest.mock('@/lib/features/items/use-items', () => ({
  useItems: () => ({data: [{id: 3, name: 'Rice'}]})
}));
jest.mock('@/lib/features/meals/use-meals', () => ({
  MealError: class extends Error {},
  useMealById: jest.fn(),
  useUpdateMeal: () => ({mutateAsync: mockUpdate, isPending: false}),
  useUpdateMealImage: () => ({mutateAsync: mockUpdateImage, isPending: false})
}));

const meal: MealDetails = {
  id: 7,
  name: 'Soup',
  image: {url: 'https://blob.example/soup.webp'},
  is_mine: true,
  nutrients: [{nutrient: 'protein', unit: 'g', total: 12}],
  items: [{itemId: 3, name: 'Rice', quantity: 50, measurement: 'grams'}]
};

function show(query: {data?: MealDetails | null; isError?: boolean}) {
  (useMealById as jest.Mock).mockReturnValue(query);
  return render(<MealDetailSection mealId={7} />);
}

describe('MealDetailSection', () => {
  beforeEach(() => jest.clearAllMocks());

  it('shows the meal, without edit controls when it is not mine', () => {
    const {container} = show({data: {...meal, is_mine: false}});

    expect(screen.getByRole('heading', {name: 'Soup'})).toBeInTheDocument();
    expect(screen.getByText('Rice')).toBeInTheDocument();
    expect(container.querySelector('img')).toHaveAttribute(
      'src',
      meal.image?.url
    );
    expect(screen.queryByRole('button', {name: 'edit'})).toBeNull();
    expect(screen.queryByLabelText('changeImage')).toBeNull();
  });

  it('edits the name and items, then returns to the meal', async () => {
    mockUpdate.mockResolvedValue(undefined);
    show({data: meal});

    fireEvent.click(screen.getByRole('button', {name: 'edit'}));
    expect(screen.getByLabelText('item')).toHaveValue('Rice');
    fireEvent.change(screen.getByLabelText('name'), {target: {value: 'Stew'}});
    fireEvent.change(screen.getByLabelText('quantity'), {
      target: {value: '80'}
    });
    fireEvent.click(screen.getByRole('button', {name: 'save'}));

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('saved'));
    expect(mockUpdate).toHaveBeenCalledWith({
      name: 'Stew',
      items: [{itemId: 3, quantity: 80, measurement: 'grams'}]
    });
    expect(screen.getByRole('button', {name: 'edit'})).toBeInTheDocument();
  });

  it('keeps the form open when saving fails', async () => {
    mockUpdate.mockRejectedValue(new Error('network'));
    show({data: meal});

    fireEvent.click(screen.getByRole('button', {name: 'edit'}));
    fireEvent.click(screen.getByRole('button', {name: 'save'}));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith('errors.failed')
    );
    expect(screen.getByLabelText('name')).toHaveValue('Soup');
  });

  it('uploads a chosen image', () => {
    mockUpdateImage.mockResolvedValue(undefined);
    show({data: meal});
    const file = new File(['x'], 'photo', {type: 'image/png'});

    fireEvent.change(screen.getByLabelText('changeImage'), {
      target: {files: [file]}
    });

    expect(mockUpdateImage).toHaveBeenCalledWith(file);
  });

  it('shows the missing, loading and error states', () => {
    show({data: null});
    expect(screen.getByText('notFound')).toBeInTheDocument();

    show({});
    expect(screen.getByText('loading')).toBeInTheDocument();

    show({isError: true});
    expect(screen.getByRole('alert')).toHaveTextContent('error');
  });
});
