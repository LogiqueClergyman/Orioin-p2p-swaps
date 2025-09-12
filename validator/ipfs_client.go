package main

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"time"

	shell "github.com/ipfs/go-ipfs-api"
)

// IPFSClient wraps the IPFS API client with additional functionality
type IPFSClient struct {
	api *shell.Shell
	ctx context.Context
	// Local cache for orderbook CIDs to avoid IPNS resolution issues
	orderbookCache map[string]string // keyName -> latestCID
}

// NewIPFSClient creates a new IPFS client
func NewIPFSClient(ipfsAPIURL string) (*IPFSClient, error) {
	api := shell.NewShell(ipfsAPIURL)

	// Test connection
	if !api.IsUp() {
		return nil, fmt.Errorf("IPFS node is not running at %s", ipfsAPIURL)
	}

	return &IPFSClient{
		api:            api,
		ctx:            context.Background(),
		orderbookCache: make(map[string]string),
	}, nil
}

// StoreOrder stores an order in IPFS and returns its CID
func (c *IPFSClient) StoreOrder(order *Order) (string, error) {
	log.Printf("💾 [IPFS] Storing order: CreateID=%s, Status=%s", order.CreateID, order.Status)

	// Convert order to JSON
	orderJSON, err := json.Marshal(order)
	if err != nil {
		log.Printf("❌ [IPFS] Failed to marshal order: %v", err)
		return "", fmt.Errorf("failed to marshal order: %w", err)
	}

	log.Printf("📄 [IPFS] Order JSON size: %d bytes", len(orderJSON))

	// Add to IPFS
	cid, err := c.api.Add(bytes.NewReader(orderJSON))
	if err != nil {
		log.Printf("❌ [IPFS] Failed to add order to IPFS: %v", err)
		return "", fmt.Errorf("failed to add order to IPFS: %w", err)
	}

	log.Printf("✅ [IPFS] Order stored successfully - CID: %s, CreateID: %s", cid, order.CreateID)
	return cid, nil
}

// GetOrder retrieves an order from IPFS by CID
func (c *IPFSClient) GetOrder(cid string) (*Order, error) {
	// Get the data from IPFS
	data, err := c.api.Cat(cid)
	if err != nil {
		return nil, fmt.Errorf("failed to get order from IPFS: %w", err)
	}

	// Read all data
	orderData, err := io.ReadAll(data)
	if err != nil {
		return nil, fmt.Errorf("failed to read order data: %w", err)
	}

	// Unmarshal to Order struct
	var order Order
	if err := json.Unmarshal(orderData, &order); err != nil {
		return nil, fmt.Errorf("failed to unmarshal order: %w", err)
	}

	order.CID = cid
	return &order, nil
}

// UpdateOrder updates an existing order in IPFS
func (c *IPFSClient) UpdateOrder(order *Order) (string, error) {
	log.Printf("🔄 [IPFS] Updating order: CreateID=%s, Status=%s", order.CreateID, order.Status)

	// Store the updated order
	newCID, err := c.StoreOrder(order)
	if err != nil {
		log.Printf("❌ [IPFS] Failed to update order: %v", err)
		return "", err
	}

	log.Printf("✅ [IPFS] Order updated successfully - NewCID: %s, CreateID: %s", newCID, order.CreateID)
	return newCID, nil
}

// GetCachedOrderbookCID gets the latest orderbook CID from local cache
func (c *IPFSClient) GetCachedOrderbookCID(keyName string) (string, bool) {
	cid, exists := c.orderbookCache[keyName]
	return cid, exists
}

// SetCachedOrderbookCID sets the latest orderbook CID in local cache
func (c *IPFSClient) SetCachedOrderbookCID(keyName, cid string) {
	c.orderbookCache[keyName] = cid
	log.Printf("📚 [CACHE] Cached orderbook CID for key '%s': %s", keyName, cid)
}

