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

export interface GardenMatchOrderMessage extends BaseMessage {
  type: "garden_match_order";
  match: {
    order_cid: string;
    source_redeemer: string;
    destination_initiator: string;
  };
}

export interface SourceInitMessage extends BaseMessage {
  type: "source_init";
  init: {
    old_cid: string;
    create_id: string;
    tx_hash: string;
    block_number: string;
    timestamp: string;
    source_init_cid: string;
  };
}

export interface DestinationInitMessage extends BaseMessage {
  type: "destination_init";
  init: {
    old_cid: string;
    create_id: string;
    tx_hash: string;
    block_number: string;
    timestamp: string;
    source_init_cid: string;
    destination_init_cid: string;
  };
}

export interface SourceRedeemMessage extends BaseMessage {
  type: "source_redeem";
  redeem: {
    old_cid: string;
    create_id: string;
    tx_hash: string;
    block_number: string;
    timestamp: string;
    secret: string;
    source_redeem_cid: string;
  };
}

export interface DestinationRedeemUpdateMessage extends BaseMessage {
  type: "destination_redeem_update";
  redeem: {
    old_cid: string;
    create_id: string;
    tx_hash: string;
    block_number: string;
    timestamp: string;
    secret: string;
    destination_init_cid: string;
    destination_redeem_cid: string;
  };
}

// Union type for all possible messages
export type OrderbookMessage =
  | CreateOrderMessage
  | MatchRequestMessage
  | OrderMatchedMessage
  | SourceSwapInitMessage
  | DestinationSwapInitMessage
  | DestinationRedeemMessage
  | GardenMatchOrderMessage
  | SourceInitMessage
  | DestinationInitMessage
  | SourceRedeemMessage
  | DestinationRedeemUpdateMessage;

// Topic names
export const TOPICS = {
  GARDEN_CREATE_ORDER: "garden_create_order",
  MATCH_REQUEST: "match_request",
  GARDEN_ORDER_MATCHED: "garden_order_matched",
  GARDEN_MATCH_ORDER: "garden_match_order",
  SOURCE_SWAP_INIT: "source_swap_init",
  DESTINATION_SWAP_INIT: "destination_swap_init",
  DESTINATION_REDEEM: "destination_redeem",
  SOURCE_INIT: "source_init",
  DESTINATION_INIT: "destination_init",
  SOURCE_REDEEM: "source_redeem",
  DESTINATION_REDEEM_UPDATE: "destination_redeem_update",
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
  // Swap data for atomic swaps
  create_id: string;
  source_swap?: SwapData;
  destination_swap?: SwapData;
}

// Swap data structure matching the real atomic swap format
export interface SwapData {
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  peer_id: string;
  swap_id: string;
  asset_id: string;
  chain: string;
  asset: string;
  htlc_address: string;
  token_address: string;
  initiator: string;
  redeemer: string;
  delegate: string;
  timelock: number;
  filled_amount: string;
  amount: string;
  secret_hash: string;
  secret: string;
  initiate_tx_hash: string;
  redeem_tx_hash: string;
  refund_tx_hash: string;
  initiate_block_number: string;
  redeem_block_number: string;
  refund_block_number: string;
  required_confirmations: number;
  current_confirmations: number;
  initiate_timestamp: string | null;
  redeem_timestamp: string | null;
  refund_timestamp: string | null;
}

// Swap interface for local state
export interface Swap {
  id: string;
  orderId: string;
  maker: string;
  taker: string;
  amount: number;
  price: number;
  status: SwapStatus;
  createdAt: number;
  create_id: string;
  source_swap: SwapData;
  destination_swap: SwapData;
}
