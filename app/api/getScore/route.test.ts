/** @jest-environment node */
import { GET } from './route';
import { cookies } from 'next/headers';
import { verifyJwt } from '@/app/aws/auth/jwt';
import { dynamoClient } from '@/config/dynamodbClient';

jest.mock('next/headers', () => ({ cookies: jest.fn() }));
jest.mock('@/app/aws/auth/jwt', () => ({ verifyJwt: jest.fn() }));
jest.mock('@/config/dynamodbClient', () => ({ dynamoClient: { send: jest.fn() } }));
const send = jest.mocked(dynamoClient.send);
beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(cookies).mockResolvedValue({ get: () => ({ value: 'token' }) } as unknown as Awaited<
        ReturnType<typeof cookies>
    >);
    jest.mocked(verifyJwt).mockResolvedValue({ sub: 'user-1' } as NonNullable<Awaited<ReturnType<typeof verifyJwt>>>);
});
afterEach(() => jest.restoreAllMocks());

test('reads today and summary for the verified user and returns score and streak', async () => {
    const today = new Date().toISOString().split('T')[0];
    send.mockResolvedValue({
        Responses: [{ Item: { score: 4 } }, { Item: { streaks: 3, lastPlayedDate: today } }],
    } as never);
    const response = await GET();
    expect(await response.json()).toEqual({ date: today, score: 4, streaks: 3 });
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    const command = send.mock.calls[0][0] as unknown as { input: { TransactItems: unknown[] } };
    expect(command.input.TransactItems).toEqual(
        [today, 'SUMMARY'].map((recordId) => ({
            Get: { TableName: process.env.AWS_DYNAMODB_SCORE_TABLE, Key: { userId: 'user-1', recordId } },
        }))
    );
});

test('returns 401 without querying DynamoDB for an invalid token', async () => {
    jest.mocked(verifyJwt).mockResolvedValue(null);
    expect((await GET()).status).toBe(401);
    expect(send).not.toHaveBeenCalled();
});

test('returns no score and zero streak when no records exist', async () => {
    send.mockResolvedValue({ Responses: [{}, {}] } as never);
    expect(await (await GET()).json()).toEqual({
        date: new Date().toISOString().split('T')[0],
        score: null,
        streaks: 0,
    });
});

test('expires an old summary streak', async () => {
    send.mockResolvedValue({
        Responses: [{ Item: { score: 0 } }, { Item: { streaks: 5, lastPlayedDate: '2000-01-01' } }],
    } as never);
    expect((await (await GET()).json()).streaks).toBe(0);
});

test('returns 503 for a database failure', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    send.mockImplementationOnce(() => Promise.reject(new Error('Database unavailable')));
    expect((await GET()).status).toBe(503);
});
