import { PubSubService } from "./pubsub";
import { ipnsService } from "./ipns-service";
import { IPFSService } from "./ipfs";
import {
  addOrderToTracking,
  updateOrderWithSourceInit,
  updateOrderWithDestinationInit,
  updateOrderWithSourceRedeem,
  updateOrderWithDestinationRedeem,
  getOrderTracking,
} from "../utils/order-tracking";
import {
  type Order,
  type Swap,
  type SwapData,
  type MatchRequestMessage,
  type OrderMatchedMessage,
  type DestinationSwapInitMessage,
  type DestinationRedeemUpdateMessage,
  type GardenMatchOrderMessage,
  type SourceInitMessage,
  type DestinationInitMessage,
  type SourceRedeemMessage,
  TOPICS,
} from "../types/messages";

// Generate a 32-byte hex string (64 characters) for order IDs
function generateOrderId(): string {
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    // Use crypto.getRandomValues for better randomness
    const array = new Uint8Array(32);
    crypto.getRandomValues(array);
    return Array.from(array, (byte) => byte.toString(16).padStart(2, "0")).join(
      ""
    );
  }
  // Fallback for older browsers
  let result = "";
  for (let i = 0; i < 64; i++) {
    result += Math.floor(Math.random() * 16).toString(16);
  }
  return result;
}

export class OrderbookService {
  private pubsub: PubSubService;
  private ipfs: IPFSService;
  private orders: Map<string, Order> = new Map();
  private swaps: Map<string, Swap> = new Map();
  private openOrders: Map<string, Order> = new Map(); // Orders from other peers
  private matchRequests: Map<string, MatchRequestMessage> = new Map();
  private peerId: string = "";

  constructor(pubsub: PubSubService, ipfs: IPFSService) {
    this.pubsub = pubsub;
    this.ipfs = ipfs;
    this.peerId = pubsub.getPeerId();
    this.setupMessageHandlers();
  }

  // Helper function to create initial swap data structure
  private createInitialSwapData(
    swapId: string,
    chain: string,
    asset: string,
    amount: string,
    secretHash: string,
    timelock: number,
    userAddress: string,
    isSource: boolean = true,
    assetId: string
  ): SwapData {
    const now = new Date().toISOString();

    return {
      created_at: now,
      updated_at: now,
      deleted_at: null,
      peer_id: this.peerId,
      swap_id: swapId,
      asset_id: assetId,
      chain: chain, // Use the actual chain parameter
      asset: asset, // Use the actual asset parameter
      htlc_address: isSource
        ? "0xE413743B51f3cC8b3ac24addf50D18fa138cB0Bb"
        : "primary",
      token_address: "primary",
      initiator: isSource ? userAddress : "", // Source swap: user is initiator
      redeemer: isSource ? "" : userAddress, // Destination swap: user is redeemer
      delegate: "",
      timelock: timelock,
      filled_amount: "",
      amount: amount,
      secret_hash: secretHash,
      secret: "",
      initiate_tx_hash: "",
      redeem_tx_hash: "",
      refund_tx_hash: "",
      initiate_block_number: "0",
      redeem_block_number: "0",
      refund_block_number: "0",
      required_confirmations: 1,
      current_confirmations: 1,
      initiate_timestamp: null,
      redeem_timestamp: null,
      refund_timestamp: null,
    };
  }

