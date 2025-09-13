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
  matchOrder: (order: any, userAddress: string) => Promise<void>;
  sourceInit: (params: {
    oldCid: string;
    createId: string;
    txHash: string;
    blockNumber: string;
    timestamp: string;
    sourceInitCid?: string;
  }) => Promise<void>;
  destinationInit: (params: {
    oldCid: string;
    createId: string;
    txHash: string;
    blockNumber: string;
    timestamp: string;
    destinationInitCid?: string;
  }) => Promise<void>;
  sourceRedeem: (params: {
    oldCid: string;
    createId: string;
    txHash: string;
    blockNumber: string;
    timestamp: string;
    secret: string;
    sourceRedeemCid: string;
  }) => Promise<void>;
  destinationRedeem: (params: {
    oldCid: string;
    createId: string;
    txHash: string;
    blockNumber: string;
    timestamp: string;
    secret: string;
    destinationInitCid: string;
    destinationRedeemCid: string;
  }) => Promise<void>;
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
      const orderbookService = new OrderbookService(pubsubService, ipfsService);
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

  // Match order function
  const matchOrder = useCallback(
    async (order: any, userAddress: string): Promise<void> => {
      if (!orderbookServiceRef.current) {
        throw new Error("Orderbook service not initialized");
      }

      try {
        await orderbookServiceRef.current.matchOrder(order, userAddress);
        updateData(); // Refresh data after matching order
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : "Failed to match order";
        setError(errorMessage);
        throw err;
      }
    },
    [updateData]
  );

  // Source init function
  const sourceInit = useCallback(
    async (params: {
      oldCid: string;
      createId: string;
      txHash: string;
      blockNumber: string;
      timestamp: string;
      sourceInitCid?: string;
    }): Promise<void> => {
      if (!orderbookServiceRef.current) {
        throw new Error("Orderbook service not initialized");
      }

      try {
        await orderbookServiceRef.current.sourceInit(params);
        updateData(); // Refresh data after source init
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : "Failed to publish source init";
        setError(errorMessage);
        throw err;
      }
    },
    [updateData]
  );

  // Destination init function
  const destinationInit = useCallback(
    async (params: {
      oldCid: string;
      createId: string;
      txHash: string;
      blockNumber: string;
      timestamp: string;
      destinationInitCid?: string;
    }): Promise<void> => {
      if (!orderbookServiceRef.current) {
        throw new Error("Orderbook service not initialized");
      }

      try {
        await orderbookServiceRef.current.destinationInit(params);
        updateData(); // Refresh data after destination init
      } catch (err) {
        const errorMessage =
          err instanceof Error
            ? err.message
            : "Failed to publish destination init";
        setError(errorMessage);
        throw err;
      }
    },
    [updateData]
  );

  // Source redeem function
  const sourceRedeem = useCallback(
    async (params: {
      oldCid: string;
      createId: string;
      txHash: string;
      blockNumber: string;
      timestamp: string;
      secret: string;
      sourceRedeemCid: string;
    }): Promise<void> => {
      if (!orderbookServiceRef.current) {
        throw new Error("Orderbook service not initialized");
      }

      try {
        await orderbookServiceRef.current.sourceRedeem(params);
        updateData(); // Refresh data after source redeem
      } catch (err) {
        const errorMessage =
          err instanceof Error
            ? err.message
            : "Failed to publish source redeem";
        setError(errorMessage);
        throw err;
      }
    },
    [updateData]
  );

  // Destination redeem function
  const destinationRedeem = useCallback(
    async (params: {
      oldCid: string;
      createId: string;
      txHash: string;
      blockNumber: string;
      timestamp: string;
      secret: string;
      destinationInitCid: string;
      destinationRedeemCid: string;
    }): Promise<void> => {
      if (!orderbookServiceRef.current) {
        throw new Error("Orderbook service not initialized");
      }

      try {
        await orderbookServiceRef.current.destinationRedeem(params);
        updateData(); // Refresh data after destination redeem
      } catch (err) {
        const errorMessage =
          err instanceof Error
            ? err.message
            : "Failed to publish destination redeem";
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
    matchOrder,
    sourceInit,
    destinationInit,
    sourceRedeem,
    destinationRedeem,
    redeemSwap,
    isLoading,
    error,
  };
}
