import playwright from 'playwright';

async function test() {
  const browser = await playwright.chromium.launch({ headless: true });
  const page = await browser.newPage();

  page.on('console', msg => {
    console.log(`[BROWSER CONSOLE] [${msg.type()}] ${msg.text()}`);
  });

  page.on('pageerror', err => {
    console.error(`[BROWSER PAGE ERROR] ${err.toString()}`);
  });

  console.log('Navigating to login page...');
  await page.goto('http://localhost:8080/login.html');
  await page.waitForTimeout(1000);

  console.log('Typing credentials...');
  await page.fill('#login-id', 'ismail');
  await page.fill('#login-password', 'liamsi');
  
  console.log('Submitting login form...');
  await page.click('button[type="submit"]');

  console.log('Waiting for URL to change to driver.html...');
  await page.waitForURL('**/driver.html', { timeout: 10000 });
  console.log('URL is now:', page.url());

  // Wait a few seconds for the syncSheets/listeners to load
  await page.waitForTimeout(3000);

  // Take a screenshot to visualize what is rendered
  console.log('Taking screenshot...');
  await page.screenshot({ path: '/Users/mohammadkhan/.gemini/antigravity/brain/9131ccd4-8081-4ddc-ab8b-e57dee21fedd/scratch/screenshot.png' });

  // Get loading overlay visibility
  const overlayClass = await page.evaluate(() => document.getElementById('loading-overlay')?.className);
  console.log('Loading overlay class:', overlayClass);

  await browser.close();
}

test().catch(err => {
  console.error('Test script error:', err);
  process.exit(1);
});
