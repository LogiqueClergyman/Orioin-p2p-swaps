// Base message interface
export interface BaseMessage {
  id: string;
  timestamp: number;
  sender: string;
  type: string;
}

// Order-related messages
export interface CreateOrderMessage extends BaseMessage {
  type: "garden_create_order";
  order: {
    id: string;
    pair: string; // e.g., "BTC/USDT"
    side: "buy" | "sell";
    amount: number;
    price: number;
    expiresAt: number;
    maker: string; // peer ID of the order creator
  };
}

export interface MatchRequestMessage extends BaseMessage {
  type: "match_request";
  request: {
    orderId: string; // ID of the order being requested to match
    requester: string; // peer ID of the requester
    amount: number; // amount the requester wants to trade
    maxPrice?: number; // maximum price for buy orders
    minPrice?: number; // minimum price for sell orders
  };
}

export interface OrderMatchedMessage extends BaseMessage {
  type: "garden_order_matched";
  match: {
    orderId: string;
    matchedOrderId: string;
    amount: number;
    price: number;
    taker: string; // peer ID of the taker
    maker: string; // peer ID of the maker
    matchRequestId?: string; // ID of the original match request
  };
}

// Swap-related messages
export interface SourceSwapInitMessage extends BaseMessage {
  type: "source_swap_init";
  swap: {
    id: string;
    orderId: string;
    amount: number;
    asset: string;
    destination: string; // destination address/peer
    hashLock: string; // hash of the secret
    timeLock: number; // expiration time
    initiator: string; // peer ID
  };
}

export interface DestinationSwapInitMessage extends BaseMessage {
  type: "destination_swap_init";
  swap: {
    id: string;
    sourceSwapId: string;
    amount: number;
    asset: string;
    destination: string; // destination address/peer
    hashLock: string; // same hash lock as source
    timeLock: number;
    responder: string; // peer ID
  };
}

export interface DestinationRedeemMessage extends BaseMessage {
  type: "destination_redeem";
  redeem: {
    swapId: string;
    secret: string; // the secret that unlocks the hash lock
    redeemer: string; // peer ID
  };
}

// Union type for all possible messages
export type OrderbookMessage =
  | CreateOrderMessage
  | MatchRequestMessage
  | OrderMatchedMessage
  | SourceSwapInitMessage
  | DestinationSwapInitMessage
  | DestinationRedeemMessage;

// Topic names
export const TOPICS = {
  GARDEN_CREATE_ORDER: "garden_create_order",
  MATCH_REQUEST: "match_request",
  GARDEN_ORDER_MATCHED: "garden_order_matched",
  SOURCE_SWAP_INIT: "source_swap_init",
  DESTINATION_SWAP_INIT: "destination_swap_init",
  DESTINATION_REDEEM: "destination_redeem",
} as const;

// Order status
export type OrderStatus =
  | "pending"
  | "matched"
  | "swapping"
  | "completed"
  | "cancelled";

// Swap status
export type SwapStatus = "initiated" | "confirmed" | "redeemed" | "expired";

// Order interface for local state
export interface Order {
  id: string;
  pair: string;
  side: "buy" | "sell";
  amount: number;
  price: number;
  status: OrderStatus;
  createdAt: number;
  expiresAt: number;
  maker: string;
  matchedWith?: string;
}

// Swap interface for local state
export interface Swap {
  id: string;
  orderId: string;
  amount: number;
  asset: string;
  status: SwapStatus;
  hashLock: string;
  timeLock: number;
  secret?: string;
  counterparty: string;
  createdAt: number;
}
