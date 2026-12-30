import { create } from 'zustand';
import { datesOf, todayLocalStr } from '@/lib/dates';

interface ReportFilters {
    activeTab: number;
    /** Dates the user typed; null = this month, worked out when it is shown. */
    ownDates: { startDate: string; endDate: string } | null;
    cashFlowDate: string;
    setActiveTab: (tab: number) => void;
    setDateRange: (start: string, end: string) => void;
    setCashFlowDate: (date: string) => void;
}

export const useReportStore = create<ReportFilters>()((set) => ({
    activeTab: 0,
    ownDates: null,
    cashFlowDate: todayLocalStr(),

    setActiveTab: (tab) => set({ activeTab: tab }),
    setDateRange: (startDate, endDate) => set({ ownDates: { startDate, endDate } }),
    setCashFlowDate: (date) => set({ cashFlowDate: date }),
}));

/** The dates of the Accounting overview: this month until the user picks others. */
export const useReportDates = () => {
    const own = useReportStore((s) => s.ownDates);
    if (own) return own;
    const { from, to } = datesOf('month');
    return { startDate: from, endDate: to };
};
