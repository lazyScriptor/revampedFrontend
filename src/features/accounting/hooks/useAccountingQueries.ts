import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

// ============================================================================
// ACCOUNTING INVOICES
// ============================================================================
export const useAccountingInvoices = (params: Record<string, string>) => {
  return useQuery({
    queryKey: ["accounting-invoices", params],
    queryFn: async () => {
      const response: any = await api.get("/accounting/invoices", { params });
      return response?.data || response;
    },
    staleTime: 1000 * 60,
  });
};

// ============================================================================
// ACCOUNTING PAYMENTS
// ============================================================================
export const useAccountingPayments = (params: Record<string, string>) => {
  return useQuery({
    queryKey: ["accounting-payments", params],
    queryFn: async () => {
      const response: any = await api.get("/accounting/payments", { params });
      return response?.data || response;
    },
    staleTime: 1000 * 60,
  });
};

// ============================================================================
// HARDWARE ITEMS (kept apart from the rental money)
// ============================================================================
export interface HardwareAccounts {
  rows: {
    invoice_id: number;
    issued_date: string;
    hardware_total: number;
    hardware_paid: number;
    hardware_items: { name: string; amount: number }[] | null;
    Customer?: { first_name?: string; last_name?: string; company_name?: string; customer_type?: string } | null;
  }[];
  totalCount: number;
  summary: { sold: number; received: number; to_collect: number };
}

export const useHardwareAccounts = (params: Record<string, string>) =>
  useQuery({
    queryKey: ["accounting-hardware", params],
    queryFn: async (): Promise<HardwareAccounts> => {
      const response: any = await api.get("/accounting/hardware", { params });
      return response?.data || response;
    },
    staleTime: 1000 * 60,
  });

// ============================================================================
// ACCOUNTING EXPENSES
// ============================================================================
export const useAccountingExpenses = (params: Record<string, string>) => {
  return useQuery({
    queryKey: ["accounting-expenses", params],
    queryFn: async () => {
      const response: any = await api.get("/accounting/expenses", { params });
      return response?.data || response;
    },
    staleTime: 1000 * 60,
  });
};

// ============================================================================
// TRANSACTION JOURNAL
// ============================================================================
export const useTransactionJournal = (params: Record<string, string>) => {
  return useQuery({
    queryKey: ["accounting-journal", params],
    queryFn: async () => {
      const response: any = await api.get("/accounting/journal", { params });
      return response?.data || response;
    },
    staleTime: 1000 * 60,
  });
};

// ============================================================================
// ACCOUNTING CHARTS DATA
// ============================================================================
export const useAccountingCharts = (params: Record<string, string>) => {
  return useQuery({
    queryKey: ["accounting-charts", params],
    queryFn: async () => {
      const response: any = await api.get("/accounting/charts", { params });
      return response?.data || response;
    },
    staleTime: 1000 * 60,
  });
};
