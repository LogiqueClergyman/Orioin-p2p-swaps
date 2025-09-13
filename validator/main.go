package main

import (
	"encoding/json"
	"flag"
	"fmt"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"
)

func main() {
	// Command line flags
	var (
		ipfsAPIURL     = flag.String("ipfs-api", "localhost:5001", "IPFS API URL")
		orderbookKey   = flag.String("orderbook-key", "garden-orderbook", "IPNS key name for orderbook")
		bootstrapPeers = flag.String("bootstrap-peers", "", "Comma-separated list of bootstrap peer addresses")
		httpPort       = flag.String("http-port", "7777", "HTTP server port for API endpoints")
	)
	flag.Parse()

	log.Println("Starting Garden Orderbook Validator...")

	// Create IPFS client
	ipfsClient, err := NewIPFSClient(*ipfsAPIURL)
	if err != nil {
		log.Fatalf("Failed to create IPFS client: %v", err)
	}
	log.Printf("Connected to IPFS node at %s", *ipfsAPIURL)

	// Create validator
	validator := NewValidator()
	log.Println("Validator initialized")

	// Create IPNS key for orderbook if it doesn't exist (for external access)
	keyID, err := ipfsClient.CreateIPNSKey(*orderbookKey)
	if err != nil {
		log.Fatalf("Failed to create IPNS key: %v", err)
	}
	log.Printf("IPNS key ready: %s (ID: %s)", *orderbookKey, keyID)

	// Initialize MFS orderbook
	log.Println("Initializing MFS orderbook...")
	_, err = ipfsClient.GetOrderbookMFS()
	if err != nil {
		log.Println("MFS orderbook doesn't exist, creating initial orderbook...")
		initialOrderbook := &Orderbook{
			Orders:    []string{},
			UpdatedAt: time.Now(),
		}

		if err := ipfsClient.StoreOrderbookMFS(initialOrderbook); err != nil {
			log.Fatalf("Failed to initialize MFS orderbook: %v", err)
		}

		// Publish to IPNS for external access
		if err := ipfsClient.PublishOrderbookMFS(*orderbookKey); err != nil {
			log.Printf("⚠️ Warning: Failed to publish MFS to IPNS: %v", err)
			log.Println("MFS orderbook is still functional locally")
		} else {
			log.Println("✅ MFS orderbook published to IPNS")
		}

		log.Println("Successfully initialized MFS orderbook")
	} else {
		log.Println("Found existing MFS orderbook")

		// Publish current state to IPNS
		if err := ipfsClient.PublishOrderbookMFS(*orderbookKey); err != nil {
			log.Printf("⚠️ Warning: Failed to publish MFS to IPNS: %v", err)
			log.Println("MFS orderbook is still functional locally")
		} else {
			log.Println("✅ MFS orderbook published to IPNS")
		}
	}

	// Create pubsub manager
	pubsubManager, err := NewPubSubManager(ipfsClient, validator, *orderbookKey)
	if err != nil {
		log.Fatalf("Failed to create pubsub manager: %v", err)
	}

	// Start pubsub manager
	if err := pubsubManager.Start(); err != nil {
		log.Fatalf("Failed to start pubsub manager: %v", err)
	}

	// Start HTTP server for API endpoints
	log.Printf("Starting HTTP server on port %s...", *httpPort)
	go func() {
		http.HandleFunc("/api/root-cid", func(w http.ResponseWriter, r *http.Request) {
			handleRootCID(w, r, ipfsClient)
		})

		if err := http.ListenAndServe(":"+*httpPort, nil); err != nil {
			log.Printf("HTTP server error: %v", err)
		}
	}()

	// Print connection information
	log.Printf("Validator peer ID: %s", pubsubManager.GetPeerID())
	log.Printf("Validator addresses:")
	for _, addr := range pubsubManager.GetMultiaddrs() {
		log.Printf("  %s/p2p/%s", addr, pubsubManager.GetPeerID())
	}

	// Connect to bootstrap peers if provided
	if *bootstrapPeers != "" {
		log.Printf("Connecting to bootstrap peers: %s", *bootstrapPeers)
		// In a real implementation, you would parse the comma-separated list
		// and connect to each peer
	}

	log.Println("Validator is running and listening for messages...")
	log.Println("Topics being monitored:")
	log.Println("  - garden_create_order")
	log.Println("  - garden_match_order")
	log.Println("Publishing to:")
	log.Println("  - garden_order_created")
	log.Println("  - garden_order_matched")
	log.Printf("HTTP API available at: http://localhost:%s/api/root-cid", *httpPort)

	// Wait for interrupt signal
	c := make(chan os.Signal, 1)
	signal.Notify(c, os.Interrupt, syscall.SIGTERM)

	// Block until signal is received
	<-c
	log.Println("Received interrupt signal, shutting down...")

	// Stop pubsub manager
	pubsubManager.Stop()

	log.Println("Validator stopped successfully")
}

