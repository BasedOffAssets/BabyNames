const fs = require("node:fs"),
  esbuild = require("esbuild");
const dir = "studio/dist";
fs.mkdirSync(dir, { recursive: true });
esbuild.buildSync({
  entryPoints: ["studio/main.tsx"],
  outfile: dir + "/app.js",
  bundle: true,
  platform: "browser",
  target: "es2021",
  jsx: "automatic",
  minify: true,
  define: { "process.env.NODE_ENV": '"production"' },
  legalComments: "inline",
});
const read = (file) => fs.readFileSync(file, "utf8");
const fonts = [
  ["Anton", "400", "@fontsource/anton/files/anton-latin-400-normal.woff2"],
  [
    "Manrope Variable",
    "200 800",
    "@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2",
  ],
];
const css =
  fonts
    .map(
      ([name, weight, path]) =>
        '@font-face{font-family:"' +
        name +
        '";font-weight:' +
        weight +
        ";font-display:swap;src:url(data:font/woff2;base64," +
        fs.readFileSync("node_modules/" + path).toString("base64") +
        ') format("woff2")}',
    )
    .join("\n") +
  read("node_modules/tailwindcss/preflight.css") +
  read("studio/three.css").replace(/^@(import|source).*$/gm, "");
fs.writeFileSync(dir + "/app.css", esbuild.transformSync(css, {loader:"css",minify:true,target:"es2021"}).code);
esbuild.buildSync({
  entryPoints: ["studio/prints-entry.js"],
  outfile: dir + "/prints.js",
  globalName: "LockerPrints",
  format: "iife",
  bundle: true,
  platform: "browser",
  target: "es2021",
  minify: true,
});
