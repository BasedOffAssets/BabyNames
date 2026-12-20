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
  read("studio/three.css").replace(/^@(import|source).*$/gm, "") + read("studio/connect.css")+read("studio/upgrade.css")+read("studio/island.css")+read("studio/portrait.css")+read("studio/interface.css");
fs.writeFileSync(dir + "/app.css", esbuild.transformSync(css, {loader:"css",minify:true,target:"es2021"}).code);

const base4=require("./four-palette.cjs")(fs.readFileSync(dir+"/app.css","utf8"));
fs.writeFileSync(dir+"/four.css",base4+read("studio/four.css"));

// Render the same art for account pages that don't load the Studio client.
esbuild.buildSync({
  entryPoints:["studio/portrait.tsx"],bundle:true,platform:"node",packages:"external",
  jsx:"automatic",outfile:dir+"/portrait.cjs"
});
const {Frame,Scene}=require("./dist/portrait.cjs");
const {createElement}=require("react");
const {renderToStaticMarkup}=require("react-dom/server");
const render=(component,props)=>renderToStaticMarkup(createElement(component,props),{identifierPrefix:"lockerArtId"});
const art={};
for(const frame of ["Wings","Lotus","Crown","Inferno","Frost","Bare","Regalia"]){
  art[frame]=render(Frame,{frame,children:"INSERT_FACE"});
}
for(const scene of ["Vice","Alpine","Metro","Bloom","Eclipse"])art[scene]=render(Scene,{scene});
fs.writeFileSync(dir+"/portrait.json",JSON.stringify(art));