  // Initialize the service and subscribe to topics
  async initialize(): Promise<void> {
    try {
      // Subscribe to all relevant topics including create_order for triggering IPNS fetch
      await this.pubsub.subscribe(TOPICS.GARDEN_CREATE_ORDER);
      await this.pubsub.subscribe(TOPICS.MATCH_REQUEST);
      await this.pubsub.subscribe(TOPICS.GARDEN_ORDER_MATCHED);
      await this.pubsub.subscribe(TOPICS.DESTINATION_SWAP_INIT);
      await this.pubsub.subscribe(TOPICS.DESTINATION_REDEEM);

      // Listen for IPNS updates
      window.addEventListener(
        "ipns-orders-update",
        this.handleIPNSOrdersUpdate as EventListener
      );

      // Initial IPNS fetch after network connection delay
      setTimeout(async () => {
        console.log("🔄 Starting initial IPNS fetch after network delay...");
        try {
          const orders = await ipnsService.fetchOrders();
          if (orders && orders.length > 0) {
            console.log(`📥 Received ${orders.length} orders from IPNS`);
            this.handleIPNSOrders(orders);
          }
        } catch (error) {
          console.error("❌ Initial IPNS fetch failed:", error);
        }
      }, 5000);

      console.log(
        "Orderbook service initialized with event-triggered IPNS fetching"
      );
    } catch (error) {
      console.error("Failed to initialize orderbook service:", error);
      throw error;
    }
  }

  // Handle IPNS orders update (from events)
  private handleIPNSOrdersUpdate = (event: CustomEvent): void => {
    const { orders } = event.detail;
    console.log(`📥 Received ${orders.length} orders from IPNS event`);
    this.handleIPNSOrders(orders);
  };

  // Handle IPNS orders (direct call)
  private handleIPNSOrders(orders: unknown[]): void {
    console.log(`📥 Processing ${orders.length} orders from IPNS`);

    // Clear existing open orders
    this.openOrders.clear();

    // Process each order from IPNS
    orders.forEach((rawSwapData: unknown) => {
      this.processIPNSOrder(rawSwapData);
    });

    console.log(`✅ Updated open orders: ${this.openOrders.size} orders`);
  }

  // Process individual order from IPNS
  private processIPNSOrder(rawSwapData: unknown): void {
    console.log(`📥 Processing IPNS order:`, rawSwapData);

    const swapData = rawSwapData as any; // Type assertion for IPNS data
    const sourceSwap = swapData.source_swap;
    const destinationSwap = swapData.destination_swap;

    if (!sourceSwap || !destinationSwap) {
      console.log(`⚠️ Invalid IPNS order - missing source or destination swap`);
      return;
    }

    // Store orders from IPNS (they have empty peer_id, so we'll show them all)
    // Only filter out if peer_id is explicitly set and matches our own
    if (!sourceSwap.peer_id || sourceSwap.peer_id !== this.peerId) {
      // Create a synthetic order from the swap data
      const orderId = generateOrderId(); // Generate a new order ID for display
      const openOrder: Order = {
        id: orderId,
        pair: `${sourceSwap.chain}/${destinationSwap.chain}`, // Create pair from chains
        side: "buy", // Default to buy, could be determined from swap data
        amount: parseFloat(sourceSwap.amount),
        price:
          parseFloat(destinationSwap.amount) / parseFloat(sourceSwap.amount),
        status: swapData.status || "pending",
        createdAt: new Date(sourceSwap.created_at).getTime(),
        expiresAt:
          new Date(sourceSwap.created_at).getTime() +
          sourceSwap.timelock * 1000,
        maker: sourceSwap.peer_id,
        create_id: swapData.create_id,
        source_swap: sourceSwap,
        destination_swap: destinationSwap,
      };

      this.openOrders.set(orderId, openOrder);
      console.log(`✅ Added IPNS order to open orders: ${orderId}`);
    } else {
      console.log(`⏭️ Ignoring my own IPNS order`);
    }
  }

