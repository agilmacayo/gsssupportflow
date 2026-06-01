import { FormControl } from '@angular/forms';
import { Editor } from 'ngx-editor';
import { EMOJI_RECENTS_MAX, EMOJI_RECENTS_STORAGE_KEY } from './emoji-data';

export function loadRecentEmojis(): string[] {
  try {
    const raw = localStorage.getItem(EMOJI_RECENTS_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter((item): item is string => typeof item === 'string').slice(0, EMOJI_RECENTS_MAX);
  } catch {
    return [];
  }
}

export function addRecentEmoji(emoji: string): void {
  const trimmed = emoji.trim();
  if (!trimmed) {
    return;
  }
  const next = [trimmed, ...loadRecentEmojis().filter((e) => e !== trimmed)].slice(0, EMOJI_RECENTS_MAX);
  try {
    localStorage.setItem(EMOJI_RECENTS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* ignore quota */
  }
}

export function insertEmojiInNgxEditor(editor: Editor | undefined, emoji: string): void {
  if (!editor?.view || !emoji) {
    return;
  }
  const { view } = editor;
  const { state } = view;
  const { from, to } = state.selection;
  view.dispatch(state.tr.insertText(emoji, from, to));
  view.focus();
}

export function insertTextInTextarea(
  textarea: HTMLTextAreaElement | null,
  control: FormControl<string | null>,
  text: string,
): void {
  if (!text) {
    return;
  }
  const current = control.value ?? '';
  if (!textarea) {
    control.setValue(current + text);
    return;
  }

  const start = textarea.selectionStart ?? current.length;
  const end = textarea.selectionEnd ?? start;
  const next = current.slice(0, start) + text + current.slice(end);
  control.setValue(next);

  const cursor = start + text.length;
  queueMicrotask(() => {
    textarea.focus();
    textarea.setSelectionRange(cursor, cursor);
  });
}
