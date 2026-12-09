import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { MONETA_MARK_PATH, MONETA_COLORS as C } from "../src/lib/brand";
import typeData from "./brand-type-outlines.json";

const root = process.cwd();
const destination = path.join(root, "public/brand");
type Typeface = { units: number; glyphs: Record<string, { path: string; advance: number }> };
const faces = typeData as Record<string, Typeface>;

function mark(x: number, y: number, size: number, color: string = C.champagne) {
  return `<g transform="translate(${x} ${y}) scale(${size / 96})" fill="${color}"><path d="${MONETA_MARK_PATH}"/><path d="${MONETA_MARK_PATH}" transform="rotate(180 48 48)"/></g>`;
}

function text(label: string, x: number, baseline: number, size: number, color: string = C.ivory, weight = 550, tracking = -.025) {
  const face = faces[String(weight)];
  let offset = 0;
  const outlines = Array.from(label).map(character => {
    const glyph = face.glyphs[character];
    if (!glyph) throw new Error(`No outlined glyph for ${character}`);
    const outline = glyph.path ? `<path transform="translate(${offset} 0)" d="${glyph.path}"/>` : "";
    offset += glyph.advance + tracking * face.units;
    return outline;
  }).join("");
  return `<g aria-label="${label.replaceAll('&', '&amp;')}" fill="${color}" transform="translate(${x} ${baseline}) scale(${size / face.units} ${-size / face.units})">${outlines}</g>`;
}

function lockup(x: number, y: number, height: number, ink: string = C.ivory, accent: string = C.champagne) {
  return mark(x, y, height, accent) + text("moneta", x + height * 1.16, y + height * .77, height * .82, ink, 650, -.045);
}

function svg(width: number, height: number, body: string, title: string, background?: string) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${title}"><title>${title}</title>${background ? `<rect width="${width}" height="${height}" fill="${background}"/>` : ""}${body}</svg>`;
}

async function asset(name: string, width: number, height: number, body: string, title: string, background?: string, raster = true) {
  const source = svg(width, height, body, title, background);
  await fs.writeFile(path.join(destination, `${name}.svg`), source);
  if (raster) await sharp(Buffer.from(source)).png().toFile(path.join(destination, `${name}.png`));
  return source;
}

