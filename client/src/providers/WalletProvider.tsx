import "@rainbow-me/rainbowkit/styles.css";
import { getDefaultConfig, RainbowKitProvider } from "@rainbow-me/rainbowkit";
import { cookieStorage, createStorage, http, WagmiProvider } from "wagmi";
import {
  sepolia,
  arbitrumSepolia,
  bscTestnet,
  monadTestnet,
  citreaTestnet,
  baseSepolia,
} from "wagmi/chains";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { StrictMode } from "react";
import type { ReactNode } from "react";
import CustomAvatar from "../components/Avatar";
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
  storage: createStorage({
    storage: cookieStorage,
  }),
});

const queryClient = new QueryClient();

interface ProvidersProps {
  children: ReactNode;
}

export function Providers({ children }: ProvidersProps) {
  return (
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <WagmiProvider config={config}>
          <RainbowKitProvider
            avatar={CustomAvatar}
            showRecentTransactions={true}
          >
            {children}
          </RainbowKitProvider>
        </WagmiProvider>
      </QueryClientProvider>
    </StrictMode>
  );
}
