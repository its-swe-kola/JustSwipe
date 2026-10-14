import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, ScanCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';

// Dry run by default. Run with --apply after reviewing the proposed changes.
const apply = process.argv.includes('--apply');
const client = DynamoDBDocumentClient.from(new DynamoDBClient({ region: 'us-east-1' }));
const TableName = 'jusswipe-score-dynamodb';
let cursor;
let count = 0;

do {
    const response = await client.send(
        new ScanCommand({
            TableName,
            FilterExpression: 'recordId = :summary',
            ExpressionAttributeValues: { ':summary': 'SUMMARY' },
            ExclusiveStartKey: cursor,
        })
    );
    for (const item of response.Items ?? []) {
        if (
            typeof item.userId !== 'string' ||
            typeof item.username !== 'string' ||
            !Number.isSafeInteger(item.overallScore) ||
            item.overallScore < 0
        ) {
            throw new Error('Summary missing a valid user ID, username, or overallScore');
        }
        if (apply) {
            await client.send(
                new UpdateCommand({
                    TableName,
                    Key: { userId: item.userId, recordId: 'SUMMARY' },
                    UpdateExpression: 'SET leaderboard = :leaderboard, score = :score',
                    ConditionExpression: 'overallScore = :score',
                    ExpressionAttributeValues: { ':leaderboard': 'OVERALL_SUMMARY', ':score': item.overallScore },
                })
            );
        }
        count += 1;
    }
    cursor = response.LastEvaluatedKey;
} while (cursor);
console.log(`${apply ? 'Updated' : 'Would update'} ${count} summaries. Daily records are unchanged.`);
