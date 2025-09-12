export type Schema = {
  address: string;
  schema: string;
};
export type Asset = {
  chain: string;
  decimals: number;
  htlc: null | Schema;
  icon: string;
  id: string;
  price: string;
};