// GetOrderbookFromCacheOrIPNS gets orderbook from cache first, then tries IPNS as fallback
func (c *IPFSClient) GetOrderbookFromCacheOrIPNS(keyName string) (*Orderbook, error) {
	log.Printf("📚 [GET_ORDERBOOK] Attempting to get orderbook for key: %s", keyName)

	// First try to get from cache
	if cid, exists := c.GetCachedOrderbookCID(keyName); exists {
		log.Printf("📚 [GET_ORDERBOOK] Found cached CID: %s", cid)
		orderbook, err := c.GetOrderbook(cid)
		if err == nil {
			log.Printf("📚 [GET_ORDERBOOK] Successfully retrieved orderbook from cache with %d orders", len(orderbook.Orders))
			return orderbook, nil
		}
		log.Printf("⚠️ [GET_ORDERBOOK] Failed to get orderbook from cached CID: %v", err)
	}

	// If cache fails or doesn't exist, try IPNS resolution
	log.Printf("📚 [GET_ORDERBOOK] Cache miss, trying IPNS resolution...")
	cid, err := c.ResolveIPNS(keyName)
	if err != nil {
		return nil, fmt.Errorf("failed to resolve IPNS key '%s': %w", keyName, err)
	}

	// Cache the resolved CID
	c.SetCachedOrderbookCID(keyName, cid)

	// Get the orderbook
	orderbook, err := c.GetOrderbook(cid)
	if err != nil {
		return nil, fmt.Errorf("failed to get orderbook from CID %s: %w", cid, err)
	}

	log.Printf("📚 [GET_ORDERBOOK] Successfully retrieved orderbook from IPNS with %d orders", len(orderbook.Orders))
	return orderbook, nil
}

// StoreOrderbook stores the orderbook root in IPFS using DAG structure
func (c *IPFSClient) StoreOrderbook(orderbook *Orderbook) (string, error) {
	log.Printf("📚 [STORE_ORDERBOOK] Storing orderbook with %d orders", len(orderbook.Orders))

	// Create DAG structure for orderbook
	// The root node will contain metadata and links to order nodes
	rootNode := map[string]interface{}{
		"type":       "orderbook_root",
		"orders":     orderbook.Orders,
		"updated_at": orderbook.UpdatedAt.Format(time.RFC3339),
		"version":    "1.0",
	}

	// Convert to JSON
	rootJSON, err := json.Marshal(rootNode)
	if err != nil {
		return "", fmt.Errorf("failed to marshal orderbook root: %w", err)
	}

	log.Printf("📚 [STORE_ORDERBOOK] Root node JSON size: %d bytes", len(rootJSON))

	// Add to IPFS
	cid, err := c.api.Add(bytes.NewReader(rootJSON))
	if err != nil {
		return "", fmt.Errorf("failed to add orderbook root to IPFS: %w", err)
	}

	log.Printf("📚 [STORE_ORDERBOOK] Orderbook root stored with CID: %s", cid)
	return cid, nil
}

// GetOrderbook retrieves the orderbook from IPFS by CID
func (c *IPFSClient) GetOrderbook(cid string) (*Orderbook, error) {
	log.Printf("📚 [GET_ORDERBOOK] Retrieving orderbook from CID: %s", cid)

	// Get the data from IPFS
	data, err := c.api.Cat(cid)
	if err != nil {
		return nil, fmt.Errorf("failed to get orderbook from IPFS: %w", err)
	}

	// Read all data
	orderbookData, err := io.ReadAll(data)
	if err != nil {
		return nil, fmt.Errorf("failed to read orderbook data: %w", err)
	}

	log.Printf("📚 [GET_ORDERBOOK] Retrieved %d bytes of orderbook data", len(orderbookData))

	// Parse as DAG root node
	var rootNode map[string]interface{}
	if err := json.Unmarshal(orderbookData, &rootNode); err != nil {
		return nil, fmt.Errorf("failed to unmarshal orderbook root node: %w", err)
	}

	// Extract orders array
	ordersInterface, exists := rootNode["orders"]
	if !exists {
		return nil, fmt.Errorf("orderbook root node missing 'orders' field")
	}

	ordersArray, ok := ordersInterface.([]interface{})
	if !ok {
		return nil, fmt.Errorf("orderbook 'orders' field is not an array")
	}

	// Convert to string array
	var orders []string
	for _, orderInterface := range ordersArray {
		if orderStr, ok := orderInterface.(string); ok {
			orders = append(orders, orderStr)
		} else {
			log.Printf("⚠️ [GET_ORDERBOOK] Skipping non-string order: %v", orderInterface)
		}
	}

	// Parse updated_at timestamp
	var updatedAt time.Time
	if updatedAtStr, exists := rootNode["updated_at"]; exists {
		if updatedAtStrStr, ok := updatedAtStr.(string); ok {
			updatedAt, err = time.Parse(time.RFC3339, updatedAtStrStr)
			if err != nil {
				log.Printf("⚠️ [GET_ORDERBOOK] Failed to parse updated_at timestamp: %v", err)
				updatedAt = time.Now()
			}
		}
	} else {
		updatedAt = time.Now()
	}

	orderbook := &Orderbook{
		Orders:    orders,
		RootCID:   cid,
		UpdatedAt: updatedAt,
	}

	log.Printf("📚 [GET_ORDERBOOK] Successfully parsed orderbook with %d orders", len(orders))
	return orderbook, nil
}

