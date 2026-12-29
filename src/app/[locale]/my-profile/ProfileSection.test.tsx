import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import {fireEvent, render, screen} from '@testing-library/react';
import {useCurrentUser} from '@/lib/features/auth/use-auth';
import {updateAvatarAction} from '@/lib/features/profile/actions';
import {ProfileSection} from './ProfileSection';

jest.mock('next-intl', () => ({useTranslations: () => (key: string) => key}));
jest.mock('@/lib/features/auth/use-auth', () => ({useCurrentUser: jest.fn()}));
jest.mock('@/lib/features/profile/actions', () => ({
  updateAvatarAction: jest.fn()
}));

const user = {name: 'Ana Ilić', email: 'ana@example.com', profile_image: null};
const action = jest.mocked(updateAvatarAction);

function show(query: Record<string, unknown>) {
  (useCurrentUser as jest.Mock).mockReturnValue(query);
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ProfileSection />
    </QueryClientProvider>
  );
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

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'errors.invalidType'
    );
    expect(action).not.toHaveBeenCalled();
  });

  it('shows a failed upload', async () => {
    action.mockRejectedValue(new Error('network'));
    show({data: user});

    choose('image/png');

    expect(await screen.findByRole('alert')).toHaveTextContent('errors.failed');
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
