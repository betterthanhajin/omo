import MarkdownIt from "markdown-it";
const markdown = new MarkdownIt({ html: false });
const offline = new MarkdownIt({ html: false });
offline.renderer.rules.image = (tokens, i) =>
  offline.utils.escapeHtml("[이미지] " + tokens[i].content);
export function previewMarkdown(body: string) {
  return offline.render(body);
}

export function renderBody(body: string) {
  // Derive both the search text and HTML from the same Markdown tokens.
  const tokens = markdown.parse(body, {});
  const text = tokens
    .map((token) =>
      token.children
        ? token.children
            .map((child) =>
              child.type.endsWith("break") ? " " : child.content
            )
            .join("")
        : token.content
    )
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
  return { text, html: markdown.renderer.render(tokens, markdown.options, {}) };
}
