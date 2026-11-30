import { fireEvent, render, screen } from '@testing-library/react';
import Questions from './Questions';
import type { Question } from '@/app/game/types';

const mockQuestions: Question = {
    active: true,
    options: [
        {
            id: 'A',
            text: 'Kawhi',
        },
        {
            id: 'B',
            text: 'Klay',
        },
    ],
    correctOptionId: 'A',
    category: 'NBA',
    question: 'Who won the NBA Finals MVP in 2019?',
    ID: '1',
    imageA: 'images/Kawhi.jpeg',
    imageB: 'images/Klay.jpeg',
};

const mockSwipe: (direction: string) => void = () => {};

test('renders question text', async () => {
    render(<Questions question={mockQuestions} handleSwipe={mockSwipe} />);

    const questionText = await screen.findByText(mockQuestions.question);

    expect(questionText).toBeInTheDocument();
});

test('renders two images', async () => {
    render(<Questions question={mockQuestions} handleSwipe={mockSwipe} />);

    const images = await screen.findAllByRole('img');

    expect(images.length).toBe(2);
});

test.each([
    ['Kawhi', '←', 'left'],
    ['Klay', '→', 'right'],
])('choosing %s sends the matching swipe direction', (name, arrow, direction) => {
    const handleSwipe = jest.fn();
    render(<Questions question={mockQuestions} handleSwipe={handleSwipe} />);

    const button = screen.getByRole('button', { name: `Choose ${name}` });
    expect(button).toHaveTextContent(arrow);
    fireEvent.click(button);

    expect(handleSwipe).toHaveBeenCalledTimes(1);
    expect(handleSwipe).toHaveBeenCalledWith(direction);
});