  // Set up message handlers
  private setupMessageHandlers(): void {
    // Handle create_order events to trigger IPNS fetch
    this.pubsub.onMessage("garden_create_order", async () => {
      console.log("📨 Received create_order event, triggering IPNS fetch");
      // Trigger IPNS fetch when we receive a create_order event
      try {
        const orders = await ipnsService.fetchOrders();
        if (orders && orders.length > 0) {
          console.log(
            `📥 Received ${orders.length} orders from IPNS after create_order event`
          );
          this.handleIPNSOrders(orders);
        }
      } catch (error) {
        console.error("❌ IPNS fetch after create_order failed:", error);
      }
    });

    // Handle match requests
    this.pubsub.onMessage<MatchRequestMessage>("match_request", (message) => {
      this.handleMatchRequest(message);
    });

    // Handle order matches
    this.pubsub.onMessage<OrderMatchedMessage>(
      "garden_order_matched",
      (message) => {
        this.handleOrderMatched(message);
      }
    );

    // Handle destination swap init
    this.pubsub.onMessage<DestinationSwapInitMessage>(
      "destination_swap_init",
      (message) => {
        this.handleDestinationSwapInit(message);
      }
    );

    // Handle destination redeem
    this.pubsub.onMessage<DestinationRedeemUpdateMessage>(
      "destination_redeem_update",
      (message) => {
        this.handleDestinationRedeem(message);
      }
    );

    // Handle source init
    this.pubsub.onMessage<SourceInitMessage>("source_init", (message) => {
      this.handleSourceInit(message);
    });

    // Handle destination init
    this.pubsub.onMessage<DestinationInitMessage>(
      "destination_init",
      (message) => {
        this.handleDestinationInit(message);
      }
    );

    // Handle source redeem
    this.pubsub.onMessage<SourceRedeemMessage>("source_redeem", (message) => {
      this.handleSourceRedeem(message);
    });

    // Handle garden order matched
    this.pubsub.onMessage<OrderMatchedMessage>(
      "garden_order_matched",
      (message) => {
        this.handleOrderMatched(message);
      }
    );
  }

  // Create a new order
  async createOrder(
    pair: string,
    side: "buy" | "sell",
    sourceAmount: number,
    destinationAmount: number,
    expiresIn: number = 3600000, // 1 hour default
    sourceChain: string,
    sourceAsset: string = "0xE413743B51f3cC8b3ac24addf50D18fa138cB0Bb",
    sourceAssetId: string,
    destinationChain: string,
    destinationAsset: string,
    destinationAssetId: string,
    timelock: number = 115200,
    secretHash?: string,
    userAddress?: string
  ): Promise<string> {
    const orderId = generateOrderId();
    const createId = generateOrderId();

    // Generate secret hash if not provided
    const finalSecretHash = secretHash || generateOrderId().replace(/-/g, "");

    // Use user address if provided, otherwise use peer ID
    const userAddr = userAddress || this.peerId;

    // Create swap data structures
    const sourceSwap = this.createInitialSwapData(
      generateOrderId().replace(/-/g, ""),
      sourceChain,
      sourceAsset,
      sourceAmount.toString(),
      finalSecretHash,
      timelock,
      userAddr, // User's address
      true, // Source swap: user is initiator
      sourceAssetId
    );

    const destinationSwap = this.createInitialSwapData(
      generateOrderId().replace(/-/g, ""),
      destinationChain,
      destinationAsset,
      destinationAmount.toString(),
      finalSecretHash,
      timelock,
      userAddr, // User's address
      false, // Destination swap: user is redeemer
      destinationAssetId
    );

    // Calculate price for order display (destination amount / source amount)
    const price = destinationAmount / sourceAmount;

    const order: Order = {
      id: orderId,
      pair,
      side,
      amount: sourceAmount,
      price,
      status: "pending",
      createdAt: Date.now(),
      expiresAt: Date.now() + expiresIn,
      maker: this.peerId,
      create_id: createId,
      source_swap: sourceSwap,
      destination_swap: destinationSwap,
    };

    // Store order locally
    this.orders.set(orderId, order);

    // Publish to the network
    console.log(`📤 Publishing order to network: ${orderId}`);
    console.log(
      `📊 Connected peers before publish: ${this.pubsub.getConnectedPeersCount()}`
    );
    console.log(`🔗 Order includes swap data:`, {
      source_chain: sourceChain,
      destination_chain: destinationChain,
      secret_hash: finalSecretHash,
      timelock: timelock,
    });

    // Create the exact data structure you specified
    const rawSwapData = {
      source_swap: sourceSwap,
      destination_swap: destinationSwap,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      deleted_at: null,
      create_id: createId,
      // Add unique identifiers to prevent duplicate detection
      message_id: generateOrderId(),
      timestamp: Date.now(),
      nonce: Math.random().toString(36).substring(2, 15),
    };

    // Log the exact payload being broadcasted
    console.log(
      `📋 EXACT SWAP DATA STRUCTURE BEING BROADCASTED:`,
      JSON.stringify(rawSwapData, null, 2)
    );

    // Send the raw swap data directly instead of wrapped in orderbook message
    await this.pubsub.publishRawSwapData(rawSwapData);

    console.log(`✅ Created and published order: ${orderId}`);
    return orderId;
  }

