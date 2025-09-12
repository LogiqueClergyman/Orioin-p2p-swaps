import { type Libp2p } from "libp2p";
import {
  type OrderbookMessage,
  type CreateOrderMessage,
  type MatchRequestMessage,
  type SourceSwapInitMessage,
  type DestinationRedeemMessage,
  TOPICS,
} from "../types/messages";

export type MessageHandler<T extends OrderbookMessage> = (message: T) => void;

export class PubSubService {
  private libp2p: Libp2p | null = null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private messageHandlers: Map<string, Set<MessageHandler<any>>> = new Map();
  private isSubscribed = false;

  constructor(libp2p: Libp2p) {
    this.libp2p = libp2p;
  }

  // Subscribe to a topic
  async subscribe(topic: string): Promise<void> {
    if (!this.libp2p) {
      throw new Error("Libp2p not initialized");
    }

    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (this.libp2p.services.pubsub as any).subscribe(topic);
      console.log(`Subscribed to topic: ${topic}`);

      // Set up message handler for this topic
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (this.libp2p.services.pubsub as any).addEventListener(
        "message",
        (event: any) => {
          if (event.detail.topic === topic) {
            this.handleMessage(topic, event.detail.data);
          }
        }
      );
    } catch (error) {
      console.error(`Failed to subscribe to topic ${topic}:`, error);
      throw error;
    }
  }

  // Unsubscribe from a topic
  async unsubscribe(topic: string): Promise<void> {
    if (!this.libp2p) {
      throw new Error("Libp2p not initialized");
    }

    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (this.libp2p.services.pubsub as any).unsubscribe(topic);
      console.log(`Unsubscribed from topic: ${topic}`);
    } catch (error) {
      console.error(`Failed to unsubscribe from topic ${topic}:`, error);
      throw error;
    }
  }

  // Publish a message to a topic
  async publish(topic: string, message: OrderbookMessage): Promise<void> {
    if (!this.libp2p) {
      throw new Error("Libp2p not initialized");
    }

    try {
      const messageData = new TextEncoder().encode(JSON.stringify(message));
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (this.libp2p.services.pubsub as any).publish(topic, messageData);
      console.log(`Published message to topic ${topic}:`, message.type);
    } catch (error) {
      console.error(`Failed to publish message to topic ${topic}:`, error);
      throw error;
    }
  }

  // Register a message handler for a specific message type
  onMessage<T extends OrderbookMessage>(
    messageType: string,
    handler: MessageHandler<T>
  ): void {
    if (!this.messageHandlers.has(messageType)) {
      this.messageHandlers.set(messageType, new Set());
    }
    this.messageHandlers.get(messageType)!.add(handler);
  }

  // Remove a message handler
  offMessage<T extends OrderbookMessage>(
    messageType: string,
    handler: MessageHandler<T>
  ): void {
    const handlers = this.messageHandlers.get(messageType);
    if (handlers) {
      handlers.delete(handler);
    }
  }

  // Handle incoming messages
  private handleMessage(topic: string, data: Uint8Array): void {
    try {
      const messageStr = new TextDecoder().decode(data);
      const message: OrderbookMessage = JSON.parse(messageStr);

      console.log(`📨 Received message on topic ${topic}:`, message.type);
      console.log(`📨 Message content:`, message);

      // Call registered handlers for this message type
      const handlers = this.messageHandlers.get(message.type);
      if (handlers) {
        console.log(`📨 Found ${handlers.size} handlers for ${message.type}`);
        handlers.forEach((handler) => {
          try {
            handler(message);
          } catch (error) {
            console.error(
              `Error in message handler for ${message.type}:`,
              error
            );
          }
        });
      } else {
        console.log(`⚠️ No handlers found for message type: ${message.type}`);
      }
    } catch (error) {
      console.error(`Failed to parse message from topic ${topic}:`, error);
    }
  }

  // Convenience methods for specific message types
  async publishCreateOrder(
    order: CreateOrderMessage["order"],
    sender: string
  ): Promise<void> {
    const message: CreateOrderMessage = {
      id: crypto.randomUUID(),
      timestamp: Date.now(),
      sender,
      type: "garden_create_order",
      order,
    };
    await this.publish(TOPICS.GARDEN_CREATE_ORDER, message);
  }

  async publishMatchRequest(
    request: MatchRequestMessage["request"],
    sender: string
  ): Promise<void> {
    const message: MatchRequestMessage = {
      id: crypto.randomUUID(),
      timestamp: Date.now(),
      sender,
      type: "match_request",
      request,
    };
    await this.publish(TOPICS.MATCH_REQUEST, message);
  }

  async publishSourceSwapInit(
    swap: SourceSwapInitMessage["swap"],
    sender: string
  ): Promise<void> {
    const message: SourceSwapInitMessage = {
      id: crypto.randomUUID(),
      timestamp: Date.now(),
      sender,
      type: "source_swap_init",
      swap,
    };
    await this.publish(TOPICS.SOURCE_SWAP_INIT, message);
  }

  async publishDestinationRedeem(
    redeem: DestinationRedeemMessage["redeem"],
    sender: string
  ): Promise<void> {
    const message: DestinationRedeemMessage = {
      id: crypto.randomUUID(),
      timestamp: Date.now(),
      sender,
      type: "destination_redeem",
      redeem,
    };
    await this.publish(TOPICS.DESTINATION_REDEEM, message);
  }

  // Get connected peers count
  getConnectedPeersCount(): number {
    return this.libp2p?.getPeers()?.length || 0;
  }

  // Get peer ID
  getPeerId(): string {
    return this.libp2p?.peerId.toString() || "";
  }
}
