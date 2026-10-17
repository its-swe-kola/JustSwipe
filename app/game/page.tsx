'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { redirect } from 'next/navigation';
import { useRouter } from 'next/navigation';

import Questions from '../components/playerQuestions/Questions';
import Timer from '../components/questionTimer/Timer';
import type { Question, Answer } from './types';

export default function GameClient() {
    const router = useRouter();
    const [currentQuestion, setQuestions] = useState<Question[]>([]);
    const [answers, setAnswers] = useState<Answer[]>([]);
    const [currentQuestionIndex, setQuestionIndex] = useState(0);
    const [swipeCount, setSwipeCount] = useState(0);
    const [submitError, setSubmitError] = useState<string | null>(null);
    const [played, setPlayed] = useState<boolean | null>(null);
    const completedIndex = useRef(-1);
    const submitted = useRef(false);
    const question = currentQuestion[currentQuestionIndex];
    const [timer, setTimer] = useState<number>(5);

    useEffect(() => {
        async function checkUserState() {
            const res = await fetch('/api/checkUserState');
            const data = await res.json();
            setPlayed(data.played);
        }

        checkUserState();
    }, []);

    //====USE EFFECT TO LOAD QUESTIONS ======
    useEffect(() => {
        async function loadQuestions() {
            const response = await fetch('/api/questions');

            if (!response.ok) {
                throw new Error(`Questions request failed; ${response.status}`);
            }
            const data = await response.json(); //what is this does not run, you need to handle the errors

            setQuestions(data.questions); //all the questions - set once
        }

        loadQuestions();
    }, []);

    // Swipes and timeouts complete the same turn. Guard against both firing together.
    //study and understand this chnage
    const completeTurn = useCallback(
        (direction: Answer['answerDir']) => {
            if (!question || swipeCount >= 5 || completedIndex.current === currentQuestionIndex) {
                return;
            }
            completedIndex.current = currentQuestionIndex;
            setAnswers((previous) => [...previous, { questionID: question.ID, answerDir: direction }]);
            setQuestionIndex((c) => c + 1);
            setSwipeCount((c) => c + 1);
            setTimer(5);
        },
        [question, swipeCount, currentQuestionIndex]
    );

    const handleTimeOut = useCallback(() => completeTurn(null), [completeTurn]);
    const handlers = (direction: Answer['answerDir']) => completeTurn(direction);

    //Score endpoint
    useEffect(() => {
        //store score
        if (swipeCount === 5 && !submitted.current) {
            submitted.current = true;
            async function storeScore() {
                try {
                    const response = await fetch('/api/postScore', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({
                            userAns: answers, //send an array as the answer to be calculates at the back
                        }),
                    });

                    if (!response.ok) {
                        const error = await response.json();
                        throw new Error(error.error ?? 'Unable to submit your score'); //check this
                    }
                    const res = await response.json();
                    router.push(`/score?score=${res.score}&streak=${res.newStreak}`);
                } catch (error) {
                    setSubmitError(error instanceof Error ? error.message : 'Unable to submit your score');
                }
            }

            storeScore();
        }
    }, [swipeCount, answers, router]);

    if (played) {
        redirect('/');
    }

    if (played === null) {
        return <p>Loading...</p>;
    }

    if (swipeCount >= 5) {
        return submitError ? <p role="alert">{submitError}</p> : <p>Submitting your score...</p>;
    }

    if (!question) {
        return <p>Loading...</p>;
    }

    return (
        <div className="flex flex-col items-center min-h-screen bg-[#0C2340] pt-12 sm:pt-20 pb-8">
            <Timer timer={timer} setTimer={setTimer} swipeCount={swipeCount} onTimeUp={handleTimeOut} />
            <Questions question={question} handleSwipe={handlers} />
        </div>
    );
}
