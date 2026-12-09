# Moneta brand assets

The Parallax symbol is an original vector construction: two curved forms separated by a diagonal opening. It contains no letterform. The product, favicon, app icons and collateral share the same geometry from `src/lib/brand.ts`.

## Files

- `/brand/index.html` opens the visual usage guide.
- `/moneta-brand-kit.zip` contains the complete downloadable kit.
- `public/brand/` contains transparent SVG/PNG symbols and horizontal wordmarks, stacked logos, app icons, social images, RGB brand cards with bleed, a repeating pattern and an email signature template.
- `src/app/favicon.ico`, `icon.svg`, and `apple-icon.png` use Next.js file-based icon metadata.
- `src/app/opengraph-image.png` supplies the social share artwork.
- `public/manifest.webmanifest` references normal and maskable app icons.

SVG wordmarks and artwork use outlined type. The font is bundled with its SIL Open Font License inside the kit. The JSON outline data in `scripts/brand-type-outlines.json` is derived from the same licensed Manrope font.

## Rebuilding

Run `npm run brand:build` from the project root. This uses the committed master geometry and font outlines; no network call or new production dependency is needed.

If the source typeface changes, run `python scripts/outline-brand-type.py` with FontTools installed first. The exporter creates glyph paths for the weights used in the artwork.

After updating exports, rebuild the kit archive with PowerShell:

```powershell
Compress-Archive -Path public/brand/* -DestinationPath public/moneta-brand-kit.zip -Force
```

The email signature needs a public image URL before use in an email client. Brand-card files are RGB artwork; the printer should prepare the final print profile and proof.
