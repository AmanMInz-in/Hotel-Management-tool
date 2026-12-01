const puppeteer = require("puppeteer-core");
const fs = require("fs");
const path = require("path");

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const SVG_PATH = path.join(__dirname, "..", "public", "icons", "app-icon.svg");
const ICONS_DIR = path.join(__dirname, "..", "public", "icons");
const RES_DIR = path.join(__dirname, "..", "android", "app", "src", "main", "res");

const SIZES = [512, 192, 144, 96, 72, 48];
const SPLASH_TARGETS = [
  { dir: "drawable", width: 480, height: 320 },
  { dir: "drawable-port-mdpi", width: 320, height: 480 },
  { dir: "drawable-port-hdpi", width: 480, height: 800 },
  { dir: "drawable-port-xhdpi", width: 720, height: 1280 },
  { dir: "drawable-port-xxhdpi", width: 960, height: 1600 },
  { dir: "drawable-port-xxxhdpi", width: 1280, height: 1920 },
  { dir: "drawable-land-mdpi", width: 480, height: 320 },
  { dir: "drawable-land-hdpi", width: 800, height: 480 },
  { dir: "drawable-land-xhdpi", width: 1280, height: 720 },
  { dir: "drawable-land-xxhdpi", width: 1600, height: 960 },
  { dir: "drawable-land-xxxhdpi", width: 1920, height: 1280 },
];

async function generateAssets() {
  console.log("Generating Fast N Fresh Cafe icons & splash screens...");
  if (!fs.existsSync(ICONS_DIR)) {
    fs.mkdirSync(ICONS_DIR, { recursive: true });
  }

  const svgContent = fs.readFileSync(SVG_PATH, "utf8");
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: "new",
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  try {
    const page = await browser.newPage();

    // 1. Standard full-bleed icons
    const iconHtml = `<!DOCTYPE html><html><head><style>
      body, html { margin: 0; padding: 0; width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; background: transparent; }
      svg { width: 100%; height: 100%; }
    </style></head><body>${svgContent}</body></html>`;

    for (const size of SIZES) {
      await page.setViewport({ width: size, height: size, deviceScaleFactor: 1 });
      await page.setContent(iconHtml, { waitUntil: "load" });
      await page.screenshot({ path: path.join(ICONS_DIR, `icon-${size}x${size}.png`), omitBackground: true });
    }

    // 2. Adaptive foreground icons (62% inner safe-zone padding on transparent background)
    const fgHtml = `<!DOCTYPE html><html><head><style>
      body, html { margin: 0; padding: 0; width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; background: transparent; }
      .safe { width: 64%; height: 64%; display: flex; align-items: center; justify-content: center; }
      svg { width: 100%; height: 100%; }
    </style></head><body><div class="safe">${svgContent}</div></body></html>`;

    for (const size of [192, 144, 96, 72, 48]) {
      await page.setViewport({ width: size, height: size, deviceScaleFactor: 1 });
      await page.setContent(fgHtml, { waitUntil: "load" });
      await page.screenshot({ path: path.join(ICONS_DIR, `icon-fg-${size}x${size}.png`), omitBackground: true });
    }

    fs.copyFileSync(path.join(ICONS_DIR, "icon-512x512.png"), path.join(__dirname, "..", "public", "icon.png"));
    fs.copyFileSync(path.join(ICONS_DIR, "icon-192x192.png"), path.join(__dirname, "..", "public", "apple-touch-icon.png"));
    console.log("Generated web & adaptive icons.");

    // 3. Branded Android Splash Screens (all densities)
    for (const target of SPLASH_TARGETS) {
      const minDim = Math.min(target.width, target.height);
      const logoSize = Math.round(minDim * 0.28);
      const titleSize = Math.max(18, Math.round(minDim * 0.045));
      const subSize = Math.max(10, Math.round(minDim * 0.02));
      const pillSize = Math.max(9, Math.round(minDim * 0.017));

      const splashHtml = `<!DOCTYPE html><html><head><style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body, html {
          width: ${target.width}px; height: ${target.height}px;
          background: radial-gradient(circle at 50% 38%, #1E293B 0%, #0F172A 70%);
          color: #FFFFFF;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
          display: flex; flex-direction: column; align-items: center; justify-content: center;
        }
        .logo { width: ${logoSize}px; height: ${logoSize}px; margin-bottom: ${Math.round(minDim * 0.035)}px; filter: drop-shadow(0 12px 24px rgba(0,0,0,0.45)); }
        .pill {
          font-size: ${pillSize}px; font-weight: 800; letter-spacing: 2px; text-transform: uppercase;
          color: #34D399; background: rgba(16, 185, 129, 0.14); border: 1px solid rgba(52, 211, 153, 0.32);
          padding: ${Math.max(4, Math.round(pillSize * 0.45))}px ${Math.max(10, Math.round(pillSize * 1.1))}px;
          border-radius: 999px; margin-bottom: ${Math.round(minDim * 0.018)}px;
        }
        .title { font-size: ${titleSize}px; font-weight: 900; letter-spacing: -0.5px; color: #FFFFFF; }
        .sub { font-size: ${subSize}px; font-weight: 600; color: #94A3B8; margin-top: ${Math.round(minDim * 0.01)}px; }
        .bar { width: ${Math.round(minDim * 0.16)}px; height: ${Math.max(3, Math.round(minDim * 0.006))}px; background: #F59E0B; border-radius: 99px; margin-top: ${Math.round(minDim * 0.035)}px; }
      </style></head><body>
        <div class="logo">${svgContent}</div>
        <div class="pill">POS &amp; Kitchen Terminal</div>
        <div class="title">Fast N Fresh Cafe</div>
        <div class="sub">Fresh Food &amp; Beverages</div>
        <div class="bar"></div>
      </body></html>`;

      const outDir = path.join(RES_DIR, target.dir);
      if (fs.existsSync(outDir)) {
        await page.setViewport({ width: target.width, height: target.height, deviceScaleFactor: 1 });
        await page.setContent(splashHtml, { waitUntil: "load" });
        await page.screenshot({ path: path.join(outDir, "splash.png") });
      }
    }
    console.log("Generated all 11 Android splash screens.");
  } finally {
    await browser.close();
  }
}

generateAssets().catch((err) => {
  console.error(err);
  process.exit(1);
});
