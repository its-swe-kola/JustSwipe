interface StreaksProps {
    streaks?: number | null;
}

export default function Streaks({ streaks }: StreaksProps) {
    const hasStreak = typeof streaks === 'number' && Number.isSafeInteger(streaks) && streaks >= 0;

    return (
        <div
            className="streak-card"
            aria-label={hasStreak ? `Your streak: ${streaks} ${streaks === 1 ? 'day' : 'days'}` : 'Streak unavailable'}
            title={hasStreak ? 'Your daily streak' : 'Streak unavailable'}
        >
            <svg className="streak-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                    d="M12 3c1 4-2 5-2 8 0 1 1 2 2 2 2 0 3-2 3-4 3 3 4 5 4 7a7 7 0 0 1-14 0c0-4 4-7 7-13Z"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                />
            </svg>
            <span className="streak-value">
                {hasStreak ? (
                    <>
                        <strong>{streaks}</strong> {streaks === 1 ? 'day' : 'days'}
                    </>
                ) : (
                    '—'
                )}
            </span>
        </div>
    );
}