// RootCIDResponse represents the response for the root CID endpoint
type RootCIDResponse struct {
	RootCID   string    `json:"root_cid"`
	UpdatedAt time.Time `json:"updated_at"`
	IPNSPath  string    `json:"ipns_path"`
	IPFSPath  string    `json:"ipfs_path"`
}

// handleRootCID handles the /api/root-cid endpoint
func handleRootCID(w http.ResponseWriter, r *http.Request, ipfsClient *IPFSClient) {
	// Set CORS headers for web access
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Methods", "GET, OPTIONS")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type")
	w.Header().Set("Content-Type", "application/json")

	// Handle preflight requests
	if r.Method == "OPTIONS" {
		w.WriteHeader(http.StatusOK)
		return
	}

	// Only allow GET requests
	if r.Method != "GET" {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	// Get the latest root CID from MFS
	rootCID, err := ipfsClient.GetMFSCID("/orderbook7")
	if err != nil {
		log.Printf("Failed to get root CID: %v", err)
		http.Error(w, "Failed to get root CID", http.StatusInternalServerError)
		return
	}

	// Get the orderbook to get the updated timestamp
	orderbook, err := ipfsClient.GetOrderbookMFS()
	if err != nil {
		log.Printf("Failed to get orderbook for timestamp: %v", err)
		// Still return the CID even if we can't get the timestamp
		orderbook = &Orderbook{UpdatedAt: time.Now()}
	}

	// Create response
	response := RootCIDResponse{
		RootCID:   rootCID,
		UpdatedAt: orderbook.UpdatedAt,
		IPNSPath:  "/ipns/garden-orderbook",
		IPFSPath:  fmt.Sprintf("/ipfs/%s/orders.json", rootCID),
	}

	// Marshal and send response
	responseData, err := json.Marshal(response)
	if err != nil {
		log.Printf("Failed to marshal response: %v", err)
		http.Error(w, "Failed to marshal response", http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusOK)
	w.Write(responseData)

	log.Printf("📡 [API] Root CID requested - CID: %s", rootCID)
}

// Helper function to display usage information
func displayUsage() {
	fmt.Println("Garden Orderbook Validator")
	fmt.Println("")
	fmt.Println("Usage:")
	fmt.Println("  ./validator [flags]")
	fmt.Println("")
	fmt.Println("Flags:")
	fmt.Println("  -ipfs-api string")
	fmt.Println("        IPFS API URL (default \"localhost:5001\")")
	fmt.Println("  -orderbook-key string")
	fmt.Println("        IPNS key name for orderbook (default \"garden-orderbook\")")
	fmt.Println("  -bootstrap-peers string")
	fmt.Println("        Comma-separated list of bootstrap peer addresses")
	fmt.Println("  -http-port string")
	fmt.Println("        HTTP server port for API endpoints (default \"7777\")")
	fmt.Println("")
	fmt.Println("Example:")
	fmt.Println("  ./validator -ipfs-api=localhost:5001 -orderbook-key=my-orderbook -http-port=7777")
}
