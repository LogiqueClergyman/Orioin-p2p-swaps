import OrionLogo from "../assets/orion_logo.svg";
import OrionTitle from "../assets/orion_title.svg";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { useBitcoinWallet } from "@gardenfi/wallet-connectors";
import { useState } from "react";

export default function Navbar() {
  const [showWallets, setShowWallets] = useState(false);
  const {
    availableWallets,
    connect,
    account,
    isConnecting,
    isConnected,
    disconnect,
    provider,
  } = useBitcoinWallet();

  return (
    <nav className="w-screen h-fit absolute left-0 top-0 flex items-center justify-between p-4 z-50">
      <div className="flex items-center justify-center h-8 gap-1">
        <img
          className="h-full aspect-square"
          alt="Orion logo"
          src={OrionLogo}
        />
        <img className="h-2/3" alt="Orion logo" src={OrionTitle} />
      </div>

      <div className="flex items-center gap-4">
        <ConnectButton
          chainStatus="icon"
          accountStatus={{
            smallScreen: "avatar",
            largeScreen: "full",
          }}
          showBalance={{
            smallScreen: false,
            largeScreen: true,
          }}
        />

        <div className="relative">
          {!isConnected ? (
            <button
              onClick={() => setShowWallets(!showWallets)}
              className="bg-[#8EE3FB] text-black cut-path w-[15dvw] h-10 cursor-pointer"
              disabled={isConnecting}
            >
              {isConnecting ? "Connecting..." : "Connect BTC Wallet"}
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-white">
                {account?.slice(0, 6)}...{account?.slice(-4)}
              </span>
              <button
                onClick={disconnect}
                className="bg-red-500 text-white px-3 py-1 rounded-full hover:bg-red-600 transition-colors"
              >
                Disconnect
              </button>
            </div>
          )}

          {showWallets && !isConnected && (
            <div className="absolute right-0 mt-2 bg-[#121212] rounded-xl p-2 shadow-lg">
              {Object.values(availableWallets).map((wallet) => (
                <button
                  key={wallet.id}
                  onClick={() => {
                    connect(wallet);
                    setShowWallets(false);
                  }}
                  className="w-full text-left text-white hover:bg-[#1a1a1a] p-2 rounded transition-colors"
                >
                  {wallet.name}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
