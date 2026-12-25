import { readFileSync } from "node:fs";
import { inflateRawSync } from "node:zlib";

const htmlPath = process.argv[2] ?? "playwright-report/index.html";
const html = readFileSync(htmlPath, "utf8");
console.log("HTML_BYTES", html.length);

const zipIdx = html.indexOf("UEsDB");
console.log("ZIP_B64_IDX", zipIdx);
if (zipIdx < 0) process.exit(2);

let end = zipIdx;
while (end < html.length && /[A-Za-z0-9+/=]/.test(html[end])) end += 1;
const b64 = html.slice(zipIdx, end);
console.log("B64_LEN", b64.length);
const buf = Buffer.from(b64, "base64");
console.log("ZIP_BYTES", buf.length);

function readZipEntries(zip) {
  const entries = [];
  let offset = 0;
  while (offset + 30 <= zip.length) {
    const sig = zip.readUInt32LE(offset);
    if (sig !== 0x04034b50) break;
    const method = zip.readUInt16LE(offset + 8);
    const compSize = zip.readUInt32LE(offset + 18);
    const nameLen = zip.readUInt16LE(offset + 26);
    const extraLen = zip.readUInt16LE(offset + 28);
    const name = zip.slice(offset + 30, offset + 30 + nameLen).toString("utf8");
    const dataStart = offset + 30 + nameLen + extraLen;
    const data = zip.slice(dataStart, dataStart + compSize);
    let content = data;
    if (method === 8) content = inflateRawSync(data);
    entries.push({ name, text: content.toString("utf8") });
    offset = dataStart + compSize;
  }
  return entries;
}

const entries = readZipEntries(buf);
console.log("ENTRY_COUNT", entries.length);
for (const entry of entries) {
  console.log("ENTRY", entry.name, entry.text.length);
  if (!entry.name.endsWith(".json")) continue;
  try {
    const json = JSON.parse(entry.text);
    if (json.stats) console.log("STATS", JSON.stringify(json.stats));
    if (Array.isArray(json.files)) {
      let passed = 0;
      let failed = 0;
      let skipped = 0;
      let timedOut = 0;
      const failures = [];
      for (const file of json.files) {
        for (const test of file.tests ?? []) {
          const status = test.outcome ?? test.status;
          if (status === "expected" || status === "passed") passed += 1;
          else if (status === "skipped") skipped += 1;
          else if (status === "unexpected" || status === "failed") {
            failed += 1;
            failures.push(`${file.fileName} :: ${test.title}`);
          } else if (status === "flaky") passed += 1;
          else console.log("OTHER_STATUS", status, test.title);
        }
      }
      console.log("COUNTED", JSON.stringify({ passed, failed, skipped, timedOut, failures }));
    }
  } catch (error) {
    console.log("JSON_PARSE_FAIL", entry.name, String(error));
  }
}
