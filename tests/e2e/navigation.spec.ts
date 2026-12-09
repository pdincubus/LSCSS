import { expect, test } from '@playwright/test';

test('LSCSS home link and footer title share a decorative mark', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/learn/what-is-lscss/');

    const home = page.getByRole('banner').getByRole('link', { name: 'LSCSS', exact: true });
    const title = page.getByRole('contentinfo').locator('p.title');
    await expect(title).toHaveText('LSCSS');

    for (const brand of [home, title]) {
        const mark = brand.locator('svg[aria-hidden="true"]');
        await expect(mark).toHaveCSS('width', '24px');
        await expect(mark).toHaveCSS('height', '24px');
        await expect(mark.locator('path')).toHaveCount(3);
    }

    await page.keyboard.press('Tab');
    await expect(home).toBeFocused();
    await expect(home).toHaveCSS('outline-style', 'solid');
    await expect(home).toHaveCSS('transition-duration', /^0s(?:, 0s)*$/);
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL('/');
});

test('primary navigation opens documentation and breadcrumbs return home', async ({ page }) => {
    await page.goto('/');

    const menu = page.getByRole('button', { name: 'Menu', exact: true });

    if (await menu.isVisible()) {
        await menu.click();
        await expect(menu).toHaveAttribute('aria-expanded', 'true');
    }

    const primary = page.getByRole('navigation', { name: 'Primary', exact: true });
    await primary.getByRole('link', { name: 'Learn', exact: true }).click();

    await expect(page).toHaveURL('/learn/what-is-lscss/');
    await expect(page.getByRole('heading', { name: 'What is LSCSS?', exact: true })).toBeVisible();

    await page.getByRole('navigation', { name: 'Breadcrumb', exact: true })
        .getByRole('link', { name: 'Home', exact: true }).click();

    await expect(page).toHaveURL('/');
    await expect(page.getByRole('heading', {
        name: 'Organise shared CSS with cascade layers',
        exact: true
    })).toBeVisible();
});

test('primary links reveal an underline on hover and keyboard focus', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/learn/what-is-lscss/');
    const menu = page.getByRole('button', { name: 'Menu', exact: true });
    const mobileMenu = await menu.isVisible();
    if (mobileMenu) {
        await menu.press('Enter');
    }

    const nav = page.getByRole('navigation', { name: 'Primary', exact: true });
    const learn = nav.getByRole('link', { name: 'Learn', exact: true });
    await learn.hover();
    await expect(learn).toHaveCSS('text-decoration-line', 'underline');
    await expect(learn).toHaveCSS('text-decoration-color', await learn.evaluate(a => getComputedStyle(a).color));

    await page.mouse.move(0, 0);
    const beforeNav = mobileMenu ? menu : page.getByRole('banner').getByRole('link', { name: 'LSCSS' });
    await beforeNav.press('Tab');
    await expect(learn).toBeFocused();
    await expect(learn).toHaveCSS('outline-style', 'solid');
    await expect(learn).toHaveCSS('text-decoration-line', 'underline');
    await expect(learn).toHaveCSS('text-decoration-color', await learn.evaluate(a => getComputedStyle(a).color));
});

test('tabbing through and out of a long submenu keeps focus visible on short screens', async ({ page, isMobile }) => {
    await page.setViewportSize({ width: isMobile ? 740 : 1280, height: isMobile ? 390 : 650 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');

    const nav = page.getByRole('navigation', { name: 'Primary', exact: true });
    if (isMobile) {
        await page.getByRole('button', { name: 'Menu', exact: true }).press('Enter');
        await nav.getByRole('button', { name: 'Apply submenu' }).press('Enter');
    } else {
        await nav.getByRole('link', { name: 'Apply', exact: true }).focus();
    }

    const apply = nav.locator('.item').filter({ has: page.getByRole('link', { name: 'Apply', exact: true }) });
    const links = apply.locator('ul a');
    expect(await links.count()).toBeGreaterThan(0);
    for (const link of await links.all()) {
        await page.keyboard.press('Tab');
        await expect(link).toBeFocused();
        await expect(link).toBeInViewport({ ratio: 1 });
    }

    await nav.getByRole('link', { name: 'Search', exact: true }).press('Tab');
    const start = page.getByRole('link', { name: 'Start here', exact: true });
    await expect(start).toBeFocused();
    if (isMobile) {
        await expect(nav).toBeHidden();
        await expect(page.getByRole('button', { name: 'Menu', exact: true })).toHaveAttribute('aria-expanded', 'false');
    }
    await expect(start).toBeInViewport({ ratio: 1 });
    expect(await start.evaluate(link => {
        const rect = link.getBoundingClientRect();
        return link.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2));
    })).toBe(true);
});

test('a visible page link can be clicked while the mobile menu is open', async ({ page }) => {
    await page.setViewportSize({ width: 740, height: 1000 });
    await page.goto('/');
    await page.getByRole('button', { name: 'Menu', exact: true }).click();
    await page.getByRole('link', { name: 'Start here', exact: true }).click();
    await expect(page).toHaveURL('/learn/what-is-lscss/');
});

