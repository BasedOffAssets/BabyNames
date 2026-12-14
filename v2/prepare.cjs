const fs = require("node:fs");
for (let i = 0; i < 6; i++)
  fs.writeFileSync(
    "public/" + i + ".webp",
    Buffer.from(fs.readFileSync("art/" + i + ".txt", "utf8"), "base64"),
  );
const sharp = require("sharp");
for (const size of [192, 512])
  sharp("public/mark.svg")
    .resize(size)
    .png()
    .toFile("public/icon-" + size + ".png");
