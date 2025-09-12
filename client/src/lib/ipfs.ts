import { createHelia } from "helia";
import { gossipsub } from "@chainsafe/libp2p-gossipsub";
import { yamux } from "@chainsafe/libp2p-yamux";
import { noise } from "@chainsafe/libp2p-noise";
import { identify } from "@libp2p/identify";
import { webSockets } from "@libp2p/websockets";
import { bootstrap } from "@libp2p/bootstrap";
import { createLibp2p, type Libp2p } from "libp2p";

// Bootstrap nodes for IPFS network discovery
const BOOTSTRAP_NODES = [
  // Your custom IPFS node (prioritized) - WebSocket for browser compatibility
  "/ip4/10.67.22.68/tcp/4002/ws/p2p/12D3KooWGTXcC5oWxg2JtW7nKDrLvcpEunVFWsZCKRan7k25hLx7",
];

export class IPFSService {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private helia: any = null;
  private libp2p: Libp2p | null = null;
  private isConnected = false;

  async initialize(): Promise<void> {
    try {
      // Create libp2p instance with gossipsub
      this.libp2p = await createLibp2p({
        transports: [webSockets()],
        streamMuxers: [yamux()],
        connectionEncrypters: [noise()],
        services: {
          identify: identify(),
          pubsub: gossipsub({
            allowPublishToZeroTopicPeers: true,
            fallbackToFloodsub: true,
            floodPublish: true,
            // Disable duplicate detection by always returning unique IDs
            msgIdFn: (msg) => {
              // Always generate a completely unique ID
              const randomBytes = new Uint8Array(32);
              crypto.getRandomValues(randomBytes);
              console.log(
                `🔑 Generated random message ID:`,
                Array.from(randomBytes)
                  .map((b) => b.toString(16).padStart(2, "0"))
                  .join("")
              );
              return randomBytes;
            },
          }),
        },
        peerDiscovery: [
          bootstrap({
            list: BOOTSTRAP_NODES,
          }),
        ],
        // Add some known public peers for testing
        addresses: {
          announce: [],
          listen: [],
          noAnnounce: [],
        },
      });

      // Create Helia instance
      this.helia = await createHelia({
        libp2p: this.libp2p,
      });

      // Set up connection event listeners
      this.libp2p.addEventListener("peer:connect", (event) => {
        console.log("✅ Peer connect event:", event);
        console.log("✅ Event detail:", event.detail);

        let peerId = "unknown";
        if (event.detail) {
          peerId = event.detail.toString();
        }

        console.log("✅ Connected to peer:", peerId);
        console.log("📊 Total peers:", this.libp2p?.getPeers().length);
        this.isConnected = true;
      });

      this.libp2p.addEventListener("peer:disconnect", (event) => {
        console.log("❌ Peer disconnect event:", event);
        console.log("❌ Event detail:", event.detail);

        let peerId = "unknown";
        if (event.detail) {
          peerId = event.detail.toString();
        }

        console.log("❌ Disconnected from peer:", peerId);
        this.isConnected = (this.libp2p?.getPeers()?.length ?? 0) > 0;
      });

      // Add peer discovery events
      this.libp2p.addEventListener("peer:discovery", (event) => {
        console.log("🔍 Peer discovery event:", event);
        console.log("🔍 Event detail:", event.detail);
        console.log("🔍 Event detail type:", typeof event.detail);

        // Try to get peer ID from different possible structures
        let peerId = "unknown";
        if (event.detail) {
          if (event.detail.id) {
            peerId = event.detail.id.toString();
          } else {
            peerId = event.detail.toString();
          }
        }
        console.log("🔍 Discovered peer:", peerId);

        // Try to connect to discovered peers (but limit attempts to avoid spam)
        if (event.detail && event.detail.id) {
          // Only try to dial if we don't already have many connections
          const currentPeers = this.libp2p?.getPeers()?.length || 0;
          if (currentPeers < 5) {
            // For our custom IPFS node, use the direct WebSocket address
            if (
              peerId === "12D3KooWGTXcC5oWxg2JtW7nKDrLvcpEunVFWsZCKRan7k25hLx7"
            ) {
              console.log(
                "🎯 Found our custom IPFS node, using direct WebSocket connection"
              );
              this.tryConnectToBootstrapNodes().catch(console.error);
            } else {
              this.libp2p?.dial(event.detail.id).catch((error) => {
                console.log("❌ Failed to dial peer:", peerId, error.message);
              });
            }
          }
        }
      });

      console.log("🚀 IPFS service initialized");
      console.log("🆔 Your Peer ID:", this.libp2p.peerId.toString());
      console.log("🌐 Bootstrap nodes:", BOOTSTRAP_NODES.length);

      // Check peer status periodically
      setTimeout(() => {
        console.log("🔍 Initial peer check:");
        console.log("📊 Connected peers:", this.libp2p?.getPeers().length);
        console.log("📋 Peer list:", this.libp2p?.getPeers());
      }, 5000);

      setTimeout(() => {
        console.log("🔍 10-second peer check:");
        console.log("📊 Connected peers:", this.libp2p?.getPeers().length);
        console.log("📋 Peer list:", this.libp2p?.getPeers());

        // If still no peers, try to connect to some known peers
        if ((this.libp2p?.getPeers().length || 0) === 0) {
          console.log(
            "🔄 No peers connected, trying to connect to bootstrap nodes..."
          );
          this.tryConnectToBootstrapNodes();
        } else {
          console.log("✅ Connected to IPFS network!");
          console.log(
            "💡 Note: You're connected to IPFS, but other users need to run this same app to see them"
          );
        }
      }, 10000);
    } catch (error) {
      console.error("Failed to initialize IPFS service:", error);
      throw error;
    }
  }

