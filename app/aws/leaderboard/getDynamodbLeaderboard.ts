import { dynamoClient } from '@/config/dynamodbClient';
import { QueryCommand, type QueryCommandInput } from '@aws-sdk/lib-dynamodb';
import { isLeaderboardEntry, LEADERBOARD_LIMIT, type LeaderboardEntry } from '@/app/leaderboard/types';

export async function getLeaderboardData(): Promise<LeaderboardEntry[]> {
    const entries: LeaderboardEntry[] = [];
    let cursor: QueryCommandInput['ExclusiveStartKey'];

    // Summary records mirror overallScore into the index sort key, score.
    // A separate partition excludes legacy daily records.
    do {
        const response = await dynamoClient.send(
            new QueryCommand({
                TableName: process.env.AWS_DYNAMODB_SCORE_TABLE,
                IndexName: 'overall-score',
                KeyConditionExpression: 'leaderboard = :leaderboard',
                ExpressionAttributeValues: { ':leaderboard': 'OVERALL_SUMMARY' },
                ScanIndexForward: false,
                Limit: LEADERBOARD_LIMIT - entries.length,
                ExclusiveStartKey: cursor,
            })
        );

        for (const item of response.Items ?? []) {
            const entry = { ...item, score: item.overallScore };
            if (item.recordId !== 'SUMMARY' || !isLeaderboardEntry(entry)) {
                throw new Error('Invalid leaderboard record');
            }
            // Return only the fields needed by the table.
            entries.push({
                userId: entry.userId,
                recordId: entry.recordId,
                username: entry.username,
                score: entry.score,
            });
        }
        cursor = response.LastEvaluatedKey;
    } while (cursor && entries.length < LEADERBOARD_LIMIT);

    return entries;
}
