/** @jest-environment node */
import { getLeaderboardData } from './getDynamodbLeaderboard';
import { storeScore } from '../score/storeDynamodbUserScore';
import { dynamoClient } from '@/config/dynamodbClient';

jest.mock('@/config/dynamodbClient', () => ({ dynamoClient: { send: jest.fn() } }));
const send = jest.fn();
beforeEach(() => {
    send.mockReset();
    dynamoClient.send = send;
});
afterEach(() => jest.restoreAllMocks());

const summary = (userId: string, overallScore: number) => ({
    userId,
    username: userId,
    recordId: 'SUMMARY',
    overallScore,
});

test('queries only summary leaderboard records and returns overall totals', async () => {
    send.mockResolvedValue({ Items: [summary('alice', 20), summary('bob', 10)] });
    expect(await getLeaderboardData()).toEqual([
        { userId: 'alice', username: 'alice', recordId: 'SUMMARY', score: 20 },
        { userId: 'bob', username: 'bob', recordId: 'SUMMARY', score: 10 },
    ]);
    expect(send.mock.calls[0][0].input).toEqual(
        expect.objectContaining({
            IndexName: 'overall-score',
            ExpressionAttributeValues: { ':leaderboard': 'OVERALL_SUMMARY' },
            ScanIndexForward: false,
            Limit: 7,
        })
    );
});

test('continues a partial page until seven summaries are collected', async () => {
    const cursor = { userId: 'u1', recordId: 'SUMMARY' };
    send.mockResolvedValueOnce({
        Items: [summary('u0', 20), summary('u1', 19)],
        LastEvaluatedKey: cursor,
    }).mockResolvedValueOnce({ Items: Array.from({ length: 5 }, (_, i) => summary(`u${i + 2}`, 18 - i)) });
    expect(await getLeaderboardData()).toHaveLength(7);
    expect(send.mock.calls[1][0].input).toEqual(expect.objectContaining({ Limit: 5, ExclusiveStartKey: cursor }));
});

test('rejects a daily record in the summary partition', async () => {
    send.mockResolvedValue({ Items: [{ ...summary('alice', 10), recordId: '2026-10-12' }] });
    await expect(getLeaderboardData()).rejects.toThrow('Invalid leaderboard record');
});

test('saves daily scores separately and keeps the leaderboard sort key in sync with the summary total', async () => {
    jest.spyOn(console, 'log').mockImplementation(() => {});
    send.mockResolvedValue({ $metadata: {} });
    await storeScore({ username: 'alice', sub: 'alice-id', score: 4, streaks: 2 });
    const [daily, summaryUpdate] = send.mock.calls[0][0].input.TransactItems;
    expect(daily.Put.Item).not.toHaveProperty('leaderboard');
    expect(daily.Put.Item.score).toBe(4);
    expect(summaryUpdate.Update.Key.recordId).toBe('SUMMARY');
    expect(summaryUpdate.Update.ExpressionAttributeValues[':leaderboard']).toBe('OVERALL_SUMMARY');
    expect(summaryUpdate.Update.UpdateExpression).toContain('score = if_not_exists(overallScore, :zero) + :score');
    expect(summaryUpdate.Update.ExpressionAttributeValues[':zero']).toBe(0);
    expect(summaryUpdate.Update.UpdateExpression).toContain('ADD overallScore :score');
});
