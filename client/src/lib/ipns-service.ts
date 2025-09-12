import { ipfsService } from "./ipfs";
import { CID } from "multiformats/cid";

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
    "k51qzi5uqu5dgmouvd2n2jtpspaqtdyrfn3qcxx0ammwkcypzpj4i35g455oee";

  constructor() {}

  // Start polling for updates
  startPolling(intervalMs: number = 10000): void {
    if (this.isPolling) {
      console.log("IPNS polling already active");
      return;
    }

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

  // Fetch orders from IPNS
  async fetchOrders(): Promise<void> {
    console.log("🚀 ===== IPNS FETCH STARTED =====");
    try {
      const helia = ipfsService.getHelia();
      if (!helia) {
        console.log("❌ HELIA NOT AVAILABLE - Cannot fetch IPNS");
        return;
      }

      console.log(`🔍 FETCHING IPNS RECORD: ${this.IPNS_KEY}`);

      // Resolve IPNS to get the latest CID
      const ipns = await import("@helia/ipns");
      // Import DNS resolver
      const { dns } = await import("@multiformats/dns");

      const components = {
        datastore: helia.datastore,
        routing: helia.libp2p as any,
        dns: dns(),
        logger: helia.libp2p.logger,
      };
      const ipnsInstance = ipns.ipns(components);

      console.log("⏳ Resolving IPNS...");
      console.log(`🔑 Attempting to resolve IPNS key: ${this.IPNS_KEY}`);

      const peers = helia.libp2p.getPeers();
      console.log(`📋 Peer list:`, peers);
      peers.forEach((peer, index) => {
        console.log(`   Peer ${index + 1}: ${peer.toString()}`);
      });

      // Check if we're connected to the IPNS record owner
      //   const targetPeerId = this.IPNS_KEY;
      //   const isConnectedToTarget = peers.some(
      //     (peer) => peer.toString() === targetPeerId
      //   );
      //   console.log(
      //     `🎯 Connected to IPNS record owner (${targetPeerId}):`,
      //     isConnectedToTarget
      //   );

      let resolved;
      const { peerIdFromString } = await import("@libp2p/peer-id");
      const peerId = peerIdFromString(this.IPNS_KEY);
      const publicKey = peerId.publicKey;

      console.log(`🔍 Peer ID parsed:`, peerId.toString());
      console.log(`🔑 Public key type:`, publicKey.type);
      console.log(
        `🔑 Public key multihash:`,
        publicKey.toMultihash().toString()
      );

      try {
        // Try Helia IPNS resolve first
        console.log(
          `🔍 Attempting Helia IPNS resolve with public key: ${this.IPNS_KEY}`
        );
        resolved = await ipnsInstance.resolve(publicKey as any);
        console.log(`✅ IPNS RESOLVED TO CID: ${resolved}`);
      } catch (resolveError) {
        console.error(`❌ Helia IPNS RESOLUTION FAILED:`, resolveError);

        // Try to force the IPNS record to propagate by requesting it from connected peers
        try {
          console.log("🔄 Attempting to find IPNS record in network...");
          // This might trigger the record to be fetched from your IPFS node
          await new Promise((resolve) => setTimeout(resolve, 2000)); // Wait 2 seconds
          console.log("🔄 Retrying IPNS resolve after propagation attempt...");
          resolved = await ipnsInstance.resolve(publicKey as any);
          console.log(`✅ IPNS RESOLVED TO CID (after retry): ${resolved}`);
        } catch (retryError) {
          console.error(
            `❌ IPNS RESOLUTION STILL FAILED after retry:`,
            retryError
          );
          console.log("🔄 Trying HTTP API fallback...");

          // Fallback to HTTP API since curl works
          try {
            const response = await fetch(
              `http://10.67.22.68:5001/api/v0/resolve?arg=/ipns/${this.IPNS_KEY}&encoding=json&stream-channels=true`,
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Accept: "application/json",
                },
                mode: "cors",
              }
            );
            // console.log("Response:", response);
            if (response.ok) {
              const result = await response.json();
              console.log("Response result:", result);
              const cidPath = result.Path;
              const cid = cidPath.replace("/ipfs/", "");
              console.log(`✅ HTTP API RESOLVED TO CID: ${cid}`);

              // Create a mock resolved object
              resolved = { toString: () => cid };
            } else {
              throw new Error(`HTTP API failed: ${response.status}`);
            }
          } catch (httpError) {
            console.error(`❌ HTTP API RESOLUTION FAILED:`, httpError);
            console.log("💡 HTTP API Issues:");
            console.log(
              "   - 403 Forbidden suggests CORS or authentication issues"
            );
            console.log(
              "   - Configure your IPFS node to allow browser requests"
            );
            console.log("   - Or use a proxy to bypass CORS restrictions");
            console.log(
              "🔄 Emitting empty orders update (no IPNS data available)"
            );
            this.emitOrdersUpdate([]);
            return;
          }
        }

        // Fetch the content from IPFS
        console.log("⏳ Fetching content from IPFS...");
        const content = await this.fetchIPFSContent(
          "Qmd6hp592wk2mNpCQ9uSgdxJNemJJiSBowkdbfYQ6WzjV2" as string
        );

        if (content) {
          console.log(
            `📄 CONTENT RECEIVED (${content.length} bytes):`,
            content
          );

          // Try to parse as JSON first
          try {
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
          } catch (parseError) {
            console.log("📁 Content is not JSON, treating as MFS data");
            console.log("🔍 MFS Content:", content);

            // Handle MFS data - it might be a directory listing or file content
            // For now, let's try to extract order information from the MFS data
            await this.processMFSData(content);
          }
        } else {
          console.log("❌ NO CONTENT RECEIVED FROM IPFS");
        }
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

      // Use HTTP API to fetch content since CID parsing is problematic
      console.log("⏳ Fetching content via HTTP API...");

      // Use Helia's blockstore to get the content
      console.log("⏳ Fetching content via Helia blockstore...");

      // Parse the CID properly
      const cidObj = CID.parse(cid);
      console.log(`✅ CID PARSED: ${cidObj.toString()}`);

      // Get the block from Helia's blockstore
      const block = await helia.blockstore.get(cidObj);
      console.log(`📦 Block received: ${block.length} bytes`);

      // Convert to string
      const content = new TextDecoder().decode(block);
      console.log(`✅ IPFS CONTENT FETCHED VIA HELIA: ${content.length} bytes`);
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

  // Process MFS data
  private async processMFSData(content: string): Promise<void> {
    console.log("🔄 ===== PROCESSING MFS DATA =====");
    console.log("📁 MFS Content Type:", typeof content);
    console.log("📁 MFS Content Length:", content.length);

    // The MFS data appears to be binary/encoded data
    // Let's try to extract readable information from it
    console.log("🔍 MFS Data Structure:", content);

    // Look for "orders.json" in the content - this suggests there's a file reference
    if (content.includes("orders.json")) {
      console.log("📄 Found orders.json reference in MFS data");

      // Try to fetch the orders.json file directly
      // The CID might be embedded in the MFS data or we might need to construct it
      try {
        // For now, let's try a common approach - the orders.json might be at a predictable path
        // or we might need to parse the MFS structure more carefully

        // Let's try to fetch orders.json from the same directory
        const ordersContent = await this.fetchIPFSContent(
          "Qmd6hp592wk2mNpCQ9uSgdxJNemJJiSBowkdbfYQ6WzjV2/orders.json"
        );

        if (ordersContent) {
          console.log("✅ Successfully fetched orders.json content");
          // Try to parse as JSON
          try {
            const ordersData = JSON.parse(ordersContent);
            console.log("📊 Orders data parsed:", ordersData);
            this.emitOrdersUpdate(ordersData);
            return;
          } catch (parseError) {
            console.log("❌ Failed to parse orders.json as JSON:", parseError);
          }
        }
      } catch (fetchError) {
        console.log("❌ Failed to fetch orders.json:", fetchError);
      }
    }

    console.log(
      "⚠️ MFS data processing - no orders.json found or failed to fetch"
    );
    console.log("🔄 Emitting empty orders update");
    this.emitOrdersUpdate([]);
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
