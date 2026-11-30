import type { Question, Answer } from '@/app/game/types';
import QuestionCard from './QuestionCard';
import PlayersCard from './PlayerCard';

type QuestionsProps = {
    question: Question;
    handleSwipe: (direction: Exclude<Answer['answerDir'], null>) => void;
};

export default function Questions({ question, handleSwipe }: QuestionsProps) {
    const players = [
        { direction: 'left', image: question.imageA, name: question.options[0].text, arrow: '←' },
        { direction: 'right', image: question.imageB, name: question.options[1].text, arrow: '→' },
    ] as const;

    return (
        <div className="mt-4 w-full max-w-2xl p-5">
            <QuestionCard question={question} />

            <div className="mt-6">
                <div className="flex gap-4">
                    {players.map(({ direction, image, name, arrow }) => (
                        <div key={direction} className="min-w-0 flex-1">
                            <PlayersCard direction={direction} image={image} name={name} onSwipe={handleSwipe} />
                            <button
                                type="button"
                                aria-label={`Choose ${name}`}
                                className="mx-auto mt-4 hidden size-12 cursor-pointer items-center justify-center rounded-full bg-white text-2xl font-bold text-[#0C2340] hover:bg-blue-100 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white md:flex"
                                onClick={() => handleSwipe(direction)}
                            >
                                <span aria-hidden="true">{arrow}</span>
                            </button>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
