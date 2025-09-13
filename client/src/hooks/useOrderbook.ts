import { useState, useEffect, useCallback, useRef } from "react";
import { ipfsService } from "../lib/ipfs";
import { PubSubService } from "../lib/pubsub";
import { OrderbookService } from "../lib/orderbook";
import {
  type Order,
  type Swap,
  type MatchRequestMessage,
} from "../types/messages";

export interface UseOrderbookReturn {
  // Connection state
  isConnected: boolean;
  peerId: string;
  connectedPeers: number;

  // Data
  orders: Order[];
  openOrders: Order[];
  swaps: Swap[];
  matchRequests: MatchRequestMessage[];

  // Actions
  createOrder: (
    pair: string,
    side: "buy" | "sell",
    sourceAmount: number,
    destinationAmount: number,
    expiresIn?: number,
    sourceChain?: string,
    sourceAsset?: string,
    sourceAssetId?: string,
    destinationChain?: string,
    destinationAsset?: string,
    destinationAssetId?: string,
    timelock?: number,
    secretHash?: string,
    userAddress?: string
  ) => Promise<string>;
  requestMatch: (orderId: string) => Promise<void>;
  redeemSwap: (swapId: string, secret: string) => Promise<void>;

  // State
  isLoading: boolean;
  error: string | null;
}

export function useOrderbook(): UseOrderbookReturn {
  const [isConnected, setIsConnected] = useState(false);
  const [peerId, setPeerId] = useState("");
  const [connectedPeers, setConnectedPeers] = useState(0);
  const [orders, setOrders] = useState<Order[]>([]);
  const [openOrders, setOpenOrders] = useState<Order[]>([]);
  const [swaps, setSwaps] = useState<Swap[]>([]);
  const [matchRequests, setMatchRequests] = useState<MatchRequestMessage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const orderbookServiceRef = useRef<OrderbookService | null>(null);
  const pubsubServiceRef = useRef<PubSubService | null>(null);

  // Initialize services
  const initializeServices = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Initialize IPFS service
      await ipfsService.initialize();
      const libp2p = ipfsService.getLibp2p();

      if (!libp2p) {
        throw new Error("Failed to get libp2p instance");
      }

      // Create PubSub service
      const pubsubService = new PubSubService(libp2p);
      pubsubServiceRef.current = pubsubService;

      // Create Orderbook service
      const orderbookService = new OrderbookService(pubsubService);
      orderbookServiceRef.current = orderbookService;

      // Initialize orderbook service
      await orderbookService.initialize();

      // Set initial state
      setPeerId(orderbookService.getPeerId());
      setIsConnected(true);
      setConnectedPeers(orderbookService.getConnectedPeersCount());
      setOrders(orderbookService.getOrders());
      setOpenOrders(orderbookService.getOpenOrders());
      setSwaps(orderbookService.getSwaps());
      setMatchRequests(orderbookService.getMatchRequests());

      console.log("Orderbook services initialized successfully");
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Unknown error occurred";
      setError(errorMessage);
      console.error("Failed to initialize orderbook services:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Update data periodically
  const updateData = useCallback(() => {
    if (orderbookServiceRef.current) {
      setOrders([...orderbookServiceRef.current.getOrders()]);
      setOpenOrders([...orderbookServiceRef.current.getOpenOrders()]);
      setSwaps([...orderbookServiceRef.current.getSwaps()]);
      setMatchRequests([...orderbookServiceRef.current.getMatchRequests()]);
      setConnectedPeers(orderbookServiceRef.current.getConnectedPeersCount());
    }
  }, []);

  // Create order function
  const createOrder = useCallback(
    async (
      pair: string,
      side: "buy" | "sell",
      sourceAmount: number,
      destinationAmount: number,
      expiresIn: number = 3600000,
      sourceChain?: string,
      sourceAsset?: string,
      sourceAssetId?: string,
      destinationChain?: string,
      destinationAsset?: string,
      destinationAssetId?: string,
      timelock?: number,
      secretHash?: string,
      userAddress?: string
    ): Promise<string> => {
      if (!orderbookServiceRef.current) {
        throw new Error("Orderbook service not initialized");
      }

      try {
        const orderId = await orderbookServiceRef.current.createOrder(
          pair,
          side,
          sourceAmount,
          destinationAmount,
          expiresIn,
          sourceChain || "",
          sourceAsset || "",
          sourceAssetId || "",
          destinationChain || "",
          destinationAsset || "",
          destinationAssetId || "",
          timelock,
          secretHash,
          userAddress
        );
        updateData(); // Refresh data after creating order
        return orderId;
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : "Failed to create order";
        setError(errorMessage);
        throw err;
      }
    },
    [updateData]
  );

  // Request match function
  const requestMatch = useCallback(
    async (orderId: string): Promise<void> => {
      if (!orderbookServiceRef.current) {
        throw new Error("Orderbook service not initialized");
      }

      try {
        await orderbookServiceRef.current.requestMatch(orderId);
        updateData(); // Refresh data after requesting match
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : "Failed to request match";
        setError(errorMessage);
        throw err;
      }
    },
    [updateData]
  );

  // Redeem swap function
  const redeemSwap = useCallback(
    async (swapId: string, secret: string): Promise<void> => {
      if (!orderbookServiceRef.current) {
        throw new Error("Orderbook service not initialized");
      }

      try {
        await orderbookServiceRef.current.redeemSwap(swapId, secret);
        updateData(); // Refresh data after redeeming swap
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : "Failed to redeem swap";
        setError(errorMessage);
        throw err;
      }
    },
    [updateData]
  );

  // Initialize on mount
  useEffect(() => {
    initializeServices();

    // Cleanup on unmount
    return () => {
      if (ipfsService) {
        ipfsService.stop().catch(console.error);
      }
    };
  }, [initializeServices]);

  // Update data periodically
  useEffect(() => {
    const interval = setInterval(updateData, 2000); // Update every 2 seconds
    return () => clearInterval(interval);
  }, [updateData]);

  return {
    isConnected,
    peerId,
    connectedPeers,
    orders,
    openOrders,
    swaps,
    matchRequests,
    createOrder,
    requestMatch,
    redeemSwap,
    isLoading,
    error,
  };
}