async function main() {
  await fs.mkdir(destination, { recursive: true });
  await fs.mkdir(path.join(destination, "fonts"), { recursive: true });
  await fs.mkdir(path.join(destination, "icons"), { recursive: true });
  await fs.copyFile(path.join(root, "public/fonts/manrope-variable.ttf"), path.join(destination, "fonts/Manrope-variable.ttf"));
  await fs.copyFile(path.join(root, "public/fonts/OFL-Manrope.txt"), path.join(destination, "fonts/OFL-Manrope.txt"));

  for (const [name, color] of Object.entries({ champagne: C.champagne, charcoal: C.charcoal, ivory: C.ivory })) {
    await asset(`symbol-${name}`, 1024, 1024, mark(0, 0, 1024, color), `Moneta abstract symbol, ${name}`);
  }
  await asset("wordmark-dark", 1500, 350, lockup(45, 45, 260), "Moneta horizontal logo for dark backgrounds");
  await asset("wordmark-light", 1500, 350, lockup(45, 45, 260, C.charcoal, C.charcoal), "Moneta horizontal logo for light backgrounds");
  await asset("wordmark-ivory", 1500, 350, lockup(45, 45, 260, C.ivory, C.ivory), "Moneta horizontal logo, one colour");
  for (const [name, background, ink, accent] of [
    ["stacked-dark", C.charcoal, C.ivory, C.champagne],
    ["stacked-light", C.paper, C.charcoal, C.charcoal],
  ]) {
    await asset(name, 1000, 1000, mark(295, 145, 410, accent) + text("moneta", 202, 760, 184, ink, 650, -.045), "Moneta stacked logo", background);
  }

  const icon = svg(512, 512, `<rect width="512" height="512" rx="114" fill="${C.charcoal}"/>${mark(64, 64, 384)}`, "Moneta app icon");
  await fs.writeFile(path.join(destination, "app-icon.svg"), icon);
  for (const size of [16, 32, 48, 64, 180, 192, 512, 1024]) {
    const file = size === 1024 ? "app-icon-1024.png" : `icons/icon-${size}.png`;
    await sharp(Buffer.from(icon)).resize(size, size).png().toFile(path.join(destination, file));
  }
  const maskable = svg(512, 512, mark(95, 95, 322), "Moneta maskable app icon", C.charcoal);
  await sharp(Buffer.from(maskable)).png().toFile(path.join(destination, "icons/icon-maskable-512.png"));

  // PNG-compressed entries are supported by modern ICO readers; include all common tab sizes.
  const sizes = [16, 32, 48];
  const images = await Promise.all(sizes.map(size => sharp(Buffer.from(icon)).resize(size, size).png().toBuffer()));
  const header = Buffer.alloc(6 + images.length * 16);
  header.writeUInt16LE(1, 2); header.writeUInt16LE(images.length, 4);
  let position = header.length;
  images.forEach((image, index) => {
    const offset = 6 + index * 16;
    header[offset] = sizes[index]; header[offset + 1] = sizes[index];
    header.writeUInt16LE(1, offset + 4); header.writeUInt16LE(32, offset + 6);
    header.writeUInt32LE(image.length, offset + 8); header.writeUInt32LE(position, offset + 12);
    position += image.length;
  });
  await fs.writeFile(path.join(root, "src/app/favicon.ico"), Buffer.concat([header, ...images]));
  await fs.writeFile(path.join(root, "src/app/icon.svg"), icon);
  const apple = svg(180, 180, mark(23, 23, 134), "Moneta home-screen icon", C.charcoal);
  await sharp(Buffer.from(apple)).png().toFile(path.join(root, "src/app/apple-icon.png"));
  await fs.copyFile(path.join(root, "src/app/favicon.ico"), path.join(destination, "icons/favicon.ico"));

  await asset("social-share", 1200, 630,
    lockup(68, 54, 66) + text("Your wallets,", 70, 325, 80) + text("in one place.", 70, 423, 80, C.champagne) +
    text("Personal + Business", 72, 548, 18, C.muted, 450, .03) + mark(800, 180, 320),
    "Moneta. Your wallets, in one place.", C.charcoal);
  await fs.copyFile(path.join(destination, "social-share.png"), path.join(root, "src/app/opengraph-image.png"));
  await fs.writeFile(path.join(root, "src/app/opengraph-image.alt.txt"), "Moneta — Your wallets, in one place. Personal and Business.");

  await asset("social-square", 1080, 1080,
    lockup(70, 60, 72) + mark(328, 233, 424) + text("Your wallets,", 70, 830, 73) +
    text("in one place.", 70, 920, 73, C.champagne) + text("Personal + Business", 74, 1015, 18, C.muted, 450, .035),
    "Moneta square social graphic", C.charcoal);
  await asset("social-cover", 1500, 500,
    lockup(85, 105, 104) + text("Your wallets, in one place.", 90, 325, 53, C.ivory, 550) + mark(1110, 80, 340),
    "Moneta social cover", C.charcoal);
  await asset("linkedin-cover", 1584, 396,
    lockup(80, 72, 88) + text("Your wallets, in one place.", 85, 270, 48, C.ivory, 550) + mark(1240, 47, 300),
    "Moneta LinkedIn cover", C.charcoal);

  // 3.5 × 2 inch brand cards with 0.125 inch bleed at 300 ppi.
  await asset("brand-card-front", 1125, 675,
    mark(397.5, 145, 330) + text("moneta", 433, 566, 80, C.ivory, 650, -.045),
    "Moneta brand card front, 3.5 by 2 inches plus bleed", C.charcoal);
  await asset("brand-card-back", 1125, 675,
    lockup(108, 100, 72, C.charcoal, C.charcoal) + text("Your wallets,", 112, 370, 78, C.charcoal) +
    text("in one place.", 112, 465, 78, C.charcoal) + text("Personal + Business", 116, 575, 20, "#73644e", 450, .04),
    "Moneta brand card back, 3.5 by 2 inches plus bleed", C.paper);

  const tiles = Array.from({ length: 8 }, (_, row) => Array.from({ length: 8 }, (_, column) =>
    mark(column * 128 + (row % 2 ? 64 : 0), row * 128, 92, "#41392d")).join("")).join("");
  await asset("brand-pattern", 1024, 1024, tiles, "Moneta repeating symbol pattern", C.charcoal);

  const board =
    `<rect width="1800" height="1200" fill="${C.paper}"/>` +
    `<rect x="0" y="0" width="1160" height="720" fill="${C.charcoal}"/>` +
    lockup(100, 257, 174) + text("PERSONAL + BUSINESS", 111, 603, 18, C.muted, 450, .12) +
    mark(1295, 115, 350, C.charcoal) + text("PARALLAX / SYMBOL", 1280, 612, 17, "#796d59", 450, .06) +
    `<rect x="0" y="720" width="600" height="480" fill="#1b1915"/>` +
    `<rect x="78" y="804" width="218" height="218" rx="49" fill="#28231b"/>${mark(102, 828, 170)}` +
    text("APP ICON", 80, 1110, 17, C.champagne, 450, .1) +
    text("Your wallets,", 670, 850, 51, C.charcoal) + text("in one place.", 670, 917, 51, C.charcoal) +
    text("Manrope / 450 + 550 + 650", 674, 1110, 17, "#796d59", 450, .015) +
    `<rect x="1210" y="720" width="590" height="480" fill="${C.champagne}"/>` + mark(1384, 790, 250, C.charcoal) +
    text("MONETA / BRAND ESSENTIALS", 1258, 1110, 16, "#5c4b30", 450, .055);
  await asset("brand-overview", 1800, 1200, board, "Moneta brand identity overview");

  await fs.writeFile(path.join(root, "public/manifest.webmanifest"), JSON.stringify({
    name: "Moneta", short_name: "Moneta", description: "Your wallets, in one place.", start_url: "/", display: "standalone",
    background_color: C.charcoal, theme_color: C.charcoal,
    icons: [{src:"/brand/icons/icon-192.png",sizes:"192x192",type:"image/png",purpose:"any"},
      {src:"/brand/icons/icon-512.png",sizes:"512x512",type:"image/png",purpose:"any"},
      {src:"/brand/icons/icon-maskable-512.png",sizes:"512x512",type:"image/png",purpose:"maskable"}],
  }, null, 2));
  console.log("Moneta identity exported: master SVGs, PNGs, favicons, app icons, social graphics, brand cards, pattern, and overview.");
}

main().catch(error => { console.error(error); process.exitCode = 1; });