// CreateIPNSKey creates a new IPNS key for the orderbook if it doesn't exist
func (c *IPFSClient) CreateIPNSKey(name string) (string, error) {
	// First check if the key already exists
	keys, err := c.api.KeyList(c.ctx)
	if err != nil {
		return "", fmt.Errorf("failed to list existing keys: %w", err)
	}

	// Check if key already exists
	for _, key := range keys {
		if key.Name == name {
			log.Printf("📝 [IPNS] Key '%s' already exists with ID: %s", name, key.Id)
			return key.Id, nil
		}
	}

	// Key doesn't exist, create it
	log.Printf("📝 [IPNS] Creating new IPNS key: %s", name)
	key, err := c.api.KeyGen(c.ctx, name)
	if err != nil {
		return "", fmt.Errorf("failed to create IPNS key: %w", err)
	}

	log.Printf("✅ [IPNS] Created new IPNS key: %s (ID: %s)", name, key.Id)
	return key.Id, nil
}

// PublishToIPNS publishes a CID to IPNS with better error handling
func (c *IPFSClient) PublishToIPNS(keyName, cid string) error {
	log.Printf("📝 [IPNS] Publishing CID %s to IPNS key %s", cid, keyName)

	err := c.api.Publish(cid, keyName)
	if err != nil {
		return fmt.Errorf("failed to publish to IPNS: %w", err)
	}

	log.Printf("✅ [IPNS] Published CID %s to IPNS key %s", cid, keyName)

	// Update local cache with the published CID
	c.SetCachedOrderbookCID(keyName, cid)

	// Give IPNS a moment to propagate locally
	time.Sleep(1 * time.Second)

	return nil
}

// ResolveIPNS resolves an IPNS key to get the current CID using local node only
func (c *IPFSClient) ResolveIPNS(keyName string) (string, error) {
	log.Printf("🔍 [IPNS] Resolving IPNS key: %s", keyName)

	// First, try to resolve using the key name directly
	cid, err := c.api.ResolvePath("/ipns/" + keyName)
	if err == nil {
		log.Printf("✅ [IPNS] Resolved key '%s' to CID: %s", keyName, cid)
		return cid, nil
	}

	log.Printf("⚠️ [IPNS] Failed to resolve by key name '%s': %v", keyName, err)

	// If key name fails, get the key ID and try resolving by that
	keys, err := c.api.KeyList(c.ctx)
	if err != nil {
		return "", fmt.Errorf("failed to list keys: %w", err)
	}

	var keyID string
	for _, key := range keys {
		if key.Name == keyName {
			keyID = key.Id
			break
		}
	}

	if keyID == "" {
		return "", fmt.Errorf("key '%s' not found in key list", keyName)
	}

	log.Printf("🔍 [IPNS] Trying to resolve by key ID: %s", keyID)

	// Try to resolve using the key ID
	cid, err = c.api.ResolvePath("/ipns/" + keyID)
	if err != nil {
		log.Printf("⚠️ [IPNS] Failed to resolve by key ID '%s': %v", keyID, err)

		// If both methods fail, this might be because the IPNS record hasn't been published yet
		// or there's a timing issue. Let's check if we can find any published records locally
		log.Printf("🔍 [IPNS] Checking for local IPNS records...")

		// Try to get the key info to see if it has been published
		keyInfo, err := c.api.KeyList(c.ctx)
		if err != nil {
			return "", fmt.Errorf("failed to get key info: %w", err)
		}

		for _, key := range keyInfo {
			if key.Name == keyName || key.Id == keyID {
				log.Printf("📝 [IPNS] Found key: %s (ID: %s)", key.Name, key.Id)
				// The key exists but might not have been published yet
				return "", fmt.Errorf("IPNS key '%s' exists but no record has been published yet", keyName)
			}
		}

		return "", fmt.Errorf("failed to resolve IPNS key '%s' (ID: %s): %w", keyName, keyID, err)
	}

	log.Printf("✅ [IPNS] Resolved key '%s' (ID: %s) to CID: %s", keyName, keyID, cid)
	return cid, nil
}