  // Handle raw swap data from other peers
  private handleRawSwapData(rawSwapData: unknown): void {
    console.log(`📥 Received raw swap data:`, rawSwapData);
    console.log(`🆔 My peer ID: ${this.peerId}`);

    // Extract order information from the raw swap data
    const swapData = rawSwapData as any; // Type assertion for raw swap data
    const sourceSwap = swapData.source_swap;
    const destinationSwap = swapData.destination_swap;

    if (!sourceSwap || !destinationSwap) {
      console.log(`⚠️ Invalid swap data - missing source or destination swap`);
      return;
    }

    // Only store orders from other peers
    if (sourceSwap.peer_id !== this.peerId) {
      // Create a synthetic order from the swap data
      const orderId = generateOrderId(); // Generate a new order ID for display
      const openOrder: Order = {
        id: orderId,
        pair: `${sourceSwap.chain}/${destinationSwap.chain}`, // Create pair from chains
        side: "buy", // Default to buy, could be determined from swap data
        amount: parseFloat(sourceSwap.amount),
        price:
          parseFloat(destinationSwap.amount) / parseFloat(sourceSwap.amount),
        status: swapData.status || "pending",
        createdAt: new Date(sourceSwap.created_at).getTime(),
        expiresAt:
          new Date(sourceSwap.created_at).getTime() +
          sourceSwap.timelock * 1000,
        maker: sourceSwap.peer_id,
        create_id: swapData.create_id,
        source_swap: sourceSwap,
        destination_swap: destinationSwap,
      };

      this.openOrders.set(orderId, openOrder);
      console.log(`✅ Added order to open orders: ${orderId}`);
      console.log(`🔗 Order includes atomic swap data:`, {
        source_chain: sourceSwap.chain,
        destination_chain: destinationSwap.chain,
        secret_hash: sourceSwap.secret_hash,
        timelock: sourceSwap.timelock,
      });
    } else {
      console.log(`⏭️ Ignoring my own swap data`);
    }
  }

  // Handle match requests
  private handleMatchRequest(message: MatchRequestMessage): void {
    const { request } = message;

    // Store the match request
    this.matchRequests.set(message.id, message);

    // Check if this request is for one of our orders
    const ourOrder = this.orders.get(request.orderId);
    if (ourOrder && ourOrder.status === "pending") {
      // Validate the match request
      if (this.isValidMatchRequest(ourOrder, request)) {
        // Create a match response
        this.createMatchResponse(ourOrder, request, message.id);
      }
    }

    console.log(`Received match request for order: ${request.orderId}`);
  }

  // Validate if a match request is valid for an order
  private isValidMatchRequest(
    order: Order,
    request: MatchRequestMessage["request"]
  ): boolean {
    // Check if the order is still valid (not expired)
    if (order.expiresAt < Date.now()) {
      return false;
    }

    // Check if the requested amount is valid
    if (request.amount <= 0 || request.amount > order.amount) {
      return false;
    }

    // Check price constraints
    if (
      order.side === "buy" &&
      request.maxPrice &&
      request.maxPrice < order.price
    ) {
      return false;
    }

    if (
      order.side === "sell" &&
      request.minPrice &&
      request.minPrice > order.price
    ) {
      return false;
    }

    return true;
  }

