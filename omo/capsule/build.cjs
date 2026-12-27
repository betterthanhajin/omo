const fs = require("node:fs");
const { createHash } = require("node:crypto");
const esbuild = require("esbuild");

const dest = "public/capsule";
fs.mkdirSync(dest, { recursive: true });
fs.cpSync("capsule/assets", dest, { recursive: true });
fs.copyFileSync("node_modules/three/LICENSE", dest + "/three-license.txt");

const { outputFiles } = esbuild.buildSync({
  entryPoints: ["capsule/src/main.js"],
  target: ["safari16", "chrome110"],
  bundle: true,
  format: "iife",
  minify: true,
  legalComments: "none",
  write: false,
});

// The home page is served at /, including on a fresh browser without JS.
function asset(file, contents) {
  fs.writeFileSync(dest + "/" + file, contents);
  const hash = createHash("sha256").update(contents).digest("hex").slice(0, 12);
  return "/capsule/" + file + "?v=" + hash;
}
const html = fs
  .readFileSync("capsule/src/index.html", "utf8")
  .replace("skin.css", asset("skin.css", fs.readFileSync("capsule/src/skin.css")))
  .replace("app.js", asset("app.js", outputFiles[0].contents));
fs.writeFileSync(dest + "/index.html", html);
