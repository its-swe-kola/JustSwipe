import { cookies } from 'next/headers';
import { verifyJwt } from '../../aws/auth/jwt';
import { userState } from '../../aws/userStateDynamodb/userState';
import { validateStreak } from '@/utils/validateStreaks';

export async function GET() {
    const todaysDate = new Date().toISOString().split('T')[0];
    let userPlayed = false;
    let userStreaks;

    //check cookies
    const cookieStore = await cookies();
    const token = cookieStore.get('accessToken')?.value;

    if (!token) {
        return Response.json({ error: 'Not authenticated' }, { status: 401 });
    }
    const payload = await verifyJwt(token);

    if (!payload?.sub) {
        return Response.json({ message: 'missing username or sub' });
    }

    //run dynamodb function that checks the db
    const res = await userState(payload?.sub);

    //this is for streaks
    //if (!res?.Item?.lastPlayedDate) {
    //  userStreaks = 0; //i dont need this
    //} else {
    let lastPlayedDate = res?.Item?.lastPlayedDate;
    let streaks = res.Item?.streaks;

    userStreaks = validateStreak({ dbLastPlayedDate: lastPlayedDate, dbStreaks: streaks });
    //}

    //userStreaks = res?.Item?.lastPlayedDate ? todaysDate : prevDate;
    if (res?.Item?.lastPlayedDate == todaysDate) {
        userPlayed = true;
    }

    //console.log('userTest response', res);
    return Response.json({
        played: userPlayed,
        streaks: userStreaks,
    });
}

/**
 * user comes on homw screen, you get play button or score and leaderboard.
 *
 * LASTPLAYED DATE CAN BE TWO THINGS
 * ANYDATE
 * TODAY =>
 *
 *
 *
 */
