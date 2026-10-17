import { dynamoClient } from '@/config/dynamodbClient';
import { GetCommand } from '@aws-sdk/lib-dynamodb';

//here we are getting the users summary data to make checks for streaks and lastplayed.
export async function userState(userSub: string) {
    const params = {
        TableName: process.env.AWS_DYNAMODB_SCORE_TABLE,
        Key: {
            userId: userSub,
            recordId: 'SUMMARY',
        },
    };

    try {
        const res = await dynamoClient.send(new GetCommand(params));
        //console.log('this ', res);
        return res;
    } catch (error) {
        console.error('Failed to validate user state', error);
        console.log(error);
        throw error;
    }
}
