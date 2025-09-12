package main

import (
	"flag"
	"fmt"
	"log"
	"os"
	"os/signal"
	"syscall"
)

func main() {
	// Command line flags
	var (
		ipfsAPIURL     = flag.String("ipfs-api", "localhost:5001", "IPFS API URL")
		orderbookKey   = flag.String("orderbook-key", "garden-orderbook", "IPNS key name for orderbook")
		bootstrapPeers = flag.String("bootstrap-peers", "", "Comma-separated list of bootstrap peer addresses")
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

	// Create IPNS key for orderbook if it doesn't exist
	keyID, err := ipfsClient.CreateIPNSKey(*orderbookKey)
	if err != nil {
		log.Fatalf("Failed to create IPNS key: %v", err)
	}
	log.Printf("IPNS key ready: %s (ID: %s)", *orderbookKey, keyID)

	// Initialize orderbook if it doesn't exist
	_, err = ipfsClient.GetOrderbookFromIPNS(*orderbookKey)
	if err != nil {
		log.Println("Orderbook doesn't exist, creating initial orderbook...")
		if err := ipfsClient.InitializeOrderbook(*orderbookKey); err != nil {
			log.Fatalf("Failed to initialize orderbook: %v", err)
		}
		log.Println("Successfully initialized orderbook")

		// Verify IPNS is working
		if err := ipfsClient.CheckIPNSHealth(*orderbookKey); err != nil {
			log.Printf("⚠️ Warning: IPNS health check failed: %v", err)
			log.Println("This may cause issues with orderbook resolution")
		} else {
			log.Println("✅ IPNS health check passed")
		}
	} else {
		log.Println("Found existing orderbook")

		// Verify IPNS is working
		if err := ipfsClient.CheckIPNSHealth(*orderbookKey); err != nil {
			log.Printf("⚠️ Warning: IPNS health check failed: %v", err)
			log.Println("This may cause issues with orderbook resolution")
		} else {
			log.Println("✅ IPNS health check passed")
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
	fmt.Println("")
	fmt.Println("Example:")
	fmt.Println("  ./validator -ipfs-api=localhost:5001 -orderbook-key=my-orderbook")
}
