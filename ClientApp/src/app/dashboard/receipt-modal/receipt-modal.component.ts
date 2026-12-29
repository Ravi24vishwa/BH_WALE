import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Component, input, output, signal } from '@angular/core';
import { TransactionReceipt } from '../dashboard.service';

@Component({
  selector: 'app-receipt-modal',
  imports: [CurrencyPipe, DatePipe, DecimalPipe],
  templateUrl: './receipt-modal.component.html',
  styleUrl: './receipt-modal.component.scss',
})
export class ReceiptModalComponent {
  readonly receipt = input.required<TransactionReceipt>();
  readonly fallbackNotice = input<string | null>(null);
  readonly closed = output<void>();

  readonly printFormat = signal<'a4' | 'thermal'>('a4');

  setPrintFormat(format: 'a4' | 'thermal'): void {
    this.printFormat.set(format);
  }

  printReceipt(): void {
    if (typeof window !== 'undefined') {
      window.print();
    }
  }
}
