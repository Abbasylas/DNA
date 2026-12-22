import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';

/** Presses Tab until the element has focus, like someone without a mouse. */
async function tabTo(page: Page, target: Locator): Promise<void> {
  for (let i = 0; i < 40; i++) {
    if (await target.evaluate((element) => element === document.activeElement)) return;
    await page.keyboard.press('Tab');
  }
  throw new Error('The element can’t be reached with the Tab key.');
}

async function expectNoProblems(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`)).toEqual([]);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  const small = await page
    .locator('button:visible, label:visible, summary:visible')
    .evaluateAll((elements) =>
      elements.filter((element) => element.getBoundingClientRect().height < 44).map((element) => element.textContent),
    );
  expect(small).toEqual([]);
}

test('everything works with only the keyboard', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await page.goto('/');
  await expect(page.getByText('240 creatures start out here.')).toBeVisible();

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
  await tabTo(page, page.getByRole('radio', { name: 'Warmth' }));
  await page.keyboard.press('ArrowRight');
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
