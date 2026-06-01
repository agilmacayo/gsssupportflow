import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { EMOJI_CATEGORIES } from '../../utils/emoji-data';
import { addRecentEmoji, loadRecentEmojis } from '../../utils/emoji-insert.util';

@Component({
  selector: 'app-emoji-picker',
  standalone: true,
  templateUrl: './emoji-picker.component.html',
  styleUrl: './emoji-picker.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmojiPickerComponent {
  private readonly host = inject(ElementRef<HTMLElement>);

  readonly disabled = input(false);
  readonly emojiPick = output<string>();

  readonly open = signal(false);
  readonly recentEmojis = signal<string[]>(loadRecentEmojis());
  readonly categories = EMOJI_CATEGORIES;

  toggle(event: MouseEvent): void {
    event.stopPropagation();
    if (this.disabled()) {
      return;
    }
    this.open.update((value) => !value);
    if (this.open()) {
      this.recentEmojis.set(loadRecentEmojis());
    }
  }

  pick(emoji: string, event: MouseEvent): void {
    event.stopPropagation();
    addRecentEmoji(emoji);
    this.recentEmojis.set(loadRecentEmojis());
    this.emojiPick.emit(emoji);
    this.open.set(false);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.open()) {
      return;
    }
    if (!this.host.nativeElement.contains(event.target as Node)) {
      this.open.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.open.set(false);
  }
}
