import { useRef, useState } from "react";
import {
  ArrowLeft,
  Bold,
  Heading2,
  Code,
  Link2,
  List,
  Quote,
  Download,
  ChevronDown,
  Check,
  ArrowUpRight,
} from "lucide-react";
import { previewMarkdown } from "@/lib/markdown";
import { exportMarkdown } from "@/lib/editor/draft";
import { slug, type Draft } from "@/lib/editor/fields";
import t from "../studio/studio.module.css";
import s from "./editor.module.css";

const tools = [
  { label: "소제목", icon: Heading2, prefix: "## ", sample: "소제목" },
  { label: "굵게", icon: Bold, prefix: "**", sample: "강조", end: "**" },
  { label: "목록", icon: List, prefix: "- ", sample: "항목" },
  { label: "인용", icon: Quote, prefix: "> ", sample: "인용문" },
  { label: "코드", icon: Code, prefix: "`", sample: "코드", end: "`" },
  {
    label: "링크",
    icon: Link2,
    prefix: "[",
    sample: "링크",
    end: "](https://)",
  },
];

export function address(draft: Draft) {
  return draft.index || slug(draft.title) || "note-" + draft.id.slice(0, 8);
}
export function article(draft: Draft) {
  const { title, body, tags, date, author } = draft;
  return {
    index: address(draft),
    title: title.trim(),
    body,
    tags: tags.map((t) => t.trim().replace(/^#/, "")).filter(Boolean),
    date,
    author,
  };
}
function download(draft: Draft) {
  const entry = article(draft);
  const url = URL.createObjectURL(
    new Blob([exportMarkdown(entry)], { type: "text/markdown;charset=utf-8" })
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = (slug(entry.index) || "omo") + ".md";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

type Props = {
  draft: Draft;
  update: (next: Draft) => void;
  back: () => void;
  publish: () => void;
  storageError: boolean;
};
export function Composer({
  draft,
  update,
  back,
  publish,
  storageError,
}: Props) {
  const [preview, setPreview] = useState(false);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const entry = article(draft);
  function change(fields: Partial<Draft>) {
    update({ ...draft, ...fields });
  }
  function format(tool: (typeof tools)[number]) {
    const field = textarea.current;
    if (!field) return;
    const { selectionStart: start, selectionEnd: end, value } = field;
    let prefix = tool.prefix;
    if (!tool.end && start > 0 && value[start - 1] !== "\n")
      prefix = "\n" + prefix;
    const selection = value.slice(start, end) || tool.sample;
    const body =
      value.slice(0, start) +
      prefix +
      selection +
      (tool.end ?? "") +
      value.slice(end);
    if (body.length > 60000) return;
    change({ body });
    requestAnimationFrame(() => {
      field.focus();
      field.setSelectionRange(
        start + prefix.length,
        start + prefix.length + selection.length
      );
    });
  }
  return (
    <div className={s.composer}>
      <div className={s.row}>
        <button onClick={back} aria-label="글 관리로" className={s.back}>
          <ArrowLeft size={17} />글 관리
        </button>
        <span aria-live="polite" className={s.saved}>
          {storageError ? (
            "저장 실패"
          ) : draft.updated ? (
            <>
              <Check size={15} />이 브라우저에 저장됨
            </>
          ) : (
            "새 임시 글"
          )}
        </span>
      </div>
      <div className={s.row}>
        <div className={s.tabs}>
          <button aria-pressed={!preview} onClick={() => setPreview(false)}>
            작성
          </button>
          <button aria-pressed={preview} onClick={() => setPreview(true)}>
            미리보기
          </button>
        </div>
        <span className={s.counter}>
          {draft.body.length.toLocaleString("ko-KR")}자
        </span>
      </div>
      {preview ? (
        <article className={t.reader}>
          <div className={t.tags}>
            {entry.tags.map((tag, i) => (
              <span key={i}>#{tag}</span>
            ))}
          </div>
          <h1>{draft.title || "제목 없음"}</h1>
          <div className={t.byline}>
            {draft.author} {draft.date}
          </div>
          <div
            className={t.prose}
            dangerouslySetInnerHTML={{ __html: previewMarkdown(draft.body) }}
          />
          {!draft.body && (
            <p className={s.muted}>본문을 작성하면 여기에 표시돼요.</p>
          )}
        </article>
      ) : (
        <>
          <input
            className={s.title}
            aria-label="제목"
            placeholder="제목을 입력하세요"
            maxLength={160}
            value={draft.title}
            onChange={(e) => change({ title: e.target.value })}
          />
          <label className={s.tag}>
            <span aria-hidden>#</span>
            <input
              aria-label="태그"
              placeholder="태그를 쉼표로 구분하세요"
              value={draft.tags.join(",")}
              onChange={(e) => change({ tags: e.target.value.split(",") })}
            />
          </label>
          <div className={s.tools} role="group" aria-label="Markdown 서식">
            {tools.map((tool) => (
              <button
                key={tool.label}
                aria-label={tool.label}
                title={tool.label}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => format(tool)}
              >
                <tool.icon size={19} />
              </button>
            ))}
          </div>
          <textarea
            aria-label="본문"
            ref={textarea}
            maxLength={60000}
            placeholder="Markdown으로 글을 써 보세요."
            value={draft.body}
            onChange={(e) => change({ body: e.target.value })}
          />
          <details className={s.meta}>
            <summary>
              글 주소 · 작성자 · 날짜
              <ChevronDown size={16} />
            </summary>
            <label>
              글 주소
              <input
                aria-label="글 주소"
                readOnly={!!draft.version}
                value={draft.index}
                maxLength={80}
                placeholder={address(draft)}
                onChange={(e) => change({ index: e.target.value })}
              />
            </label>
            <label>
              작성자
              <input
                value={draft.author ?? ""}
                maxLength={60}
                placeholder="선택"
                onChange={(e) => change({ author: e.target.value })}
              />
            </label>
            <label>
              날짜
              <input
                type="date"
                value={draft.date ?? ""}
                onChange={(e) => change({ date: e.target.value })}
              />
            </label>
          </details>
        </>
      )}
      <div className={s.foot}>
        <button aria-label="Markdown 다운로드" onClick={() => download(draft)}>
          <Download size={17} /> .md 저장
        </button>
        <button className={s.primary} onClick={publish}>
          {draft.version ? "수정 발행" : "발행하기"}
          <ArrowUpRight size={18} />
        </button>
      </div>
    </div>
  );
}
