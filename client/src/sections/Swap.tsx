import { useEffect, useState } from "react";
import AssetRow from "../components/AssetRow";
import AssetModal from "../components/AssetModal";
import { ASSETS_URL } from "../utils/api";
import axios from "axios";
import ArrowLogo from "../assets/tx_arrow.svg";
import {
  defaultAsset,
  type AssetResponseType,
  type AssetType,
  type SwapParams,
} from "../types/asset";
import { useAccount, useConnect, useWriteContract } from "wagmi";
import { HTLC_ABI } from "../types/htlc";
import { waitForTransactionReceipt } from "wagmi/actions";
import { config } from "../providers/WalletProvider";
import { useBitcoinWallet } from "@gardenfi/wallet-connectors";

const defaultToAsset = {
  chain: "arbitrum_sepolia",
  chainLogo: "https://garden.imgix.net/chain_images/arbitrumSepolia.svg",
  htlc: {
    address: "0xFBD30cB9313fe580031A7E0258693E1cec002803",
    schema: "evm:htlc_erc20",
  },
  decimals: 18,
  icon: "https://garden.imgix.net/token-images/seed.svg",
  id: "arbitrum_sepolia:seed",
  price: "0.556385",
};

export default function Swap() {
  const { isConnected } = useAccount();
  const { provider } = useBitcoinWallet();
  const { connect, connectors } = useConnect();
  const [assets, setAssets] = useState<AssetType[]>([defaultAsset]);
  const [fromSwap, setFromSwap] = useState<SwapParams>({
    asset: defaultAsset,
    amount: 0,
  });
  const [toSwap, setToSwap] = useState<SwapParams>({
    asset: defaultToAsset,
    amount: 0,
  });
  const [isFromModalOpen, setIsFromModalOpen] = useState(false);
  const [isToModalOpen, setIsToModalOpen] = useState(false);
  useEffect(() => {
    const fetchAndSetAssets = async () => {
      try {
        const result = (await axios.get(ASSETS_URL)).data;
        if (result) {
          const assetsResult: AssetResponseType[] = result.result;
          const assets = [];
          for (const assetResult of assetsResult) {
            const updatedAssets = assetResult.assets.map((asset) => ({
              ...asset,
              chainLogo: assetResult.icon,
            }));
            assets.push(...updatedAssets);
          }
          console.log("Fetched assets:", assets);
          setAssets(assets);
        }
      } catch (error) {
        console.error("error", error);
      }
    };
    fetchAndSetAssets();
  }, []);

  const { writeContractAsync } = useWriteContract();

  // Log assets when they're actually updated
  useEffect(() => {
    if (assets) {
      console.log("Assets state updated:", assets);
    }
  }, [assets]);

  const handleFromAssetSelect = (asset: AssetType) => {
    setFromSwap((prev) => ({ ...prev, asset }));
  };

  const handleToAssetSelect = (asset: AssetType) => {
    setToSwap((prev) => ({ ...prev, asset }));
  };

  const handleFromAmountChange = (amount: number) => {
    setFromSwap((prev) => ({ ...prev, amount }));
  };

  const handleToAmountChange = (amount: number) => {
    setToSwap((prev) => ({ ...prev, amount }));
  };

  const handleOpenFromModal = () => {
    setIsFromModalOpen(true);
  };

  const handleCloseFromModal = () => {
    setIsFromModalOpen(false);
  };

  const handleOpenToModal = () => {
    setIsToModalOpen(true);
  };

  const handleCloseToModal = () => {
    setIsToModalOpen(false);
  };

  const handleButtonClick = () => {
    if (!isConnected && connectors.length > 0) {
      // Try to connect with the first available connector (usually MetaMask)
      connect({ connector: connectors[0] });
    }
  };

  const initiate = async () => {
    try {
      const tx = await writeContractAsync({
        abi: HTLC_ABI,
        functionName: "initiate",
        address: "0x123",
        chainId: 123,
        args: ["0x123", 123, 100, "0x123"],
      });
      await waitForTransactionReceipt(config, { hash: tx });
    } catch (error) {}
  };
  return (
    <div className="w-1/3 flex flex-col items-center justify-start swap-container">
      <p className="self-start text-[#EFEFEF] text-crow-regular">SWAP</p>
      <div className="w-full h-fit flex items-center justify-center flex-col gap-4 border-[0.5px] cut-path p-4 bg-[#570AA466]">
        {fromSwap && (
          <AssetRow
            {...fromSwap}
            onAmountChange={handleFromAmountChange}
            onAssetClick={handleOpenFromModal}
            label="You pay"
          />
        )}
        <img alt="arrow" src={ArrowLogo} />
        {toSwap && (
          <AssetRow
            {...toSwap}
            onAmountChange={handleToAmountChange}
            onAssetClick={handleOpenToModal}
            label="You receive"
          />
        )}
        <button
          className={`w-3/4 py-2 cut-path transition-all duration-200 ${
            isConnected
              ? "bg-[#7dd3ea] hover:bg-[#6bc5d8] cursor-pointer hover:transform hover:scale-105"
              : "bg-gray-600 cursor-not-allowed opacity-60 hover:opacity-60"
          }`}
          disabled={!isConnected}
          onClick={handleButtonClick}
          title={
            !isConnected ? "Please connect your wallet to place an order" : ""
          }
        >
          {isConnected ? "Place order" : "Connect Wallet"}
        </button>
      </div>

      <AssetModal
        isOpen={isFromModalOpen}
        onClose={handleCloseFromModal}
        assets={assets.filter((asset) => asset.id !== toSwap.asset.id)}
        onSelectAsset={handleFromAssetSelect}
      />

      <AssetModal
        isOpen={isToModalOpen}
        onClose={handleCloseToModal}
        assets={assets.filter((asset) => asset.id !== fromSwap.asset.id)}
        onSelectAsset={handleToAssetSelect}
      />
    </div>
  );
}