test('mobile submenus support keyboard opening and Escape returns focus', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    const menu = page.getByRole('button', { name: 'Menu', exact: true });
    const primary = page.getByRole('navigation', { name: 'Primary', exact: true, includeHidden: true });

    await expect(primary).toBeHidden();
    await menu.press('Enter');
    await expect(menu).toHaveAttribute('aria-expanded', 'true');
    await expect(primary).toBeVisible();

    const submenu = primary.getByRole('button', {
        name: 'Learn submenu',
        exact: true,
        includeHidden: true
    });
    await submenu.press('Enter');
    await expect(submenu).toHaveAttribute('aria-expanded', 'true');
    await expect(primary.getByRole('link', { name: 'Principles', exact: true })).toBeVisible();

    await submenu.press('Escape');
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
    await expect(submenu).toHaveAttribute('aria-expanded', 'false');
    await expect(primary).toBeHidden();
    await expect(menu).toBeFocused();
});

test('release history fits a narrow screen', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto('/versions/');
    await page.evaluate(() => document.fonts.ready);

    const releases = page.locator('.release-list');
    await expect(releases.locator('.release--current')).toHaveCount(1);
    expect(await releases.evaluate((list) => list.scrollWidth <= list.clientWidth)).toBe(true);
});

test('homepage actions stay still with reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');

    const actions = page.locator('.hero-actions > a');
    await expect(actions).toHaveCount(2);
    for (const action of await actions.all()) {
        await action.hover();
        await expect(action).toHaveCSS('transform', 'none');
    }
});

test('content link underlines transition on hover and return to rest', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/apply/native-css/');

    const link = page.locator('.summary-note').getByRole('link', { name: 'Baseline', exact: true });
    await expect(link).toHaveCSS('text-decoration-thickness', '1px');
    const finishedThicknesses = await link.evaluateHandle(anchor => {
        const values: string[] = [];
        anchor.addEventListener('transitionend', event => {
            if (event instanceof TransitionEvent && event.propertyName === 'text-decoration-thickness') {
                values.push(getComputedStyle(anchor).textDecorationThickness);
            }
        });
        return values;
    });

    await link.hover();
    await expect.poll(() => finishedThicknesses.jsonValue()).toEqual(['3px']);
    await page.mouse.move(0, 0);
    await expect.poll(() => finishedThicknesses.jsonValue()).toEqual(['3px', '1px']);
});

test('content links gain a heavier underline on hover and keyboard focus', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/apply/browser-support/');

    const startingStyle = page.getByRole('link', { name: '@starting-style', exact: true });
    const transition = page.getByRole('link', { name: 'transition-behavior', exact: true });

    await expect(startingStyle).toHaveCSS('text-decoration-line', 'underline');
    await expect(startingStyle).toHaveCSS('text-decoration-thickness', '1px');
    await startingStyle.hover();
    await expect(startingStyle).toHaveCSS('text-decoration-thickness', '3px');
    await expect(startingStyle).toHaveCSS('transition-duration', /^0s(?:, 0s)*$/);

    await startingStyle.press('Tab');
    await expect(transition).toBeFocused();
    await expect(transition).toHaveCSS('text-decoration-thickness', '3px');
    await expect(transition).toHaveCSS('outline-style', 'solid');
    const focusColour = await transition.evaluate(link => getComputedStyle(link).color);
    await expect(transition.locator('code')).toHaveCSS('color', focusColour);
});

test('guide cards identify linked titles and keep static headings plain', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/writing/guides/');

    const link = page.locator('.hub-card > .link').first();
    const title = link.getByRole('heading');
    const staticCard = page.locator('.hub-card--static').first();
    const staticTitle = staticCard.getByRole('heading');
    const restingBorder = await staticCard.evaluate(card => getComputedStyle(card).borderTopColor);
    await staticTitle.hover();
    await expect(staticCard).toHaveCSS('border-top-color', restingBorder);

    await expect(title).toHaveCSS('text-decoration-line', 'underline');
    await expect(staticTitle).toHaveCSS('text-decoration-line', 'none');
    await link.focus();
    await expect(title).toHaveCSS('transition-duration', /^0s(?:, 0s)*$/);
    await expect(title).toHaveCSS('text-decoration-thickness', '3px');
});

test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false });

    test('ordinary content links and breadcrumbs remain usable', async ({ page }) => {
        await page.goto('/');
        await page.getByRole('link', { name: 'Start here', exact: true }).click();

        await expect(page).toHaveURL('/learn/what-is-lscss/');
        await expect(page.getByRole('heading', { name: 'What is LSCSS?', exact: true })).toBeVisible();

        await page.getByRole('navigation', { name: 'Breadcrumb', exact: true })
            .getByRole('link', { name: 'Home', exact: true }).click();
        await expect(page).toHaveURL('/');
    });
});
