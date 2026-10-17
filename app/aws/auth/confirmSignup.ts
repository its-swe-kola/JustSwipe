import { ConfirmSignUpCommand, CognitoIdentityProviderClient } from '@aws-sdk/client-cognito-identity-provider';

interface confirmType {
    clientId: string;
    username: string;
    code: string;
}
export async function confirmSignUp({ clientId, username, code }: confirmType) {
    const client = new CognitoIdentityProviderClient({
        region: process.env.AWS_REGION,
    });

    const command = new ConfirmSignUpCommand({
        ClientId: clientId,
        Username: username,
        ConfirmationCode: code,
    });

    const response = await client.send(command);
    //console.log(response);
    return response;
}
