import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

// Proves the jsdom project runs `.test.tsx` files under src/app (vitest.config.ts).
describe('jsdom test environment', () => {
  test('renders a React element with Testing Library', () => {
    render(<p>environment ok</p>);
    expect(screen.getByText('environment ok')).toBeTruthy();
    expect(typeof document).toBe('object');
  });
});
