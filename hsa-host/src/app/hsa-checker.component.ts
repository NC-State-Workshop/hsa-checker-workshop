import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';

interface CheckResponse {
  status: 'ELIGIBLE' | 'NEEDS_LMN' | 'INELIGIBLE';
  reason: string;
  sanitizedInput: string;
}

interface ReceiptItem {
  item: string;
  status: 'ELIGIBLE' | 'NEEDS_LMN' | 'INELIGIBLE';
  reason: string;
}

interface ParseResponse {
  items: ReceiptItem[];
}

@Component({
  selector: 'app-hsa-checker',
  standalone: true,
  imports: [FormsModule],
  template: `
    <main class="checker">
      <h1>HSA/FSA Expense Eligibility Checker</h1>

      <section aria-labelledby="item-heading">
        <h2 id="item-heading">Check an expense</h2>
        <form (ngSubmit)="checkItem()">
          <label for="item">Item</label>
          <input
            id="item"
            name="item"
            [ngModel]="item()"
            (ngModelChange)="item.set($event)"
            type="text"
            [disabled]="itemLoading()"
          />
          <button type="submit" [disabled]="itemLoading()">
            {{ itemLoading() ? 'Checking...' : 'Check item' }}
          </button>
        </form>

        @if (itemError()) {
          <p class="error" role="alert">{{ itemError() }}</p>
        }
        @if (itemResult(); as result) {
          <div class="result">
            <span class="badge" [class]="statusClass(result.status)">
              {{ result.status }}
            </span>
            <p>{{ result.reason }}</p>
            <p class="sanitized">
              <strong>Sanitized input:</strong> {{ result.sanitizedInput }}
            </p>
          </div>
        }
      </section>

      <section aria-labelledby="receipt-heading">
        <h2 id="receipt-heading">Parse a receipt</h2>
        <form (ngSubmit)="parseReceipt()">
          <label for="receipt">Receipt text</label>
          <textarea
            id="receipt"
            name="receipt"
            [ngModel]="receiptText()"
            (ngModelChange)="receiptText.set($event)"
            rows="6"
            [disabled]="receiptLoading()"
          ></textarea>
          <button type="submit" [disabled]="receiptLoading()">
            {{ receiptLoading() ? 'Parsing...' : 'Parse receipt' }}
          </button>
        </form>

        @if (receiptError()) {
          <p class="error" role="alert">{{ receiptError() }}</p>
        }
        @if (receiptItems().length) {
          <p class="eligible-total">
            <strong>Eligible items:</strong> {{ eligibleReceiptItemsCount() }}
          </p>
          <ul class="receipt-results">
            @for (receiptItem of receiptItems(); track $index) {
              <li>
                <strong>{{ receiptItem.item }}</strong>
                <span class="badge" [class]="statusClass(receiptItem.status)">
                  {{ receiptItem.status }}
                </span>
                <p>{{ receiptItem.reason }}</p>
              </li>
            }
          </ul>
        }
      </section>

      <section aria-labelledby="barcode-heading">
        <h2 id="barcode-heading">Scan a barcode</h2>
        <form (ngSubmit)="scanBarcode()">
          <label for="upc">UPC</label>
          <input
            id="upc"
            name="upc"
            [ngModel]="upc()"
            (ngModelChange)="upc.set($event)"
            type="text"
            inputmode="numeric"
            [disabled]="barcodeLoading()"
          />
          <button type="submit" [disabled]="barcodeLoading()">
            {{ barcodeLoading() ? 'Scanning...' : 'Look up UPC' }}
          </button>
        </form>

        @if (barcodeError()) {
          <p class="error" role="alert">{{ barcodeError() }}</p>
        }
        @if (barcodeResult(); as result) {
          <div class="result">
            <span class="badge" [class]="statusClass(result.status)">
              {{ result.status }}
            </span>
            <p>{{ result.reason }}</p>
            <p class="sanitized">
              <strong>Sanitized input:</strong> {{ result.sanitizedInput }}
            </p>
          </div>
        }
      </section>
    </main>
  `,
  styles: `
    :host {
      display: block;
      color: #1f2937;
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    }

    .checker {
      max-width: 48rem;
      margin: 0 auto;
      padding: 1.5rem;
    }

    section {
      border: 1px solid #d1d5db;
      border-radius: 0.5rem;
      margin-top: 1rem;
      padding: 1rem;
    }

    form {
      display: grid;
      gap: 0.5rem;
    }

    input,
    textarea,
    button {
      box-sizing: border-box;
      font: inherit;
      min-height: 2.75rem;
    }

    input,
    textarea {
      width: 100%;
      border: 1px solid #6b7280;
      border-radius: 0.25rem;
      padding: 0.625rem;
    }

    button {
      justify-self: start;
      border: 0;
      border-radius: 0.25rem;
      background: #1d4ed8;
      color: white;
      cursor: pointer;
      padding: 0.625rem 1rem;
    }

    button:disabled {
      cursor: wait;
      opacity: 0.65;
    }

    input:focus,
    textarea:focus,
    button:focus-visible {
      outline: 3px solid #93c5fd;
      outline-offset: 2px;
    }

    .badge {
      display: inline-block;
      border-radius: 999px;
      color: white;
      font-size: 0.875rem;
      font-weight: 700;
      margin: 0.5rem 0;
      padding: 0.25rem 0.625rem;
    }

    .eligible { background: #16803a; }
    .needs-lmn { background: #b45309; }
    .ineligible { background: #b91c1c; }

    .error {
      color: #b91c1c;
      font-weight: 600;
    }

    .sanitized {
      color: #4b5563;
    }

    .receipt-results {
      list-style: none;
      padding: 0;
    }

    .receipt-results li {
      border-top: 1px solid #e5e7eb;
      padding: 0.75rem 0;
    }

    .eligible-total {
      color: #16803a;
      font-size: 1.125rem;
    }
  `,
})
export class HsaCheckerComponent {
  private readonly apiUrl = 'http://localhost:3000';

