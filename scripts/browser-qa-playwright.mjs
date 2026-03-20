/**
 * Browser QA: forms, validation, navigation, optional registration E2E, viewports, console errors.
 *
 * Requires a running instance (e.g. docker run -p 8080:8080 ezbookkeeping:local).
 *
 * Run: npm run browser:qa
 * Env:
 *   BASE_URL     — default http://127.0.0.1:8080
 *   SKIP_REGISTER — set to 1 to skip new-user registration + about page
 */
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'fs/promises';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = join(__dirname, '..');
const OUT_DIR = join(REPO_ROOT, 'test-results');

const BASE = (process.env.BASE_URL || 'http://127.0.0.1:8080').replace(/\/$/, '');
const SKIP_REGISTER = process.env.SKIP_REGISTER === '1';

const consoleIssues = [];

async function assertServerUp() {
    const u = `${BASE}/`;
    try {
        const res = await fetch(u, { method: 'GET', signal: AbortSignal.timeout(5000) });
        if (!res.ok && res.status >= 500) {
            throw new Error(`HTTP ${res.status}`);
        }
    } catch {
        console.error(`Cannot reach ezBookkeeping at ${u}`);
        console.error('Start the stack first (example: docker run -p 8080:8080 ezbookkeeping:local).');
        console.error('For dev UI with API proxy, use BASE_URL=http://127.0.0.1:8081 (Vite) with backend on 8080.');
        process.exit(1);
    }
}

function attachListeners(page) {
    page.on('console', (msg) => {
        if (msg.type() === 'error') {
            consoleIssues.push({ kind: 'console.error', text: msg.text() });
        }
    });
    page.on('pageerror', (err) => {
        consoleIssues.push({ kind: 'pageerror', text: err.message });
    });
}

async function dismissMobileAlertIfAny(page) {
    const ok = page.getByRole('button', { name: /^ok$/i });
    if (await ok.isVisible().catch(() => false)) {
        await ok.click();
        await page.waitForTimeout(200);
    }
}

async function runTest(id, name, fn) {
    const start = Date.now();
    const issueStart = consoleIssues.length;
    try {
        await fn();
        return {
            id,
            name,
            status: 'passed',
            durationMs: Date.now() - start,
            consoleDuring: consoleIssues.slice(issueStart),
        };
    } catch (e) {
        return {
            id,
            name,
            status: 'failed',
            durationMs: Date.now() - start,
            error: String(e?.message || e),
            consoleDuring: consoleIssues.slice(issueStart),
        };
    }
}

function filterNoise(issues) {
    return issues.filter(
        (c) => !c.text.includes('favicon') && !c.text.includes('Failed to load resource'),
    );
}

async function writeReports(results, summary) {
    await mkdir(OUT_DIR, { recursive: true });
    const ts = new Date().toISOString();
    const jsonPath = join(OUT_DIR, 'browser-qa-report.json');
    const mdPath = join(OUT_DIR, 'browser-qa-report.md');

    const payload = {
        generatedAt: ts,
        baseUrl: BASE,
        skipRegister: SKIP_REGISTER,
        summary,
        tests: results,
        consoleIssues: filterNoise(consoleIssues),
    };

    await writeFile(jsonPath, JSON.stringify(payload, null, 2), 'utf8');

    const lines = [
        '# Browser QA report',
        '',
        `- **Generated:** ${ts}`,
        `- **Base URL:** \`${BASE}\``,
        `- **Skip register:** ${SKIP_REGISTER}`,
        '',
        '## Summary',
        '',
        `| Passed | Failed | Total |`,
        `|--------|--------|-------|`,
        `| ${summary.passed} | ${summary.failed} | ${summary.total} |`,
        '',
        '## Cases',
        '',
        '| ID | Name | Status | ms | Notes |',
        '|----|------|--------|-----|-------|',
    ];

    for (const t of results) {
        const note = t.error ? t.error.replace(/\|/g, '\\|').slice(0, 120) : '';
        lines.push(`| ${t.id} | ${t.name} | **${t.status}** | ${t.durationMs} | ${note} |`);
    }

    lines.push('', '## Console / page errors (filtered)', '');
    const bad = filterNoise(consoleIssues);
    if (!bad.length) {
        lines.push('_None (after noise filter)._');
    } else {
        for (const e of bad) {
            lines.push(`- \`[${e.kind}]\` ${e.text}`);
        }
    }

    lines.push(
        '',
        '---',
        '_Produced by `scripts/browser-qa-playwright.mjs` (Playwright)._',
        '',
    );

    await writeFile(mdPath, lines.join('\n'), 'utf8');

    return { jsonPath, mdPath };
}

