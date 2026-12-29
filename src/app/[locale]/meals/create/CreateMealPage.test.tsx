import {render, screen, fireEvent, waitFor} from '@testing-library/react';
import {toast} from 'sonner';
import CreateMealPage from './page';
import {useCreateMeal} from '@/lib/features/meals/use-meals';
import {useItems} from '@/lib/features/items/use-items';

jest.mock('@/lib/features/meals/use-meals', () => ({
  useCreateMeal: jest.fn()
}));

jest.mock('@/lib/features/items/use-items', () => ({
  useItems: jest.fn()
}));

jest.mock('sonner', () => ({
  toast: {success: jest.fn(), error: jest.fn()}
}));

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key
}));

jest.mock('@/components/ItemCombobox', () => ({
  ItemCombobox: ({
    id,
    onChange
  }: {
    id: string;
    onChange: (id: number) => void;
  }) => (
    <button id={id} type="button" onClick={() => onChange(5)}>
      pick item
    </button>
  )
}));

const mockedMutateAsync = jest.fn();

function submitMeal() {
  render(<CreateMealPage />);
  fireEvent.change(screen.getByLabelText('name'), {
    target: {value: 'Soup'}
  });
  fireEvent.click(screen.getByText('pick item'));
  fireEvent.change(screen.getByLabelText('quantity'), {target: {value: '100'}});
  fireEvent.click(screen.getByRole('button', {name: 'createMeal'}));
}

beforeEach(() => {
  jest.clearAllMocks();
  (useCreateMeal as jest.Mock).mockReturnValue({
    mutateAsync: mockedMutateAsync,
    isPending: false
  });
  (useItems as jest.Mock).mockReturnValue({
    data: [
      {id: 1, name: 'Rice'},
      {id: 5, name: 'Chicken'}
    ]
  });
});

describe('CreateMealPage', () => {
  test('renders form elements', () => {
    render(<CreateMealPage />);

    expect(
      screen.getByRole('heading', {name: 'createMeal'})
    ).toBeInTheDocument();
    expect(screen.getByLabelText('name')).toBeInTheDocument();
  });

  test('shows validation error when submitting empty form', async () => {
    render(<CreateMealPage />);

    fireEvent.click(screen.getByRole('button', {name: /createMeal/i}));

    expect(await screen.findByText('nameRequired')).toBeInTheDocument();
    expect(mockedMutateAsync).not.toHaveBeenCalled();
  });

  test('shows a success toast and clears the form', async () => {
    mockedMutateAsync.mockResolvedValue({id: 1, name: 'Soup'});

    submitMeal();

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('created'));
    expect(screen.getByLabelText('name')).toHaveValue('');
  });

  test('shows an error toast and keeps the form', async () => {
    mockedMutateAsync.mockRejectedValue(new Error('failed'));

    submitMeal();

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith('createError')
    );
    expect(screen.getByLabelText('name')).toHaveValue('Soup');
  });
});
