import { PubSubService } from "./pubsub";
import {
  type Order,
  type Swap,
  type CreateOrderMessage,
  type MatchRequestMessage,
  type OrderMatchedMessage,
  type DestinationSwapInitMessage,
  type DestinationRedeemMessage,
  TOPICS,
} from "../types/messages";

export class OrderbookService {
  private pubsub: PubSubService;
  private orders: Map<string, Order> = new Map();
  private swaps: Map<string, Swap> = new Map();
  private openOrders: Map<string, Order> = new Map(); // Orders from other peers
  private matchRequests: Map<string, MatchRequestMessage> = new Map();
  private peerId: string = "";

  constructor(pubsub: PubSubService) {
    this.pubsub = pubsub;
    this.peerId = pubsub.getPeerId();
    this.setupMessageHandlers();
  }

  // Initialize the service and subscribe to topics
  async initialize(): Promise<void> {
    try {
      // Subscribe to all relevant topics
      await this.pubsub.subscribe(TOPICS.GARDEN_CREATE_ORDER);
      await this.pubsub.subscribe(TOPICS.MATCH_REQUEST);
      await this.pubsub.subscribe(TOPICS.GARDEN_ORDER_MATCHED);
      await this.pubsub.subscribe(TOPICS.DESTINATION_SWAP_INIT);
      await this.pubsub.subscribe(TOPICS.DESTINATION_REDEEM);

      console.log("Orderbook service initialized");
    } catch (error) {
      console.error("Failed to initialize orderbook service:", error);
      throw error;
    }
  }

  // Set up message handlers
  private setupMessageHandlers(): void {
    // Handle new orders from other peers
    this.pubsub.onMessage<CreateOrderMessage>(
      "garden_create_order",
      (message) => {
        this.handleNewOrder(message);
      }
    );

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
    this.pubsub.onMessage<DestinationRedeemMessage>(
      "destination_redeem",
      (message) => {
        this.handleDestinationRedeem(message);
      }
    );
  }

  // Create a new order
  async createOrder(
    pair: string,
    side: "buy" | "sell",
    amount: number,
    price: number,
    expiresIn: number = 3600000 // 1 hour default
  ): Promise<string> {
    const orderId = crypto.randomUUID();
    const order: Order = {
      id: orderId,
      pair,
      side,
      amount,
      price,
      status: "pending",
      createdAt: Date.now(),
      expiresAt: Date.now() + expiresIn,
      maker: this.peerId,
    };

    // Store order locally
    this.orders.set(orderId, order);

    // Publish to the network
    console.log(`📤 Publishing order to network: ${orderId}`);
    console.log(
      `📊 Connected peers before publish: ${this.pubsub.getConnectedPeersCount()}`
    );

    await this.pubsub.publishCreateOrder(order, this.peerId);

    console.log(`✅ Created and published order: ${orderId}`);
    return orderId;
  }

  // Handle new orders from other peers
  private handleNewOrder(message: CreateOrderMessage): void {
    const { order } = message;

    console.log(`📥 Received order message: ${order.id} from ${order.maker}`);
    console.log(`🆔 My peer ID: ${this.peerId}`);

    // Only store orders from other peers
    if (order.maker !== this.peerId) {
      const openOrder: Order = {
        id: order.id,
        pair: order.pair,
        side: order.side,
        amount: order.amount,
        price: order.price,
        status: "pending",
        createdAt: Date.now(),
        expiresAt: order.expiresAt,
        maker: order.maker,
      };

      this.openOrders.set(order.id, openOrder);
      console.log(`✅ Added order to open orders: ${order.id}`);
    } else {
      console.log(`⏭️ Ignoring my own order: ${order.id}`);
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
        id: crypto.randomUUID(),
        timestamp: Date.now(),
        sender: this.peerId,
        type: "garden_order_matched",
        match: {
          orderId: order.id,
          matchedOrderId: crypto.randomUUID(), // Generate a new order ID for the match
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
  async requestMatch(
    orderId: string,
    amount: number,
    maxPrice?: number,
    minPrice?: number
  ): Promise<void> {
    const request: MatchRequestMessage["request"] = {
      orderId,
      requester: this.peerId,
      amount,
      maxPrice,
      minPrice,
    };

    await this.pubsub.publishMatchRequest(request, this.peerId);
    console.log(`Requested match for order: ${orderId}`);
  }

  // Handle incoming order match
  private handleOrderMatched(message: OrderMatchedMessage): void {
    const { match } = message;

    // Update the matched order
    const order = this.orders.get(match.orderId);
    if (order) {
      order.status = "matched";
      order.matchedWith = match.matchedOrderId;
      this.orders.set(match.orderId, order);

      console.log(
        `Order ${match.orderId} matched with ${match.matchedOrderId}`
      );

      // Initiate swap if this is our order
      if (order.maker === this.peerId) {
        this.initiateSwap(order, match);
      }
    }
  }

  // Initiate a swap
  private async initiateSwap(
    order: Order,
    match: OrderMatchedMessage["match"]
  ): Promise<void> {
    const swapId = crypto.randomUUID();
    const secret = this.generateSecret();
    const hashLock = await this.hashSecret(secret);

    const swap: Swap = {
      id: swapId,
      orderId: order.id,
      amount: match.amount,
      asset: order.pair.split("/")[0], // Extract base asset
      status: "initiated",
      hashLock,
      timeLock: Date.now() + 3600000, // 1 hour
      counterparty: match.taker,
      createdAt: Date.now(),
    };

    // Store swap locally
    this.swaps.set(swapId, swap);

    // Update order status
    order.status = "swapping";
    this.orders.set(order.id, order);

    // Publish source swap init
    await this.pubsub.publishSourceSwapInit(
      {
        id: swapId,
        orderId: order.id,
        amount: match.amount,
        asset: swap.asset,
        destination: match.taker,
        hashLock,
        timeLock: swap.timeLock,
        initiator: this.peerId,
      },
      this.peerId
    );

    console.log(`Initiated swap: ${swapId}`);
  }

  // Handle destination swap init
  private handleDestinationSwapInit(message: DestinationSwapInitMessage): void {
    const { swap } = message;

    // Create local swap record
    const localSwap: Swap = {
      id: swap.id,
      orderId: swap.sourceSwapId,
      amount: swap.amount,
      asset: swap.asset,
      status: "confirmed",
      hashLock: swap.hashLock,
      timeLock: swap.timeLock,
      counterparty: swap.responder,
      createdAt: Date.now(),
    };

    this.swaps.set(swap.id, localSwap);
    console.log(`Received destination swap init: ${swap.id}`);
  }

  // Handle destination redeem
  private handleDestinationRedeem(message: DestinationRedeemMessage): void {
    const { redeem } = message;
    const swap = this.swaps.get(redeem.swapId);

    if (swap) {
      // Verify the secret matches the hash lock
      this.verifySecret(redeem.secret, swap.hashLock).then((isValid) => {
        if (isValid) {
          swap.status = "redeemed";
          swap.secret = redeem.secret;
          this.swaps.set(redeem.swapId, swap);

          // Update associated order
          const order = this.orders.get(swap.orderId);
          if (order) {
            order.status = "completed";
            this.orders.set(swap.orderId, order);
          }

          console.log(`Swap ${redeem.swapId} redeemed successfully`);
        } else {
          console.error(`Invalid secret for swap ${redeem.swapId}`);
        }
      });
    }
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
    return crypto.randomUUID();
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
}
