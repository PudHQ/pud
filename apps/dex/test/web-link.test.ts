import { expect, test } from "bun:test";
import { dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { experimental_AstroContainer as Container } from "astro/container";

// Bun does not compile .astro imports. Use the compiler bundled with this
// installation of Astro, then render the actual component in its SSR container.
async function renderer() {
  const file = fileURLToPath(new URL("../src/components/web-link.astro", import.meta.url));
  const astro = dirname(Bun.resolveSync("astro/package.json", import.meta.dir));
  const { transform } = await import(Bun.resolveSync("@astrojs/compiler-rs", astro));
  const { code } = transform(await Bun.file(file).text(), {
    filename: file, internalURL: "astro/compiler-runtime", resolvePath: (path: string) => path,
  }) as { code: string };
  const js = code.replace(/from "([^"]+)"/g, (_, specifier: string) =>
    "from " + JSON.stringify(pathToFileURL(Bun.resolveSync(specifier, dirname(file))).href));
  const component = await import("data:text/javascript;base64," + Buffer.from(js).toString("base64"));
  const container = await Container.create();
  return (href: string) => container.renderToString(component.default, { props: { href }, slots: { default: "Contact" } });
}

test("Astro renders valid mailboxes, inert invalid email, isolated off-origin tabs and genuinely local canonical links", async () => {
  const render = await renderer();
  const mail = await render("mailto:Rory%2Bnotice@pud.dev?subject=Ignored");
  expect(mail).toContain('<button type="button" data-copy-email="Rory+notice@pud.dev"');
  expect(mail).not.toContain("mailto:");
  expect(await render("mailto:bad")).toBe("<span>Contact</span>");
  expect(await render("https://pud.dev/")).toBe('<a href="https://pud.dev/" target="_blank" rel="noopener noreferrer">Contact</a>');
  expect(await render("https://dex.pud.dev/links/?q=foo#notes")).toBe('<a href="/links/?q=foo#notes">Contact</a>');
});
