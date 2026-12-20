import { afterEach, beforeAll, expect, test, vi } from 'vitest';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import App from './src/App';
import { AuthProvider } from './src/context/Auth';
import { SettingsProvider } from './src/context/Settings';

beforeAll(() => {
  window.scrollTo = vi.fn() as any;
  (window as any).matchMedia ??= () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
});
afterEach(cleanup);

const mount = (path = '/') => render(<MemoryRouter initialEntries={[path]}><SettingsProvider><AuthProvider><App /></AuthProvider></SettingsProvider></MemoryRouter>);
const text = () => document.body.textContent ?? '';

test('demo: login, forgot password, lesson, recall, blitz, arcade, settings, duplicates', async () => {
  const u = userEvent.setup();
  mount();
  // forgot password flow
  await u.click(screen.getByText('Forgot your password?'));
  await u.type(screen.getByLabelText('Email'), 'sam@example.com');
  await u.click(screen.getByRole('button', { name: 'Send me a code' }));
  await screen.findByText('Choose a new password');
  await u.type(screen.getByLabelText('Code from your email'), '000000');
  await u.type(screen.getByLabelText(/New password/), 'newpass123');
  await u.click(screen.getByRole('button', { name: 'Change password' }));
  await screen.findByText(/Wrong code/);
  await u.clear(screen.getByLabelText('Code from your email'));
  await u.type(screen.getByLabelText('Code from your email'), '123456');
  await u.click(screen.getByRole('button', { name: 'Change password' }));
  await screen.findByText(/Password changed/);
  // sign in
  expect((screen.getByLabelText('Email') as HTMLInputElement).value).toBe('sam@example.com'); // email is kept after the reset
  await u.type(screen.getByLabelText(/Password/), 'newpass123');
  await u.click(screen.getByRole('button', { name: 'Sign in' }));
  await screen.findByText(/Hi sam/);
  expect(text()).toContain('CPU Scheduling');

  // lesson: start CPU Scheduling
  await u.click(screen.getByText('CPU Scheduling'));
  await screen.findByText('Warm-up', { selector: 'h2' });
  await u.click(screen.getByRole('button', { name: /Learn/ }));
  await screen.findByText('Common mistakes');
  expect(text()).toContain('Round Robin');
  await u.click(screen.getByRole('button', { name: /Flashcards/ }));
  await screen.findByText('Ready queue');
  await u.click(screen.getByRole('button', { name: /Quiz/ }));
  await screen.findByText('Quick quiz');
  const finishBtn = () => screen.getByRole('button', { name: /Answer the 3 quiz questions|Finish lesson/ }) as HTMLButtonElement;
  await u.click(screen.getByRole('button', { name: /Write/ }));
  expect(finishBtn().disabled).toBe(true);
  await u.click(screen.getByRole('button', { name: /Quiz/ }));
  for (let q = 0; q < 3; q++) {
    const card = (await screen.findAllByText(/^\d\.$/))[q].closest('.card') as HTMLElement;
    await u.click(within(card).getAllByRole('button')[0]);
    await waitFor(() => expect(within(card).queryByText(/Correct!|Not quite/)).toBeTruthy());
  }
  await u.click(screen.getByRole('button', { name: /Write/ }));
  await waitFor(() => expect(finishBtn().disabled).toBe(false));
  await u.type(screen.getByLabelText('Your answer'), 'Because many processes share one CPU.');
  await u.click(screen.getByRole('button', { name: 'Check my answer' }));
  await screen.findByText(/Model answer/);
  await u.click(finishBtn());
  await screen.findByText(/XP/, { selector: 'p.text-5xl' });
  expect(text()).toMatch(/\+\d+ XP/);
  cleanup();

  // recall page lists completed lessons incl. the one just done; quiz a lesson
  mount('/recall');
  await screen.findByText('Recall for 30 seconds');
  expect(text()).toContain('Process States'); expect(text()).toContain('CPU Scheduling');
  await u.click(screen.getAllByRole('button', { name: /Recall/ }).find((b) => b.closest('.card')?.textContent?.includes('Process States'))!);
  for (let q = 0; q < 3; q++) { await screen.findByText(/^\d\.$/); await u.click(screen.getAllByRole('button').find((b) => /^Option 1/.test(b.getAttribute('aria-label') ?? ''))!); }
  await screen.findByText(/\/3|3$/, { selector: 'p.text-5xl' }).catch(() => {});
  await waitFor(() => expect(text()).toMatch(/Practice round|\+\d+ XP/));
  cleanup();

  // blitz
  mount('/recall');
  await u.click(await screen.findByText('Recall for 30 seconds'));
  await u.click(screen.getByRole('button', { name: 'Get ready' }));
  await u.click(await screen.findByRole('button', { name: 'Start!' }));
  for (let k = 0; k < 10; k++) { const opt = screen.queryAllByRole('button').find((b) => /^Option 1/.test(b.getAttribute('aria-label') ?? '')); if (!opt) break; await u.click(opt); }
  await screen.findByText('Review');
  cleanup();

  // arcade: match + spin
  mount('/arcade');
  await screen.findByText('Daily spin', { selector: 'h3' });
  await u.click(screen.getByRole('button', { name: 'Spin the wheel' }));
  await waitFor(() => expect((screen.getByRole('button', { name: /Spinning|Come back/ }) as HTMLButtonElement).disabled).toBe(true));
  await u.click(screen.getByRole('button', { name: /Memory Match/ }));
  await screen.findByText(/Moves: 0/);
  cleanup();

  // subjects: duplicate is blocked
  mount('/subjects');
  await screen.findByText('Operating Systems');
  await u.type(screen.getByLabelText('Subject name'), '  operating   SYSTEMS ');
  expect(screen.getByRole('alert').textContent).toMatch(/already have/);
  expect((screen.getByRole('button', { name: 'Add subject' }) as HTMLButtonElement).disabled).toBe(true);
  await u.clear(screen.getByLabelText('Subject name')); await u.type(screen.getByLabelText('Subject name'), 'Databases');
  await u.click(screen.getByRole('button', { name: 'Add subject' }));
  await screen.findByText('Databases');
  cleanup();

  // settings: theme + usage + reduce motion
  mount('/settings');
  await screen.findByText(/left of 5/);
  await u.click(screen.getByRole('button', { name: /Midnight/ }));
  expect(document.documentElement.dataset.theme).toBe('midnight');
  await u.click(screen.getByRole('switch', { name: /Reduce animations/ }));
  expect(document.documentElement.dataset.motion).toBe('reduced');
  expect(JSON.parse(localStorage.getItem('minuto.settings')!).theme).toBe('midnight');
}, 60000);