  // Create and publish a match response
  private async createMatchResponse(
    order: Order,
    request: MatchRequestMessage["request"],
    matchRequestId: string
  ): Promise<void> {
    try {
      // Update order status
      order.status = "matched";
      order.matchedWith = request.requester;
      this.orders.set(order.id, order);

      // Publish match response
      const matchMessage: OrderMatchedMessage = {
        id: generateOrderId(),
        timestamp: Date.now(),
        sender: this.peerId,
        type: "garden_order_matched",
        match: {
          orderId: order.id,
          matchedOrderId: generateOrderId(), // Generate a new order ID for the match
          amount: request.amount,
          price: order.price,
          taker: request.requester,
          maker: this.peerId,
          matchRequestId: matchRequestId,
        },
      };

      await this.pubsub.publish(TOPICS.GARDEN_ORDER_MATCHED, matchMessage);
      console.log(`Created match response for order: ${order.id}`);
    } catch (error) {
      console.error("Failed to create match response:", error);
    }
  }

  // Request a match with an existing order
  async requestMatch(orderId: string): Promise<void> {
    // Find the order to get its details
    const order = this.openOrders.get(orderId);
    if (!order) {
      throw new Error(`Order ${orderId} not found`);
    }

    // Create the match request order with redeemer address
    const matchRequestOrder = {
      ...order,
      // Add redeemer information to the order
      redeemer: this.peerId,
      redeemer_address: "0x1234567890123456789012345678901234567890", // Example redeemer address
      match_requested_at: new Date().toISOString(),
      match_request_id: generateOrderId(),
    };

    // Broadcast the updated order to the match_request channel
    await this.pubsub.publishRawSwapData(
      matchRequestOrder,
      TOPICS.MATCH_REQUEST
    );
    console.log(
      `📤 Broadcasted match request order: ${orderId} with redeemer: ${this.peerId}`
    );
  }

  // Handle destination swap init
  private handleDestinationSwapInit(message: DestinationSwapInitMessage): void {
    const { swap } = message;

    // Create local swap record
    const localSwap: Swap = {
      id: swap.id,
      orderId: swap.sourceSwapId || "",
      maker: swap.responder,
      taker: this.peerId,
      amount: swap.amount,
      price: 0, // Will be set when order is matched
      status: "confirmed",
      createdAt: Date.now(),
      create_id: generateOrderId(),
      source_swap: {} as any, // Will be populated from order
      destination_swap: {} as any, // Will be populated from order
    };

    this.swaps.set(swap.id, localSwap);
    console.log(`Received destination swap init: ${swap.id}`);
  }

  // Handle destination redeem
  private handleDestinationRedeem(
    message: DestinationRedeemUpdateMessage
  ): void {
    const { redeem } = message;

    // Update order tracking with destination redeem CID
    updateOrderWithDestinationRedeem(
      redeem.create_id,
      redeem.destination_redeem_cid
    );

    // Find swap by create_id since the new message structure doesn't have swapId
    const swap = Array.from(this.swaps.values()).find(
      (s) => s.orderId === redeem.create_id
    );

    if (swap) {
      // Verify the secret matches the hash lock
      this.verifySecret(redeem.secret, "").then((isValid) => {
        if (isValid) {
          swap.status = "redeemed";
          this.swaps.set(swap.id, swap);

          // Update associated order
          const order = this.orders.get(swap.orderId);
          if (order) {
            order.status = "completed";
            this.orders.set(swap.orderId, order);
          }

          console.log(`Swap ${swap.id} redeemed successfully`);
        } else {
          console.error(`Invalid secret for swap ${swap.id}`);
        }
      });
    }

    console.log(
      `📥 Received destination redeem for order: ${redeem.create_id}`
    );
    console.log(`📋 Destination redeem CID: ${redeem.destination_redeem_cid}`);
  }

