const fs=require('node:fs'),esbuild=require('esbuild')
const js=esbuild.buildSync({entryPoints:['studio/four/sample.tsx'],jsx:'automatic',bundle:true,minify:true,write:false,define:{'process.env.NODE_ENV':'"production"'}}).outputFiles[0].text
const font=fs.readFileSync('node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2').toString('base64')
const css=fs.readFileSync('studio/four/studio.css','utf8')
fs.writeFileSync(process.argv[2]||'Locker-4-Preview.html',`<!doctype html><html lang=en><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Locker 4.0 · Studio</title><style>@font-face{font-family:"Manrope Variable";src:url(data:font/woff2;base64,${font});font-weight:200 800}body{margin:0;background:#09090b}${css}</style><div id=preview></div><script>${js.replaceAll('</script','<\\/script')}</script></html>`)
