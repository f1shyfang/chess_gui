import { renderHook, act } from '@testing-library/react';
import { useTheme } from './useTheme';

beforeEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
});

test('defaults to dark theme', () => {
  const { result } = renderHook(() => useTheme());
  expect(result.current.theme).toBe('dark');
});

test('toggleTheme switches to light', () => {
  const { result } = renderHook(() => useTheme());
  act(() => result.current.toggleTheme());
  expect(result.current.theme).toBe('light');
});

test('theme persists to localStorage', () => {
  const { result } = renderHook(() => useTheme());
  act(() => result.current.toggleTheme());
  expect(localStorage.getItem('chess-theme')).toBe('light');
});

test('rehydrates stored theme on mount', () => {
  localStorage.setItem('chess-theme', 'light');
  const { result } = renderHook(() => useTheme());
  expect(result.current.theme).toBe('light');
});

test('sets data-theme attribute on html element', () => {
  const { result } = renderHook(() => useTheme());
  expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  act(() => result.current.toggleTheme());
  expect(document.documentElement.getAttribute('data-theme')).toBe('light');
});
