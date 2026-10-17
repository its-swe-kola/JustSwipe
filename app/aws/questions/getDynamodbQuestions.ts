import { GetCommand } from '@aws-sdk/lib-dynamodb';
import { dynamoClient } from '@/config/dynamodbClient';

const today = new Date().toISOString().split('T')[0];

export async function getQuestions(date: string | null) {
    const params = {
        TableName: process.env.AWS_DYNAMODB_QUESTION_TABLE,
        Key: {
            date: date || today,
        },
    };

    try {
        const response = await dynamoClient.send(new GetCommand(params));
        console.log(response);
        //console.log(response.Item?.questions);
        //console.log('result : ' + JSON.stringify(response));
        //handle missing item (i.e item could be undefined)
        return response.Item?.questions;
    } catch (err) {
        console.error('Failed to retrieve questions:', err);
    }
}
