// When a rented line went out and came back, with the time of day. The line itself only stores
// dates; the exact moments live on the invoice (`issued_date`) and the RETURN_PROCESSED traces.

import { formatLocalDate } from "@/lib/dates";

export interface Iteration {
  date: string;
  good: number;
  defective: number;
}

/** The handovers that touched one line, oldest first, from the RETURN_PROCESSED traces. */
export const iterationsFor = (lineId: number, returnTraces: any[]): Iteration[] =>
  returnTraces
    .map((trace) => {
      let payload = trace.state_payload || {};
      if (typeof payload === "string") {
        try {
          payload = JSON.parse(payload);
        } catch {
          payload = {};
        }
      }
      const rl = (payload.lines_returned || []).find((l: any) => l.line_id === lineId);
      if (rl && (Number(rl.good_qty) > 0 || Number(rl.defective_qty) > 0)) {
        return { date: trace.occurred_at || trace.createdAt, order: Number(trace.trace_id) || 0, good: Number(rl.good_qty) || 0, defective: Number(rl.defective_qty) || 0 };
      }
      return null;
    })
    .filter(Boolean)
    // Handovers saved within the same second share a time; the record number says which was later.
    .sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime() || a.order - b.order)
    .map(({ order: _order, ...rest }: any) => rest) as Iteration[];

/**
 * When a line came back. The trace has the time of day, but it is the moment of typing: when staff
 * chose another day, the day they chose (stored on the line) wins and no time is shown.
 */
export const lastBackAt = (line: any, iterations: Iteration[]): string | null => {
  const back = line.actual_return_date ? String(line.actual_return_date) : null;
  if (!iterations.length) return back;
  const typedAt = iterations[iterations.length - 1].date;
  if (!back || !/^\d{4}-\d{2}-\d{2}$/.test(back)) return typedAt;
  return formatLocalDate(new Date(typedAt)) === back ? typedAt : back;
};

/** The returned traces of an invoice. */
export const returnTracesOf = (invoice: any): any[] => {
  const traces = invoice?.InvoiceTraces || invoice?.InvoiceTrace || invoice?.invoice_traces || invoice?.traces || [];
  return traces.filter((tr: any) => tr.event_action === "RETURN_PROCESSED");
};
