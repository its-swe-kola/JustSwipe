import { TransactGetCommand, type TransactGetCommandInput } from '@aws-sdk/lib-dynamodb';
import { dynamoClient } from '@/config/dynamodbClient';

export async function getDynamodbUserScore(userSub: string) {
    const now = new Date();
    const today = now.toISOString().split('T')[0];
    const yesterday = new Date(now);
    yesterday.setUTCDate(yesterday.getUTCDate() - 1);
    const yesterdayDate = yesterday.toISOString().split('T')[0];

    // Read the daily result and summary together from the base table.
    const input: TransactGetCommandInput = {
        TransactItems: [
            {
                Get: {
                    TableName: process.env.AWS_DYNAMODB_SCORE_TABLE,
                    Key: { userId: userSub, recordId: today },
                },
            },
            {
                Get: {
                    TableName: process.env.AWS_DYNAMODB_SCORE_TABLE,
                    Key: { userId: userSub, recordId: 'SUMMARY' },
                },
            },
        ],
    };

    const command = new TransactGetCommand(input);
    const res = await dynamoClient.send(command);
    const daily = res.Responses?.[0]?.Item;
    const summary = res.Responses?.[1]?.Item;
    const score = daily?.score ?? null;
    if (score !== null && (typeof score !== 'number' || !Number.isSafeInteger(score) || score < 0)) {
        throw new Error('Invalid saved score');
    }
    const savedStreak = summary?.streaks ?? 0;
    if (typeof savedStreak !== 'number' || !Number.isSafeInteger(savedStreak) || savedStreak < 0) {
        throw new Error('Invalid saved streak');
    }
    const streaks = summary?.lastPlayedDate === today || summary?.lastPlayedDate === yesterdayDate ? savedStreak : 0;
    return { date: today, score, streaks };
}
