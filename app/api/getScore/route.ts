import { cookies } from 'next/headers';
import { verifyJwt } from '@/app/aws/auth/jwt';
import { getDynamodbUserScore } from '@/app/aws/score/getDynamodbUserScore';

export async function GET() {
    const headers = { 'Cache-Control': 'no-store' };
    try {
        const cookieStore = await cookies();
        const token = cookieStore.get('accessToken')?.value;
        const payload = token ? await verifyJwt(token) : null;

        if (!payload?.sub) {
            return Response.json({ error: 'Not authenticated' }, { status: 401, headers });
        }

        const result = await getDynamodbUserScore(payload.sub);
        return Response.json(result, { headers });
    } catch (error) {
        console.error('Unable to retrieve user score:', error);
        return Response.json({ error: 'Unable to load your score. Please try again.' }, { status: 503, headers });
    }
}