  // Handle source init
  private handleSourceInit(message: SourceInitMessage): void {
    const { init } = message;

    // Update order tracking with source init CID
    updateOrderWithSourceInit(init.create_id, init.source_init_cid);

    console.log(`📥 Received source init for order: ${init.create_id}`);
    console.log(`📋 Source init CID: ${init.source_init_cid}`);
  }

  // Handle destination init
  private handleDestinationInit(message: DestinationInitMessage): void {
    const { init } = message;

    // Update order tracking with destination init CID
    updateOrderWithDestinationInit(init.create_id, init.destination_init_cid);

    console.log(`📥 Received destination init for order: ${init.create_id}`);
    console.log(`📋 Destination init CID: ${init.destination_init_cid}`);
  }

  // Handle source redeem
  private handleSourceRedeem(message: SourceRedeemMessage): void {
    const { redeem } = message;

    // Update order tracking with source redeem CID
    updateOrderWithSourceRedeem(redeem.create_id, redeem.source_redeem_cid);

    console.log(`📥 Received source redeem for order: ${redeem.create_id}`);
    console.log(`📋 Source redeem CID: ${redeem.source_redeem_cid}`);
  }

  // Handle order matched
  private async handleOrderMatched(
    message: OrderMatchedMessage
  ): Promise<void> {
    const { match } = message;
    let orderData: any = null;
    try {
      console.log(
        `📥 Received order matched message for order: ${match.create_id}`
      );
      console.log(`📋 Order CID: ${match.order_cid}`);
      console.log(`📋 Source Initiator: ${match.source_initiator}`);
      console.log(`📋 Destination Initiator: ${match.destination_initiator}`);
      try {
        const orderResponse = await fetch(
          `http://10.67.22.68:5001/api/v0/cat?arg=${match.order_cid}&encoding=json`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
            },
            mode: "cors",
          }
        );
        
        if (orderResponse.ok) {
          orderData = await orderResponse.json();
          console.log(orderData);
        } else {
          console.log(`❌ Failed to fetch order ${match.order_cid}:`, orderResponse.status);
        }
      } catch (orderError) {
        console.log(`❌ Error fetching order ${match.order_cid}:`, orderError);
      }

      console.log(`📥 Retrieved order data from IPFS:`, orderData);

