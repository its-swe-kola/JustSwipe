'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import PageCard from '../components/PageCard';
import Streaks from '../components/Streaks';

function ScoreContent() {
    const params = useSearchParams();
    const guestScoreParam = params.get('score');
    const guestScore = guestScoreParam !== null && guestScoreParam.trim() !== '' ? Number(guestScoreParam) : null;
    const [result, setResult] = useState<{ score: number | null; streaks: number | null } | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        async function loadScore() {
            try {
                const response = await fetch('/api/getScore', { cache: 'no-store', signal: controller.signal });
                if (controller.signal.aborted) return;
                if (response.status === 401) {
                    setResult({
                        score:
                            guestScore !== null && Number.isSafeInteger(guestScore) && guestScore >= 0
                                ? guestScore
                                : null,
                        streaks: null,
                    });
                    return;
                }
                if (!response.ok) throw new Error('Score request failed');
                const data: unknown = await response.json();
                if (
                    typeof data !== 'object' ||
                    data === null ||
                    !('score' in data) ||
                    !('streaks' in data) ||
                    (data.score !== null &&
                        (typeof data.score !== 'number' || !Number.isSafeInteger(data.score) || data.score < 0)) ||
                    typeof data.streaks !== 'number' ||
                    !Number.isSafeInteger(data.streaks) ||
                    data.streaks < 0
                )
                    throw new Error('Invalid score response');
                if (!controller.signal.aborted) setResult({ score: data.score, streaks: data.streaks });
            } catch {
                if (!controller.signal.aborted) setError('Unable to load your score. Please try again.');
            }
        }
        void loadScore();
        return () => controller.abort();
    }, [guestScore, attempt]);

    const score = result?.score;
    const hasScore = score !== null && score !== undefined;
    const loading = result === null && error === null;

    return (
        <PageCard
            eyebrow="ROUND COMPLETE"
            title={
                loading ? 'Your results' : error ? 'Unable to load results' : hasScore ? 'Nice work!' : 'No score yet'
            }
            description={
                loading
                    ? 'Loading your score…'
                    : error
                      ? 'Your saved results are temporarily unavailable.'
                      : hasScore
                        ? 'Every round puts your hoop knowledge to the test.'
                        : 'Complete a round to see your score here.'
            }
        >
            {loading && (
                <p role="status" className="account-description">
                    Please wait…
                </p>
            )}
            {error && (
                <>
                    <p role="alert" className="account-error">
                        {error}
                    </p>
                    <button
                        className="account-button leaderboard-retry"
                        onClick={() => {
                            setResult(null);
                            setError(null);
                            setAttempt((value) => value + 1);
                        }}
                    >
                        Try again
                    </button>
                </>
            )}
            {hasScore && (
                <div className="score-result">
                    <p className="account-eyebrow">YOUR SCORE</p>
                    <p className="score-number">{Number(score)}</p>
                    <p className="score-caption">Keep your basketball knowledge sharp.</p>
                </div>
            )}
            {result?.streaks != null && <Streaks streaks={result.streaks} />}
            <div className="score-actions">
                <Link className="account-button" href="/leaderboard">
                    View leaderboard
                </Link>
                <Link className="account-button home-secondary" href="/">
                    Back to home
                </Link>
            </div>
            <p className="account-footer">
                <Link href="/gameRules">View game rules</Link>
            </p>
        </PageCard>
    );
}

export default function Score() {
    return (
        <Suspense
            fallback={
                <PageCard eyebrow="ROUND COMPLETE" title="Your results" description="Loading your score…">
                    <p role="status">Please wait…</p>
                </PageCard>
            }
        >
            <ScoreContent />
        </Suspense>
    );
}
