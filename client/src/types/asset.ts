export type Schema = {
  address: string;
  schema: string;
};
export type AssetType = {
  chain: string;
  decimals: number;
  htlc: null | Schema;
  icon: string;
  id: string;
  price: string;
  chainLogo: string | null;
};

export type AssetResponseType = {
  chain: string;
  icon: string;
  assets: AssetType[];
};

export const defaultAsset = {
  chain: "bitcoin",
  chainLogo: "https://garden.imgix.net/token-images/bitcoin.svg",
  htlc: null,
  decimals: 8,
  icon: "https://garden.imgix.net/token-images/bitcoin.svg",
  id: "bitcoin_testnet:btc",
  price: "114895",
};

export type SwapParams = {
  asset: AssetType;
  amount: number;
};

export type OrderStatus = "Not inited" | "Pending" | "Completed";

export type SwapStatus = "active" | "completed" | "cancelled" | "expired";

export type SwapSide = {
  decimals: number;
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
};

export type SwapOrder = {
  source_swap: SwapSide;
  destination_swap: SwapSide;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  create_id: string;
  status: SwapStatus;
};

export type Transaction = {
  createdAt: string;
  fromAddress: string;
  toAddress: string;
  fromToken: string;
  toToken: string;
  fees: string;
  status: OrderStatus;
};
