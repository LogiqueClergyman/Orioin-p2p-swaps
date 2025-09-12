import "@rainbow-me/rainbowkit/styles.css";
import { getDefaultConfig, RainbowKitProvider } from "@rainbow-me/rainbowkit";
import { http, WagmiProvider } from "wagmi";
import {
  sepolia,
  arbitrumSepolia,
  bscTestnet,
  monadTestnet,
  citreaTestnet,
  baseSepolia,
} from "wagmi/chains";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";

export const config = getDefaultConfig({
  appName: "Orion P2P Swaps",
  projectId: import.meta.env.VITE_PUBLIC_WALLET_CONNECT_ID || "demo-project-id", // Fallback for development
  chains: [
    sepolia,
    arbitrumSepolia,
    bscTestnet,
    monadTestnet,
    citreaTestnet,
    baseSepolia,
  ],
  ssr: true,
  transports: {
    [sepolia.id]: http(),
    [arbitrumSepolia.id]: http(),
    [bscTestnet.id]: http(),
    [monadTestnet.id]: http(),
    [citreaTestnet.id]: http(),
    [baseSepolia.id]: http(),
  },
});

const queryClient = new QueryClient();

interface ProvidersProps {
  children: ReactNode;
}

export function Providers({ children }: ProvidersProps) {
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider>{children}</RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
