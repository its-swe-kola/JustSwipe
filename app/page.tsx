'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import PageCard from './components/PageCard';
import Streaks from './components/Streaks';

export default function Home() {
    const [played, setPlayed] = useState<boolean | null>(null);
    const [streaks, setStreaks] = useState<number | null>(null);
    const [authenticated, setAuthenticated] = useState<boolean | null>(null);
    const [stateError, setStateError] = useState<string | null>(null);
    const router = useRouter();

    const handlePlayButton = () => {
        router.push('/game');
    };

    useEffect(() => {
        const controller = new AbortController();
        async function checkUserState() {
            try {
                const res = await fetch('/api/checkUserState', { signal: controller.signal, cache: 'no-store' });
                const data = await res.json();
                if (controller.signal.aborted) return;
                if (res.status === 401 || (res.ok && data.success !== true)) {
                    setAuthenticated(false);
                    setPlayed(data.played === true);
                    setStreaks(null);
                    return;
                }
                if (!res.ok) throw new Error('User state request failed');
                setAuthenticated(true);
                setPlayed(data.played === true);
                setStreaks(data.streaks ?? null);
            } catch {
                if (!controller.signal.aborted) {
                    setStateError('Unable to check your account. Please refresh to try again.');
                }
            }
        }
        void checkUserState();
        return () => controller.abort();
    }, []);

    function showStreaks() {
        if (streaks != null) {
            return <Streaks streaks={streaks} />;
        }
    }

    function userPlay() {
        if (stateError)
            return (
                <p role="alert" className="account-error">
                    {stateError}
                </p>
            );
        if (played === null) {
            return (
                <button className="account-button" type="button" disabled>
                    Checking today’s game…
                </button>
            );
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
                    <div className="home-play-state" aria-live="polite" aria-busy={played === null && !stateError}>
                        {userPlay()}
                    </div>
                    <Link className="account-button home-secondary" href="/leaderboard">
                        View leaderboard
                    </Link>
                    <div className="home-account-state" aria-busy={authenticated === null && !stateError}>
                        {authenticated === false && (
                            <Link className="account-button home-secondary" href="/login">
                                Log in
                            </Link>
                        )}
                        {authenticated === true && (
                            <p className="score-caption" role="status">
                                You’re signed in.
                            </p>
                        )}
                    </div>
                </div>
            </PageCard>
        </div>
    );
}
