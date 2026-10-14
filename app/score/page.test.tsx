import { fireEvent, render, screen } from '@testing-library/react';
import Score from './page';

let params = new URLSearchParams();
jest.mock('next/navigation', () => ({ useSearchParams: () => params }));
const fetchMock = jest.fn();
beforeEach(() => {
    fetchMock.mockReset();
    global.fetch = fetchMock;
    params = new URLSearchParams('score=99&streak=99');
});

test('uses saved results rather than editable URL values', async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => ({ score: 4, streaks: 2 }) });
    render(<Score />);
    expect(await screen.findByText('4')).toBeInTheDocument();
    expect(screen.getByLabelText('Your streak: 2 days')).toBeInTheDocument();
    expect(screen.queryByText('99')).not.toBeInTheDocument();
});

test('displays a saved zero score', async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => ({ score: 0, streaks: 1 }) });
    render(<Score />);
    expect(await screen.findByText('0')).toBeInTheDocument();
});

test('does not fall back to the URL when an authenticated user has no daily score', async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => ({ score: null, streaks: 0 }) });
    render(<Score />);
    expect(await screen.findByText('No score yet')).toBeInTheDocument();
    expect(screen.queryByText('99')).not.toBeInTheDocument();
});

test('guests retain their round score without a streak', async () => {
    params = new URLSearchParams('score=3&streak=8');
    fetchMock.mockResolvedValue({ ok: false, status: 401 });
    render(<Score />);
    expect(await screen.findByText('3')).toBeInTheDocument();
    expect(screen.queryByLabelText(/Your streak/)).not.toBeInTheDocument();
});

test('shows a read failure and retries without using URL values', async () => {
    fetchMock
        .mockResolvedValueOnce({ ok: false, status: 503 })
        .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ score: 2, streaks: 1 }) });
    render(<Score />);
    await screen.findByRole('alert');
    expect(screen.queryByText('99')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('2')).toBeInTheDocument();
});