async function main() {
    await assertServerUp();

    const results = [];
    const browser = await chromium.launch({ headless: true });

    try {
        const desktopCtx = await browser.newContext({
            viewport: { width: 1280, height: 720 },
            ignoreHTTPSErrors: true,
        });
        const page = await desktopCtx.newPage();
        attachListeners(page);

        results.push(
            await runTest('DT-01', 'Desktop login: username blank (Enter on password)', async () => {
                await page.goto(`${BASE}/desktop#/login`, { waitUntil: 'domcontentloaded', timeout: 60000 });
                await page.waitForTimeout(600);
                await page.getByLabel(/^password$/i).fill('x');
                await page.getByLabel(/^password$/i).press('Enter');
                await page.getByText('Username cannot be blank', { exact: false }).waitFor({ state: 'visible', timeout: 8000 });
            }),
        );

        results.push(
            await runTest('DT-02', 'Desktop login: password blank (Enter on password)', async () => {
                await page.getByLabel(/^username$/i).fill('__qa_nonexistent_user__');
                await page.getByLabel(/^password$/i).clear();
                await page.getByLabel(/^password$/i).press('Enter');
                await page.getByText('Password cannot be blank', { exact: false }).waitFor({ state: 'visible', timeout: 8000 });
            }),
        );

        results.push(
            await runTest('DT-03', 'Desktop login: invalid credentials (API error)', async () => {
                await page.getByLabel(/^password$/i).fill('wrong-password-123');
                await page.getByRole('button', { name: /^log in$/i }).click();
                await page.getByText(/user not found|incorrect password|invalid/i).first().waitFor({ state: 'visible', timeout: 15000 });
            }),
        );

        results.push(
            await runTest('DT-04', 'Desktop signup: Next with empty fields', async () => {
                await page.getByRole('link', { name: /^sign up$/i }).click();
                await page.waitForURL(/\/desktop#\/signup/, { timeout: 15000 });
                await page.getByRole('button', { name: /^next$/i }).click();
                await page.getByText('Username cannot be blank', { exact: false }).waitFor({ state: 'visible', timeout: 8000 });
            }),
        );

        results.push(
            await runTest('DT-05', 'Desktop signup: narrow viewport (375px) username visible', async () => {
                await page.setViewportSize({ width: 375, height: 812 });
                await page.waitForTimeout(300);
                const userField = page.getByLabel(/^username$/i);
                if (!(await userField.isVisible())) {
                    throw new Error('Username field not visible at 375px width');
                }
            }),
        );

        results.push(
            await runTest('DT-06', 'Desktop: tablet width 768px still shows signup', async () => {
                await page.setViewportSize({ width: 768, height: 1024 });
                await page.waitForTimeout(200);
                if (!(await page.getByRole('button', { name: /^next$/i }).isVisible())) {
                    throw new Error('Next button not visible at 768px');
                }
            }),
        );

        results.push(
            await runTest('DT-07', 'Desktop: Forget Password navigation', async () => {
                await page.setViewportSize({ width: 1280, height: 720 });
                await page.goto(`${BASE}/desktop#/login`, { waitUntil: 'domcontentloaded', timeout: 60000 });
                await page.waitForTimeout(500);
                await page.getByRole('link', { name: /forget password/i }).click();
                await page.waitForURL(/\/desktop#\/forgetpassword/, { timeout: 15000 });
                await page.getByRole('button', { name: /send reset link/i }).waitFor({ state: 'visible', timeout: 8000 });
            }),
        );

        if (!SKIP_REGISTER) {
            const uid = `e2e_${Date.now()}`;
            results.push(
                await runTest('DT-08', 'Desktop: register new user, home, About page', async () => {
                    await page.goto(`${BASE}/desktop#/signup`, { waitUntil: 'domcontentloaded', timeout: 60000 });
                    await page.waitForTimeout(600);

                    await page.getByLabel(/^username$/i).fill(uid);
                    await page.getByLabel(/^nickname$/i).fill('E2E QA');
                    await page.getByLabel(/^e-mail$/i).fill(`${uid}@qa.local`);
                    await page.getByLabel(/^password$/i).fill('E2E_pass_1');
                    await page.getByLabel(/^confirm password$/i).fill('E2E_pass_1');

                    await page.getByRole('button', { name: /^next$/i }).click();
                    await page.waitForTimeout(400);
                    await page.getByRole('button', { name: /^submit$/i }).click();

                    await page.getByText('Asset Summary', { exact: false }).waitFor({ state: 'visible', timeout: 45000 });

                    await page.goto(`${BASE}/desktop#/about`, { waitUntil: 'domcontentloaded', timeout: 30000 });
                    await page.waitForTimeout(500);
                    await page.getByText('Version', { exact: false }).first().waitFor({ state: 'visible', timeout: 15000 });
                }),
            );
        }

        await desktopCtx.close();

        const mobileCtx = await browser.newContext({
            viewport: { width: 390, height: 844 },
            userAgent:
                'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
            ignoreHTTPSErrors: true,
        });
        const m = await mobileCtx.newPage();
        attachListeners(m);

        results.push(
            await runTest('MT-01', 'Mobile login: username blank', async () => {
                await m.goto(`${BASE}/mobile#/login`, { waitUntil: 'domcontentloaded', timeout: 60000 });
                await m.waitForTimeout(600);
                await m.getByLabel(/^password$/i).fill('x');
                await m.getByLabel(/^password$/i).press('Enter');
                await m.getByText('Username cannot be blank', { exact: false }).waitFor({ state: 'visible', timeout: 8000 });
                await dismissMobileAlertIfAny(m);
            }),
        );

        results.push(
            await runTest('MT-02', 'Mobile login: password blank', async () => {
                await m.getByLabel(/^username$/i).fill('mobile_qa_user');
                await m.getByLabel(/^password$/i).clear();
                await m.getByLabel(/^password$/i).press('Enter');
                await m.getByText('Password cannot be blank', { exact: false }).waitFor({ state: 'visible', timeout: 8000 });
                await dismissMobileAlertIfAny(m);
            }),
        );

        results.push(
            await runTest('MT-03', 'Mobile: Create an account → signup form', async () => {
                await m.goto(`${BASE}/mobile#/login`, { waitUntil: 'domcontentloaded', timeout: 60000 });
                await m.waitForTimeout(400);
                await m.getByRole('link', { name: /create an account/i }).click();
                await m.waitForURL(/\/mobile#\/signup/, { timeout: 15000 });
                await m.getByLabel(/^username$/i).waitFor({ state: 'visible', timeout: 10000 });
            }),
        );

        await mobileCtx.close();
    } finally {
        await browser.close();
    }

    const passed = results.filter((r) => r.status === 'passed').length;
    const failed = results.filter((r) => r.status === 'failed').length;
    const summary = { passed, failed, total: results.length };

    const { jsonPath, mdPath } = await writeReports(results, summary);

    const badGlobal = filterNoise(consoleIssues);

    console.log('\n========== Browser QA ==========');
    console.log(`Base: ${BASE}`);
    console.log(`Results: ${passed} passed, ${failed} failed (${results.length} total)`);
    console.log(`Report: ${mdPath}`);
    console.log(`JSON:   ${jsonPath}`);
    if (badGlobal.length) {
        console.log('\nConsole/page errors (filtered):');
        for (const e of badGlobal) {
            console.log(`  [${e.kind}] ${e.text}`);
        }
    }
    console.log('================================\n');

    if (failed > 0 || badGlobal.length > 0) {
        process.exitCode = 1;
    }
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
