"use client";

import Placeholder from "@tiptap/extension-placeholder";
import Underline from "@tiptap/extension-underline";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import DOMPurify from "isomorphic-dompurify";
import { useEffect } from "react";

const ALLOWED_TAGS = [
  "p",
  "br",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "ul",
  "ol",
  "li",
  "h2",
  "h3",
  "blockquote",
];

const HTML_TAG_RE = /<[a-z][\s\S]*>/i;

/** Returns true when a rich-text HTML (or plain-text) string has no visible text. */
export function isRichTextEmpty(value: string): boolean {
  if (!value) return true;
  const plain = value
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .trim();
  return plain.length === 0;
}

/** Converts legacy plain-text (with blank lines) into HTML paragraphs for the editor. */
function toEditorContent(value: string): string {
  if (!value.trim()) return "";
  if (HTML_TAG_RE.test(value)) return value;
  return value
    .split(/\n\s*\n/)
    .map(
      (block) =>
        `<p>${block
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/\n/g, "<br />")}</p>`,
    )
    .join("");
}

export function sanitizeRichText(html: string): string {
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS,
    ALLOWED_ATTR: [],
  });
}

export function RichTextContent({
  value,
  className = "text-sm leading-relaxed text-navy",
}: {
  value: string;
  className?: string;
}) {
  if (!value || isRichTextEmpty(value)) return null;

  if (!HTML_TAG_RE.test(value)) {
    return <p className={`whitespace-pre-wrap ${className}`}>{value}</p>;
  }

  const clean = sanitizeRichText(value);
  return (
    <div
      className={`space-y-2 [&_blockquote]:border-l-2 [&_blockquote]:border-border [&_blockquote]:pl-3 [&_blockquote]:italic [&_h2]:text-base [&_h2]:font-semibold [&_h2]:text-navy [&_h3]:text-sm [&_h3]:font-semibold [&_h3]:text-navy [&_li]:my-0.5 [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5 ${className}`}
      dangerouslySetInnerHTML={{ __html: clean }}
    />
  );
}

type FieldRichTextProps = {
  id: string;
  label: string;
  required?: boolean;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
};

export function FieldRichText({
  id,
  label,
  required,
  value,
  onChange,
  placeholder,
  disabled,
}: FieldRichTextProps) {
  const editor = useEditor({
    immediatelyRender: false,
    editable: !disabled,
    extensions: [
      StarterKit.configure({
        heading: { levels: [3] },
      }),
      Underline,
      Placeholder.configure({
        placeholder: placeholder ?? "",
      }),
    ],
    content: toEditorContent(value),
    editorProps: {
      attributes: {
        id,
        class:
          "min-h-[120px] max-h-[320px] overflow-y-auto px-3.5 py-2.5 text-sm leading-relaxed text-navy outline-none [&_blockquote]:border-l-2 [&_blockquote]:border-border [&_blockquote]:pl-3 [&_blockquote]:italic [&_h3]:text-sm [&_h3]:font-semibold [&_h3]:text-navy [&_li]:my-0.5 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mb-1.5 [&_p:last-child]:mb-0 [&_ul]:list-disc [&_ul]:pl-5",
      },
    },
    onUpdate({ editor: current }) {
      const html = current.getHTML();
      onChange(isRichTextEmpty(html) ? "" : html);
    },
  });

  useEffect(() => {
    if (!editor) return;
    editor.setEditable(!disabled);
  }, [editor, disabled]);

  useEffect(() => {
    if (!editor) return;
    const current = editor.getHTML();
    const next = toEditorContent(value);
    if (isRichTextEmpty(current) && isRichTextEmpty(next)) return;
    if (current !== next) {
      editor.commands.setContent(next, { emitUpdate: false });
    }
  }, [editor, value]);

  function ToolButton({
    active,
    onClick,
    title,
    children,
  }: {
    active?: boolean;
    onClick: () => void;
    title: string;
    children: React.ReactNode;
  }) {
    return (
      <button
        type="button"
        disabled={disabled || !editor}
        onMouseDown={(event) => {
          event.preventDefault();
          onClick();
        }}
        title={title}
        aria-label={title}
        aria-pressed={active}
        className={`flex h-7 min-w-7 items-center justify-center rounded-md px-1.5 text-xs font-semibold transition disabled:opacity-40 ${
          active
            ? "bg-primary/15 text-primary"
            : "text-muted hover:bg-surface hover:text-navy"
        }`}
      >
        {children}
      </button>
    );
  }

  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1.5 block text-sm font-semibold text-navy"
      >
        {label}
        {required ? <span className="ml-0.5 text-danger">*</span> : null}
      </label>
      <div className="overflow-hidden rounded-xl border border-border bg-white transition focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15">
        <div className="flex flex-wrap items-center gap-0.5 border-b border-border bg-surface/60 px-2 py-1.5">
          <ToolButton
            title="Bold"
            active={editor?.isActive("bold")}
            onClick={() => editor?.chain().focus().toggleBold().run()}
          >
            <span className="font-bold">B</span>
          </ToolButton>
          <ToolButton
            title="Italic"
            active={editor?.isActive("italic")}
            onClick={() => editor?.chain().focus().toggleItalic().run()}
          >
            <span className="italic">I</span>
          </ToolButton>
          <ToolButton
            title="Underline"
            active={editor?.isActive("underline")}
            onClick={() => editor?.chain().focus().toggleUnderline().run()}
          >
            <span className="underline">U</span>
          </ToolButton>
          <span className="mx-1 h-4 w-px bg-border" aria-hidden />
          <ToolButton
            title="Heading"
            active={editor?.isActive("heading", { level: 3 })}
            onClick={() =>
              editor?.chain().focus().toggleHeading({ level: 3 }).run()
            }
          >
            H
          </ToolButton>
          <ToolButton
            title="Bullet list"
            active={editor?.isActive("bulletList")}
            onClick={() => editor?.chain().focus().toggleBulletList().run()}
          >
            <svg
              viewBox="0 0 24 24"
              className="h-3.5 w-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <line x1="9" y1="6" x2="20" y2="6" />
              <line x1="9" y1="12" x2="20" y2="12" />
              <line x1="9" y1="18" x2="20" y2="18" />
              <circle cx="4" cy="6" r="1" fill="currentColor" />
              <circle cx="4" cy="12" r="1" fill="currentColor" />
              <circle cx="4" cy="18" r="1" fill="currentColor" />
            </svg>
          </ToolButton>
          <ToolButton
            title="Numbered list"
            active={editor?.isActive("orderedList")}
            onClick={() => editor?.chain().focus().toggleOrderedList().run()}
          >
            <svg
              viewBox="0 0 24 24"
              className="h-3.5 w-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <line x1="10" y1="6" x2="21" y2="6" />
              <line x1="10" y1="12" x2="21" y2="12" />
              <line x1="10" y1="18" x2="21" y2="18" />
              <path d="M4 6h1v4" />
              <path d="M4 10h2" />
              <path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1" />
            </svg>
          </ToolButton>
          <span className="mx-1 h-4 w-px bg-border" aria-hidden />
          <ToolButton
            title="Clear formatting"
            onClick={() =>
              editor?.chain().focus().clearNodes().unsetAllMarks().run()
            }
          >
            Clear
          </ToolButton>
        </div>
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
