import { formatUnits, parseUnits } from "viem";

export const formatAddress = (address: string, length: number = 4): string => {
  if (!address) return "";
  return `${address.slice(0, length + 2)}...${address.slice(-length)}`;
};

export const formatBalance = (
  balance: bigint,
  decimals: number = 18,
  displayDecimals: number = 4
): string => {
  const formatted = formatUnits(balance, decimals);
  const num = parseFloat(formatted);
  return num.toFixed(displayDecimals);
};

export const parseBalance = (value: string, decimals: number = 18): bigint => {
  return parseUnits(value, decimals);
};

export const isValidAddress = (address: string): boolean => {
  return /^0x[a-fA-F0-9]{40}$/.test(address);
};

export const getExplorerUrl = (
  chainId: number,
  address: string,
  type: "address" | "tx" = "address"
): string => {
  const explorers: Record<number, string> = {
    1: "https://etherscan.io",
    11155111: "https://sepolia.etherscan.io",
    137: "https://polygonscan.com",
    10: "https://optimistic.etherscan.io",
    42161: "https://arbiscan.io",
    8453: "https://basescan.org",
  };

  const baseUrl = explorers[chainId];
  if (!baseUrl) return "";

  return `${baseUrl}/${type}/${address}`;
};

export const getChainName = (chainId: number): string => {
  const chains: Record<number, string> = {
    1: "Ethereum",
    11155111: "Sepolia",
    137: "Polygon",
    10: "Optimism",
    42161: "Arbitrum",
    8453: "Base",
  };

  return chains[chainId] || "Unknown";
};
