import React from 'react';
import { Box } from '@mui/material';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Markdown } from '@tiptap/markdown';
import { TaskList, TaskItem } from '@tiptap/extension-list';
import { Placeholder } from '@tiptap/extensions';
import { useI18n } from '../i18n';
import { MONO, ACCENT } from '../theme/theme';

const editorSx = {
  minHeight: 130, bgcolor: '#f1f1f1', borderRadius: '5px', p: 2, cursor: 'text',
  fontFamily: MONO, fontSize: '0.95rem', lineHeight: 1.6, color: '#424242', overflowWrap: 'anywhere',
  '& .tiptap': { outline: 'none', minHeight: 100 },
  '& .tiptap > :first-of-type': { mt: 0 }, '& .tiptap > :last-child': { mb: 0 },
  // empty note: hint text (Placeholder extension marks the empty paragraph)
  '& .tiptap p.is-empty::before': {
    content: 'attr(data-placeholder)', color: '#bdbdbd', float: 'left', height: 0, pointerEvents: 'none',
  },
  '& h1, & h2, & h3': { fontWeight: 600, mt: 1.5, mb: 0.75, lineHeight: 1.3 },
  '& h1': { fontSize: '1.3rem' }, '& h2': { fontSize: '1.15rem' }, '& h3': { fontSize: '1.05rem' },
  '& p': { my: 0.75 },
  // paragraphs inside list items must not add their own spacing
  '& li p': { my: 0 },
  '& ul, & ol': { pl: 3, my: 0.75 },
  '& li': { my: 0.25 },
  '& ul[data-type=taskList]': { listStyle: 'none', pl: 0.5 },
  '& ul[data-type=taskList] li': { display: 'flex', gap: 1, alignItems: 'flex-start' },
  '& ul[data-type=taskList] li > label': { flexShrink: 0, display: 'flex', alignItems: 'center', height: '1.6em', userSelect: 'none' },
  '& ul[data-type=taskList] li > label input': { m: 0, width: 16, height: 16, accentColor: ACCENT, cursor: 'pointer' },
  '& ul[data-type=taskList] li > div': { flex: 1, minWidth: 0 },
  '& ul[data-type=taskList] li[data-checked=true] > div': { textDecoration: 'line-through', opacity: 0.6 },
  '& code': { bgcolor: 'rgba(0,0,0,0.07)', borderRadius: '4px', px: 0.5, fontFamily: MONO },
  '& pre': { bgcolor: 'rgba(0,0,0,0.07)', borderRadius: '5px', p: 1.25, overflowX: 'auto' },
  '& pre code': { bgcolor: 'transparent', p: 0 },
  '& blockquote': { my: 0.75, mx: 0, pl: 1.5, borderLeft: '3px solid rgba(0,0,0,0.2)', color: '#757575' },
  '& a': { color: ACCENT },
  '& hr': { border: 0, borderTop: '1px solid rgba(0,0,0,0.15)' },
};

// Obsidian-style notes: you type in the rendered text, and Markdown syntax turns into
// formatting as you write ("# " heading, "- " list, "[ ] " checkbox, **bold**, `code`, ...).
// Enter starts a new paragraph, Shift+Enter a line break. The value stored in the `notes`
// field is the Markdown text.
export default function MarkdownNotes({ value, onChange }) {
  const { t } = useI18n();
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ link: { openOnClick: false } }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Placeholder.configure({ placeholder: t('notesPlaceholder') }),
      Markdown,
    ],
    content: value || '',
    contentType: 'markdown',
    onUpdate: ({ editor: e }) => onChange(e.isEmpty ? '' : e.getMarkdown()),
    // No browser spell-checking: notes often hold code, names and other non-words.
    editorProps: { attributes: { spellcheck: 'false', autocorrect: 'off', autocapitalize: 'off' } },
  });

  return (
    <Box sx={editorSx} onClick={() => editor?.chain().focus().run()}>
      <EditorContent editor={editor} />
    </Box>
  );
}
