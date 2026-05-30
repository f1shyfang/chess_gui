import React from 'react';
import { render } from '@testing-library/react';
import { EvalBar } from './EvalBar';

function getWhiteHeight(container: HTMLElement): number {
  const white = container.querySelector('.eval-white') as HTMLElement;
  return parseFloat(white.style.flexGrow);
}

test('equal position shows 50/50', () => {
  const { container } = render(<EvalBar evaluation={0} mate={null} />);
  const pct = getWhiteHeight(container);
  expect(pct).toBeCloseTo(50, 0);
});

test('white advantage tilts bar above 50', () => {
  const { container } = render(<EvalBar evaluation={150} mate={null} />);
  expect(getWhiteHeight(container)).toBeGreaterThan(50);
});

test('black advantage tilts bar below 50', () => {
  const { container } = render(<EvalBar evaluation={-150} mate={null} />);
  expect(getWhiteHeight(container)).toBeLessThan(50);
});

test('white mate shows bar near 100', () => {
  const { container } = render(<EvalBar evaluation={null} mate={3} />);
  expect(getWhiteHeight(container)).toBeGreaterThan(90);
});

test('black mate shows bar near 0', () => {
  const { container } = render(<EvalBar evaluation={null} mate={-3} />);
  expect(getWhiteHeight(container)).toBeLessThan(10);
});

test('displays numeric eval label', () => {
  const { getByText } = render(<EvalBar evaluation={134} mate={null} />);
  expect(getByText('+1.34')).toBeInTheDocument();
});

test('displays mate label', () => {
  const { getByText } = render(<EvalBar evaluation={null} mate={3} />);
  expect(getByText('M3')).toBeInTheDocument();
});
