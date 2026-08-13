import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { SnipApiService, SnipLink } from './snip-api.service';

@Component({
  selector: 'app-root',
  imports: [],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent implements OnInit {
  private readonly api = inject(SnipApiService);

  readonly urlInput = signal('');
  readonly links = signal<SnipLink[]>([]);
  readonly loading = signal(false);
  readonly submitting = signal(false);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');

  ngOnInit(): void {
    this.refreshLinks();
  }

  onInputChange(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.urlInput.set(target.value);
  }

  submitUrl(event: Event): void {
    event.preventDefault();
    this.errorMessage.set('');
    this.successMessage.set('');

    const url = this.urlInput().trim();
    if (!this.isValidHttpUrl(url)) {
      this.errorMessage.set('Please enter a valid URL that starts with http:// or https://.');
      return;
    }

    this.submitting.set(true);
    this.api.createLink(url).subscribe({
      next: (created) => {
        this.submitting.set(false);
        this.urlInput.set('');
        this.successMessage.set(`Created: ${created.shortUrl}`);
        this.links.update((current) => [created, ...current]);
      },
      error: (error) => {
        this.submitting.set(false);
        this.errorMessage.set(this.getApiError(error, 'Could not shorten the URL.'));
      }
    });
  }

  refreshLinks(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.api.listLinks().subscribe({
      next: (items) => {
        this.loading.set(false);
        this.links.set(items);
      },
      error: (error) => {
        this.loading.set(false);
        this.errorMessage.set(this.getApiError(error, 'Could not load links.'));
      }
    });
  }

  private isValidHttpUrl(value: string): boolean {
    try {
      const parsed = new URL(value);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      return false;
    }
  }

  private getApiError(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      if (typeof error.error === 'object' && error.error && 'error' in error.error) {
        const apiError = error.error as { error?: unknown };
        if (typeof apiError.error === 'string' && apiError.error.trim()) {
          return apiError.error;
        }
      }

      if (typeof error.error === 'string' && error.error.trim()) {
        return error.error;
      }
    }

    return fallback;
  }
}
