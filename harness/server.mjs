import { createServer } from "http";
import { readFileSync, existsSync, statSync } from "fs";
import { join, extname } from "path";
const root = new URL("./dist/", import.meta.url).pathname;
const types = { ".js": "text/javascript", ".css": "text/css", ".html": "text/html", ".jpg": "image/jpeg" };
createServer((req, res) => {
  const p = decodeURIComponent(req.url.split("?")[0]);
  let f = join(root, p);
  if (!existsSync(f) || statSync(f).isDirectory()) f = join(root, "index.html");
  res.writeHead(200, { "content-type": types[extname(f)] || "application/octet-stream" });
  res.end(readFileSync(f));
}).listen(4173, () => console.log("listening 4173"));