// GetOrderbookFromIPNS gets the current orderbook from IPNS (now uses cache-first approach)
func (c *IPFSClient) GetOrderbookFromIPNS(keyName string) (*Orderbook, error) {
	return c.GetOrderbookFromCacheOrIPNS(keyName)
}

// UpdateOrderbookInIPNS updates the orderbook and publishes to IPNS
func (c *IPFSClient) UpdateOrderbookInIPNS(keyName string, orderbook *Orderbook) error {
	// Store the updated orderbook
	cid, err := c.StoreOrderbook(orderbook)
	if err != nil {
		return err
	}

	// Publish to IPNS
	return c.PublishToIPNS(keyName, cid)
}

// AddOrderToOrderbook adds a new order to the orderbook and updates IPNS
func (c *IPFSClient) AddOrderToOrderbook(keyName string, orderCID string) error {
	log.Printf("📚 [ORDERBOOK] Adding order to orderbook: CID=%s, Key=%s", orderCID, keyName)

	// Get current orderbook using cache-first approach
	var orderbook *Orderbook
	var err error

	// Try to get existing orderbook from cache or IPNS
	orderbook, err = c.GetOrderbookFromCacheOrIPNS(keyName)
	if err != nil {
		log.Printf("📚 [ORDERBOOK] No existing orderbook found, creating new one: %v", err)
		// If orderbook doesn't exist, create a new one
		orderbook = &Orderbook{
			Orders:    []string{},
			UpdatedAt: time.Now(),
		}
	} else {
		log.Printf("📚 [ORDERBOOK] Found existing orderbook with %d orders", len(orderbook.Orders))
	}

	// Add the new order CID
	oldCount := len(orderbook.Orders)
	orderbook.Orders = append(orderbook.Orders, orderCID)
	orderbook.UpdatedAt = time.Now()

	log.Printf("📚 [ORDERBOOK] Added order - Count: %d → %d", oldCount, len(orderbook.Orders))

	// Debug: Log the orderbook structure before storing
	log.Printf("📚 [ORDERBOOK] Orderbook structure before storing:")
	log.Printf("📚 [ORDERBOOK] - Orders count: %d", len(orderbook.Orders))
	for i, cid := range orderbook.Orders {
		log.Printf("📚 [ORDERBOOK] - Order %d: %s", i, cid)
	}
	log.Printf("📚 [ORDERBOOK] - UpdatedAt: %s", orderbook.UpdatedAt)

	// Update in IPNS
	log.Printf("📚 [ORDERBOOK] Updating IPNS with new orderbook...")
	err = c.UpdateOrderbookInIPNS(keyName, orderbook)
	if err != nil {
		log.Printf("❌ [ORDERBOOK] Failed to update IPNS: %v", err)
		return err
	}

	log.Printf("✅ [ORDERBOOK] Successfully added order to orderbook and updated IPNS")
	return nil
}

