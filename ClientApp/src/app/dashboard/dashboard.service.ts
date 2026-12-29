import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

export interface CompanySummary {
  companyName: string;
  gstNumber: string | null;
  phone: string;
  address: string;
  footerNote?: string | null;
}

export interface ReceiptLineItem {
  itemId: number;
  materialName: string;
  unit: string;
  quantity: number;
  appliedRate: number;
  lineTotal: number;
}

export interface TransactionReceipt {
  transactionId: number;
  receiptNumber: string;
  transactionType: string;
  paymentStatus: string;
  transactionTimestamp: string;
  subtotalAmount: number;
  taxAmount: number;
  totalAmount: number;
  company: CompanySummary | null;
  partyName: string;
  partyPhone: string | null;
  partyGstNumber: string | null;
  partyAddress: string | null;
  items: ReceiptLineItem[];
}

export interface ManagerMetrics {
  totalPurchasesAmount: number;
  purchaseCount: number;
  totalSalesAmount: number;
  saleCount: number;
  pendingOrPartialCount: number;
  materialCount: number;
  partyCount: number;
}

export interface MaterialItem {
  materialId: number;
  materialName: string;
  unit: string;
  defaultBuyRate: number;
  defaultSellRate: number;
  currentStock: number;
}

export interface TransactionSummary {
  transactionId: number;
  receiptNumber: string;
  partyDisplayName: string;
  transactionType: string;
  subtotalAmount: number;
  taxAmount: number;
  totalAmount: number;
  paymentStatus: string;
  transactionTimestamp: string;
}

export interface PartySummary {
  partyId: number;
  partyName: string;
  partyType: string;
  phone: string | null;
  gstNumber: string | null;
  address: string | null;
}

export interface AdminMetrics {
  totalExpenses: number;
  activeEmployeeCount: number;
  totalEmployeeCount: number;
  monthlyBasePayroll: number;
  netCashFlow: number;
}

export interface EmployeeSummary {
  employeeId: number;
  fullName: string;
  role: string | null;
  phone: string | null;
  baseSalary: number;
  isActive: boolean;
  joinedDate: string;
}

export interface ExpenseSummary {
  expenseId: number;
  category: string;
  employeeName: string | null;
  amount: number;
  description: string | null;
  expenseTimestamp: string;
}

export interface UserSummary {
  userId: number;
  fullName: string;
  email: string;
  roleName: string;
  isActive: boolean;
  createdAt: string;
}

export interface RoleOption {
  roleId: number;
  roleName: string;
  description: string | null;
}

export interface AdminDashboardSection {
  metrics: AdminMetrics;
  employees: EmployeeSummary[];
  expenses: ExpenseSummary[];
  users: UserSummary[];
  availableRoles: RoleOption[];
}

export interface DashboardResponse {
  viewerRole: string;
  canAccessAdminView: boolean;
  company: CompanySummary | null;
  managerMetrics: ManagerMetrics;
  materials: MaterialItem[];
  transactions: TransactionSummary[];
  parties: PartySummary[];
  admin: AdminDashboardSection | null;
}

export interface CreateTransactionItemPayload {
  materialId: number;
  quantity: number;
  appliedRate: number;
}

export interface CreateTransactionPayload {
  transactionType: 'PURCHASE' | 'SALE';
  partyId: number | null;
  walkinCustomerName: string | null;
  taxPercent: number;
  paymentStatus: 'PAID' | 'PARTIAL' | 'PENDING';
  items: CreateTransactionItemPayload[];
}

@Injectable({
  providedIn: 'root',
})
export class DashboardService {
  private readonly http = inject(HttpClient);

  getDashboard(): Observable<DashboardResponse> {
    return this.http.get<DashboardResponse>('/api/dashboard');
  }

  getTransactionReceipt(transactionId: number): Observable<TransactionReceipt> {
    return this.http.get<TransactionReceipt>(`/api/dashboard/transactions/${transactionId}`);
  }

  createTransaction(payload: CreateTransactionPayload): Observable<TransactionSummary> {
    return this.http.post<TransactionSummary>('/api/dashboard/transactions', payload);
  }

  updateUserAccess(
    userId: number,
    roleName: string,
    isActive: boolean,
  ): Observable<UserSummary> {
    return this.http.patch<UserSummary>(`/api/dashboard/users/${userId}/access`, {
      roleName,
      isActive,
    });
  }
}
