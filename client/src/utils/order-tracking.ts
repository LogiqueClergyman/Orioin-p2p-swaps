// Utility for tracking order states and their associated CIDs
const ORDER_TRACKING_KEY = "orion_order_tracking";

export interface OrderTrackingData {
  [createId: string]: {
    createId: string;
    sourceInitCid?: string;
    destinationInitCid?: string;
    sourceRedeemCid?: string;
    destinationRedeemCid?: string;
    matchedAt: number;
    lastUpdated: number;
  };
}

/**
 * Get all stored order tracking data
 */
export function getStoredOrderTracking(): OrderTrackingData {
  try {
    const stored = localStorage.getItem(ORDER_TRACKING_KEY);
    return stored ? JSON.parse(stored) : {};
  } catch (error) {
    console.error("Failed to get stored order tracking:", error);
    return {};
  }
}

/**
 * Store order tracking data
 */
export function storeOrderTracking(data: OrderTrackingData): void {
  try {
    localStorage.setItem(ORDER_TRACKING_KEY, JSON.stringify(data));
  } catch (error) {
    console.error("Failed to store order tracking:", error);
  }
}

/**
 * Add a new order to tracking (when matched)
 */
export function addOrderToTracking(createId: string): void {
  try {
    const existingData = getStoredOrderTracking();
    const now = Date.now();

    existingData[createId] = {
      createId,
      matchedAt: now,
      lastUpdated: now,
    };

    storeOrderTracking(existingData);
    console.log(`📝 Added order to tracking: ${createId}`);
  } catch (error) {
    console.error("Failed to add order to tracking:", error);
  }
}

/**
 * Update order tracking with source init CID
 */
export function updateOrderWithSourceInit(
  createId: string,
  sourceInitCid: string
): void {
  try {
    const existingData = getStoredOrderTracking();

    if (existingData[createId]) {
      existingData[createId].sourceInitCid = sourceInitCid;
      existingData[createId].lastUpdated = Date.now();

      storeOrderTracking(existingData);
      console.log(
        `📝 Updated order ${createId} with source init CID: ${sourceInitCid}`
      );
    } else {
      console.warn(`Order ${createId} not found in tracking data`);
    }
  } catch (error) {
    console.error("Failed to update order with source init:", error);
  }
}

/**
 * Update order tracking with destination init CID
 */
export function updateOrderWithDestinationInit(
  createId: string,
  destinationInitCid: string
): void {
  try {
    const existingData = getStoredOrderTracking();

    if (existingData[createId]) {
      existingData[createId].destinationInitCid = destinationInitCid;
      existingData[createId].lastUpdated = Date.now();

      storeOrderTracking(existingData);
      console.log(
        `📝 Updated order ${createId} with destination init CID: ${destinationInitCid}`
      );
    } else {
      console.warn(`Order ${createId} not found in tracking data`);
    }
  } catch (error) {
    console.error("Failed to update order with destination init:", error);
  }
}

/**
 * Update order tracking with source redeem CID
 */
export function updateOrderWithSourceRedeem(
  createId: string,
  sourceRedeemCid: string
): void {
  try {
    const existingData = getStoredOrderTracking();

    if (existingData[createId]) {
      existingData[createId].sourceRedeemCid = sourceRedeemCid;
      existingData[createId].lastUpdated = Date.now();

      storeOrderTracking(existingData);
      console.log(
        `📝 Updated order ${createId} with source redeem CID: ${sourceRedeemCid}`
      );
    } else {
      console.warn(`Order ${createId} not found in tracking data`);
    }
  } catch (error) {
    console.error("Failed to update order with source redeem:", error);
  }
}

/**
 * Update order tracking with destination redeem CID
 */
export function updateOrderWithDestinationRedeem(
  createId: string,
  destinationRedeemCid: string
): void {
  try {
    const existingData = getStoredOrderTracking();

    if (existingData[createId]) {
      existingData[createId].destinationRedeemCid = destinationRedeemCid;
      existingData[createId].lastUpdated = Date.now();

      storeOrderTracking(existingData);
      console.log(
        `📝 Updated order ${createId} with destination redeem CID: ${destinationRedeemCid}`
      );
    } else {
      console.warn(`Order ${createId} not found in tracking data`);
    }
  } catch (error) {
    console.error("Failed to update order with destination redeem:", error);
  }
}

/**
 * Get tracking data for a specific order
 */
export function getOrderTracking(createId: string) {
  const data = getStoredOrderTracking();
  return data[createId] || null;
}

/**
 * Clean up old tracking data (older than 7 days)
 */
export function cleanupOldOrderTracking(): void {
  try {
    const existingData = getStoredOrderTracking();
    const now = Date.now();
    const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000;

    const filteredData: OrderTrackingData = {};
    let cleanedCount = 0;

    Object.entries(existingData).forEach(([createId, data]) => {
      if (data.lastUpdated > sevenDaysAgo) {
        filteredData[createId] = data;
      } else {
        cleanedCount++;
      }
    });

    if (cleanedCount > 0) {
      storeOrderTracking(filteredData);
      console.log(`🧹 Cleaned up ${cleanedCount} old order tracking entries`);
    }
  } catch (error) {
    console.error("Failed to cleanup old order tracking:", error);
  }
}
