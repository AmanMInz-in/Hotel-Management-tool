const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const ICONS = path.join(ROOT, "public", "icons");
const RES = path.join(ROOT, "android", "app", "src", "main", "res");

const DENSITIES = [
  { dir: "mipmap-mdpi", size: 48 },
  { dir: "mipmap-hdpi", size: 72 },
  { dir: "mipmap-xhdpi", size: 96 },
  { dir: "mipmap-xxhdpi", size: 144 },
  { dir: "mipmap-xxxhdpi", size: 192 },
];

for (const { dir, size } of DENSITIES) {
  const targetDir = path.join(RES, dir);
  const srcIcon = path.join(ICONS, `icon-${size}x${size}.png`);
  const srcFg = path.join(ICONS, `icon-fg-${size}x${size}.png`);

  if (fs.existsSync(targetDir) && fs.existsSync(srcIcon)) {
    fs.copyFileSync(srcIcon, path.join(targetDir, "ic_launcher.png"));
    fs.copyFileSync(srcIcon, path.join(targetDir, "ic_launcher_round.png"));
    fs.copyFileSync(fs.existsSync(srcFg) ? srcFg : srcIcon, path.join(targetDir, "ic_launcher_foreground.png"));
    console.log(`Injected Fast N Fresh Cafe icons into ${dir}`);
  }
}

console.log("Android icons successfully updated!");
