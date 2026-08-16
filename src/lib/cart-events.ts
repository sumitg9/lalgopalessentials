/**
 * Global Cart Event Dispatcher for Real-Time UI Synchronization
 */
export const CART_UPDATED_EVENT = "lalgopal:cart-updated";

export interface CartUpdatedDetail {
  itemCount?: number;
}

export function emitCartUpdated(itemCount?: number) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent<CartUpdatedDetail>(CART_UPDATED_EVENT, {
        detail: { itemCount },
      })
    );
  }
}
