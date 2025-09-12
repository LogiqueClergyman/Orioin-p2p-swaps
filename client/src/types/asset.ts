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
};
