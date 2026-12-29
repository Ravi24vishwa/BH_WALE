import { CurrencyPipe, DatePipe, DecimalPipe, UpperCasePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import {
  DashboardResponse,
  DashboardService,
  TransactionReceipt,
  TransactionSummary,
  UserSummary,
} from './dashboard.service';
import { ReceiptModalComponent } from './receipt-modal/receipt-modal.component';
import { TransactionModalComponent, TransactionMode } from './transaction-modal/transaction-modal.component';

type DashboardTab =
  | 'overview'
  | 'materials'
  | 'transactions'
  | 'parties'
  | 'employees'
  | 'expenses'
  | 'users';

type ViewMode = 'admin' | 'manager';

@Component({
  selector: 'app-dashboard',
  imports: [
    CurrencyPipe,
    DatePipe,
    DecimalPipe,
    UpperCasePipe,
    FormsModule,
    TransactionModalComponent,
    ReceiptModalComponent,
  ],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly dashboardService = inject(DashboardService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly user = this.authService.currentUser;
  readonly dashboard = signal<DashboardResponse | null>(null);
  readonly isLoading = signal(true);
  readonly errorMessage = signal<string | null>(null);

  readonly viewMode = signal<ViewMode>('manager');
  readonly activeTab = signal<DashboardTab>('overview');
  readonly sidebarCollapsed = signal(false);
  readonly mobileSidebarOpen = signal(false);

  readonly materialSearch = signal('');
  readonly transactionSearch = signal('');
  readonly transactionTypeFilter = signal<'ALL' | 'PURCHASE' | 'SALE'>('ALL');
  readonly transactionStatusFilter = signal<'ALL' | 'PAID' | 'PARTIAL' | 'PENDING' | 'UNSETTLED'>('ALL');
  readonly partySearch = signal('');
  readonly partyTypeFilter = signal<'ALL' | 'SUPPLIER' | 'BUYER' | 'BOTH'>('ALL');
  readonly expenseCategoryFilter = signal<string>('ALL');

  readonly autoRefresh = signal(false);
  readonly lastUpdated = signal<Date | null>(null);

  readonly savingUserId = signal<number | null>(null);
  readonly userActionMessage = signal<string | null>(null);
  readonly userActionError = signal<string | null>(null);
  readonly modalMode = signal<TransactionMode | null>(null);
  readonly transactionNotice = signal<string | null>(null);
  readonly lastCreatedTransaction = signal<TransactionSummary | null>(null);
  readonly activeReceipt = signal<TransactionReceipt | null>(null);
  readonly loadingReceiptId = signal<number | null>(null);
  readonly receiptFallbackNotice = signal<string | null>(null);

  readonly canAccessAdminView = computed(() => this.dashboard()?.canAccessAdminView ?? false);
  readonly isAdminViewActive = computed(
    () => this.canAccessAdminView() && this.viewMode() === 'admin' && !!this.dashboard()?.admin,
  );

  readonly filteredMaterials = computed(() => {
    const query = this.materialSearch().trim().toLowerCase();
    const list = this.dashboard()?.materials ?? [];
    if (!query) {
      return list;
    }
    return list.filter(
      (m) => m.materialName.toLowerCase().includes(query) || m.unit.toLowerCase().includes(query),
    );
  });

  readonly filteredTransactions = computed(() => {
    const type = this.transactionTypeFilter();
    const status = this.transactionStatusFilter();
    const query = this.transactionSearch().trim().toLowerCase();
    const list = this.dashboard()?.transactions ?? [];
    return list.filter((t) => {
      if (type !== 'ALL' && t.transactionType !== type) {
        return false;
      }
      if (status === 'UNSETTLED' && t.paymentStatus === 'PAID') {
        return false;
      }
      if (status !== 'ALL' && status !== 'UNSETTLED' && t.paymentStatus !== status) {
        return false;
      }
      if (
        query &&
        !t.receiptNumber.toLowerCase().includes(query) &&
        !t.partyDisplayName.toLowerCase().includes(query)
      ) {
        return false;
      }
      return true;
    });
  });

  readonly filteredParties = computed(() => {
    const type = this.partyTypeFilter();
    const query = this.partySearch().trim().toLowerCase();
    const list = this.dashboard()?.parties ?? [];
    return list.filter((p) => {
      if (type !== 'ALL' && p.partyType !== type) {
        return false;
      }
      if (
        query &&
        !p.partyName.toLowerCase().includes(query) &&
        !(p.phone ?? '').toLowerCase().includes(query) &&
        !(p.gstNumber ?? '').toLowerCase().includes(query) &&
        !(p.address ?? '').toLowerCase().includes(query)
      ) {
        return false;
      }
      return true;
    });
  });

  readonly filteredExpenses = computed(() => {
    const category = this.expenseCategoryFilter();
    const list = this.dashboard()?.admin?.expenses ?? [];
    return category === 'ALL' ? list : list.filter((e) => e.category === category);
  });

  readonly expenseCategories = computed(() => {
    const list = this.dashboard()?.admin?.expenses ?? [];
    return Array.from(new Set(list.map((e) => e.category)));
  });

  ngOnInit(): void {
    this.loadDashboard();

    const timer = window.setInterval(() => {
      if (this.autoRefresh() && !this.isLoading() && !this.modalMode()) {
        this.loadDashboard();
      }
    }, 30000);

    this.destroyRef.onDestroy(() => window.clearInterval(timer));
  }

  toggleAutoRefresh(): void {
    this.autoRefresh.update((enabled) => !enabled);
  }

  openTransactionsFiltered(
    type: 'ALL' | 'PURCHASE' | 'SALE',
    status: 'ALL' | 'PAID' | 'PARTIAL' | 'PENDING' | 'UNSETTLED' = 'ALL',
  ): void {
    this.transactionTypeFilter.set(type);
    this.transactionStatusFilter.set(status);
    this.selectTab('transactions');
  }

  loadDashboard(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.dashboardService
      .getDashboard()
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (data) => {
          const isInitialLoad = this.dashboard() === null;
          this.dashboard.set(data);
          this.lastUpdated.set(new Date());
          if (!data.canAccessAdminView) {
            this.viewMode.set('manager');
            this.ensureManagerSafeTab();
          } else if (isInitialLoad) {
            this.viewMode.set('admin');
          }
        },
        error: (err) => {
          if (err instanceof HttpErrorResponse && err.status === 401) {
            this.authService.logout();
            void this.router.navigate(['/login']);
            return;
          }
          this.errorMessage.set(
            AuthService.extractErrorMessage(err, 'Unable to load dashboard data.'),
          );
        },
      });
  }

  setViewMode(mode: ViewMode): void {
    if (mode === 'admin' && !this.canAccessAdminView()) {
      return;
    }
    this.viewMode.set(mode);
    if (mode === 'manager') {
      this.ensureManagerSafeTab();
    }
  }

  selectTab(tab: DashboardTab): void {
    this.activeTab.set(tab);
    this.mobileSidebarOpen.set(false);
  }

  toggleSidebar(): void {
    if (this.mobileSidebarOpen()) {
      this.mobileSidebarOpen.set(false);
      return;
    }
    this.sidebarCollapsed.update((collapsed) => !collapsed);
  }

  toggleMobileSidebar(): void {
    this.mobileSidebarOpen.update((open) => !open);
  }

  closeMobileSidebar(): void {
    this.mobileSidebarOpen.set(false);
  }

  openTransactionForm(mode: TransactionMode): void {
    this.transactionNotice.set(null);
    this.modalMode.set(mode);
  }

  closeTransactionForm(): void {
    this.modalMode.set(null);
  }

  onTransactionCreated(tx: TransactionSummary): void {
    this.modalMode.set(null);
    this.lastCreatedTransaction.set(tx);
    this.transactionNotice.set(
      `${tx.transactionType === 'PURCHASE' ? 'Purchase' : 'Sale'} receipt ${tx.receiptNumber} saved successfully.`,
    );
    this.loadDashboard();
  }

  openReceipt(tx: TransactionSummary): void {
    this.loadingReceiptId.set(tx.transactionId);
    this.receiptFallbackNotice.set(null);

    this.dashboardService
      .getTransactionReceipt(tx.transactionId)
      .pipe(finalize(() => this.loadingReceiptId.set(null)))
      .subscribe({
        next: (receipt) => {
          this.activeReceipt.set(receipt);
        },
        error: () => {
          const current = this.dashboard();
          const matchedParty = current?.parties.find(
            (p) => p.partyName === tx.partyDisplayName,
          );
          this.receiptFallbackNotice.set(
            'Loaded receipt summary. Restart the backend API to display itemized materials.',
          );
          this.activeReceipt.set({
            transactionId: tx.transactionId,
            receiptNumber: tx.receiptNumber,
            transactionType: tx.transactionType,
            paymentStatus: tx.paymentStatus,
            transactionTimestamp: tx.transactionTimestamp,
            subtotalAmount: tx.subtotalAmount,
            taxAmount: tx.taxAmount,
            totalAmount: tx.totalAmount,
            company: current?.company ?? null,
            partyName: tx.partyDisplayName,
            partyPhone: matchedParty?.phone ?? null,
            partyGstNumber: matchedParty?.gstNumber ?? null,
            partyAddress: matchedParty?.address ?? null,
            items: [],
          });
        },
      });
  }

  closeReceipt(): void {
    this.activeReceipt.set(null);
    this.receiptFallbackNotice.set(null);
  }

  saveUserAccess(targetUser: UserSummary, roleName: string, isActive: boolean): void {
    this.savingUserId.set(targetUser.userId);
    this.userActionMessage.set(null);
    this.userActionError.set(null);

    this.dashboardService
      .updateUserAccess(targetUser.userId, roleName, isActive)
      .pipe(finalize(() => this.savingUserId.set(null)))
      .subscribe({
        next: (updated) => {
          this.dashboard.update((current) => {
            if (!current?.admin) {
              return current;
            }
            return {
              ...current,
              admin: {
                ...current.admin,
                users: current.admin.users.map((u) =>
                  u.userId === updated.userId ? updated : u,
                ),
              },
            };
          });
          this.userActionMessage.set(
            `Updated ${updated.fullName} to role "${updated.roleName}" (${updated.isActive ? 'Active' : 'Inactive'}).`,
          );
        },
        error: (err) => {
          this.userActionError.set(
            AuthService.extractErrorMessage(err, 'Unable to update user access.'),
          );
        },
      });
  }

  signOut(): void {
    this.authService.logout();
    void this.router.navigate(['/login']);
  }

  private ensureManagerSafeTab(): void {
    const tab = this.activeTab();
    if (tab === 'employees' || tab === 'expenses' || tab === 'users') {
      this.activeTab.set('overview');
    }
  }
}
