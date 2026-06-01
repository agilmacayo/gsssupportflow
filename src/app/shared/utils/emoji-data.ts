export interface EmojiCategory {
  label: string;
  emojis: string[];
}

export const EMOJI_CATEGORIES: EmojiCategory[] = [
  {
    label: 'Caritas',
    emojis: ['😀', '😃', '😄', '😁', '😅', '😂', '🤣', '😊', '🙂', '😉', '😍', '🥰', '😘', '😎', '🤔', '😮', '😢', '😭', '😡', '🙄'],
  },
  {
    label: 'Gestos',
    emojis: ['👍', '👎', '👏', '🙌', '🤝', '🙏', '💪', '✌️', '🤞', '👋', '🤷', '🤦', '✅', '❌', '⚠️', '❗', '❓', '💯', '🔥', '⭐'],
  },
  {
    label: 'Trabajo',
    emojis: ['💼', '📋', '📝', '📎', '📁', '📅', '🕐', '⏳', '✉️', '📞', '💻', '🖥️', '🔧', '🛠️', '🎯', '🚀', '📌', '🔔', '💡', '🏢'],
  },
  {
    label: 'Objetos',
    emojis: ['📷', '📎', '📦', '🔒', '🔓', '🔑', '🧾', '🗂️', '📊', '📈', '📉', '🎫', '🎉', '🎊', '🎁', '☕', '🍕', '🚗', '✈️', '🏠'],
  },
];

export const EMOJI_RECENTS_STORAGE_KEY = 'gss-support-flow.comment-emoji-recent';
export const EMOJI_RECENTS_MAX = 12;
