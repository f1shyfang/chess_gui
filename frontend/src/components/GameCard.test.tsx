import React from 'react';
import { render, fireEvent } from '@testing-library/react';
import { GameCard } from './GameCard';

const game = {
  white: 'hikaru',
  black: 'magnuscarlsen',
  result: '1/2-1/2',
  timeControl: '300+3',
  date: '2024.05.30',
};

test('renders player names', () => {
  const { getByText } = render(
    <GameCard game={game} isActive={false} onClick={() => {}} />
  );
  expect(getByText('hikaru')).toBeInTheDocument();
  expect(getByText('magnuscarlsen')).toBeInTheDocument();
});

test('renders result', () => {
  const { getByText } = render(
    <GameCard game={game} isActive={false} onClick={() => {}} />
  );
  expect(getByText('½–½')).toBeInTheDocument();
});

test('active card has active class', () => {
  const { container } = render(
    <GameCard game={game} isActive={true} onClick={() => {}} />
  );
  expect(container.firstChild).toHaveClass('active');
});

test('calls onClick when clicked', () => {
  const handleClick = jest.fn();
  const { container } = render(
    <GameCard game={game} isActive={false} onClick={handleClick} />
  );
  fireEvent.click(container.firstChild!);
  expect(handleClick).toHaveBeenCalledTimes(1);
});
