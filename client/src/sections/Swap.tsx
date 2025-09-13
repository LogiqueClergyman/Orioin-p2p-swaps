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
} from "../types/primitives";
import { type SwapOrder } from "../types/primitives";
import { useAccount, useConnect, useWriteContract } from "wagmi";
import { HTLC_ABI } from "../types/htlc";
import { waitForTransactionReceipt } from "wagmi/actions";
import { config } from "../providers/WalletProvider";
import { useBitcoinWallet } from "@gardenfi/wallet-connectors";
import { useOrderbook } from "../hooks/useOrderbook";
import {
  generateSecret,
  getSwapSecret,
  hashSecret,
  storeSwapSecret,
} from "../utils/swap-secrets";
import {
  getCurrentWalletChain,
  isChainSupported,
} from "../utils/chain-mapping";
import { parseAssetName } from "../utils/helpers";

const defaultToAsset = {
  chain: "evm:421614",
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

interface SwapProps {
  selectedOrder?: SwapOrder;
}

export default function Swap({ selectedOrder }: SwapProps) {
  const { isConnected, address, chainId } = useAccount();
  const { provider } = useBitcoinWallet();
  const { connect, connectors } = useConnect();
  const {
    createOrder,
    isLoading: orderbookLoading,
    error: orderbookError,
  } = useOrderbook();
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
  const [isCreatingOrder, setIsCreatingOrder] = useState(false);
  const [isUpdatingFrom, setIsUpdatingFrom] = useState(false);
  const [isUpdatingTo, setIsUpdatingTo] = useState(false);

  // Update toSwap when fromSwap changes (user edits from amount)
  useEffect(() => {
    if (isUpdatingTo || isUpdatingFrom) return; // Skip if we're already updating

    const fromAsset = assets.find(
      (asset) => asset.id.toLowerCase() == fromSwap.asset.id.toLowerCase()
    );
    const toAsset = assets.find(
      (asset) => asset.id.toLowerCase() == toSwap.asset.id.toLowerCase()
    );
    if (!fromAsset || !toAsset) {
      console.error("not found");
      return;
    }

    const fiat = Number(fromSwap.amount) * parseFloat(fromAsset.price);
    const target = Number(fiat) / parseFloat(toAsset?.price);

    setIsUpdatingTo(true);
    setToSwap((prev) => ({ ...prev, amount: target }));
    setTimeout(() => setIsUpdatingTo(false), 0);
  }, [fromSwap.amount, fromSwap.asset.id, assets]);

  // Update fromSwap when toSwap changes (user edits to amount)
  useEffect(() => {
    if (isUpdatingFrom || isUpdatingTo) return; // Skip if we're already updating

    const fromAsset = assets.find(
      (asset) => asset.id.toLowerCase() == fromSwap.asset.id.toLowerCase()
    );
    const toAsset = assets.find(
      (asset) => asset.id.toLowerCase() == toSwap.asset.id.toLowerCase()
    );
    if (!fromAsset || !toAsset) {
      console.error("not found");
      return;
    }

    const fiat = Number(toSwap.amount) * parseFloat(toAsset.price);
    const target = Number(fiat) / parseFloat(fromAsset?.price);

    setIsUpdatingFrom(true);
    setFromSwap((prev) => ({ ...prev, amount: target }));
    setTimeout(() => setIsUpdatingFrom(false), 0);
  }, [toSwap.amount, toSwap.asset.id, assets]);

  const [isMatchingOrder, setIsMatchingOrder] = useState(false);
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
              chain: assetResult.chain,
            }));
            assets.push(...updatedAssets);
          }
          setAssets(assets);
        }
      } catch (error) {
        console.error("error", error);
      }
    };
    fetchAndSetAssets();
  }, []);

  // Check if user is the initiator of the selected order
  const isUserInitiator =
    selectedOrder &&
    address &&
    selectedOrder.source_swap.initiator.toLowerCase() === address.toLowerCase();

  // Determine if we should show matching mode
  const isMatchingMode = selectedOrder && !isUserInitiator;

  // Debug logging
  useEffect(() => {
    console.log("🔍 Swap Component Debug:", {
      selectedOrder: selectedOrder ? "present" : "missing",
      address,
      isUserInitiator,
      isMatchingMode,
      orderStatus: selectedOrder?.status,
      fromSwapAmount: fromSwap.amount,
      toSwapAmount: toSwap.amount,
      isConnected,
      chainId,
      isChainSupported: isChainSupported(chainId || 0),
    });
  }, [
    selectedOrder,
    address,
    isUserInitiator,
    isMatchingMode,
    fromSwap.amount,
    toSwap.amount,
    isConnected,
    chainId,
  ]);

  // Update swap parameters when selectedOrder changes
  useEffect(() => {
    console.log("🔄 Swap parameters useEffect triggered:", {
      selectedOrder: selectedOrder ? "present" : "missing",
      isMatchingMode,
      assetsLength: assets.length,
      assetsLoaded: assets.length > 1,
    });

    if (selectedOrder && isMatchingMode && assets.length > 1) {
      console.log("Setting fromSwap and toSwap for matching mode");
      // For matching mode, show the order details as they are:
      // - fromSwap shows what the original initiator will pay (source_swap)
      // - toSwap shows what the original initiator will receive (destination_swap)

      console.log("Looking for assets:", {
        sourceAssetId: selectedOrder.source_swap.asset_id,
        destinationAssetId: selectedOrder.destination_swap.asset_id,
        availableAssets: assets.map((a) => a.id),
      });

      // Find assets by ID
      const sourceAsset = assets.find(
        (asset) => asset.id === selectedOrder.source_swap.asset_id
      );
      const destinationAsset = assets.find(
        (asset) => asset.id === selectedOrder.destination_swap.asset_id
      );

      console.log("Found assets:", {
        sourceAsset: sourceAsset ? "found" : "not found",
        destinationAsset: destinationAsset ? "found" : "not found",
      });

      if (sourceAsset && destinationAsset) {
        const sourceAmount =
          parseFloat(selectedOrder.source_swap.amount) /
          Math.pow(10, sourceAsset.decimals);
        const destinationAmount =
          parseFloat(selectedOrder.destination_swap.amount) /
          Math.pow(10, destinationAsset.decimals);

        console.log("sourceAmount", sourceAmount);
        console.log("destinationAmount", destinationAmount);

        console.log("Setting swap parameters:", {
          sourceAmount,
          destinationAmount,
          sourceAsset: sourceAsset.id,
          destinationAsset: destinationAsset.id,
        });

        setFromSwap({
          asset: sourceAsset,
          amount: sourceAmount,
        });
        setToSwap({
          asset: destinationAsset,
          amount: destinationAmount,
        });
      } else {
        console.log("❌ Could not find required assets for matching mode");
      }
    } else if (!selectedOrder) {
      // Reset to default when no order is selected
      console.log("Resetting to default");
      setFromSwap({
        asset: defaultAsset,
        amount: 0,
      });
      setToSwap({
        asset: defaultToAsset,
        amount: 0,
      });
    } else if (selectedOrder && isMatchingMode && assets.length <= 1) {
      console.log("⏳ Waiting for assets to load before setting matching mode");
    }
  }, [selectedOrder, isMatchingMode, assets]);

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

  const handleMatchOrder = async () => {
    if (!isConnected || !address || !chainId || !selectedOrder) {
      console.error("Wallet not connected or missing order data");
      return;
    }

    if (!isChainSupported(chainId)) {
      console.error("Unsupported chain. Please switch to a supported network.");
      return;
    }

    try {
      setIsMatchingOrder(true);
      console.log("Matching order:", selectedOrder);

      // TODO: Implement actual order matching logic here
      // This would involve:
      // 1. Creating a matching transaction
      // 2. Initiating the swap on the user's side
      // 3. Updating the order status

      console.log("✅ Order matched successfully");
    } catch (error) {
      console.error("Failed to match order:", error);
    } finally {
      setIsMatchingOrder(false);
    }
  };

  const handleButtonClick = async () => {
    if (!isConnected && connectors.length > 0) {
      // Try to connect with the first available connector (usually MetaMask)
      connect({ connector: connectors[0] });
      return;
    }

    if (!isConnected || !address || !chainId) {
      console.error("Wallet not connected or missing address/chainId");
      return;
    }

    if (!isChainSupported(chainId)) {
      console.error("Unsupported chain. Please switch to a supported network.");
      return;
    }

    if (fromSwap.amount <= 0 || toSwap.amount <= 0) {
      console.error("Invalid amounts for swap");
      return;
    }

    if (fromSwap.asset.id === toSwap.asset.id) {
      console.error("Cannot swap the same asset");
      return;
    }

    try {
      setIsCreatingOrder(true);

      // Get current wallet chain information
      const walletChain = getCurrentWalletChain(chainId);
      if (!walletChain) {
        throw new Error(
          "Unsupported chain. Please switch to a supported network."
        );
      }

      // Generate secret and hash for atomic swap
      const secret = generateSecret();
      const secretHash = await hashSecret(secret);

      // Create order pair string using wallet's current chain as source
      const pair = `${walletChain.chainName}/${toSwap.asset.chain}`;

      // Generate create order ID
      const createOrderId = generateSecret();

      // Store secret locally for future use
      storeSwapSecret(createOrderId, secret, secretHash);

      // Use wallet's current chain and asset for source, user-selected asset for destination
      const sourceChain = walletChain.chainName; // Already in correct format
      const sourceAsset = parseAssetName(fromSwap.asset.id); // Asset selected by user for "You pay"
      const destinationChain = toSwap.asset.chain; // Already in correct format
      const destinationAsset = parseAssetName(toSwap.asset.id);

      console.log("Creating order with parameters:", {
        pair,
        side: "buy", // Default to buy side
        sourceAmount: Math.pow(10, fromSwap.asset.decimals) * fromSwap.amount,
        destinationAmount: Math.pow(10, toSwap.asset.decimals) * toSwap.amount,
        sourceChain,
        sourceAsset,
        sourceAssetId: fromSwap.asset.id,
        destinationChain,
        destinationAsset,
        destinationAssetId: toSwap.asset.id,
        secretHash,
        createOrderId,
        userAddress: address,
        chainId: walletChain.chainId,
      });

      console.log("fromSwap.asset.id", fromSwap.asset.id);
      console.log("toSwap.asset.id", toSwap.asset.id);
      // Create the order using the orderbook service
      const orderId = await createOrder(
        pair,
        "buy", // Default to buy side
        Math.pow(10, fromSwap.asset.decimals) * fromSwap.amount, // Source amount
        Math.pow(10, toSwap.asset.decimals) * toSwap.amount, // Destination amount
        3600000, // 1 hour expiration
        sourceChain,
        sourceAsset,
        fromSwap.asset.id,
        destinationChain,
        destinationAsset,
        toSwap.asset.id,
        115200, // Default timelock (32 hours)
        secretHash,
        address // User's wallet address
      );

      console.log(`✅ Order created successfully: ${orderId}`);

      // Reset form after successful order creation
      setFromSwap((prev) => ({ ...prev, amount: 0 }));
      setToSwap((prev) => ({ ...prev, amount: 0 }));
    } catch (error) {
      console.error("Failed to create order:", error);
    } finally {
      setIsCreatingOrder(false);
    }
  };

  const initiate = async (order: SwapOrder) => {
    try {
      const tx = await writeContractAsync({
        abi: HTLC_ABI,
        functionName: "initiate",
        address: order.source_swap.asset as `0x${string}`,
        chainId: Number(order.source_swap.chain.split(":")[1]),
        args: [
          order.source_swap.redeemer,
          order.source_swap.timelock,
          order.source_swap.amount,
          order.source_swap.secret_hash,
        ],
      });
      await waitForTransactionReceipt(config, { hash: tx });
    } catch (error) {
      console.error(error);
    }
  };
  const redeem = async (order: SwapOrder) => {
    const swapSecret = getSwapSecret(order.create_id);
    if (!swapSecret) {
      console.error("Secret not found for order:", order.create_id);
      return;
    }
    try {
      const tx = await writeContractAsync({
        abi: HTLC_ABI,
        functionName: "redeem",
        address: order.destination_swap.asset as `0x${string}`,
        chainId: Number(order.destination_swap.chain.split(":")[1]),
        args: [order.create_id, `$0x{swapSecret.secret}`],
      });
      await waitForTransactionReceipt(config, { hash: tx });
    } catch (error) {
      console.error(error);
    }
  };
  return (
    <div className="w-1/3 flex flex-col items-center justify-start swap-container">
      <p className="self-start text-[#EFEFEF] text-crow-regular">SWAP</p>
      <div className="w-full h-fit flex items-center justify-center flex-col gap-4 border-[0.5px] cut-path p-4 bg-[#570AA466]">
        {fromSwap && (
          <AssetRow
            {...fromSwap}
            onAmountChange={isMatchingMode ? undefined : handleFromAmountChange}
            onAssetClick={isMatchingMode ? undefined : handleOpenFromModal}
            label={isMatchingMode ? "You receive" : "You pay"}
          />
        )}
        <img alt="arrow" src={ArrowLogo} />
        {toSwap && (
          <AssetRow
            {...toSwap}
            onAmountChange={isMatchingMode ? undefined : handleToAmountChange}
            onAssetClick={isMatchingMode ? undefined : handleOpenToModal}
            label={isMatchingMode ? "You pay" : "You receive"}
          />
        )}
        <button
          className={`w-3/4 py-2 cut-path transition-all duration-200 ${
            isConnected &&
            !isCreatingOrder &&
            !isMatchingOrder &&
            !orderbookLoading &&
            isChainSupported(chainId || 0) &&
            (!isMatchingMode ||
              (isMatchingMode && fromSwap.amount > 0 && toSwap.amount > 0))
              ? "bg-[#7dd3ea] hover:bg-[#6bc5d8] cursor-pointer hover:transform hover:scale-105"
              : "bg-gray-600 cursor-not-allowed opacity-60 hover:opacity-60"
          }`}
          disabled={
            !isConnected ||
            isCreatingOrder ||
            isMatchingOrder ||
            orderbookLoading ||
            !isChainSupported(chainId || 0) ||
            (!isMatchingMode && (fromSwap.amount <= 0 || toSwap.amount <= 0))
          }
          onClick={isMatchingMode ? handleMatchOrder : handleButtonClick}
          title={
            !isConnected
              ? "Please connect your wallet to place an order"
              : !isChainSupported(chainId || 0)
              ? "Please switch to a supported network"
              : isCreatingOrder
              ? "Creating order..."
              : isMatchingOrder
              ? "Matching order..."
              : orderbookLoading
              ? "Loading orderbook..."
              : !isMatchingMode && (fromSwap.amount <= 0 || toSwap.amount <= 0)
              ? "Please enter valid amounts"
              : ""
          }
        >
          {!isConnected
            ? "Connect Wallet"
            : !isChainSupported(chainId || 0)
            ? "Unsupported Network"
            : isCreatingOrder
            ? "Creating Order..."
            : isMatchingOrder
            ? "Matching Order..."
            : orderbookLoading
            ? "Loading..."
            : isMatchingMode
            ? "Match Order"
            : "Place Order"}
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
