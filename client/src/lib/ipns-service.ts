import { ipfsService } from "./ipfs";

export interface IPNSOrder {
  cid: string;
  timestamp: number;
}

export interface IPNSRecord {
  open_orders: IPNSOrder[];
  matched_orders: IPNSOrder[];
  last_updated: number;
}

export class IPNSService {
  private pollingInterval: NodeJS.Timeout | null = null;
  private isPolling = false;
  private lastUpdateTime = 0;

  // IPNS key for the orderbook (this would be provided by your validator node)
  private readonly IPNS_KEY =
    "k51qzi5uqu5didfrf1nya1aoa5ch3x94zbrv4q6txllh2f35m7ki1ikumi4mur";

  constructor() {}

  // Start polling for updates
  startPolling(intervalMs: number = 10000): void {
    if (this.isPolling) {
      console.log("IPNS polling already active");
      return;
    }

    console.log(`🔄 Starting IPNS polling every ${intervalMs}ms`);
    this.isPolling = true;

    // Initial fetch
    this.fetchOrders().catch(console.error);

    // Set up polling interval
    this.pollingInterval = setInterval(() => {
      this.fetchOrders().catch(console.error);
    }, intervalMs);
  }

  // Stop polling
  stopPolling(): void {
    if (this.pollingInterval) {
      clearInterval(this.pollingInterval);
      this.pollingInterval = null;
    }
    this.isPolling = false;
    console.log("🛑 Stopped IPNS polling");
  }

  // Fetch orders from IPNS using delegated routing
  async fetchOrders(): Promise<void> {
    console.log("🚀 ===== IPNS FETCH STARTED =====");
    try {
      console.log(`🔍 FETCHING IPNS RECORD: ${this.IPNS_KEY}`);

      // Use verified-fetch with delegated routing to your local Kubo node
      const { verifiedFetch } = await import(
        "https://esm.sh/@helia/verified-fetch?bundle-deps"
      );

      // Create a custom verified-fetch instance with delegated routing to your Kubo node
      const customVerifiedFetch = await verifiedFetch.create({
        routers: [
          // Use your local Kubo node's delegated routing endpoint
          "http://10.67.22.68:8080", // Your Kubo node's delegated routing endpoint
        ],
      });

      const ipnsUrl = `ipns://${this.IPNS_KEY}`;
      console.log(`🌐 Fetching from IPNS URL: ${ipnsUrl}`);
      console.log(`🔗 Using delegated routing to: http://10.67.22.68:8080`);

      const response = await customVerifiedFetch(ipnsUrl);
      console.log(`✅ IPNS FETCH SUCCESSFUL - Status: ${response.status}`);

      if (response.ok) {
        const content = await response.text();
        console.log(`📄 CONTENT RECEIVED (${content.length} bytes):`, content);

        const ipnsRecord: IPNSRecord = JSON.parse(content);
        console.log(`📊 IPNS RECORD PARSED:`, ipnsRecord);

        // Check if we have new data
        if (ipnsRecord.last_updated > this.lastUpdateTime) {
          console.log(
            `🆕 NEW DATA FOUND - Processing ${ipnsRecord.open_orders.length} orders`
          );
          this.lastUpdateTime = ipnsRecord.last_updated;
          this.processOrders(ipnsRecord);
        } else {
          console.log("📋 NO NEW UPDATES - Same timestamp as last fetch");
        }
      } else {
        console.log(`❌ IPNS FETCH FAILED - Status: ${response.status}`);
        this.emitOrdersUpdate([]);
      }
    } catch (error) {
      console.error("❌ IPNS FETCH FAILED:", error);
      // Emit empty orders update on error
      this.emitOrdersUpdate([]);
    }
    console.log("🏁 ===== IPNS FETCH COMPLETED =====");
  }

  // Fetch content from IPFS using CID
  private async fetchIPFSContent(cid: string): Promise<string | null> {
    try {
      const helia = ipfsService.getHelia();
      if (!helia) {
        throw new Error("Helia not available");
      }

      console.log(`📥 FETCHING IPFS CONTENT: ${cid}`);

      // Import CID and convert string to CID object
      const { CID } = await import("multiformats/cid");
      const cidObj = CID.parse(cid);

      // Fetch the content
      console.log("⏳ Reading chunks from IPFS...");
      const chunks = [];
      for await (const chunk of helia.cat(cidObj)) {
        chunks.push(chunk);
        console.log(`📦 Chunk received: ${chunk.length} bytes`);
      }

      const content = new TextDecoder().decode(new Uint8Array(chunks.flat()));
      console.log(`✅ IPFS CONTENT FETCHED: ${content.length} bytes`);
      console.log(`📄 RAW CONTENT:`, content);

      return content;
    } catch (error) {
      console.error(`❌ IPFS FETCH FAILED for ${cid}:`, error);
      return null;
    }
  }

  // Fetch individual order from IPFS
  async fetchOrder(cid: string): Promise<any | null> {
    try {
      const content = await this.fetchIPFSContent(cid);
      if (content) {
        return JSON.parse(content);
      }
      return null;
    } catch (error) {
      console.error(`❌ Failed to fetch order ${cid}:`, error);
      return null;
    }
  }

  // Process orders from IPNS record
  private async processOrders(ipnsRecord: IPNSRecord): Promise<void> {
    console.log(`🔄 ===== PROCESSING ORDERS =====`);
    console.log(
      `📊 IPNS Record has ${ipnsRecord.open_orders.length} open orders`
    );

    // Fetch all open orders
    const openOrders = [];
    for (let i = 0; i < ipnsRecord.open_orders.length; i++) {
      const orderRef = ipnsRecord.open_orders[i];
      console.log(
        `📥 Fetching order ${i + 1}/${ipnsRecord.open_orders.length}: ${
          orderRef.cid
        }`
      );
      const order = await this.fetchOrder(orderRef.cid);
      if (order) {
        openOrders.push(order);
        console.log(`✅ Order ${i + 1} fetched successfully`);
      } else {
        console.log(`❌ Order ${i + 1} failed to fetch`);
      }
    }

    console.log(
      `🎯 FINAL RESULT: ${openOrders.length} orders ready for display`
    );
    console.log(`📋 ORDERS TO DISPLAY:`, openOrders);

    // Emit event with the fetched orders
    this.emitOrdersUpdate(openOrders);
    console.log(`📡 Orders update event emitted`);
  }

  // Emit orders update event
  private emitOrdersUpdate(orders: any[]): void {
    const event = new CustomEvent("ipns-orders-update", {
      detail: { orders },
    });
    window.dispatchEvent(event);
  }

  // Get current polling status
  isPollingActive(): boolean {
    return this.isPolling;
  }

  // Get last update time
  getLastUpdateTime(): number {
    return this.lastUpdateTime;
  }
}

// Singleton instance
export const ipnsService = new IPNSService();
