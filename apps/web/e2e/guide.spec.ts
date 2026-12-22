import { expect, test, type Page } from '@playwright/test';
import { expectNoProblems, tabTo } from './helpers.ts';

const press = async (page: Page, name: string | RegExp) => {
  const button = page.getByRole('button', { name });
  await tabTo(page, button);
  await page.keyboard.press('Enter');
};

test('the first experiment works from start to finish with only the keyboard', async ({ page }) => {
  test.setTimeout(60_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await page.goto('/');
  // A newcomer must see the first step without scrolling.
  await expect(page.getByRole('button', { name: 'Make it 8 °C colder' })).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('application')).toBeInViewport();

  await press(page, 'Make it 8 °C colder');
  const wait = page.getByRole('button', { name: 'Let 24 seasons pass' });
  await expect(wait).toBeVisible();
  // The button keeps the focus while its words change.
  await expect(wait).toBeFocused();
  await expect(page.getByText(/^It is 12\s°C now, but on average they like/)).toBeVisible();
  await expectNoProblems(page);

  await page.keyboard.press('Enter');
  await expect(page.getByText(/^Season [2-9] of 24 after the change/)).toBeVisible();
  await page.getByRole('button', { name: 'Stop here' }).press('Enter');
  const more = page.getByRole('button', { name: /^Let \d+ more pass$/ });
  await expect(more).toBeFocused();
  await page.keyboard.press('Enter');
  const look = page.getByRole('button', { name: 'See how they shifted' });
  await expect(look).toBeFocused({ timeout: 30_000 });
  await expect(page.getByText(/^24 seasons have passed since it got 8\s°C colder\./)).toBeVisible();

  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Warmth, season by season' })).toBeFocused();
  await expect(page.getByText('Season 2: 8 °C colder')).toBeVisible();
  await expectNoProblems(page);
  await press(page, 'Back to the island');
  await expect(page.getByRole('button', { name: 'Try your own change' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('conditions can be changed, cancelled and reset with only the keyboard', async ({ page }) => {
  await page.goto('/');
  await press(page, 'Pause');
  const opener = page.getByRole('button', { name: 'Change the island' });
  await press(page, 'Change the island');
  const panel = page.getByRole('dialog', { name: 'Change the island' });
  await expect(panel).toBeVisible();
  await expectNoProblems(page);

  // Escape leaves everything as it was.
  await page.getByRole('slider', { name: 'Food' }).press('ArrowLeft');
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(opener).toBeFocused();
  await expect(page.getByText('Season 1', { exact: true })).toBeVisible();

  // An impossible value is refused.
  await page.keyboard.press('Enter');
  const typed = page.getByRole('spinbutton', { name: 'Food, typed' });
  await expect(typed).toHaveValue('60');
  await typed.fill('9999');
  await typed.press('Enter');
  await expect(panel).toBeVisible();
  await typed.fill('30');
  await expect(page.getByRole('slider', { name: 'Food' })).toHaveValue('30');
  await typed.press('Enter');
  await expect(panel).toBeHidden();
  await expect(page.getByText('There is less food now: 30 units every season instead of 60.')).toBeVisible();

  await press(page, 'Change the island');
  await press(page, 'Start again from season 1');
  await expect(page.getByText('Season 1', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Make it 8 °C colder' })).toBeVisible();
});

test('extinction is explained and leads to a new start', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Change the island' }).click();
  await page.getByRole('slider', { name: 'Temperature' }).press('End');
  await page.getByRole('slider', { name: 'Food' }).press('Home');
  await page.getByRole('button', { name: 'Change it' }).click();
  const again = page.getByRole('button', { name: 'Start again' });
  for (let i = 0; i < 12 && !(await again.isVisible()); i++) {
    await page.getByRole('button', { name: 'Skip 10 seasons' }).click();
  }
  await expect(page.getByText(/^Nobody is left\. The last creatures ran out of energy in season \d+/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Change the island' })).toBeHidden();
  await expectNoProblems(page);
  await again.click();
  await expect(page.getByText(/^240 creatures start out here/)).toBeVisible();
  // The new world is really on screen and running.
  await expect(page.getByText('Season 1', { exact: true })).toBeVisible();
  await page.getByRole('application').press('ArrowRight');
  await expect(page.getByRole('heading', { name: /^Creature \d+$/ })).toBeVisible();
});

test('with reduced motion, the experiment jumps straight to the result', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('button', { name: 'Make it 8 °C colder' }).click();
  await page.getByRole('button', { name: 'Let 24 seasons pass' }).click();
  await expect(page.getByRole('button', { name: 'See how they shifted' })).toBeVisible();
  await expect(page.getByText('Season 26', { exact: true })).toBeVisible();
});
