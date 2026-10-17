/** @jest-environment node */
import { POST } from './route';
import { GET } from '../checkUserState/route';
import { cookies } from 'next/headers';
import { verifyJwt } from '@/app/aws/auth/jwt';
import { getQuestions } from '@/app/aws/questions/getDynamodbQuestions';
import { storeScore } from '@/app/aws/score/storeDynamodbUserScore';
import { userState } from '@/app/aws/userStateDynamodb/userState';
import { calculateScore, InvalidAnswersError } from '@/app/game/calculateScore';

jest.mock('next/headers', () => ({ cookies: jest.fn() }));
jest.mock('@/app/aws/auth/jwt', () => ({ verifyJwt: jest.fn() }));
jest.mock('@/app/aws/questions/getDynamodbQuestions', () => ({ getQuestions: jest.fn() }));
jest.mock('@/app/aws/score/storeDynamodbUserScore', () => ({ storeScore: jest.fn() }));
jest.mock('@/app/aws/userStateDynamodb/userState', () => ({ userState: jest.fn() }));
jest.mock('@/utils/validateStreaks', () => ({ validateStreak: jest.fn(() => 0) }));
jest.mock('@/app/game/calculateScore', () => ({
    calculateScore: jest.fn(),
    InvalidAnswersError: class InvalidAnswersError extends Error {},
}));

const values = new Map<string, string>();
const setCookie = jest.fn();
const request = () =>
    new Request('http://localhost/api/postScore', { method: 'POST', body: JSON.stringify({ userAns: [] }) });

beforeEach(() => {
    jest.clearAllMocks();
    values.clear();
    jest.mocked(cookies).mockResolvedValue({
        get: (name: string) => (values.has(name) ? { name, value: values.get(name)! } : undefined),
        set: setCookie,
    } as unknown as Awaited<ReturnType<typeof cookies>>);
    jest.mocked(verifyJwt).mockResolvedValue(null);
    jest.mocked(getQuestions).mockResolvedValue([]);
    jest.mocked(calculateScore).mockReturnValue(3);
    jest.mocked(userState).mockResolvedValue({ $metadata: {} });
    jest.mocked(storeScore).mockResolvedValue({ newStreak: 1 });
});

test('sets an HttpOnly guest cookie only after successfully scoring a round', async () => {
    const response = await POST(request());
    expect(await response.json()).toEqual({ score: 3 });
    const today = new Date().toISOString().split('T')[0];
    expect(setCookie).toHaveBeenCalledWith(
        'guestDatePlayed',
        today,
        expect.objectContaining({ httpOnly: true, sameSite: 'lax', path: '/' })
    );
    const expires = setCookie.mock.calls[0][2].expires as Date;
    expect(expires.getUTCHours()).toBe(0);
    expect(expires.getTime()).toBeGreaterThan(Date.now());
    expect(storeScore).not.toHaveBeenCalled();
});

test('rejects a repeated guest submission before fetching questions', async () => {
    values.set('guestDatePlayed', new Date().toISOString().split('T')[0]);
    const response = await POST(request());
    expect(response.status).toBe(409);
    expect(getQuestions).not.toHaveBeenCalled();
    expect(setCookie).not.toHaveBeenCalled();
    expect(await (await GET()).json()).toEqual({ success: false, played: true, streaks: null });
});

test('allows a guest again when the cookie date is from an earlier day', async () => {
    values.set('guestDatePlayed', '2000-01-01');
    expect(await (await GET()).json()).toEqual({ success: false, played: false, streaks: null });
    expect((await POST(request())).status).toBe(200);
    expect(setCookie).toHaveBeenCalled();
});

test('treats an expired token as a guest and still enforces the cookie', async () => {
    values.set('accessToken', 'expired');
    values.set('guestDatePlayed', new Date().toISOString().split('T')[0]);
    expect((await POST(request())).status).toBe(409);
});

test('does not let the guest cookie block a valid authenticated account', async () => {
    values.set('accessToken', 'valid');
    values.set('guestDatePlayed', new Date().toISOString().split('T')[0]);
    jest.mocked(verifyJwt).mockResolvedValue({ sub: 'user', username: 'player' } as NonNullable<
        Awaited<ReturnType<typeof verifyJwt>>
    >);
    expect((await POST(request())).status).toBe(201);
    expect(storeScore).toHaveBeenCalled();
    expect(setCookie).not.toHaveBeenCalled();
});

test('does not consume the guest round for invalid answers', async () => {
    jest.mocked(calculateScore).mockImplementationOnce(() => {
        throw new InvalidAnswersError('Invalid answers');
    });
    expect((await POST(request())).status).toBe(400);
    expect(setCookie).not.toHaveBeenCalled();
});
