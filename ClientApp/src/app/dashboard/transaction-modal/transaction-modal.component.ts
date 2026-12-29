import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, input, OnInit, output, signal } from '@angular/core';
import {
  FormArray,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { finalize } from 'rxjs';
import { AuthService } from '../../auth/auth.service';
import {
  DashboardService,
  MaterialItem,
  PartySummary,
  TransactionSummary,
} from '../dashboard.service';

export type TransactionMode = 'PURCHASE' | 'SALE';

@Component({
  selector: 'app-transaction-modal',
  imports: [ReactiveFormsModule, CurrencyPipe, DecimalPipe],
  templateUrl: './transaction-modal.component.html',
  styleUrl: './transaction-modal.component.scss',
})
export class TransactionModalComponent implements OnInit {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly dashboardService = inject(DashboardService);

  readonly initialType = input.required<TransactionMode>();
  readonly materials = input.required<MaterialItem[]>();
  readonly parties = input.required<PartySummary[]>();

  readonly closed = output<void>();
  readonly created = output<TransactionSummary>();

  readonly transactionType = signal<TransactionMode>('PURCHASE');
  readonly isWalkin = signal(false);
  readonly isSubmitting = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly form = this.fb.group({
    partyId: [''],
    walkinCustomerName: ['', [Validators.maxLength(100)]],
    taxPercent: [0, [Validators.required, Validators.min(0), Validators.max(100)]],
    paymentStatus: ['PAID' as 'PAID' | 'PARTIAL' | 'PENDING', [Validators.required]],
    items: this.fb.array<FormGroup>([]),
  });

  readonly relevantParties = computed(() => {
    const type = this.transactionType();
    const expected = type === 'PURCHASE' ? 'SUPPLIER' : 'BUYER';
    return this.parties().filter((p) => p.partyType === expected || p.partyType === 'BOTH');
  });

  ngOnInit(): void {
    const initial = this.initialType();
    this.transactionType.set(initial);
    this.form.controls.taxPercent.setValue(initial === 'SALE' ? 18 : 0);

    const parties = this.relevantParties();
    if (parties.length > 0) {
      this.form.controls.partyId.setValue(String(parties[0].partyId));
      this.isWalkin.set(false);
    } else {
      this.form.controls.partyId.setValue('WALKIN');
      this.isWalkin.set(true);
    }

    this.addItemRow();
  }

  get itemsArray(): FormArray<FormGroup> {
    return this.form.controls.items;
  }

  setType(type: TransactionMode): void {
    if (this.transactionType() === type) {
      return;
    }
    this.transactionType.set(type);
    this.form.controls.taxPercent.setValue(type === 'SALE' ? 18 : 0);

    const matching = this.relevantParties();
    if (!this.isWalkin() && matching.length > 0) {
      this.form.controls.partyId.setValue(String(matching[0].partyId));
    }

    for (const group of this.itemsArray.controls) {
      const materialId = Number(group.get('materialId')?.value);
      const material = this.materials().find((m) => m.materialId === materialId);
      if (material) {
        group.get('appliedRate')?.setValue(this.defaultRateFor(material, type));
      }
    }
  }

  onPartySelectionChange(value: string): void {
    const walkin = value === 'WALKIN';
    this.isWalkin.set(walkin);
    if (!walkin) {
      this.form.controls.walkinCustomerName.setValue('');
    }
  }

  addItemRow(): void {
    const firstMaterial = this.materials()[0];
    const defaultRate = firstMaterial
      ? this.defaultRateFor(firstMaterial, this.transactionType())
      : 0;

    const row = this.fb.group({
      materialId: [firstMaterial ? String(firstMaterial.materialId) : '', [Validators.required]],
      quantity: [1, [Validators.required, Validators.min(0.001)]],
      appliedRate: [defaultRate, [Validators.required, Validators.min(0)]],
    });

    this.itemsArray.push(row);
  }

  removeItemRow(index: number): void {
    if (this.itemsArray.length <= 1) {
      return;
    }
    this.itemsArray.removeAt(index);
  }

  onMaterialChange(index: number): void {
    const row = this.itemsArray.at(index);
    const materialId = Number(row.get('materialId')?.value);
    const material = this.materials().find((m) => m.materialId === materialId);
    if (material) {
      row.get('appliedRate')?.setValue(this.defaultRateFor(material, this.transactionType()));
    }
  }

  lineTotal(index: number): number {
    const row = this.itemsArray.at(index);
    const qty = Number(row.get('quantity')?.value ?? 0);
    const rate = Number(row.get('appliedRate')?.value ?? 0);
    return Math.round(qty * rate * 100) / 100;
  }

  subtotalAmount(): number {
    let sum = 0;
    for (let i = 0; i < this.itemsArray.length; i++) {
      sum += this.lineTotal(i);
    }
    return Math.round(sum * 100) / 100;
  }

  taxAmount(): number {
    const taxPercent = Number(this.form.controls.taxPercent.value ?? 0);
    return Math.round(this.subtotalAmount() * (taxPercent / 100) * 100) / 100;
  }

  grandTotal(): number {
    return Math.round((this.subtotalAmount() + this.taxAmount()) * 100) / 100;
  }

  submit(): void {
    this.errorMessage.set(null);

    if (this.isWalkin() && !this.form.controls.walkinCustomerName.value.trim()) {
      this.errorMessage.set('Please enter the walk-in customer name.');
      return;
    }

    if (this.form.invalid || this.itemsArray.length === 0 || this.isSubmitting()) {
      this.form.markAllAsTouched();
      return;
    }

    const rawParty = this.form.controls.partyId.value;
    const partyId = this.isWalkin() || !rawParty ? null : Number(rawParty);

    this.isSubmitting.set(true);
    this.dashboardService
      .createTransaction({
        transactionType: this.transactionType(),
        partyId,
        walkinCustomerName: this.isWalkin()
          ? this.form.controls.walkinCustomerName.value.trim()
          : null,
        taxPercent: Number(this.form.controls.taxPercent.value),
        paymentStatus: this.form.controls.paymentStatus.value,
        items: this.itemsArray.controls.map((row) => ({
          materialId: Number(row.get('materialId')?.value),
          quantity: Number(row.get('quantity')?.value),
          appliedRate: Number(row.get('appliedRate')?.value),
        })),
      })
      .pipe(finalize(() => this.isSubmitting.set(false)))
      .subscribe({
        next: (tx) => this.created.emit(tx),
        error: (err) => {
          this.errorMessage.set(
            AuthService.extractErrorMessage(err, 'Failed to save transaction.'),
          );
        },
      });
  }

  private defaultRateFor(material: MaterialItem, type: TransactionMode): number {
    return type === 'PURCHASE' ? material.defaultBuyRate : material.defaultSellRate;
  }
}
