import {
  Directive,
  Input,
  OnChanges,
  TemplateRef,
  ViewContainerRef,
  effect,
  inject,
} from '@angular/core';
import { PermissionService } from '../../core/services/permission.service';

@Directive({
  selector: '[hasPermission]',
  standalone: true,
})
export class HasPermissionDirective implements OnChanges {
  private readonly templateRef = inject(TemplateRef<unknown>);
  private readonly viewContainer = inject(ViewContainerRef);
  private readonly permissionService = inject(PermissionService);

  @Input() hasPermission = '';

  constructor() {
    effect(() => {
      this.permissionService.permissions();
      this.render();
    });
  }

  ngOnChanges(): void {
    this.render();
  }

  private render(): void {
    this.viewContainer.clear();
    if (this.hasPermission && this.permissionService.hasPermission(this.hasPermission)) {
      this.viewContainer.createEmbeddedView(this.templateRef);
    }
  }
}
