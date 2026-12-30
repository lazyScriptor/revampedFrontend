import { useCallback, useEffect, useRef, useState } from "react";
import { readCard, type CardFields } from "./idReader.api";

export const CARD_FIELDS = ["nic_number", "first_name", "last_name", "address_line1"] as const;
export type CardField = (typeof CARD_FIELDS)[number];
type Values = Record<CardField, string>;

/**
 * Fills the form from the card while the cashier goes on typing.
 * Only empty boxes are filled, never the one being typed in: that one waits until it is left, and is filled only
 * if it is still empty. A box the cashier changed is theirs, also when another card is read.
 */
export function useCardFill({ values, set }: { values: Values; set: (field: CardField, value: string) => void }) {
  const [state, setState] = useState<"idle" | "reading" | "done" | "failed">("idle");
  /** What the card put in each box, until the cashier changes it. */
  const [filled, setFilled] = useState<Partial<Values>>({});
  const [doubtful, setDoubtful] = useState(false);
  const now = useRef({ values, filled, set });
  now.current = { values, filled, set };
  const card = useRef<CardFields | null>(null);
  const typingIn = useRef<string | null>(null);
  const running = useRef<AbortController | null>(null);

  const fill = useCallback(() => {
    const fields = card.current;
    if (!fields) return;
    const { values: v, filled: f, set: put } = now.current;
    const next = { ...f };
    for (const k of CARD_FIELDS) {
      const mine = f[k] !== undefined && f[k] === v[k];
      if (typingIn.current === k || (v[k]?.trim() && !mine) || !fields[k]) continue;
      next[k] = fields[k];
      if (fields[k] !== v[k]) put(k, fields[k]);
    }
    setFilled(next);
  }, []);

  const read = useCallback(async (what: { photo_ids: number[] } | { sample: number }) => {
    running.current?.abort();
    const mine = new AbortController();
    running.current = mine;
    setState("reading");
    try {
      const fields = await readCard(what, mine.signal);
      if (running.current !== mine) return;
      card.current = fields;
      setDoubtful(fields.number_doubtful);
      fill();
      setState("done");
    } catch {
      if (running.current === mine) setState("failed");
    }
  }, [fill]);
  useEffect(() => () => running.current?.abort(), []);

  const toCheck = (field: string) => filled[field as CardField] !== undefined && filled[field as CardField] === values[field as CardField] && Boolean(values[field as CardField]);
  return {
    state,
    read,
    /** Filled by the card and not touched since: please check. */
    toCheck,
    anyToCheck: CARD_FIELDS.some(toCheck),
    doubtful,
    enter: (field: string) => {
      typingIn.current = field;
    },
    leave: () => {
      typingIn.current = null;
      fill();
    },
  };
}
