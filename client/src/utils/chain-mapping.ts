// Utility for mapping chain IDs to chain names and getting wallet chain information
import {
  sepolia,
  arbitrumSepolia,
  bscTestnet,
  monadTestnet,
  citreaTestnet,
  baseSepolia,
} from "wagmi/chains";

// Map of chain IDs to chain names
export const CHAIN_ID_TO_NAME: Record<number, string> = {
  [sepolia.id]: "ethereum_sepolia",
  [arbitrumSepolia.id]: "arbitrum_sepolia",
  [bscTestnet.id]: "bsc_testnet",
  [monadTestnet.id]: "monad_testnet",
  [citreaTestnet.id]: "citrea_testnet",
  [baseSepolia.id]: "base_sepolia",
};

// Map of chain names to chain IDs
export const CHAIN_NAME_TO_ID: Record<string, number> = {
  ethereum_sepolia: sepolia.id,
  arbitrum_sepolia: arbitrumSepolia.id,
  bsc_testnet: bscTestnet.id,
  monad_testnet: monadTestnet.id,
  citrea_testnet: citreaTestnet.id,
  base_sepolia: baseSepolia.id,
};

// Get chain name from chain ID
export function getChainNameFromId(chainId: number): string {
  return CHAIN_ID_TO_NAME[chainId] || `unknown_chain_${chainId}`;
}

// Get chain ID from chain name
export function getChainIdFromName(chainName: string): number | undefined {
  return CHAIN_NAME_TO_ID[chainName];
}

// Get current wallet chain information
export function getCurrentWalletChain(
  chainId?: number
): { chainId: number; chainName: string } | null {
  if (!chainId) return null;

  const chainName = getChainNameFromId(chainId);
  return {
    chainId,
    chainName,
  };
}

// Check if a chain is supported
export function isChainSupported(chainId: number): boolean {
  return chainId in CHAIN_ID_TO_NAME;
}

// Get all supported chains
export function getSupportedChains(): Array<{
  chainId: number;
  chainName: string;
}> {
  return Object.entries(CHAIN_ID_TO_NAME).map(([chainId, chainName]) => ({
    chainId: parseInt(chainId),
    chainName,
  }));
}