      // Check if current wallet address matches the source initiator
      // We need to get the current wallet address from the context
      // For now, we'll emit an event that the Swap component can listen to
      this.emitOrderMatchedEvent({
        orderData,
        sourceInitiator: match.source_initiator,
        destinationInitiator: match.destination_initiator,
        createId: match.create_id,
        orderCid: match.order_cid,
      });
    } catch (error) {
      console.error("Failed to handle order matched:", error);
    }
  }

  // Emit order matched event for components to listen to
  private emitOrderMatchedEvent(data: {
    orderData: any;
    sourceInitiator: string;
    destinationInitiator: string;
    createId: string;
    orderCid: string;
  }): void {
    // Create a custom event that components can listen to
    const event = new CustomEvent("orderMatched", {
      detail: data,
    });
    window.dispatchEvent(event);
  }

  // Redeem a swap (publish the secret)
  async redeemSwap(swapId: string, secret: string): Promise<void> {
    const swap = this.swaps.get(swapId);
    if (!swap) {
      throw new Error(`Swap ${swapId} not found`);
    }

    if (swap.status !== "confirmed") {
      throw new Error(`Swap ${swapId} is not in confirmed state`);
    }

    // Publish the redeem message
    await this.pubsub.publishDestinationRedeem(
      {
        swapId,
        secret,
        redeemer: this.peerId,
      },
      this.peerId
    );

    console.log(`Redeemed swap: ${swapId}`);
  }

  // Utility methods
  private generateSecret(): string {
    return generateOrderId();
  }

  private async hashSecret(secret: string): Promise<string> {
    const encoder = new TextEncoder();
    const data = encoder.encode(secret);
    const hashBuffer = await crypto.subtle.digest("SHA-256", data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  private async verifySecret(
    secret: string,
    hashLock: string
  ): Promise<boolean> {
    const computedHash = await this.hashSecret(secret);
    return computedHash === hashLock;
  }

  // Match an order
  async matchOrder(order: any, userAddress: string): Promise<void> {
    try {
      // Store the order's create_id for tracking
      if (order.create_id) {
        addOrderToTracking(order.create_id);
        console.log(
          `📝 Stored order create_id for tracking: ${order.create_id}`
        );
      }

      // Create the match order message
      const matchMessage: GardenMatchOrderMessage = {
        id: generateOrderId(),
        timestamp: Date.now(),
        sender: this.peerId,
        type: "garden_match_order",
        match: {
          order_cid: order.cid,
          source_redeemer: order.source_swap.redeemer || userAddress,
          destination_initiator:
            order.destination_swap.initiator || userAddress,
        },
      };

      // Publish the match order message
      await this.pubsub.publish(TOPICS.GARDEN_MATCH_ORDER, matchMessage.match);

      console.log(`📤 Published match order message for order: ${order.cid}`);
      console.log(`📋 Match order data:`, matchMessage.match);
    } catch (error) {
      console.error("Failed to publish match order:", error);
      throw error;
    }
  }

  // Source swap initiation
  async sourceInit(params: {
    oldCid: string;
    createId: string;
    txHash: string;
    blockNumber: string;
    timestamp: string;
    sourceInitCid?: string; // Made optional since we'll generate it
  }): Promise<void> {
    try {
      // Create the message first without the source_init_cid
      const message: SourceInitMessage = {
        id: generateOrderId(),
        timestamp: Date.now(),
        sender: this.peerId,
        type: "source_init",
        init: {
          old_cid: params.oldCid,
          create_id: params.createId,
          tx_hash: params.txHash,
          block_number: params.blockNumber,
          timestamp: params.timestamp,
          source_init_cid: "", // Will be updated after IPFS upload
        },
      };

      // Upload message to IPFS to get the CID
      const messageJson = JSON.stringify(message);
      const sourceInitCid = await this.ipfs.add(messageJson);

      // Update the message with the actual CID
      message.init.source_init_cid = sourceInitCid;

      // Now publish the message with the correct CID
      await this.pubsub.publish(TOPICS.SOURCE_INIT, message);
      console.log(
        `📤 Published source init message for order: ${params.createId}`
      );
      console.log(`📋 Source init CID: ${sourceInitCid}`);
    } catch (error) {
      console.error("Failed to publish source init:", error);
      throw error;
    }
  }

  // Destination swap initiation
  async destinationInit(params: {
    oldCid: string;
    createId: string;
    txHash: string;
    blockNumber: string;
    timestamp: string;
    destinationInitCid?: string; // Made optional since we'll generate it
  }): Promise<void> {
    try {
      // Get the source_init_cid from local storage using the create_id
      const orderTracking = getOrderTracking(params.createId);
      if (!orderTracking || !orderTracking.sourceInitCid) {
        throw new Error(
          `No source_init_cid found for order ${params.createId} in local storage`
        );
      }

      // Create the message first without the destination_init_cid
      const message: DestinationInitMessage = {
        id: generateOrderId(),
        timestamp: Date.now(),
        sender: this.peerId,
        type: "destination_init",
        init: {
          old_cid: params.oldCid,
          create_id: params.createId,
          tx_hash: params.txHash,
          block_number: params.blockNumber,
          timestamp: params.timestamp,
          source_init_cid: orderTracking.sourceInitCid,
          destination_init_cid: "", // Will be updated after IPFS upload
        },
      };

      // Upload message to IPFS to get the CID
      const messageJson = JSON.stringify(message);
      const destinationInitCid = await this.ipfs.add(messageJson);

      // Update the message with the actual CID
      message.init.destination_init_cid = destinationInitCid;

      // Now publish the message with the correct CID
      await this.pubsub.publish(TOPICS.DESTINATION_INIT, message);
      console.log(
        `📤 Published destination init message for order: ${params.createId}`
      );
      console.log(`📋 Destination init CID: ${destinationInitCid}`);
    } catch (error) {
      console.error("Failed to publish destination init:", error);
      throw error;
    }
  }

  // Source swap redemption
  async sourceRedeem(params: {
    oldCid: string;
    createId: string;
    txHash: string;
    blockNumber: string;
    timestamp: string;
    secret: string;
    sourceRedeemCid: string;
  }): Promise<void> {
    try {
      const message: SourceRedeemMessage = {
        id: generateOrderId(),
        timestamp: Date.now(),
        sender: this.peerId,
        type: "source_redeem",
        redeem: {
          old_cid: params.oldCid,
          create_id: params.createId,
          tx_hash: params.txHash,
          block_number: params.blockNumber,
          timestamp: params.timestamp,
          secret: params.secret,
          source_redeem_cid: params.sourceRedeemCid,
        },
      };

      await this.pubsub.publish(TOPICS.SOURCE_REDEEM, message);
      console.log(
        `📤 Published source redeem message for order: ${params.createId}`
      );
    } catch (error) {
      console.error("Failed to publish source redeem:", error);
      throw error;
    }
  }

  // Destination swap redemption
  async destinationRedeem(params: {
    oldCid: string;
    createId: string;
    txHash: string;
    blockNumber: string;
    timestamp: string;
    secret: string;
    destinationInitCid: string;
    destinationRedeemCid: string;
  }): Promise<void> {
    try {
      const message: DestinationRedeemUpdateMessage = {
        id: generateOrderId(),
        timestamp: Date.now(),
        sender: this.peerId,
        type: "destination_redeem_update",
        redeem: {
          old_cid: params.oldCid,
          create_id: params.createId,
          tx_hash: params.txHash,
          block_number: params.blockNumber,
          timestamp: params.timestamp,
          secret: params.secret,
          destination_init_cid: params.destinationInitCid,
          destination_redeem_cid: params.destinationRedeemCid,
        },
      };

      await this.pubsub.publish(TOPICS.DESTINATION_REDEEM_UPDATE, message);
      console.log(
        `📤 Published destination redeem message for order: ${params.createId}`
      );
    } catch (error) {
      console.error("Failed to publish destination redeem:", error);
      throw error;
    }
  }

  // Getters
  getOrders(): Order[] {
    return Array.from(this.orders.values());
  }

  getOpenOrders(): Order[] {
    return Array.from(this.openOrders.values());
  }

  getSwaps(): Swap[] {
    return Array.from(this.swaps.values());
  }

  getMatchRequests(): MatchRequestMessage[] {
    return Array.from(this.matchRequests.values());
  }

  getOrder(orderId: string): Order | undefined {
    return this.orders.get(orderId);
  }

  getOpenOrder(orderId: string): Order | undefined {
    return this.openOrders.get(orderId);
  }

  getSwap(swapId: string): Swap | undefined {
    return this.swaps.get(swapId);
  }

  getPeerId(): string {
    return this.peerId;
  }

  getConnectedPeersCount(): number {
    return this.pubsub.getConnectedPeersCount();
  }

  // Stop the service
  async stop(): Promise<void> {
    // Remove event listener
    window.removeEventListener(
      "ipns-orders-update",
      this.handleIPNSOrdersUpdate as EventListener
    );

    // Unsubscribe from all topics
    await this.pubsub.unsubscribe(TOPICS.GARDEN_CREATE_ORDER);
    await this.pubsub.unsubscribe(TOPICS.MATCH_REQUEST);
    await this.pubsub.unsubscribe(TOPICS.GARDEN_MATCH_ORDER);
    await this.pubsub.unsubscribe(TOPICS.DESTINATION_SWAP_INIT);
    await this.pubsub.unsubscribe(TOPICS.DESTINATION_REDEEM);

    console.log("Orderbook service stopped");
  }
}
