'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import PageCard from './components/PageCard';
import Streaks from './components/Streaks';

export default function Home() {
    const [played, setPlayed] = useState<boolean | null>(null);
    const [streaks, setStreaks] = useState<number | null>(null);
    const router = useRouter();

    const handlePlayButton = () => {
        router.push('/game');
    };

    useEffect(() => {
        async function checkUserState() {
            const res = await fetch('/api/checkUserState');
            const data = await res.json();
            setPlayed(data.played);
            setStreaks(data.streaks);
            console.log(streaks); //print streaks in JSX
        }

        checkUserState();
    }, []);

    function showStreaks() {
        if (streaks != null) {
            return <Streaks streaks={streaks} />;
        }
    }

    function userPlay() {
        if (played === null) {
            return <p>Loading...</p>;
        }

        if (played) {
            return <p>You have already played today.</p>;
        }

        return (
            <button className="account-button" type="button" onClick={handlePlayButton}>
                Play
            </button>
        );
    }

    return (
        <div className="home-page">
            <PageCard
                eyebrow="YOUR DAILY BASKETBALL CHALLENGE"
                title="Just Swipe"
                description="Test your hoop knowledge."
            >
                {showStreaks()}
                <div className="home-actions">
                    {userPlay()}
                    <Link className="account-button home-secondary" href="/leaderboard">
                        View leaderboard
                    </Link>
                    <Link className="account-button home-secondary" href="/login">
                        Log in
                    </Link>
                </div>
            </PageCard>
        </div>
    );
}
