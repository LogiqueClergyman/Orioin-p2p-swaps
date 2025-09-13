import { type Libp2p } from "libp2p";
import {
  type OrderbookMessage,
  type CreateOrderMessage,
  type MatchRequestMessage,
  type SourceSwapInitMessage,
  type DestinationRedeemMessage,
  TOPICS,
} from "../types/messages";
// Generate a 32-byte hex string (64 characters) for message IDs
function generateMessageId(): string {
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
  async publish(topic: string, message: any): Promise<void> {
    if (!this.libp2p) {
      throw new Error("Libp2p not initialized");
    }

    try {
      const messageData = new TextEncoder().encode(JSON.stringify(message));

      // Log the raw data being sent over the network
      console.log(`🌐 NETWORK: Publishing to topic "${topic}"`);
      console.log(`🌐 RAW MESSAGE DATA (bytes):`, messageData);
      console.log(
        `🌐 RAW MESSAGE DATA (string):`,
        new TextDecoder().decode(messageData)
      );

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (this.libp2p.services.pubsub as any).publish(topic, messageData);
      console.log(
        `✅ Successfully published message to topic ${topic}:`,
        message
      );
    } catch (error) {
      console.error(`❌ Failed to publish message to topic ${topic}:`, error);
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
      const messageData = JSON.parse(messageStr);

      console.log(`📨 Received message on topic ${topic}:`, messageData);

      // Check if this is a raw swap data message (no type field)
      if (
        !messageData.type &&
        (topic === TOPICS.GARDEN_CREATE_ORDER || topic === TOPICS.MATCH_REQUEST)
      ) {
        console.log(`📨 Raw swap data received on ${topic}`);
        // Call handlers for raw swap data
        const handlers = this.messageHandlers.get("raw_swap_data");
        if (handlers) {
          console.log(`📨 Found ${handlers.size} handlers for raw swap data`);
          handlers.forEach((handler) => {
            try {
              handler(messageData);
            } catch (error) {
              console.error(`Error in raw swap data handler:`, error);
            }
          });
        } else {
          console.log(`⚠️ No handlers found for raw swap data`);
        }
        return;
      }

      // Check if this is a garden_order_matched message without type field
      if (
        !messageData.type &&
        topic === TOPICS.GARDEN_ORDER_MATCHED &&
        messageData.create_id &&
        messageData.order_cid &&
        messageData.source_initiator &&
        messageData.destination_initiator
      ) {
        console.log(`📨 Raw garden_order_matched data received`);
        // Wrap the message with the proper structure
        const wrappedMessage = {
          id: generateOrderId(),
          timestamp: Date.now(),
          sender: "unknown",
          type: "garden_order_matched",
          match: messageData,
        };

        // Call handlers for garden_order_matched
        const handlers = this.messageHandlers.get("garden_order_matched");
        if (handlers) {
          console.log(
            `📨 Found ${handlers.size} handlers for garden_order_matched`
          );
          handlers.forEach((handler) => {
            try {
              handler(wrappedMessage);
            } catch (error) {
              console.error(`Error in garden_order_matched handler:`, error);
            }
          });
        } else {
          console.log(`⚠️ No handlers found for garden_order_matched`);
        }
        return;
      }

      // Handle regular orderbook messages
      const message: OrderbookMessage = messageData;
      console.log(`📨 Regular message type:`, message.type);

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
      id: generateMessageId(),
      timestamp: Date.now(),
      sender,
      type: "garden_create_order",
      order,
    };

    // Log the exact message being sent over the network
    console.log(
      `📡 PUBSUB: Sending CreateOrderMessage to topic "${TOPICS.GARDEN_CREATE_ORDER}"`
    );
    console.log(
      `📡 COMPLETE MESSAGE PAYLOAD:`,
      JSON.stringify(message, null, 2)
    );

    await this.publish(TOPICS.GARDEN_CREATE_ORDER, message);
  }

  async publishMatchRequest(
    request: MatchRequestMessage["request"],
    sender: string
  ): Promise<void> {
    const message: MatchRequestMessage = {
      id: generateMessageId(),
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
      id: generateMessageId(),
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
      id: generateMessageId(),
      timestamp: Date.now(),
      sender,
      type: "destination_redeem",
      redeem,
    };
    await this.publish(TOPICS.DESTINATION_REDEEM, message);
  }

  // Publish raw swap data directly (exact structure as specified)
  async publishRawSwapData(
    rawSwapData: any,
    topic: string = TOPICS.GARDEN_CREATE_ORDER
  ): Promise<void> {
    if (!this.libp2p) {
      throw new Error("Libp2p not initialized");
    }

    try {
      // Ensure the data is unique by adding a timestamp
      const uniqueData = {
        ...rawSwapData,
        publish_timestamp: Date.now(),
        publish_nonce: Math.random().toString(36).substring(2, 15),
      };

      const messageData = new TextEncoder().encode(JSON.stringify(uniqueData));

      // Log the exact raw data being sent
      console.log(
        `🌐 RAW SWAP DATA BEING SENT:`,
        new TextDecoder().decode(messageData)
      );
      console.log(`🌐 Message size:`, messageData.length, "bytes");

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (this.libp2p.services.pubsub as any).publish(topic, messageData);
      console.log(`✅ Successfully published raw swap data to topic ${topic}`);
    } catch (error) {
      console.error(`❌ Failed to publish raw swap data:`, error);
      console.error(`❌ Error details:`, {
        name: error.name,
        message: error.message,
        stack: error.stack,
      });
      throw error;
    }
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
