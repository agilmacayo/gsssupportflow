import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { SecureApiImageComponent } from '../secure-api-image/secure-api-image.component';

@Component({
  selector: 'app-user-avatar',
  standalone: true,
  imports: [SecureApiImageComponent],
  template: `
    <span class="user-avatar" [class.user-avatar--md]="size() === 'md'" [class.user-avatar--lg]="size() === 'lg'">
      @if (photoSrc()) {
        @if (isBlobPreview()) {
          <img [src]="photoSrc()!" [alt]="name()" class="user-avatar__image" />
        } @else {
          <app-secure-api-image
            [src]="photoSrc()!"
            [alt]="name()"
            imgClass="user-avatar__image"
          />
        }
      } @else {
        <span class="user-avatar__initial" aria-hidden="true">{{ initial() }}</span>
      }
    </span>
  `,
  styleUrl: './user-avatar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserAvatarComponent {
  readonly photoUrl = input<string | null | undefined>(null);
  readonly name = input('');
  readonly size = input<'sm' | 'md' | 'lg'>('sm');
  readonly cacheVersion = input<string | number | null>(null);

  readonly photoSrc = computed(() => {
    const url = this.photoUrl()?.trim();
    if (!url) {
      return null;
    }
    if (url.startsWith('blob:')) {
      return url;
    }
    if (url.includes('?')) {
      return url;
    }
    const version = this.cacheVersion();
    if (version == null || version === '') {
      return url;
    }
    return `${url}?v=${version}`;
  });

  readonly isBlobPreview = computed(() => this.photoSrc()?.startsWith('blob:') ?? false);

  readonly initial = computed(() => {
    const label = this.name().trim();
    return label ? label.charAt(0).toUpperCase() : 'U';
  });
}
