import {render, screen} from '@testing-library/react';
import {getInitials, UserAvatar} from './UserAvatar';

describe('UserAvatar', () => {
  it.each([
    ['Ana', 'A'],
    ['ana marija petrović', 'AP'],
    ['  Đorđe   Šarić ', 'ĐŠ'],
    ['', '']
  ])('shortens "%s" to "%s"', (name, initials) => {
    expect(getInitials(name)).toBe(initials);
  });

  it('shows initials without an image', () => {
    const {container} = render(<UserAvatar name="Ana Ilić" image={null} />);

    expect(screen.getByText('AI')).toBeInTheDocument();
    expect(container.querySelector('img')).toBeNull();
  });

  it('shows the image instead of initials', () => {
    const url = 'https://store.public.blob.vercel-storage.com/a.webp';
    const {container} = render(<UserAvatar name="Ana Ilić" image={{url}} />);

    expect(container.querySelector('img')).toHaveAttribute('src', url);
    expect(screen.queryByText('AI')).not.toBeInTheDocument();
  });
});
