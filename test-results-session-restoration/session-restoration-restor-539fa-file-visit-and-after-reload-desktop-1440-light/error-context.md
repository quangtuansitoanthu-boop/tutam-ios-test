# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: session-restoration.spec.ts >> restores a member cookie on a direct profile visit and after reload
- Location: tests\e2e\session-restoration.spec.ts:4:1

# Error details

```
Error: expect(locator).toContainText(expected) failed

Locator: locator('.cn-profile-name-row')
Expected substring: "Thành viên E2E"
Received string:    "🪷 Thành viên  Đã đăng nhập"
Timeout: 5000ms

Call log:
  - Expect "toContainText" with timeout 5000ms
  - waiting for locator('.cn-profile-name-row')
    14 × locator resolved to <div class="cn-profile-name-row svelte-t2h29t">…</div>
       - unexpected value "🪷 Thành viên  Đã đăng nhập"

```

```yaml
- text: 🪷 Thành viên Đã đăng nhập
```

# Test source

```ts
  1  | import { expect, test } from '@playwright/test';
  2  | import { loginAsAdmin, loginAsMember, settleClient } from './runtime-helpers';
  3  | 
  4  | test('restores a member cookie on a direct profile visit and after reload', async ({ page }) => {
  5  |   await loginAsMember(page);
  6  |   await page.goto('/ca-nhan?tab=account');
  7  |   await settleClient(page);
> 8  |   await expect(page.locator('.cn-profile-name-row')).toContainText('Thành viên E2E');
     |                                                      ^ Error: expect(locator).toContainText(expected) failed
  9  |   await expect(page.locator('.cn-btn-logout')).toBeVisible();
  10 |   await page.reload();
  11 |   await settleClient(page);
  12 |   await expect(page.locator('.cn-profile-name-row')).toContainText('Thành viên E2E');
  13 | });
  14 | 
  15 | test('resolves the cookie before guarding direct admin content visits', async ({ page }) => {
  16 |   await loginAsAdmin(page);
  17 |   for (const [path, heading] of [['/admin/books', 'Sách & bài viết'], ['/admin/phap-thoai', 'Pháp thoại'], ['/admin/tu-tap', 'Nội dung tu tập']]) {
  18 |     // Each goto starts a fresh JS runtime, without a mounted root session store.
  19 |     await page.goto(path);
  20 |     await settleClient(page);
  21 |     await expect(page.getByRole('heading', { name: 'Yêu cầu quyền Quản trị' })).toHaveCount(0);
  22 |     await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
  23 |   }
  24 | });
  25 | 
```