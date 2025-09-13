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
	// MFS paths for orderbook storage
	orderbookPath string
}

// NewIPFSClient creates a new IPFS client
func NewIPFSClient(ipfsAPIURL string) (*IPFSClient, error) {
	api := shell.NewShell(ipfsAPIURL)

	// Test connection
	if !api.IsUp() {
		return nil, fmt.Errorf("IPFS node is not running at %s", ipfsAPIURL)
	}

	return &IPFSClient{
		api:           api,
		ctx:           context.Background(),
		orderbookPath: "/orderbook7",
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

// MFS Helper Functions

// EnsureMFSDirectory ensures the MFS directory exists
func (c *IPFSClient) EnsureMFSDirectory(path string) error {
	log.Printf("📁 [MFS] Ensuring directory exists: %s", path)

	// Try to stat the directory to see if it exists
	_, err := c.api.FilesStat(c.ctx, path)
	if err == nil {
		log.Printf("✅ [MFS] Directory already exists: %s", path)
		return nil
	}

	// Directory doesn't exist, create it
	log.Printf("📁 [MFS] Creating directory: %s", path)
	err = c.api.FilesMkdir(c.ctx, path)
	if err != nil {
		return fmt.Errorf("failed to create MFS directory %s: %w", path, err)
	}

	log.Printf("✅ [MFS] Created directory: %s", path)
	return nil
}

// WriteToMFS writes data to a file in MFS
func (c *IPFSClient) WriteToMFS(path string, data []byte) error {
	log.Printf("📝 [MFS] Writing %d bytes to: %s", len(data), path)

	err := c.api.FilesWrite(c.ctx, path, bytes.NewReader(data), shell.FilesWrite.Create(true), shell.FilesWrite.Truncate(true))
	if err != nil {
		return fmt.Errorf("failed to write to MFS file %s: %w", path, err)
	}

	log.Printf("✅ [MFS] Successfully wrote to: %s", path)
	return nil
}

// ReadFromMFS reads data from a file in MFS
func (c *IPFSClient) ReadFromMFS(path string) ([]byte, error) {
	log.Printf("📖 [MFS] Reading from: %s", path)

	reader, err := c.api.FilesRead(c.ctx, path)
	if err != nil {
		return nil, fmt.Errorf("failed to read from MFS file %s: %w", path, err)
	}
	defer reader.Close()

	data, err := io.ReadAll(reader)
	if err != nil {
		return nil, fmt.Errorf("failed to read data from MFS file %s: %w", path, err)
	}

	log.Printf("✅ [MFS] Successfully read %d bytes from: %s", len(data), path)
	return data, nil
}

// GetMFSCID gets the CID of a file or directory in MFS
func (c *IPFSClient) GetMFSCID(path string) (string, error) {
	log.Printf("🔗 [MFS] Getting CID for: %s", path)

	stat, err := c.api.FilesStat(c.ctx, path)
	if err != nil {
		return "", fmt.Errorf("failed to stat MFS path %s: %w", path, err)
	}

	log.Printf("✅ [MFS] CID for %s: %s", path, stat.Hash)
	return stat.Hash, nil
}

// StoreOrderbookMFS stores the orderbook in MFS
func (c *IPFSClient) StoreOrderbookMFS(orderbook *Orderbook) error {
	log.Printf("📚 [MFS_ORDERBOOK] Storing orderbook with %d orders", len(orderbook.Orders))

	// Ensure the orderbook directory exists
	if err := c.EnsureMFSDirectory(c.orderbookPath); err != nil {
		return fmt.Errorf("failed to ensure orderbook directory: %w", err)
	}

	// Convert orderbook to JSON
	orderbookJSON, err := json.Marshal(orderbook)
	if err != nil {
		return fmt.Errorf("failed to marshal orderbook: %w", err)
	}

	// Write to MFS
	orderbookFile := c.orderbookPath + "/orders.json"
	if err := c.WriteToMFS(orderbookFile, orderbookJSON); err != nil {
		return fmt.Errorf("failed to write orderbook to MFS: %w", err)
	}

	log.Printf("✅ [MFS_ORDERBOOK] Successfully stored orderbook in MFS")
	return nil
}

// GetOrderbookMFS retrieves the orderbook from MFS
func (c *IPFSClient) GetOrderbookMFS() (*Orderbook, error) {
	log.Printf("📚 [MFS_ORDERBOOK] Retrieving orderbook from MFS")

	orderbookFile := c.orderbookPath + "/orders.json"

	// Try to read the orderbook file
	data, err := c.ReadFromMFS(orderbookFile)
	if err != nil {
		return nil, fmt.Errorf("failed to read orderbook from MFS: %w", err)
	}

	// Unmarshal to Orderbook struct
	var orderbook Orderbook
	if err := json.Unmarshal(data, &orderbook); err != nil {
		return nil, fmt.Errorf("failed to unmarshal orderbook: %w", err)
	}

	log.Printf("📚 [MFS_ORDERBOOK] Successfully retrieved orderbook with %d orders", len(orderbook.Orders))
	return &orderbook, nil
}

// PublishOrderbookMFS publishes the MFS orderbook to IPNS for external access
func (c *IPFSClient) PublishOrderbookMFS(keyName string) error {
	log.Printf("📝 [MFS_IPNS] Publishing MFS orderbook to IPNS key: %s", keyName)

	// Get the CID of the orderbook directory
	cid, err := c.GetMFSCID(c.orderbookPath)
	if err != nil {
		return fmt.Errorf("failed to get MFS CID: %w", err)
	}

	// Publish to IPNS - only the owner of this key can do this
	err = c.api.Publish(cid, keyName)
	if err != nil {
		return fmt.Errorf("failed to publish MFS to IPNS: %w", err)
	}

	log.Printf("✅ [MFS_IPNS] Published MFS orderbook CID %s to IPNS key %s", cid, keyName)
	log.Printf("🔒 [MFS_IPNS] External access: /ipns/%s → /ipfs/%s/orders.json", keyName, cid)
	log.Printf("📝 [MFS_IPNS] Note: IPNS resolution may take time to propagate through the network")
	return nil
}

// GetOrderbookFromIPNSExternal gets orderbook from IPNS (for external nodes)
func (c *IPFSClient) GetOrderbookFromIPNSExternal(keyName string) (*Orderbook, error) {
	log.Printf("📚 [EXTERNAL] Getting orderbook from IPNS key: %s", keyName)

	// Resolve IPNS to get current CID
	cid, err := c.ResolveIPNS(keyName)
	if err != nil {
		return nil, fmt.Errorf("failed to resolve IPNS key '%s': %w", keyName, err)
	}

	log.Printf("📚 [EXTERNAL] Resolved IPNS to CID: %s", cid)

	// Get the orderbook from the published CID
	orderbookFile := cid + "/orders.json"
	data, err := c.api.Cat(orderbookFile)
	if err != nil {
		return nil, fmt.Errorf("failed to read orderbook from published CID: %w", err)
	}
	defer data.Close()

	orderbookData, err := io.ReadAll(data)
	if err != nil {
		return nil, fmt.Errorf("failed to read orderbook data: %w", err)
	}

	// Unmarshal to Orderbook struct
	var orderbook Orderbook
	if err := json.Unmarshal(orderbookData, &orderbook); err != nil {
		return nil, fmt.Errorf("failed to unmarshal orderbook: %w", err)
	}

	log.Printf("📚 [EXTERNAL] Successfully retrieved orderbook with %d orders", len(orderbook.Orders))
	return &orderbook, nil
}

// Security and Access Control Documentation:
//
// MFS + IPNS Security Model:
// 1. MFS is LOCAL to your IPFS node - only you can modify it
// 2. IPNS key ownership - only the creator can publish to their key
// 3. External access is READ-ONLY through IPNS resolution
// 4. No external node can modify your MFS or publish to your IPNS key
//
// Access Patterns:
// - Creator (you): MFS operations + IPNS publishing
// - External nodes: IPNS resolution + read-only access to published content
//
// Example External Access:
// ipfs name resolve /ipns/your-key-name
// ipfs cat /ipfs/QmXXX.../orders.json

// ValidateIPNSKeyOwnership checks if the current node owns the IPNS key
func (c *IPFSClient) ValidateIPNSKeyOwnership(keyName string) (bool, error) {
	log.Printf("🔒 [SECURITY] Validating IPNS key ownership: %s", keyName)

	// Get all keys owned by this node
	keys, err := c.api.KeyList(c.ctx)
	if err != nil {
		return false, fmt.Errorf("failed to list keys: %w", err)
	}

	// Check if we own this key
	for _, key := range keys {
		if key.Name == keyName {
			log.Printf("✅ [SECURITY] This node owns IPNS key: %s (ID: %s)", keyName, key.Id)
			return true, nil
		}
	}

	log.Printf("❌ [SECURITY] This node does NOT own IPNS key: %s", keyName)
	return false, nil
}

// SecurePublishOrderbookMFS publishes MFS to IPNS with ownership validation
func (c *IPFSClient) SecurePublishOrderbookMFS(keyName string) error {
	log.Printf("🔒 [SECURE_PUBLISH] Securely publishing MFS orderbook to IPNS: %s", keyName)

	// Validate ownership first
	ownsKey, err := c.ValidateIPNSKeyOwnership(keyName)
	if err != nil {
		return fmt.Errorf("failed to validate key ownership: %w", err)
	}

	if !ownsKey {
		return fmt.Errorf("security violation: this node does not own IPNS key '%s'", keyName)
	}

	// Safe to publish - we own the key
	return c.PublishOrderbookMFS(keyName)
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
	// c.SetCachedOrderbookCID(keyName, cid) // Removed - using MFS now

	// Give IPNS a moment to propagate locally
	time.Sleep(1 * time.Second)

	return nil
}

// ResolveIPNS resolves an IPNS key to get the current CID using local node only
func (c *IPFSClient) ResolveIPNS(keyName string) (string, error) {
	log.Printf("🔍 [IPNS] Resolving IPNS key: %s", keyName)

	// First, get the key ID to ensure the key exists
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

	log.Printf("🔍 [IPNS] Found key: %s (ID: %s)", keyName, keyID)

	// Try to resolve using the key ID first (more reliable for local resolution)
	cid, err := c.api.ResolvePath("/ipns/" + keyID)
	if err == nil {
		log.Printf("✅ [IPNS] Resolved key ID '%s' to CID: %s", keyID, cid)
		return cid, nil
	}

	log.Printf("⚠️ [IPNS] Failed to resolve by key ID '%s': %v", keyID, err)

	// If key ID fails, try resolving by key name
	cid, err = c.api.ResolvePath("/ipns/" + keyName)
	if err == nil {
		log.Printf("✅ [IPNS] Resolved key name '%s' to CID: %s", keyName, cid)
		return cid, nil
	}

	log.Printf("⚠️ [IPNS] Failed to resolve by key name '%s': %v", keyName, err)

	// Both methods failed - this means the IPNS record hasn't been published yet
	// or there's a propagation delay. Since we know the key exists, return a helpful error
	return "", fmt.Errorf("IPNS key '%s' exists but no record has been published yet (try publishing first)", keyName)
}

// GetOrderbookFromIPNS gets the current orderbook from MFS (legacy function name)
func (c *IPFSClient) GetOrderbookFromIPNS(keyName string) (*Orderbook, error) {
	return c.GetOrderbookMFS()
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

// AddOrderToOrderbook adds a new order to the orderbook using MFS
func (c *IPFSClient) AddOrderToOrderbook(keyName string, orderCID string) error {
	log.Printf("📚 [MFS_ORDERBOOK] Adding order to orderbook: CID=%s", orderCID)

	// Get current orderbook from MFS
	var orderbook *Orderbook
	var err error

	orderbook, err = c.GetOrderbookMFS()
	if err != nil {
		log.Printf("📚 [MFS_ORDERBOOK] No existing orderbook found, creating new one: %v", err)
		// If orderbook doesn't exist, create a new one
		orderbook = &Orderbook{
			Orders:    []string{},
			UpdatedAt: time.Now(),
		}
	} else {
		log.Printf("📚 [MFS_ORDERBOOK] Found existing orderbook with %d orders", len(orderbook.Orders))
	}

	// Add the new order CID
	oldCount := len(orderbook.Orders)
	orderbook.Orders = append(orderbook.Orders, orderCID)
	orderbook.UpdatedAt = time.Now()

	log.Printf("📚 [MFS_ORDERBOOK] Added order - Count: %d → %d", oldCount, len(orderbook.Orders))

	// Store updated orderbook in MFS
	if err := c.StoreOrderbookMFS(orderbook); err != nil {
		log.Printf("❌ [MFS_ORDERBOOK] Failed to store orderbook in MFS: %v", err)
		return err
	}

	// Publish to IPNS (optional, for external access)
	if err := c.PublishOrderbookMFS(keyName); err != nil {
		log.Printf("⚠️ [MFS_ORDERBOOK] Failed to publish to IPNS (non-critical): %v", err)
		// Don't return error here, MFS storage is the primary mechanism
	}

	log.Printf("✅ [MFS_ORDERBOOK] Successfully added order to orderbook")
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

// UpdateOrderInOrderbook updates an existing order in the orderbook using MFS
func (c *IPFSClient) UpdateOrderInOrderbook(keyName string, newOrderCID string) error {
	log.Printf("📚 [MFS_ORDERBOOK_UPDATE] Updating order in orderbook: NewCID=%s", newOrderCID)

	// Get current orderbook from MFS
	orderbook, err := c.GetOrderbookMFS()
	if err != nil {
		return fmt.Errorf("failed to get current orderbook: %w", err)
	}

	// Get the old order to find its CreateID for replacement
	oldOrder, err := c.GetOrder(newOrderCID)
	if err != nil {
		return fmt.Errorf("failed to get order details: %w", err)
	}

	log.Printf("📚 [MFS_ORDERBOOK_UPDATE] Found order: CreateID=%s", oldOrder.CreateID)

	// Find the old CID for this order by checking all orders
	var oldCID string
	var foundIndex int = -1

	for i, cid := range orderbook.Orders {
		order, err := c.GetOrder(cid)
		if err != nil {
			log.Printf("⚠️ [MFS_ORDERBOOK_UPDATE] Failed to get order %s: %v", cid, err)
			continue
		}
		if order.CreateID == oldOrder.CreateID {
			oldCID = cid
			foundIndex = i
			break
		}
	}

	if foundIndex == -1 {
		log.Printf("⚠️ [MFS_ORDERBOOK_UPDATE] Order with CreateID %s not found in orderbook, adding as new order", oldOrder.CreateID)
		// If not found, add as new order (shouldn't happen in normal flow)
		orderbook.Orders = append(orderbook.Orders, newOrderCID)
	} else {
		log.Printf("📚 [MFS_ORDERBOOK_UPDATE] Replacing old CID %s with new CID %s at index %d", oldCID, newOrderCID, foundIndex)
		// Replace the old CID with the new CID
		orderbook.Orders[foundIndex] = newOrderCID
	}

	orderbook.UpdatedAt = time.Now()

	log.Printf("📚 [MFS_ORDERBOOK_UPDATE] Updated orderbook - Orders count: %d", len(orderbook.Orders))

	// Store updated orderbook in MFS
	if err := c.StoreOrderbookMFS(orderbook); err != nil {
		return fmt.Errorf("failed to store updated orderbook: %w", err)
	}

	// Publish to IPNS (optional, for external access)
	if err := c.PublishOrderbookMFS(keyName); err != nil {
		log.Printf("⚠️ [MFS_ORDERBOOK_UPDATE] Failed to publish to IPNS (non-critical): %v", err)
		// Don't return error here, MFS storage is the primary mechanism
	}

	log.Printf("✅ [MFS_ORDERBOOK_UPDATE] Successfully updated orderbook")
	return nil
}
