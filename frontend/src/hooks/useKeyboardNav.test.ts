import { renderHook } from '@testing-library/react';
import { useKeyboardNav } from './useKeyboardNav';

function fireKey(key: string, target: EventTarget = document) {
  const event = new KeyboardEvent('keydown', { key, bubbles: true });
  Object.defineProperty(event, 'target', { value: target });
  document.dispatchEvent(event);
}

test('ArrowLeft fires onPrev', () => {
  const onPrev = jest.fn();
  renderHook(() => useKeyboardNav({ onPrev }));
  fireKey('ArrowLeft');
  expect(onPrev).toHaveBeenCalledTimes(1);
});

test('ArrowRight fires onNext', () => {
  const onNext = jest.fn();
  renderHook(() => useKeyboardNav({ onNext }));
  fireKey('ArrowRight');
  expect(onNext).toHaveBeenCalledTimes(1);
});

test('Home fires onFirst', () => {
  const onFirst = jest.fn();
  renderHook(() => useKeyboardNav({ onFirst }));
  fireKey('Home');
  expect(onFirst).toHaveBeenCalledTimes(1);
});

test('End fires onLast', () => {
  const onLast = jest.fn();
  renderHook(() => useKeyboardNav({ onLast }));
  fireKey('End');
  expect(onLast).toHaveBeenCalledTimes(1);
});

test('f key fires onFlip', () => {
  const onFlip = jest.fn();
  renderHook(() => useKeyboardNav({ onFlip }));
  fireKey('f');
  expect(onFlip).toHaveBeenCalledTimes(1);
});

test('no-op when target is an input', () => {
  const onNext = jest.fn();
  renderHook(() => useKeyboardNav({ onNext }));
  const input = document.createElement('input');
  fireKey('ArrowRight', input);
  expect(onNext).not.toHaveBeenCalled();
});
