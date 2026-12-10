# Cartridge illustrations

This archive preserves eight illustrations from the earlier cartridge lids. The current hero uses dot-matrix displays. The [grayscale press master](./illustrations-master.webp) contains two columns and four rows. Each panel uses a close, distinct subject that survives a shallow camera angle. The [generation record](./generation.json) contains the prompt used with the built-in image generator.

The [seven stock colors](../../../apps/www/features/home/proof-tower/stock.ts) supply both the function stickers and the middle ink of each illustration. Each gets its own darker overprint and tinted open paper. Keep the die line in the material so the adhesive edge continues to catch light as the cartridge moves.

## Print the atlas

From the repository root, with Bun and ImageMagick 7 installed, run

```sh
bun scripts/bake-cartridge-sleeves.ts
bun scripts/bake-cartridge-sleeves.ts --check
```

The [press script](../../../scripts/bake-cartridge-sleeves.ts) trims each panel, reduces it to 240 × 80 pixels, separates the inks and adds a little paper tooth before compression. It extends the edge colors by eight pixels on all four sides to protect the mipmaps. The 56 tiles share one 1024 × 1344 WebP texture. The archived sheet is outside the website’s public assets.

The press writes the WebP and [its manifest](./sleeve-atlas.json) beside this master. The live hero has no dependency on these files.
