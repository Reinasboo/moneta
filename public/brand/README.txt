MONETA / PARALLAX IDENTITY

Start with index.html for the visual guide and brand-overview.png for a one-page preview.

THE SYMBOL
Two curved forms share an open centre, separated by a diagonal cut. This is an abstract symbol, not a letter or monogram. Keep both forms together and preserve their original orientation.

LOGO FILES
symbol-champagne, symbol-charcoal, symbol-ivory: transparent SVG + 1024px PNG.
wordmark-dark: champagne symbol and ivory name, for dark backgrounds.
wordmark-light: charcoal logo, for light backgrounds.
wordmark-ivory: single-colour ivory logo.
stacked-dark and stacked-light: square layouts.
SVG wordmarks contain vector outlines; they do not need an installed font.

DIGITAL MATERIALS
app-icon.svg and app-icon-1024.png.
icons/: 16, 32, 48, 64, 180, 192 and 512px PNGs; maskable 512px icon; multi-size ICO.
social-share: 1200 x 630.
social-square: 1080 x 1080.
social-cover: 1500 x 500.
linkedin-cover: 1584 x 396.
brand-pattern: 1024 x 1024.
email-signature.html: editable signature template. Replace its relative image URL with a verified public URL before sending. No invented contact details are included.

BRAND CARDS
brand-card-front and brand-card-back: SVG + PNG, 1125 x 675 pixels.
Intended finished size: 3.5 x 2 inches at 300ppi, with 0.125-inch bleed on every side.
Trim rectangle in artwork coordinates: x37.5, y37.5, width1050, height600.
Files are RGB. Ask the printer to prepare the required colour profile and production proof.

COLOUR
Charcoal #111111
Champagne #CFB78B
Ivory #EEEAE3
Paper #F2EEE6
Warm grey #AAA59D

TYPE
Manrope variable font; weights 450, 550 and 650.
Font and SIL Open Font License are in fonts/.

SPACE AND SIZE
Allow clear space of at least one quarter of the symbol width on all sides.
Use the provided favicon at 16px. Use standalone product symbols at 24px or larger.
Keep the symbol as a solid colour; do not stretch, rotate, outline, add shadows, or fill its centre.

PRODUCT INTEGRATION
The same master geometry is used by the product logo, favicon, home-screen icon, app manifest and social share image.
Source geometry: src/lib/brand.ts in the Moneta repository.
Rebuild exports: npm run brand:build.
