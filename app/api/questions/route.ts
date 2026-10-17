import { getQuestions } from '@/app/aws/questions/getDynamodbQuestions';
import { getS3PlayerImages } from '@/app/aws/getS3PlayerImages';

export async function GET() {
    const today = new Date().toISOString().split('T')[0];
    const questions = await getQuestions(today);

    const response = await getS3PlayerImages(questions);
    //console.log('API:' + response);
    //console.log(response);

    return Response.json({
        questions: response ?? [],
    });
}

/*added 50 questions using the cli,- file structure matters
need to add images 
after picking questions change state to used - lambda?

*/
