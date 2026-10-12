interface validateStreakType {
    dbLastPlayedDate: string;
    dbStreaks: number;
}
export function validateStreak({ dbLastPlayedDate, dbStreaks }: validateStreakType): number {
    const todaysDate = new Date().toISOString().split('T')[0];

    const yesterdayDate = new Date();
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    const prevDate = yesterdayDate.toISOString().split('T')[0];

    //let userStreaks = dbLastPlayedDate == todaysDate || prevDate ? dbStreaks : 0;
    const isCurrent = dbLastPlayedDate === todaysDate || dbLastPlayedDate === prevDate; //true or false
    const previousStreak = dbStreaks ?? 0;
    return isCurrent ? previousStreak : 0;
}
