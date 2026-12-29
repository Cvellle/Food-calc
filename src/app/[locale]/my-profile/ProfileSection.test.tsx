import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import {fireEvent, render, screen} from '@testing-library/react';
import {Toaster} from 'sonner';
import {useCurrentUser} from '@/lib/features/auth/use-auth';
import {
  changePasswordAction,
  updateAvatarAction,
  updateDetailsAction
} from '@/lib/features/profile/actions';
import {ProfileSection} from './ProfileSection';

jest.mock('next-intl', () => ({useTranslations: () => (key: string) => key}));
jest.mock('@/lib/features/auth/use-auth', () => ({useCurrentUser: jest.fn()}));
jest.mock('@/lib/features/profile/actions', () => ({
  changePasswordAction: jest.fn(),
  updateAvatarAction: jest.fn(),
  updateDetailsAction: jest.fn()
}));

const user = {name: 'Ana Ilić', email: 'ana@example.com', profile_image: null};
const action = jest.mocked(updateAvatarAction);

function show(query: Record<string, unknown>) {
  (useCurrentUser as jest.Mock).mockReturnValue(query);
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ProfileSection />
      <Toaster />
    </QueryClientProvider>
  );
}

function type(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), {target: {value}});
}

function submit(name: string) {
  const form = screen.getByRole('button', {name}).closest('form');
  if (!form) throw new Error('The button is not in a form');
  fireEvent.submit(form);
}

function choose(type: string): File {
  const file = new File(['x'], 'photo', {type});
  fireEvent.change(screen.getByLabelText('uploadImage'), {
    target: {files: [file]}
  });
  return file;
}

describe('ProfileSection', () => {
  beforeEach(() => jest.resetAllMocks());

  it('shows the user and uploads the chosen image', async () => {
    action.mockResolvedValue({success: true});
    show({data: user});
    expect(screen.getByText('AI')).toBeInTheDocument();
    expect(screen.getByText('ana@example.com')).toBeInTheDocument();

    const file = choose('image/png');

    expect(await screen.findByText('uploaded')).toBeInTheDocument();
    expect(action.mock.calls[0][0].get('avatar')).toEqual(file);
  });

  it('rejects an unsupported file without uploading it', async () => {
    show({data: user});

    choose('application/pdf');

    expect(await screen.findByText('errors.invalidType')).toBeInTheDocument();
    expect(action).not.toHaveBeenCalled();
  });

  it('shows a failed upload', async () => {
    action.mockRejectedValue(new Error('network'));
    show({data: user});

    choose('image/png');

    expect(await screen.findByText('errors.failed')).toBeInTheDocument();
  });

  it('saves a new name without asking for the password', async () => {
    jest.mocked(updateDetailsAction).mockResolvedValue({success: true});
    show({data: user});

    type('name', 'Ana Marić');
    expect(screen.queryByLabelText('confirmEmailChange')).toBeNull();
    submit('save');

    expect(await screen.findByText('detailsSaved')).toBeInTheDocument();
    expect(jest.mocked(updateDetailsAction).mock.calls[0][0]).toEqual({
      name: 'Ana Marić',
      email: user.email,
      currentPassword: undefined
    });
  });

  it('asks for the password to change the email and shows errors', async () => {
    jest
      .mocked(updateDetailsAction)
      .mockResolvedValue({success: false, error: 'emailTaken'});
    show({data: user});

    type('email', 'new@example.com');
    type('confirmEmailChange', 'secret');
    submit('save');

    expect(await screen.findByRole('alert')).toHaveTextContent('emailTaken');
    expect(jest.mocked(updateDetailsAction).mock.calls[0][0]).toEqual({
      name: user.name,
      email: 'new@example.com',
      currentPassword: 'secret'
    });
  });

  it('changes the password only when both entries match', async () => {
    jest.mocked(changePasswordAction).mockResolvedValue({success: true});
    show({data: user});

    type('currentPassword', 'old-secret');
    type('newPassword', 'new-secret');
    type('repeatPassword', 'different');
    submit('changePassword');
    expect(screen.getByRole('alert')).toHaveTextContent('passwordMismatch');
    expect(changePasswordAction).not.toHaveBeenCalled();

    type('repeatPassword', 'new-secret');
    submit('changePassword');

    expect(await screen.findByText('passwordChanged')).toBeInTheDocument();
    expect(jest.mocked(changePasswordAction).mock.calls[0][0]).toEqual({
      currentPassword: 'old-secret',
      newPassword: 'new-secret'
    });
    expect(screen.getByLabelText('currentPassword')).toHaveValue('');
  });

  it('shows the guest, loading and error states', () => {
    show({data: null});
    expect(screen.getByRole('link', {name: 'login'})).toHaveAttribute(
      'href',
      '/login'
    );

    show({data: undefined});
    expect(screen.getByText('loading')).toBeInTheDocument();

    show({data: undefined, isError: true});
    expect(screen.getByRole('alert')).toHaveTextContent('error');
  });
});
