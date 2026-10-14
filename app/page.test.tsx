import { render, screen } from '@testing-library/react';
import Home from './page';

jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn() }) }));
const fetchMock = jest.fn();
beforeEach(() => {
    fetchMock.mockReset();
    global.fetch = fetchMock;
});

test('hides login for authenticated users who have not played', async () => {
    fetchMock.mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ success: true, played: false, streaks: 2 }),
    });
    render(<Home />);
    expect(screen.queryByRole('link', { name: 'Log in' })).not.toBeInTheDocument();
    expect(await screen.findByText('You’re signed in.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Log in' })).not.toBeInTheDocument();
});

test('shows login and play for a guest', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 401, json: async () => ({ error: 'Not authenticated' }) });
    render(<Home />);
    expect(await screen.findByRole('link', { name: 'Log in' })).toHaveAttribute('href', '/login');
    expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument();
});

test('keeps login hidden for authenticated users who already played', async () => {
    fetchMock.mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ success: true, played: true, streaks: 3 }),
    });
    render(<Home />);
    await screen.findByText('You have already played today.');
    expect(screen.queryByRole('link', { name: 'Log in' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Play' })).not.toBeInTheDocument();
});

test('treats an invalid-token response without success as signed out', async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => ({ message: 'missing username or sub' }) });
    render(<Home />);
    expect(await screen.findByRole('link', { name: 'Log in' })).toBeInTheDocument();
});

test('hides play for a guest who has completed today’s round', async () => {
    fetchMock.mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ success: false, played: true, streaks: null }),
    });
    render(<Home />);
    await screen.findByText('You have already played today.');
    expect(screen.queryByRole('button', { name: 'Play' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Log in' })).toBeInTheDocument();
});