  getLibp2p(): Libp2p | null {
    return this.libp2p;
  }

  // Connect to a specific IPFS node
  async connectToNode(multiaddr: string): Promise<void> {
    if (!this.libp2p) {
      throw new Error("Libp2p not initialized");
    }

    try {
      console.log("🔄 Attempting to connect to node:", multiaddr);

      // Parse the multiaddr to extract peer ID
      const { multiaddr: Multiaddr } = await import("@multiformats/multiaddr");
      const { peerIdFromString } = await import("@libp2p/peer-id");

      const addr = Multiaddr(multiaddr);
      const peerIdStr = addr.getPeerId();

      if (!peerIdStr) {
        throw new Error("Could not extract peer ID from multiaddr");
      }

      const peerId = peerIdFromString(peerIdStr);
      await this.libp2p.dial(peerId);
      console.log("✅ Successfully connected to node:", multiaddr);
    } catch (error) {
      console.error("❌ Failed to connect to node:", multiaddr, error);
      throw error;
    }
  }

  private async tryConnectToBootstrapNodes(): Promise<void> {
    if (!this.libp2p) return;

    // Add your custom IPFS node here
    const customNodes = [
      // WebSocket connection (should work in browser)
      "/dns4/172-33-0-6.k51qzi5uqu5dkzr5cmh7fqzv1yuhg3488owbpnkiew7zq3npqtnfaevkdqpr41.libp2p.direct/tcp/4001/tls/ws/p2p/12D3KooWNojBXHHWTTPf6XL82J3HmNwUffgVdJTjS8tFRQxbU2XS/p2p-circuit/p2p/12D3KooWGTXcC5oWxg2JtW7nKDrLvcpEunVFWsZCKRan7k25hLx7",
    ];

    // Try to connect to your custom nodes first
    for (const multiaddr of customNodes) {
      try {
        console.log("🔄 Attempting to connect to custom node:", multiaddr);

        // Parse the multiaddr to extract peer ID
        const { multiaddr: Multiaddr } = await import(
          "@multiformats/multiaddr"
        );
        const { peerIdFromString } = await import("@libp2p/peer-id");

        const addr = Multiaddr(multiaddr);
        const peerIdStr = addr.getPeerId();

        console.log("🔍 Parsed multiaddr:", addr.toString());
        console.log("🔍 Extracted peer ID:", peerIdStr);

        if (!peerIdStr) {
          throw new Error("Could not extract peer ID from multiaddr");
        }

        const peerId = peerIdFromString(peerIdStr);
        console.log("🔍 Created peer ID object:", peerId.toString());

        await this.libp2p.dial(peerId);
        console.log("✅ Successfully connected to custom node:", multiaddr);
        return; // Stop after first successful connection
      } catch (error) {
        console.log("❌ Failed to connect to custom node:", multiaddr);
        console.log("❌ Error details:", error);
        console.log("❌ Error message:", error.message);
        console.log("❌ Error stack:", error.stack);
      }
    }

    // Fallback to bootstrap nodes
    const bootstrapPeers = [
      "QmNnooDu7bfjPFoTZYxMNLWUQJyrVwtbZg5gBMjTezGAJN",
      "QmQCU2EcMqAqQPR2i9bChDtGNJchTbq5TbXJJ16u19uLTa",
    ];

    for (const peerIdStr of bootstrapPeers) {
      try {
        // Import peerId from string
        const { peerIdFromString } = await import("@libp2p/peer-id");
        const peerId = peerIdFromString(peerIdStr);

        console.log("🔄 Attempting to connect to bootstrap peer:", peerIdStr);
        await this.libp2p.dial(peerId);
        console.log("✅ Successfully connected to bootstrap peer:", peerIdStr);
        break; // Stop after first successful connection
      } catch (error) {
        console.log(
          "❌ Failed to connect to bootstrap peer:",
          peerIdStr,
          error
        );
      }
    }
  }

  getHelia(): unknown {
    return this.helia;
  }

  isServiceConnected(): boolean {
    return this.isConnected && this.libp2p !== null;
  }

  async stop(): Promise<void> {
    if (this.helia) {
      await this.helia.stop();
    }
    if (this.libp2p) {
      await this.libp2p.stop();
    }
    this.isConnected = false;
  }
}

// Singleton instance
export const ipfsService = new IPFSService();