// CheckIPNSHealth checks if IPNS is working properly on the local node
func (c *IPFSClient) CheckIPNSHealth(keyName string) error {
	log.Printf("🔍 [IPNS_HEALTH] Checking IPNS health for key: %s", keyName)

	// First, check if the key exists
	keys, err := c.api.KeyList(c.ctx)
	if err != nil {
		return fmt.Errorf("failed to list keys: %w", err)
	}

	var keyExists bool
	var keyID string
	for _, key := range keys {
		if key.Name == keyName {
			keyExists = true
			keyID = key.Id
			break
		}
	}

	if !keyExists {
		return fmt.Errorf("IPNS key '%s' does not exist", keyName)
	}

	log.Printf("✅ [IPNS_HEALTH] Key '%s' exists with ID: %s", keyName, keyID)

	// Try to resolve the key
	cid, err := c.ResolveIPNS(keyName)
	if err != nil {
		log.Printf("⚠️ [IPNS_HEALTH] Key exists but cannot be resolved: %v", err)
		return fmt.Errorf("IPNS key '%s' exists but cannot be resolved: %w", keyName, err)
	}

	log.Printf("✅ [IPNS_HEALTH] IPNS key '%s' is healthy and resolves to: %s", keyName, cid)
	return nil
}

// InitializeOrderbook creates and publishes an initial empty orderbook to IPNS
func (c *IPFSClient) InitializeOrderbook(keyName string) error {
	log.Printf("📚 [INIT_ORDERBOOK] Initializing orderbook for key: %s", keyName)

	// Create initial empty orderbook
	initialOrderbook := &Orderbook{
		Orders:    []string{},
		UpdatedAt: time.Now(),
	}

	// Store the orderbook root
	cid, err := c.StoreOrderbook(initialOrderbook)
	if err != nil {
		return fmt.Errorf("failed to store initial orderbook: %w", err)
	}

	log.Printf("📚 [INIT_ORDERBOOK] Stored initial orderbook with CID: %s", cid)

	// Publish to IPNS
	if err := c.PublishToIPNS(keyName, cid); err != nil {
		return fmt.Errorf("failed to publish initial orderbook to IPNS: %w", err)
	}

	log.Printf("✅ [INIT_ORDERBOOK] Successfully initialized orderbook and published to IPNS")
	return nil
}

// UpdateOrderInOrderbook updates an existing order in the orderbook
func (c *IPFSClient) UpdateOrderInOrderbook(keyName string, newOrderCID string) error {
	log.Printf("📚 [ORDERBOOK_UPDATE] Updating order in orderbook: NewCID=%s, Key=%s", newOrderCID, keyName)

	// Get current orderbook using cache-first approach
	orderbook, err := c.GetOrderbookFromCacheOrIPNS(keyName)
	if err != nil {
		return fmt.Errorf("failed to get current orderbook: %w", err)
	}

	// Get the old order to find its CreateID for replacement
	oldOrder, err := c.GetOrder(newOrderCID)
	if err != nil {
		return fmt.Errorf("failed to get order details: %w", err)
	}

	log.Printf("📚 [ORDERBOOK_UPDATE] Found order: CreateID=%s", oldOrder.CreateID)

	// Find the old CID for this order by checking all orders
	var oldCID string
	var foundIndex int = -1

	for i, cid := range orderbook.Orders {
		order, err := c.GetOrder(cid)
		if err != nil {
			log.Printf("⚠️ [ORDERBOOK_UPDATE] Failed to get order %s: %v", cid, err)
			continue
		}
		if order.CreateID == oldOrder.CreateID {
			oldCID = cid
			foundIndex = i
			break
		}
	}

	if foundIndex == -1 {
		log.Printf("⚠️ [ORDERBOOK_UPDATE] Order with CreateID %s not found in orderbook, adding as new order", oldOrder.CreateID)
		// If not found, add as new order (shouldn't happen in normal flow)
		orderbook.Orders = append(orderbook.Orders, newOrderCID)
	} else {
		log.Printf("📚 [ORDERBOOK_UPDATE] Replacing old CID %s with new CID %s at index %d", oldCID, newOrderCID, foundIndex)
		// Replace the old CID with the new CID
		orderbook.Orders[foundIndex] = newOrderCID
	}

	orderbook.UpdatedAt = time.Now()

	log.Printf("📚 [ORDERBOOK_UPDATE] Updated orderbook - Orders count: %d", len(orderbook.Orders))

	// Update in IPNS
	return c.UpdateOrderbookInIPNS(keyName, orderbook)
}
