// Structured event hook for Phase 2 (seller dashboard). Console-only for now.
export type StoreEventPayload =
  | {
      type: "out_of_stock_request";
      productId: string;
      color: string;
      size: string;
    }
  | {
      type: "product_feedback";
      productId?: string;
      message: string;
    };

export type StoreEvent = StoreEventPayload & { at: string };

export function emitEvent(event: StoreEventPayload): void {
  const payload: StoreEvent = { ...event, at: new Date().toISOString() };
  console.log("[rws:event]", JSON.stringify(payload));
}
