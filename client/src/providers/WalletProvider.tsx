import "@rainbow-me/rainbowkit/styles.css";
import { getDefaultConfig } from "@rainbow-me/rainbowkit";
import { anvil, arbitrumSepolia, sepolia } from "wagmi/chains";
import { http } from "viem";
import { cookieStorage, createStorage } from "wagmi";
import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WagmiProvider } from "wagmi";
import { RainbowKitProvider } from "@rainbow-me/rainbowkit";

const queryClient = new QueryClient();
const wagmiConfig = getDefaultConfig({
  appName: "Orion swaps",
  projectId: import.meta.env.VITE_PUBLIC_WALLET_CONNECT_ID || "MY APP ID",
  chains: [sepolia,arbitrumSepolia],
  ssr: true,
  transports: {
    [sepolia.id]: http(),
    [anvil.id]: http(),
  },
  storage: createStorage({
    storage: cookieStorage,
  }),
});

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider showRecentTransactions={true}>
          {children}
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}