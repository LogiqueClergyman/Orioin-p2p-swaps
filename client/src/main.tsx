import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import { Providers } from "./providers/WalletProvider.tsx";
import { BTCWalletProvider } from "@gardenfi/wallet-connectors";
import type { Network } from "@gardenfi/utils";
import { StrictMode } from "react";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Providers>
      <BTCWalletProvider network={"testnet" as Network} store={localStorage}>
        <App />
      </BTCWalletProvider>
    </Providers>
  </StrictMode>
);
