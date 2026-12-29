import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { routes } from '../app.routes';
import { DashboardComponent } from './dashboard.component';
import { DashboardResponse } from './dashboard.service';

const baseDashboard: Omit<DashboardResponse, 'viewerRole' | 'canAccessAdminView' | 'admin'> = {
  company: {
    companyName: 'Gujarat Scrap Traders',
    gstNumber: '24AABCU9603R1ZM',
    phone: '+91 98250 11223',
    address: 'Surat, Gujarat',
  },
  managerMetrics: {
    totalPurchasesAmount: 24325,
    purchaseCount: 3,
    totalSalesAmount: 53100,
    saleCount: 1,
    pendingOrPartialCount: 2,
    materialCount: 6,
    partyCount: 4,
  },
  materials: [
    {
      materialId: 1,
      materialName: 'Heavy Iron Scrap (HMS)',
      unit: 'KG',
      defaultBuyRate: 32,
      defaultSellRate: 36.5,
      currentStock: 1250.5,
    },
  ],
  transactions: [
    {
      transactionId: 1,
      receiptNumber: 'RCP-2026-0001',
      partyDisplayName: 'Patel Fabrication Works',
      transactionType: 'PURCHASE',
      subtotalAmount: 16000,
      taxAmount: 0,
      totalAmount: 16000,
      paymentStatus: 'PAID',
      transactionTimestamp: '2026-12-22T10:15:00',
    },
  ],
  parties: [
    {
      partyId: 1,
      partyName: 'Patel Fabrication Works',
      partyType: 'SUPPLIER',
      phone: '+91 98791 44556',
      gstNumber: '24AAKCP1234F1Z2',
      address: 'Udhana, Surat',
    },
  ],
};

