import { dynamoClient } from '@/config/dynamodbClient';
import { TransactWriteCommand, type TransactWriteCommandInput } from '@aws-sdk/lib-dynamodb';

interface StoreScoreType {
    username: string;
    sub: string;
    score: number;
    streaks: number;
}

export async function storeScore({ username, sub, score, streaks }: StoreScoreType) {
    const today = new Date().toISOString().split('T')[0]; //is date consistent across app
    const newStreak = streaks + 1;

    const input: TransactWriteCommandInput = {
        TransactItems: [
            {
                Put: {
                    TableName: 'jusswipe-score-dynamodb',
                    Item: {
                        userId: sub,
                        username,
                        recordId: today,
                        score: score,
                    },
                    ConditionExpression: 'attribute_not_exists(userId) AND attribute_not_exists(recordId)',
                },
            },
            {
                Update: {
                    TableName: 'jusswipe-score-dynamodb',
                    Key: {
                        userId: sub,
                        recordId: 'SUMMARY',
                    },

                    UpdateExpression:
                        'ADD overallScore :score, gamesPlayed :one SET username = :username, lastPlayedDate = :today, streaks = :newStreak, leaderboard = :leaderboard, score = if_not_exists(overallScore, :zero) + :score',

                    ExpressionAttributeValues: {
                        ':score': score,
                        ':one': 1,
                        ':username': username,
                        ':today': today,
                        ':newStreak': newStreak,
                        ':leaderboard': 'OVERALL_SUMMARY',
                        ':zero': 0,
                    },
                },
            },
        ],
        //ClientRequestToken: 'idk', //idempotency
    };

    try {
        const command = new TransactWriteCommand(input);
        const res = await dynamoClient.send(command);

        console.log(res);
        return {
            newStreak,
        };
    } catch (err) {
        console.error('Failed to Store score', err);
        throw err;
    }
}