  item = signal('');
  receiptText = signal('');
  upc = signal('');

  itemLoading = signal(false);
  receiptLoading = signal(false);
  barcodeLoading = signal(false);

  itemError = signal('');
  receiptError = signal('');
  barcodeError = signal('');

  itemResult = signal<CheckResponse | null>(null);
  receiptItems = signal<ReceiptItem[]>([]);
  barcodeResult = signal<CheckResponse | null>(null);

  constructor(private readonly http: HttpClient) {}

  eligibleReceiptItemsCount = computed(
    () => this.receiptItems().filter((item) => item.status === 'ELIGIBLE').length,
  );

  checkItem(): void {
    this.itemLoading.set(true);
    this.itemError.set('');
    this.itemResult.set(null);

    this.http.post<CheckResponse>(`${this.apiUrl}/api/check`, { item: this.item() }).subscribe({
      next: (result) => {
        this.itemResult.set(result);
        this.itemLoading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.itemError.set(this.errorMessage(error));
        this.itemLoading.set(false);
      },
    });
  }

  parseReceipt(): void {
    this.receiptLoading.set(true);
    this.receiptError.set('');
    this.receiptItems.set([]);

    this.http.post<ParseResponse>(`${this.apiUrl}/api/parse`, { text: this.receiptText() }).subscribe({
      next: (result) => {
        this.receiptItems.set(result.items);
        this.receiptLoading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.receiptError.set(this.errorMessage(error));
        this.receiptLoading.set(false);
      },
    });
  }

  scanBarcode(): void {
    this.barcodeLoading.set(true);
    this.barcodeError.set('');
    this.barcodeResult.set(null);

    this.http.post<CheckResponse>(`${this.apiUrl}/api/scan`, { upc: this.upc() }).subscribe({
      next: (result) => {
        this.barcodeResult.set(result);
        this.barcodeLoading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.barcodeError.set(this.errorMessage(error));
        this.barcodeLoading.set(false);
      },
    });
  }

  statusClass(status: string): string {
    if (status === 'ELIGIBLE') return 'eligible';
    if (status === 'NEEDS_LMN') return 'needs-lmn';
    return 'ineligible';
  }

  private errorMessage(error: HttpErrorResponse): string {
    if (error.error && typeof error.error.error === 'string') {
      return error.error.error;
    }
    if (error.status === 0) {
      return 'Unable to reach the local API.';
    }
    return 'The request could not be completed.';
  }
}
