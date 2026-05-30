import React from 'react';
import { render, fireEvent } from '@testing-library/react';
import { MoveList } from './MoveList';

const moves = ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6'];

test('renders move tokens with move numbers', () => {
  const { getByText } = render(
    <MoveList moves={moves} currentIndex={0} onSelect={() => {}} />
  );
  expect(getByText('e4')).toBeInTheDocument();
  expect(getByText('e5')).toBeInTheDocument();
  expect(getByText('1.')).toBeInTheDocument();
});

test('highlights current move token', () => {
  const { getByText } = render(
    <MoveList moves={moves} currentIndex={2} onSelect={() => {}} />
  );
  expect(getByText('Nf3')).toHaveClass('current');
  expect(getByText('e4')).not.toHaveClass('current');
});

test('calls onSelect with half-move index on click', () => {
  const handleSelect = jest.fn();
  const { getByText } = render(
    <MoveList moves={moves} currentIndex={0} onSelect={handleSelect} />
  );
  fireEvent.click(getByText('Bb5'));
  expect(handleSelect).toHaveBeenCalledWith(4);
});

test('no token highlighted when currentIndex is -1', () => {
  const { container } = render(
    <MoveList moves={moves} currentIndex={-1} onSelect={() => {}} />
  );
  expect(container.querySelectorAll('.current')).toHaveLength(0);
});
