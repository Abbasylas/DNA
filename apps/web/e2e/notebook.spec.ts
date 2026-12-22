import { expect, test } from '@playwright/test';
import { expectNoProblems, tabTo } from './helpers.ts';

test('everything works with only the keyboard', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await page.goto('/');
  await expect(page.getByText(/^240 creatures start out here/)).toBeVisible();

  // Select a creature, move to another one and read about it.
  const island = page.getByRole('application');
  await tabTo(page, island);
  await page.keyboard.press('ArrowRight');
  const creature = page.getByRole('heading', { name: /^Creature \d+$/ });
  const first = await creature.textContent();
  await page.keyboard.press('ArrowRight');
  await expect(creature).not.toHaveText(first ?? '');
  await page.keyboard.press('Enter');
  await expect(creature).toBeFocused();
  await expectNoProblems(page);

  // Pause and skip ahead.
  await tabTo(page, page.getByRole('button', { name: 'Pause' }));
  await page.keyboard.press('Enter');
  await tabTo(page, page.getByRole('button', { name: 'Skip 10 seasons' }));
  await page.keyboard.press('Enter');
  await expect(page.getByText(/^In season 10, \d+ creatures? ran out of energy/)).toBeVisible();

  // Read an earlier season from the chart.
  const seasons = page.getByRole('slider', { name: 'Season to read' });
  await tabTo(page, seasons);
  await page.keyboard.press('Home');
  await expect(seasons).toHaveAttribute('aria-valuetext', 'Season 1: 240 creatures.');
  await page.keyboard.press('ArrowRight');
  await expect(seasons).toHaveAttribute('aria-valuetext', /^Season 2: \d+ creatures, \d+ of them newborn\./);

  // Open the archive, change the trait and come back.
  await tabTo(page, page.getByRole('button', { name: 'Compare the seasons' }));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Warmth, season by season' })).toBeFocused();
  await tabTo(page, page.getByRole('checkbox', { name: 'Speed' }));
  await page.keyboard.press('Space');
  await expect(page.getByRole('img', { name: /^Speed in 7 seasons\. Averages: season 1, / })).toBeVisible();
  await tabTo(page, page.getByText('Show the numbers'));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('row')).toHaveCount(12);
  await expectNoProblems(page);
  await tabTo(page, page.getByRole('button', { name: 'Back to the island' }));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Compare the seasons' })).toBeFocused();
  expect(errors).toEqual([]);
});

test('any mix of traits can be shown, from none to all at once', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Pause' }).click();
  const charts = page.getByRole('figure');
  await expect(charts).toHaveCount(1);
  // The drawing itself. A screenshot would also change when the page scrolls by half a pixel.
  const drawing = () => page.getByRole('application').evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
  const warmth = await drawing();

  await page.getByRole('button', { name: 'Show all' }).click();
  await expect(charts).toHaveCount(5);
  await expect(page.getByText(/^Warmth changes the body shape, .* and hunger the belly\.$/)).toBeVisible();
  await expect.poll(async () => (await drawing()) === warmth).toBe(false);
  await expectNoProblems(page);

  // Filter single traits out again.
  await page.getByRole('checkbox', { name: 'Warmth' }).uncheck();
  await page.getByRole('checkbox', { name: 'Hunger' }).uncheck();
  await expect(charts).toHaveCount(3);
  await page.getByRole('button', { name: 'Compare the seasons' }).click();
  await expect(page.getByRole('heading', { level: 3 })).toHaveText(['Speed', 'Size', 'Sight']);
  await page.getByText('Show the numbers').click();
  await expect(page.getByRole('columnheader')).toHaveCount(7);
  await expectNoProblems(page);
  for (const name of ['Speed', 'Size', 'Sight']) await page.getByRole('checkbox', { name }).uncheck();
  await expect(page.getByText('Choose above which traits you want to compare.')).toBeVisible();
  await page.getByRole('button', { name: 'Back to the island' }).click();
  await expect(page.getByText('All creatures look the same now.')).toBeVisible();
  await expectNoProblems(page);

  await page.getByRole('button', { name: 'Show all' }).click();
  await page.getByRole('button', { name: 'Only warmth' }).click();
  await expect(charts).toHaveCount(1);
  await expect.poll(async () => (await drawing()) === warmth).toBe(true);
});

test('a creature can be clicked, followed to its parent and let go', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Skip 10 seasons' }).click();
  await page.getByRole('button', { name: 'Pause' }).click();
  await page.getByRole('button', { name: 'See whole island' }).click();
  const island = page.getByRole('application');
  const box = await island.boundingBox();
  if (!box) throw new Error('The island is not visible.');
  const heading = page.getByRole('heading', { name: /^Creature \d+$/ });
  const parent = page.getByRole('button', { name: /^See its parent/ });
  await page.waitForTimeout(400);
  // Try different places until we hit a creature that was born here.
  for (let i = 0; i < 60 && !(await parent.isVisible()); i++) {
    await island.click({
      position: { x: box.width * (0.2 + ((i * 7) % 60) / 100), y: box.height * (0.3 + ((i * 3) % 40) / 100) },
    });
  }
  const id = (await parent.textContent())?.match(/\d+/)?.[0];
  await parent.click();
  await expect(heading).toHaveText(`Creature ${id}`);
  await expect(heading).toBeFocused();
  await page.getByRole('button', { name: 'Stop following' }).click();
  await expect(heading).toBeHidden();
});

test('on narrow screens, a link leads from the island to the notes', async ({ page }, { project }) => {
  test.skip(project.name === 'laptop', 'The notes are next to the island.');
  await page.goto('/');
  await page.getByRole('application').press('ArrowRight');
  await page.getByRole('button', { name: /^About creature/ }).click();
  const heading = page.getByRole('heading', { name: /^Creature \d+$/ });
  await expect(heading).toBeFocused();
  await expect(heading).toBeInViewport();
});

test('with reduced motion, nothing moves by itself', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Play' })).toBeVisible();
  const island = page.getByRole('application');
  const before = await island.screenshot();
  await page.waitForTimeout(500);
  expect(before.equals(await island.screenshot())).toBe(true);
  await page.getByRole('button', { name: 'Next season' }).click();
  await expect(page.getByText('Season 2', { exact: true })).toBeVisible();
  expect(before.equals(await island.screenshot())).toBe(false);
});
