// Which Learn guides may be out of date? A guide is, when the code of its screens changed since someone last
// looked at it. Nothing is blocked: this is a list for the person who changed the screen.
//   node scripts/learn/check.mjs                 show the list
//   node scripts/learn/check.mjs --done <guide>  looked at, it is right again ("all" for every guide)
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const file = join(root, "scripts/learn/screens.json");
const book = JSON.parse(readFileSync(file, "utf8"));

const files = (path) => {
  const full = join(root, path);
  if (!statSync(full, { throwIfNoEntry: false })) throw new Error(`screens.json names ${path}, which is not there any more.`);
  if (statSync(full).isFile()) return [full];
  return readdirSync(full, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && /\.tsx?$/.test(e.name) && !/__tests__|\.test\./.test(join(e.parentPath, e.name)))
    .map((e) => join(e.parentPath, e.name));
};
const print = (paths) => {
  const hash = createHash("sha256");
  for (const f of [...new Set(paths.flatMap(files))].sort()) hash.update(relative(root, f)).update(readFileSync(f, "utf8").replace(/\r\n/g, "\n"));
  return hash.digest("hex").slice(0, 16);
};

const [, , flag, which] = process.argv;
const ids = Object.keys(book);
if (flag === "--done") {
  const done = which === "all" ? ids : ids.filter((id) => id === which);
  if (!done.length) throw new Error(`Which guide? One of: ${ids.join(", ")}, all`);
  for (const id of done) book[id].seen = print(book[id].code);
  writeFileSync(file, `${JSON.stringify(book, null, 2)}\n`);
  console.log(`Marked as right: ${done.join(", ")}`);
} else {
  const old = ids.filter((id) => print(book[id].code) !== book[id].seen);
  if (!old.length) console.log("Every Learn guide matches its screens.");
  for (const id of old) console.log(`Look again: ${id}   pictures: node scripts/learn/take.mjs si ${book[id].pictures} (then en)`);
  if (old.length) console.log("\nWhen a guide is right again: node scripts/learn/check.mjs --done <guide>");
}
