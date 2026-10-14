import { storeScore } from '@/app/aws/score/storeDynamodbUserScore';
import { verifyJwt } from '@/app/aws/auth/jwt';
import { cookies } from 'next/headers';
import { calculateScore, InvalidAnswersError } from '@/app/game/calculateScore';
import { getQuestions } from '@/app/aws/getDynamodbQuestions';
import type { Question } from '@/app/game/types';
import { userState } from '@/app/aws/userStateDynamodb/userState';
import { validateStreak } from '@/utils/validateStreaks';

//refactor this route it should only send request
//streaks, score validation adn calculation

export async function POST(request: Request) {
    try {
        let streaks: number;
        //data validtion for score - runtime check
        const data: unknown = await request.json();
        if (typeof data !== 'object' || data === null || !('userAns' in data)) {
            return Response.json({ error: 'Missing answers' }, { status: 400 });
        }

        const cookieStore = await cookies();
        const token = cookieStore.get('accessToken')?.value;
        const payload = token ? await verifyJwt(token) : null;
        const authenticated = Boolean(payload?.username && payload?.sub);

        const today = new Date().toISOString().split('T')[0];
        if (!authenticated && cookieStore.get('guestDatePlayed')?.value === today) {
            return Response.json({ error: 'You have already played today.' }, { status: 409 });
        }

        const questions: Question[] | undefined = await getQuestions(today);

        if (!questions) {
            return Response.json(
                { error: 'Questions unavailable' },
                { status: 503 } //service unavailable
            );
        }

        //calculate the score
        const score = calculateScore(data.userAns, questions);

        if (authenticated && payload?.username && payload.sub) {
            //get the user state
            const usersState = await userState(payload?.sub);
            if (!usersState.Item) {
                streaks = 0;
            } else {
                const lastPlayedDate = usersState.Item?.lastPlayedDate;
                const dbStreaks = usersState.Item?.streaks;

                streaks = validateStreak({ dbLastPlayedDate: lastPlayedDate, dbStreaks });
            }

            const { newStreak } = await storeScore({
                //storescore returns the newstreak calcualted at the point of saving
                username: payload?.username,
                sub: payload?.sub,
                score,
                streaks,
            });

            return Response.json({ success: true, score: score, newStreak: newStreak }, { status: 201 }); //201 - because a new res was successfully generated on the server
        }

        const nextMidnight = new Date(`${today}T00:00:00.000Z`);
        nextMidnight.setUTCDate(nextMidnight.getUTCDate() + 1);
        cookieStore.set('guestDatePlayed', today, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            path: '/',
            expires: nextMidnight,
        });
        return Response.json({ score });
    } catch (error) {
        if (error instanceof InvalidAnswersError || error instanceof SyntaxError) {
            return Response.json({ error: error.message }, { status: 400 }); //client side error
        }

        console.error('Unable to store score:', error);

        return Response.json({ error: 'Unable to store score' }, { status: 500 }); //server side error
    }
}
