import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const slug = process.argv[2]?.normalize("NFC");
if (
  process.argv.length !== 3 ||
  !slug ||
  !/^[a-z0-9가-힣]+(?:-[a-z0-9가-힣]+)*$/.test(slug)
) {
  console.error(
    "한글, 영문 소문자, 숫자를 하이픈으로 연결해 주세요. 예) npm run post -- react-hooks"
  );
  process.exit(1);
}

const directory = join("content", "posts");
mkdirSync(directory, { recursive: true });
const file = join(directory, slug + ".md");
const date = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" });
const template = [
  "---",
  `title: "${slug.replaceAll("-", " ")}"`,
  `date: ${date}`,
  "tags: []",
  "draft: true",
  "---",
  "",
  "",
].join("\n");

try {
  writeFileSync(file, template, { flag: "wx" });
  console.log(
    `${file}에 초안을 만들었습니다. 발행하려면 draft를 false로 바꾸세요.`
  );
} catch (error) {
  if (error.code !== "EEXIST") throw error;
  console.error(`${file} 파일이 이미 있습니다.`);
  process.exitCode = 1;
}
