import { cookies } from 'next/headers';
import { verifyJwt } from '../../aws/auth/jwt';
import { userState } from '../../aws/userStateDynamodb/userState';
import { validateStreak } from '@/utils/validateStreaks';

export async function GET() {
    const todaysDate = new Date().toISOString().split('T')[0];
    let userPlayed = false;

    //check cookies
    const cookieStore = await cookies();
    const token = cookieStore.get('accessToken')?.value;

    const payload = token ? await verifyJwt(token) : null;
    if (!payload?.sub || !payload.username) {
        return Response.json(
            {
                success: false,
                played: cookieStore.get('guestDatePlayed')?.value === todaysDate,
                streaks: null,
            },
            { headers: { 'Cache-Control': 'no-store' } }
        );
    }

    //run dynamodb function that checks the db
    const res = await userState(payload?.sub);

    const lastPlayedDate = res?.Item?.lastPlayedDate;
    const streaks = res.Item?.streaks;

    const userStreaks = validateStreak({ dbLastPlayedDate: lastPlayedDate, dbStreaks: streaks });

    if (res?.Item?.lastPlayedDate == todaysDate) {
        userPlayed = true;
    }

    //console.log('userTest response', res);
    return Response.json(
        {
            played: userPlayed,
            streaks: userStreaks,
            success: true,
        },
        { headers: { 'Cache-Control': 'no-store' } }
    );
}

/**
 * user comes on homw screen, you get play button or score and leaderboard.
 *
 * LASTPLAYED DATE CAN BE TWO THINGS
 * ANYDATE
 * TODAY =>
 *
 *DO SOME CLEANING 
 APPLY ONE GAME PLAY FOR UNAUTH USERS 
 ADD MORE QUESTIONS 

 *
 */
