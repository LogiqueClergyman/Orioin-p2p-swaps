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
  id: "btc:btc",
  price: "114895",
};

export type SwapParams = {
  asset: AssetType;
  amount: number;
};
