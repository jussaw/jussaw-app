import { fireEvent, render, screen } from '@testing-library/react';

import TimelineScrollbar from '../TimelineScrollbar';

vi.stubGlobal(
  'IntersectionObserver',
  vi.fn(() => ({ observe: vi.fn(), disconnect: vi.fn() })),
);

// matchMedia not available in jsdom
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  })),
});

describe('TimelineScrollbar', () => {
  it('renders as a nav with aria-label', () => {
    const { container } = render(<TimelineScrollbar />);
    const el = container.firstChild as HTMLElement;
    expect(el.tagName).toBe('NAV');
    expect(el).toHaveAttribute('aria-label', 'Page sections');
  });

  it('renders a dot for each section', () => {
    render(<TimelineScrollbar />);
    expect(screen.getByText('jussaw')).toBeInTheDocument();
    expect(screen.getByText('Skills')).toBeInTheDocument();
    expect(screen.getByText('Experience')).toBeInTheDocument();
    expect(screen.getByText('Projects')).toBeInTheDocument();
    expect(screen.getByText('Hobbies')).toBeInTheDocument();
  });

  it('renders clickable buttons for each section', () => {
    render(<TimelineScrollbar />);
    expect(screen.getByLabelText('Scroll to jussaw')).toBeInTheDocument();
    expect(screen.getByLabelText('Scroll to Skills')).toBeInTheDocument();
    expect(screen.getByLabelText('Scroll to Experience')).toBeInTheDocument();
    expect(screen.getByLabelText('Scroll to Projects')).toBeInTheDocument();
    expect(screen.getByLabelText('Scroll to Hobbies')).toBeInTheDocument();
    expect(screen.getByLabelText('Scroll to Terminal')).toBeInTheDocument();
  });

  describe('clicking a section', () => {
    let sections: HTMLElement[];
    let scrollTo: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
      // offsetTop is the section's layout position; jsdom does no layout, so set it by hand.
      sections = [
        ['hero', 48],
        ['hobbies', 5546],
      ].map(([id, offsetTop]) => {
        const el = document.createElement('section');
        el.id = id as string;
        Object.defineProperty(el, 'offsetTop', { value: offsetTop, configurable: true });
        document.body.appendChild(el);
        return el;
      });
      scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    });

    afterEach(() => {
      sections.forEach((el) => el.remove());
      vi.restoreAllMocks();
    });

    it("scrolls to the section's layout position, ignoring the reveal transform", () => {
      // An unrevealed section is drawn 24px low; the drawn box must not be the target.
      sections[1].style.transform = 'translateY(24px)';
      render(<TimelineScrollbar />);

      fireEvent.click(screen.getByLabelText('Scroll to Hobbies'));

      expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: 5546 }));
    });

    it('scrolls to the very top for the first section', () => {
      render(<TimelineScrollbar />);

      fireEvent.click(screen.getByLabelText('Scroll to jussaw'));

      expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: 0 }));
    });

    it('marks the clicked section as the current one', () => {
      render(<TimelineScrollbar />);
      expect(screen.getByLabelText('Scroll to jussaw')).toHaveAttribute('aria-current', 'location');

      fireEvent.click(screen.getByLabelText('Scroll to Hobbies'));

      expect(screen.getByLabelText('Scroll to Hobbies')).toHaveAttribute(
        'aria-current',
        'location',
      );
      expect(screen.getByLabelText('Scroll to jussaw')).not.toHaveAttribute('aria-current');
    });
  });
});