describe('DashboardComponent role views', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    window.localStorage.clear();
    window.sessionStorage.clear();

    await TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter(routes)],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('renders manager operations view without admin sections for manager role', () => {
    const fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();

    const req = httpMock.expectOne('/api/dashboard');
    req.flush({
      ...baseDashboard,
      viewerRole: 'manager',
      canAccessAdminView: false,
      admin: null,
    } satisfies DashboardResponse);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Manager Operations View');
    expect(text).toContain('Gujarat Scrap Traders');
    expect(text).not.toContain('Admin View');
    expect(text).not.toContain('Employees');
    expect(text).not.toContain('Users & Roles');
  });

  it('renders admin view and allows switching to manager preview for admin role', () => {
    const fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();

    const req = httpMock.expectOne('/api/dashboard');
    req.flush({
      ...baseDashboard,
      viewerRole: 'admin',
      canAccessAdminView: true,
      admin: {
        metrics: {
          totalExpenses: 61970,
          activeEmployeeCount: 4,
          totalEmployeeCount: 5,
          monthlyBasePayroll: 56500,
          netCashFlow: -33195,
        },
        employees: [
          {
            employeeId: 1,
            fullName: 'Raju Solanki',
            role: 'Weighman',
            phone: '+91 98980 12345',
            baseSalary: 18000,
            isActive: true,
            joinedDate: '2024-03-10',
          },
        ],
        expenses: [
          {
            expenseId: 1,
            category: 'RENT',
            employeeName: null,
            amount: 25000,
            description: 'Yard rent',
            expenseTimestamp: '2026-12-06T11:00:00',
          },
        ],
        users: [
          {
            userId: 1,
            fullName: 'Owner',
            email: 'owner@bhangerwale.com',
            roleName: 'admin',
            isActive: true,
            createdAt: '2026-12-26T15:45:00Z',
          },
        ],
        availableRoles: [
          { roleId: 1, roleName: 'super_admin', description: null },
          { roleId: 2, roleName: 'admin', description: null },
          { roleId: 3, roleName: 'manager', description: null },
        ],
      },
    } satisfies DashboardResponse);
    fixture.detectChanges();

    const component = fixture.componentInstance;
    expect(component.isAdminViewActive()).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Admin & Governance View');
    expect(fixture.nativeElement.textContent).toContain('Employees');

    component.selectTab('employees');
    component.setViewMode('manager');
    fixture.detectChanges();

    expect(component.isAdminViewActive()).toBe(false);
    expect(component.activeTab()).toBe('overview');
    expect(fixture.nativeElement.textContent).toContain('Manager Operations View');
    expect(fixture.nativeElement.textContent).not.toContain('Employees');
  });

  it('opens purchase form modal and submits transaction to /api/dashboard/transactions', () => {
    const fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();

    const initReq = httpMock.expectOne('/api/dashboard');
    initReq.flush({
      ...baseDashboard,
      viewerRole: 'manager',
      canAccessAdminView: false,
      admin: null,
    } satisfies DashboardResponse);
    fixture.detectChanges();

    const purchaseBtn = fixture.nativeElement.querySelector('.purchase-btn') as HTMLButtonElement;
    expect(purchaseBtn).not.toBeNull();
    purchaseBtn.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('New Purchase Receipt');

    const saveBtn = fixture.nativeElement.querySelector('.save-btn') as HTMLButtonElement;
    saveBtn.click();

    const postReq = httpMock.expectOne('/api/dashboard/transactions');
    expect(postReq.request.method).toBe('POST');
    expect(postReq.request.body.transactionType).toBe('PURCHASE');
    postReq.flush({
      transactionId: 5,
      receiptNumber: 'RCP-2026-0005',
      partyDisplayName: 'Patel Fabrication Works',
      transactionType: 'PURCHASE',
      subtotalAmount: 32,
      taxAmount: 0,
      totalAmount: 32,
      paymentStatus: 'PAID',
      transactionTimestamp: '2026-12-27T08:20:00',
    });

    const refreshReq = httpMock.expectOne('/api/dashboard');
    refreshReq.flush({
      ...baseDashboard,
      viewerRole: 'manager',
      canAccessAdminView: false,
      admin: null,
    } satisfies DashboardResponse);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('RCP-2026-0005');
  });

  it('toggles sidebar open and close when clicking the logo badge', () => {
    const fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();

    const req = httpMock.expectOne('/api/dashboard');
    req.flush({
      ...baseDashboard,
      viewerRole: 'manager',
      canAccessAdminView: false,
      admin: null,
    } satisfies DashboardResponse);
    fixture.detectChanges();

    const component = fixture.componentInstance;
    const shell = fixture.nativeElement.querySelector('.dashboard-shell') as HTMLElement;
    const logoBtn = fixture.nativeElement.querySelector('.logo-toggle') as HTMLButtonElement;

    expect(component.sidebarCollapsed()).toBe(false);
    expect(shell.classList.contains('sidebar-collapsed')).toBe(false);

    logoBtn.click();
    fixture.detectChanges();
    expect(component.sidebarCollapsed()).toBe(true);
    expect(shell.classList.contains('sidebar-collapsed')).toBe(true);
    expect(fixture.nativeElement.querySelector('.sidebar-signout .signout-icon')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.sidebar-signout')?.textContent?.trim()).toBe('');

    logoBtn.click();
    fixture.detectChanges();
    expect(component.sidebarCollapsed()).toBe(false);
    expect(shell.classList.contains('sidebar-collapsed')).toBe(false);
  });

  it('drills down from KPI cards into filtered transactions and toggles auto-sync', () => {
    const fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();

    const req = httpMock.expectOne('/api/dashboard');
    req.flush({
      ...baseDashboard,
      viewerRole: 'manager',
      canAccessAdminView: false,
      admin: null,
    } satisfies DashboardResponse);
    fixture.detectChanges();

    const component = fixture.componentInstance;
    expect(component.autoRefresh()).toBe(false);
    component.toggleAutoRefresh();
    expect(component.autoRefresh()).toBe(true);

    component.openTransactionsFiltered('PURCHASE');
    fixture.detectChanges();
    expect(component.activeTab()).toBe('transactions');
    expect(component.transactionTypeFilter()).toBe('PURCHASE');
    expect(component.filteredTransactions().length).toBe(1);

    component.openTransactionsFiltered('ALL', 'UNSETTLED');
    fixture.detectChanges();
    expect(component.filteredTransactions().length).toBe(0);
    expect(fixture.nativeElement.textContent).toContain('No matching receipts found.');
  });

  it('opens printable receipt modal with line items and triggers print', () => {
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => undefined);
    const fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();

    const initReq = httpMock.expectOne('/api/dashboard');
    initReq.flush({
      ...baseDashboard,
      viewerRole: 'manager',
      canAccessAdminView: false,
      admin: null,
    } satisfies DashboardResponse);
    fixture.detectChanges();

    const component = fixture.componentInstance;
    component.selectTab('transactions');
    fixture.detectChanges();

    const printActionBtn = fixture.nativeElement.querySelector(
      '.receipt-action-btn',
    ) as HTMLButtonElement;
    expect(printActionBtn).not.toBeNull();
    printActionBtn.click();

    const receiptReq = httpMock.expectOne('/api/dashboard/transactions/1');
    expect(receiptReq.request.method).toBe('GET');
    receiptReq.flush({
      transactionId: 1,
      receiptNumber: 'RCP-2026-0001',
      transactionType: 'PURCHASE',
      paymentStatus: 'PAID',
      transactionTimestamp: '2026-12-22T10:15:00',
      subtotalAmount: 16000,
      taxAmount: 0,
      totalAmount: 16000,
      company: {
        ...baseDashboard.company!,
        footerNote: 'Thank you for trading with us! Weighment verified on site.',
      },
      partyName: 'Patel Fabrication Works',
      partyPhone: '+91 98791 44556',
      partyGstNumber: '24AAKCP1234F1Z2',
      partyAddress: 'Udhana, Surat',
      items: [
        {
          itemId: 1,
          materialName: 'Heavy Iron Scrap (HMS)',
          unit: 'KG',
          quantity: 500,
          appliedRate: 32,
          lineTotal: 16000,
        },
      ],
    });
    fixture.detectChanges();

    const modalText = fixture.nativeElement.textContent as string;
    expect(modalText).toContain('SCRAP PURCHASE RECEIPT');
    expect(modalText).toContain('Heavy Iron Scrap (HMS)');
    expect(modalText).toContain('Thank you for trading with us! Weighment verified on site.');

    const printBtn = fixture.nativeElement.querySelector('.print-btn') as HTMLButtonElement;
    printBtn.click();
    expect(printSpy).toHaveBeenCalledTimes(1);
    printSpy.mockRestore();
  });
});
