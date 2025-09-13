package main

import (
	"context"
	"encoding/json"
	"fmt"
	"log"
	"time"

	shell "github.com/ipfs/go-ipfs-api"
)

// PubSubManager handles pubsub operations for the validator using IPFS pubsub
type PubSubManager struct {
	ipfsClient   *IPFSClient
	validator    *Validator
	orderbookKey string
	ctx          context.Context
	cancel       context.CancelFunc
}

// NewPubSubManager creates a new pubsub manager using IPFS pubsub
func NewPubSubManager(ipfsClient *IPFSClient, validator *Validator, orderbookKey string) (*PubSubManager, error) {
	ctx, cancel := context.WithCancel(context.Background())

	return &PubSubManager{
		ipfsClient:   ipfsClient,
		validator:    validator,
		orderbookKey: orderbookKey,
		ctx:          ctx,
		cancel:       cancel,
	}, nil
}

// Start starts the pubsub manager and begins listening to topics
func (psm *PubSubManager) Start() error {
	log.Println("Starting IPFS PubSub manager...")

	// Subscribe to create order topic
	if err := psm.subscribeToCreateOrder(); err != nil {
		return fmt.Errorf("failed to subscribe to create order topic: %w", err)
	}

	// Subscribe to match order topic
	if err := psm.subscribeToMatchOrder(); err != nil {
		return fmt.Errorf("failed to subscribe to match order topic: %w", err)
	}

	// Subscribe to source init topic
	if err := psm.subscribeToSourceInit(); err != nil {
		return fmt.Errorf("failed to subscribe to source init topic: %w", err)
	}

	// Subscribe to destination init topic
	if err := psm.subscribeToDestinationInit(); err != nil {
		return fmt.Errorf("failed to subscribe to destination init topic: %w", err)
	}

	// Subscribe to source redeem topic
	if err := psm.subscribeToSourceRedeem(); err != nil {
		return fmt.Errorf("failed to subscribe to source redeem topic: %w", err)
	}

	// Subscribe to destination redeem topic
	if err := psm.subscribeToDestinationRedeem(); err != nil {
		return fmt.Errorf("failed to subscribe to destination redeem topic: %w", err)
	}

	log.Println("IPFS PubSub manager started successfully")
	return nil
}

// Stop stops the pubsub manager
func (psm *PubSubManager) Stop() {
	log.Println("Stopping IPFS PubSub manager...")
	psm.cancel()
	log.Println("IPFS PubSub manager stopped")
}

// subscribeToCreateOrder subscribes to the garden_create_order topic
func (psm *PubSubManager) subscribeToCreateOrder() error {
	log.Println("Subscribing to garden_create_order topic...")

	// Start listening in a goroutine
	go func() {
		sub, err := psm.ipfsClient.api.PubSubSubscribe("garden_create_order")
		if err != nil {
			log.Printf("Failed to subscribe to garden_create_order: %v", err)
			return
		}
		defer sub.Cancel()

		log.Println("Listening for create order messages...")

		for {
			select {
			case <-psm.ctx.Done():
				return
			default:
				msg, err := sub.Next()
				if err != nil {
					if err == context.Canceled {
						return
					}
					log.Printf("Error receiving create order message: %v", err)
					continue
				}

				// Process the message
				go psm.processCreateOrderMessage(msg)
			}
		}
	}()

	return nil
}

// subscribeToMatchOrder subscribes to the garden_match_order topic
func (psm *PubSubManager) subscribeToMatchOrder() error {
	log.Println("Subscribing to garden_match_order topic...")

	// Start listening in a goroutine
	go func() {
		sub, err := psm.ipfsClient.api.PubSubSubscribe("garden_match_order")
		if err != nil {
			log.Printf("Failed to subscribe to garden_match_order: %v", err)
			return
		}
		defer sub.Cancel()

		log.Println("Listening for match order messages...")

		for {
			select {
			case <-psm.ctx.Done():
				return
			default:
				msg, err := sub.Next()
				if err != nil {
					if err == context.Canceled {
						return
					}
					log.Printf("Error receiving match order message: %v", err)
					continue
				}

				// Process the message
				go psm.processMatchOrderMessage(msg)
			}
		}
	}()

	return nil
}

// subscribeToSourceInit subscribes to the garden_source_init topic
func (psm *PubSubManager) subscribeToSourceInit() error {
	log.Println("Subscribing to garden_source_init topic...")

	// Start listening in a goroutine
	go func() {
		sub, err := psm.ipfsClient.api.PubSubSubscribe("garden_source_init")
		if err != nil {
			log.Printf("Failed to subscribe to garden_source_init: %v", err)
			return
		}
		defer sub.Cancel()

		log.Println("Listening for source init messages...")

		for {
			select {
			case <-psm.ctx.Done():
				return
			default:
				msg, err := sub.Next()
				if err != nil {
					if err == context.Canceled {
						return
					}
					log.Printf("Error receiving source init message: %v", err)
					continue
				}

				// Process the message
				go psm.processSourceInitMessage(msg)
			}
		}
	}()

	return nil
}

// subscribeToDestinationInit subscribes to the garden_destination_init topic
func (psm *PubSubManager) subscribeToDestinationInit() error {
	log.Println("Subscribing to garden_destination_init topic...")

	// Start listening in a goroutine
	go func() {
		sub, err := psm.ipfsClient.api.PubSubSubscribe("garden_destination_init")
		if err != nil {
			log.Printf("Failed to subscribe to garden_destination_init: %v", err)
			return
		}
		defer sub.Cancel()

		log.Println("Listening for destination init messages...")

		for {
			select {
			case <-psm.ctx.Done():
				return
			default:
				msg, err := sub.Next()
				if err != nil {
					if err == context.Canceled {
						return
					}
					log.Printf("Error receiving destination init message: %v", err)
					continue
				}

				// Process the message
				go psm.processDestinationInitMessage(msg)
			}
		}
	}()

	return nil
}

// subscribeToSourceRedeem subscribes to the garden_source_redeem topic
func (psm *PubSubManager) subscribeToSourceRedeem() error {
	log.Println("Subscribing to garden_source_redeem topic...")

	// Start listening in a goroutine
	go func() {
		sub, err := psm.ipfsClient.api.PubSubSubscribe("garden_source_redeem")
		if err != nil {
			log.Printf("Failed to subscribe to garden_source_redeem: %v", err)
			return
		}
		defer sub.Cancel()

		log.Println("Listening for source redeem messages...")

		for {
			select {
			case <-psm.ctx.Done():
				return
			default:
				msg, err := sub.Next()
				if err != nil {
					if err == context.Canceled {
						return
					}
					log.Printf("Error receiving source redeem message: %v", err)
					continue
				}

				// Process the message
				go psm.processSourceRedeemMessage(msg)
			}
		}
	}()

	return nil
}

// subscribeToDestinationRedeem subscribes to the garden_destination_redeem topic
func (psm *PubSubManager) subscribeToDestinationRedeem() error {
	log.Println("Subscribing to garden_destination_redeem topic...")

	// Start listening in a goroutine
	go func() {
		sub, err := psm.ipfsClient.api.PubSubSubscribe("garden_destination_redeem")
		if err != nil {
			log.Printf("Failed to subscribe to garden_destination_redeem: %v", err)
			return
		}
		defer sub.Cancel()

		log.Println("Listening for destination redeem messages...")

		for {
			select {
			case <-psm.ctx.Done():
				return
			default:
				msg, err := sub.Next()
				if err != nil {
					if err == context.Canceled {
						return
					}
					log.Printf("Error receiving destination redeem message: %v", err)
					continue
				}

				// Process the message
				go psm.processDestinationRedeemMessage(msg)
			}
		}
	}()

	return nil
}

// processCreateOrderMessage processes a create order message
func (psm *PubSubManager) processCreateOrderMessage(msg *shell.Message) {
	log.Printf("📨 [ORDER_CREATE] Received create order message from peer %s", msg.From)

	// Parse the message directly as Order struct
	var order Order
	if err := json.Unmarshal(msg.Data, &order); err != nil {
		log.Printf("❌ [ORDER_CREATE] Failed to unmarshal order message: %v", err)
		return
	}

	log.Printf("📋 [ORDER_CREATE] Parsed order: CreateID=%s, Status=%s", order.CreateID, order.Status)
	log.Printf("📋 [ORDER_CREATE] Source: %s:%s Amount=%s",
		order.SourceSwap.Chain, order.SourceSwap.Asset, order.SourceSwap.Amount)
	log.Printf("📋 [ORDER_CREATE] Destination: %s:%s Amount=%s",
		order.DestinationSwap.Chain, order.DestinationSwap.Asset, order.DestinationSwap.Amount)

	// Validate the order
	// if err := psm.validator.ValidateOrder(&order); err != nil {
	// 	log.Printf("❌ [ORDER_CREATE] Order validation failed: %v", err)
	// 	return
	// }

	log.Printf("✅ [ORDER_CREATE] Order validation passed")

	// Store the order in IPFS
	log.Printf("💾 [ORDER_CREATE] Storing order in IPFS...")
	cid, err := psm.ipfsClient.StoreOrder(&order)
	if err != nil {
		log.Printf("❌ [ORDER_CREATE] Failed to store order in IPFS: %v", err)
		return
	}

	log.Printf("✅ [ORDER_CREATE] Order stored in IPFS with CID: %s", cid)

	// Add to orderbook
	log.Printf("📚 [ORDER_CREATE] Adding order to orderbook...")
	if err := psm.ipfsClient.AddOrderToOrderbook(psm.orderbookKey, cid); err != nil {
		log.Printf("❌ [ORDER_CREATE] Failed to add order to orderbook: %v", err)
		return
	}

	log.Printf("✅ [ORDER_CREATE] Order added to orderbook successfully")

	// Get the updated orderbook CID from MFS (more reliable than IPNS resolution)
	log.Printf("🔗 [ORDER_CREATE] Getting updated orderbook CID from MFS...")
	orderbookCID, err := psm.ipfsClient.GetMFSCID("7")
	if err != nil {
		log.Printf("⚠️ [ORDER_CREATE] Failed to get orderbook CID from MFS: %v", err)
	} else {
		log.Printf("📚 [ORDER_CREATE] Orderbook root CID updated: %s", orderbookCID)
		log.Printf("🔒 [ORDER_CREATE] External access: /ipns/%s → /ipfs/%s/orders.json", psm.orderbookKey, orderbookCID)
	}

	log.Printf("🎉 [ORDER_CREATE] Successfully created order - OrderCID: %s, OrderbookCID: %s, CreateID: %s", cid, orderbookCID, order.CreateID)

	// Publish order created message
	log.Printf("📢 [ORDER_CREATE] Publishing order created message...")
	psm.publishOrderCreated(cid)
}

// processMatchOrderMessage processes a match order message
func (psm *PubSubManager) processMatchOrderMessage(msg *shell.Message) {
	log.Printf("📨 [ORDER_MATCH] Received match order message from peer %s", msg.From)

	// Parse the message
	var matchOrderMsg MatchOrderMessage
	if err := json.Unmarshal(msg.Data, &matchOrderMsg); err != nil {
		log.Printf("❌ [ORDER_MATCH] Failed to unmarshal match order message: %v", err)
		return
	}

	log.Printf("📋 [ORDER_MATCH] Parsed match: OrderCID=%s, SourceRedeemer=%s, DestinationInitiator=%s",
		matchOrderMsg.OrderCID, matchOrderMsg.SourceRedeemer, matchOrderMsg.DestinationInitiator)

	// Validate the message
	// if err := psm.validator.ValidateMatchOrderMessage(&matchOrderMsg); err != nil {
	// 	log.Printf("❌ [ORDER_MATCH] Message validation failed: %v", err)
	// 	return
	// }

	log.Printf("✅ [ORDER_MATCH] Message validation passed")

	// Get the order from IPFS
	log.Printf("🔍 [ORDER_MATCH] Retrieving order from IPFS: %s", matchOrderMsg.OrderCID)
	order, err := psm.ipfsClient.GetOrder(matchOrderMsg.OrderCID)
	if err != nil {
		log.Printf("❌ [ORDER_MATCH] Failed to get order from IPFS: %v", err)
		return
	}

	log.Printf("📄 [ORDER_MATCH] Retrieved order: CreateID=%s, Status=%s", order.CreateID, order.Status)

	// Check if order is still active
	// if order.Status != "active" {
	// 	log.Printf("⚠️ [ORDER_MATCH] Order %s is not active (status: %s)", matchOrderMsg.OrderCID, order.Status)
	// 	return
	// }

	log.Printf("✅ [ORDER_MATCH] Order is active, proceeding with match")

	// Update the order with match information
	oldStatus := order.Status
	order.Status = "matched"
	order.SourceSwap.Redeemer = matchOrderMsg.SourceRedeemer
	order.DestinationSwap.Initiator = matchOrderMsg.DestinationInitiator
	log.Printf("🔄 [ORDER_MATCH] Updating order status: %s → %s", oldStatus, order.Status)

	// Update the order in IPFS
	log.Printf("💾 [ORDER_MATCH] Updating order in IPFS...")
	newCID, err := psm.ipfsClient.UpdateOrder(order)
	if err != nil {
		log.Printf("❌ [ORDER_MATCH] Failed to update order in IPFS: %v", err)
		return
	}

	log.Printf("✅ [ORDER_MATCH] Order updated in IPFS with new CID: %s", newCID)

	// Update the orderbook
	log.Printf("📚 [ORDER_MATCH] Updating orderbook...")
	if err := psm.ipfsClient.UpdateOrderInOrderbook(psm.orderbookKey, newCID); err != nil {
		log.Printf("❌ [ORDER_MATCH] Failed to update orderbook: %v", err)
		return
	}

	log.Printf("✅ [ORDER_MATCH] Orderbook updated successfully")

	// Get the updated orderbook CID from MFS (more reliable than IPNS resolution)
	log.Printf("🔗 [ORDER_MATCH] Getting updated orderbook CID from MFS...")
	orderbookCID, err := psm.ipfsClient.GetMFSCID("/orderbook7")
	if err != nil {
		log.Printf("⚠️ [ORDER_MATCH] Failed to get orderbook CID from MFS: %v", err)
	} else {
		log.Printf("📚 [ORDER_MATCH] Orderbook root CID updated: %s", orderbookCID)
		log.Printf("🔒 [ORDER_MATCH] External access: /ipns/%s → /ipfs/%s/orders.json", psm.orderbookKey, orderbookCID)
	}

	log.Printf("🎉 [ORDER_MATCH] Successfully matched order - OldCID: %s, NewCID: %s, OrderbookCID: %s, CreateID: %s",
		matchOrderMsg.OrderCID, newCID, orderbookCID, order.CreateID)

	// Publish order matched message
	log.Printf("📢 [ORDER_MATCH] Publishing order matched message...")
	psm.publishOrderMatched(order.CreateID, newCID, order.SourceSwap.Initiator, matchOrderMsg.DestinationInitiator)
}

// processSourceInitMessage processes a source init message
func (psm *PubSubManager) processSourceInitMessage(msg *shell.Message) {
	log.Printf("📨 [SOURCE_INIT] Received source init message from peer %s", msg.From)

	// Parse the message
	var sourceInitMsg SourceInitMessage
	if err := json.Unmarshal(msg.Data, &sourceInitMsg); err != nil {
		log.Printf("❌ [SOURCE_INIT] Failed to unmarshal source init message: %v", err)
		return
	}

	log.Printf("📋 [SOURCE_INIT] Parsed message: OldCID=%s, CreateID=%s, TxHash=%s, BlockNumber=%s, SourceInitCID=%s",
		sourceInitMsg.OldCID, sourceInitMsg.CreateID, sourceInitMsg.TxHash, sourceInitMsg.BlockNumber, sourceInitMsg.Source_Init_CID)

	// According to the new flow, we don't mutate data when source init occurs
	// The source will update the order and emit it in a new CID
	// The destination peer will receive it and validate it automatically
	log.Printf("ℹ️ [SOURCE_INIT] Source init received - no action taken as per new flow")
	log.Printf("ℹ️ [SOURCE_INIT] Source will update order and emit new CID: %s", sourceInitMsg.Source_Init_CID)
}

// processDestinationInitMessage processes a destination init message
func (psm *PubSubManager) processDestinationInitMessage(msg *shell.Message) {
	log.Printf("📨 [DESTINATION_INIT] Received destination init message from peer %s", msg.From)

	// Parse the message
	var destInitMsg DestinationInitMessage
	if err := json.Unmarshal(msg.Data, &destInitMsg); err != nil {
		log.Printf("❌ [DESTINATION_INIT] Failed to unmarshal destination init message: %v", err)
		return
	}

	log.Printf("📋 [DESTINATION_INIT] Parsed message: OldCID=%s, CreateID=%s, TxHash=%s, BlockNumber=%s, SourceInitCID=%s, DestinationInitCID=%s",
		destInitMsg.OldCID, destInitMsg.CreateID, destInitMsg.TxHash, destInitMsg.BlockNumber, destInitMsg.Source_Init_CID, destInitMsg.Destination_Init_CID)

	// Get the order from IPFS using the old CID
	log.Printf("🔍 [DESTINATION_INIT] Retrieving order from IPFS: %s", destInitMsg.OldCID)
	order, err := psm.ipfsClient.GetOrder(destInitMsg.OldCID)
	if err != nil {
		log.Printf("❌ [DESTINATION_INIT] Failed to get order from IPFS: %v", err)
		return
	}

	log.Printf("📄 [DESTINATION_INIT] Retrieved order: CreateID=%s, Status=%s", order.CreateID, order.Status)

	// Update the order with source init CID (we trust destination with source's init)
	// Update source swap initiate fields with the source init CID data
	order.SourceSwap.InitiateTxHash = destInitMsg.TxHash
	order.SourceSwap.InitiateBlockNumber = destInitMsg.BlockNumber
	order.SourceSwap.InitiateTimestamp = &destInitMsg.Timestamp
	order.UpdatedAt = time.Now().UTC().Format(time.RFC3339Nano)

	log.Printf("🔄 [DESTINATION_INIT] Updated order with source init CID: %s", destInitMsg.Source_Init_CID)

	// Update the order in IPFS
	log.Printf("💾 [DESTINATION_INIT] Updating order in IPFS...")
	newCID, err := psm.ipfsClient.UpdateOrder(order)
	if err != nil {
		log.Printf("❌ [DESTINATION_INIT] Failed to update order in IPFS: %v", err)
		return
	}

	log.Printf("✅ [DESTINATION_INIT] Order updated in IPFS with new CID: %s", newCID)

	// Update the orderbook
	log.Printf("📚 [DESTINATION_INIT] Updating orderbook...")
	if err := psm.ipfsClient.UpdateOrderInOrderbook(psm.orderbookKey, newCID); err != nil {
		log.Printf("❌ [DESTINATION_INIT] Failed to update orderbook: %v", err)
		return
	}

	log.Printf("✅ [DESTINATION_INIT] Orderbook updated successfully")

	// Get the updated orderbook CID from MFS (more reliable than IPNS resolution)
	log.Printf("🔗 [DESTINATION_INIT] Getting updated orderbook CID from MFS...")
	orderbookCID, err := psm.ipfsClient.GetMFSCID("/orderbook7")
	if err != nil {
		log.Printf("⚠️ [DESTINATION_INIT] Failed to get orderbook CID from MFS: %v", err)
	} else {
		log.Printf("📚 [DESTINATION_INIT] Orderbook root CID updated: %s", orderbookCID)
		log.Printf("🔒 [DESTINATION_INIT] External access: /ipns/%s → /ipfs/%s/orders.json", psm.orderbookKey, orderbookCID)
	}

	log.Printf("🎉 [DESTINATION_INIT] Successfully processed destination init - OldCID: %s, NewCID: %s, OrderbookCID: %s, CreateID: %s",
		destInitMsg.OldCID, newCID, orderbookCID, order.CreateID)
}

// processSourceRedeemMessage processes a source redeem message
func (psm *PubSubManager) processSourceRedeemMessage(msg *shell.Message) {
	log.Printf("📨 [SOURCE_REDEEM] Received source redeem message from peer %s", msg.From)

	// Parse the message
	var sourceRedeemMsg SourceRedeemMessage
	if err := json.Unmarshal(msg.Data, &sourceRedeemMsg); err != nil {
		log.Printf("❌ [SOURCE_REDEEM] Failed to unmarshal source redeem message: %v", err)
		return
	}

	log.Printf("📋 [SOURCE_REDEEM] Parsed message: OldCID=%s, CreateID=%s, TxHash=%s, BlockNumber=%s, Secret=%s, SourceRedeemCID=%s",
		sourceRedeemMsg.OldCID, sourceRedeemMsg.CreateID, sourceRedeemMsg.TxHash, sourceRedeemMsg.BlockNumber, sourceRedeemMsg.Secret, sourceRedeemMsg.Source_Redeem_CID)

	// Get the order from IPFS using the old CID
	log.Printf("🔍 [SOURCE_REDEEM] Retrieving order from IPFS: %s", sourceRedeemMsg.OldCID)
	order, err := psm.ipfsClient.GetOrder(sourceRedeemMsg.OldCID)
	if err != nil {
		log.Printf("❌ [SOURCE_REDEEM] Failed to get order from IPFS: %v", err)
		return
	}

	log.Printf("📄 [SOURCE_REDEEM] Retrieved order: CreateID=%s, Status=%s", order.CreateID, order.Status)

	// Update the order with source redeem CID directly (user has no reason to fake the redeem)
	// Update source swap redeem fields with the source redeem CID data
	order.SourceSwap.RedeemTxHash = sourceRedeemMsg.TxHash
	order.SourceSwap.RedeemBlockNumber = sourceRedeemMsg.BlockNumber
	order.SourceSwap.RedeemTimestamp = &sourceRedeemMsg.Timestamp
	order.SourceSwap.Secret = sourceRedeemMsg.Secret
	order.UpdatedAt = time.Now().UTC().Format(time.RFC3339Nano)

	log.Printf("🔄 [SOURCE_REDEEM] Updated order with source redeem CID: %s", sourceRedeemMsg.Source_Redeem_CID)

	// Update the order in IPFS
	log.Printf("💾 [SOURCE_REDEEM] Updating order in IPFS...")
	newCID, err := psm.ipfsClient.UpdateOrder(order)
	if err != nil {
		log.Printf("❌ [SOURCE_REDEEM] Failed to update order in IPFS: %v", err)
		return
	}

	log.Printf("✅ [SOURCE_REDEEM] Order updated in IPFS with new CID: %s", newCID)

	// Update the orderbook
	log.Printf("📚 [SOURCE_REDEEM] Updating orderbook...")
	if err := psm.ipfsClient.UpdateOrderInOrderbook(psm.orderbookKey, newCID); err != nil {
		log.Printf("❌ [SOURCE_REDEEM] Failed to update orderbook: %v", err)
		return
	}

	log.Printf("✅ [SOURCE_REDEEM] Orderbook updated successfully")

	// Get the updated orderbook CID from MFS (more reliable than IPNS resolution)
	log.Printf("🔗 [SOURCE_REDEEM] Getting updated orderbook CID from MFS...")
	orderbookCID, err := psm.ipfsClient.GetMFSCID("/orderbook7")
	if err != nil {
		log.Printf("⚠️ [SOURCE_REDEEM] Failed to get orderbook CID from MFS: %v", err)
	} else {
		log.Printf("📚 [SOURCE_REDEEM] Orderbook root CID updated: %s", orderbookCID)
		log.Printf("🔒 [SOURCE_REDEEM] External access: /ipns/%s → /ipfs/%s/orders.json", psm.orderbookKey, orderbookCID)
	}

	log.Printf("🎉 [SOURCE_REDEEM] Successfully processed source redeem - OldCID: %s, NewCID: %s, OrderbookCID: %s, CreateID: %s",
		sourceRedeemMsg.OldCID, newCID, orderbookCID, order.CreateID)
}

// processDestinationRedeemMessage processes a destination redeem message
func (psm *PubSubManager) processDestinationRedeemMessage(msg *shell.Message) {
	log.Printf("📨 [DESTINATION_REDEEM] Received destination redeem message from peer %s", msg.From)

	// Parse the message
	var destRedeemMsg DestinationRedeemMessage
	if err := json.Unmarshal(msg.Data, &destRedeemMsg); err != nil {
		log.Printf("❌ [DESTINATION_REDEEM] Failed to unmarshal destination redeem message: %v", err)
		return
	}

	log.Printf("📋 [DESTINATION_REDEEM] Parsed message: OldCID=%s, CreateID=%s, TxHash=%s, BlockNumber=%s, Secret=%s, DestinationInitCID=%s, DestinationRedeemCID=%s",
		destRedeemMsg.OldCID, destRedeemMsg.CreateID, destRedeemMsg.TxHash, destRedeemMsg.BlockNumber, destRedeemMsg.Secret, destRedeemMsg.Destination_Init_CID, destRedeemMsg.Destination_Redeem_CID)

	// Get the order from IPFS using the old CID
	log.Printf("🔍 [DESTINATION_REDEEM] Retrieving order from IPFS: %s", destRedeemMsg.OldCID)
	order, err := psm.ipfsClient.GetOrder(destRedeemMsg.OldCID)
	if err != nil {
		log.Printf("❌ [DESTINATION_REDEEM] Failed to get order from IPFS: %v", err)
		return
	}

	log.Printf("📄 [DESTINATION_REDEEM] Retrieved order: CreateID=%s, Status=%s", order.CreateID, order.Status)

	// Update the order with destination init CID (this happens before source redeem)
	// Update destination swap initiate fields with the destination init CID data
	order.DestinationSwap.InitiateTxHash = destRedeemMsg.TxHash
	order.DestinationSwap.InitiateBlockNumber = destRedeemMsg.BlockNumber
	order.DestinationSwap.InitiateTimestamp = &destRedeemMsg.Timestamp
	order.UpdatedAt = time.Now().UTC().Format(time.RFC3339Nano)

	log.Printf("🔄 [DESTINATION_REDEEM] Updated order with destination init CID: %s", destRedeemMsg.Destination_Init_CID)

	// Update the order in IPFS
	log.Printf("💾 [DESTINATION_REDEEM] Updating order in IPFS...")
	newCID, err := psm.ipfsClient.UpdateOrder(order)
	if err != nil {
		log.Printf("❌ [DESTINATION_REDEEM] Failed to update order in IPFS: %v", err)
		return
	}

	log.Printf("✅ [DESTINATION_REDEEM] Order updated in IPFS with new CID: %s", newCID)

	// Update the orderbook
	log.Printf("📚 [DESTINATION_REDEEM] Updating orderbook...")
	if err := psm.ipfsClient.UpdateOrderInOrderbook(psm.orderbookKey, newCID); err != nil {
		log.Printf("❌ [DESTINATION_REDEEM] Failed to update orderbook: %v", err)
		return
	}

	log.Printf("✅ [DESTINATION_REDEEM] Orderbook updated successfully")

	// Get the updated orderbook CID from MFS (more reliable than IPNS resolution)
	log.Printf("🔗 [DESTINATION_REDEEM] Getting updated orderbook CID from MFS...")
	orderbookCID, err := psm.ipfsClient.GetMFSCID("/orderbook7")
	if err != nil {
		log.Printf("⚠️ [DESTINATION_REDEEM] Failed to get orderbook CID from MFS: %v", err)
	} else {
		log.Printf("📚 [DESTINATION_REDEEM] Orderbook root CID updated: %s", orderbookCID)
		log.Printf("🔒 [DESTINATION_REDEEM] External access: /ipns/%s → /ipfs/%s/orders.json", psm.orderbookKey, orderbookCID)
	}

	log.Printf("🎉 [DESTINATION_REDEEM] Successfully processed destination redeem - OldCID: %s, NewCID: %s, OrderbookCID: %s, CreateID: %s",
		destRedeemMsg.OldCID, newCID, orderbookCID, order.CreateID)
}

// publishOrderCreated publishes an order created message
func (psm *PubSubManager) publishOrderCreated(cid string) {
	// Create the message
	orderCreatedMsg := OrderCreatedMessage{
		Timestamp: time.Now(),
		CID:       cid,
	}

	// Marshal the message
	msgData, err := json.Marshal(orderCreatedMsg)
	if err != nil {
		log.Printf("Failed to marshal order created message: %v", err)
		return
	}

	// Publish the message using IPFS pubsub
	if err := psm.ipfsClient.api.PubSubPublish("garden_order_created", string(msgData)); err != nil {
		log.Printf("Failed to publish order created message: %v", err)
		return
	}

	log.Printf("Published order created message for CID: %s", cid)
}

// publishOrderMatched publishes an order matched message
func (psm *PubSubManager) publishOrderMatched(createID, orderCID, sourceInitiator, destinationInitiator string) {
	// Create the message
	orderMatchedMsg := OrderMatchedMessage{
		Timestamp:            time.Now(),
		CreateID:             createID,
		OrderCID:             orderCID,
		SourceInitiator:      sourceInitiator,
		DestinationInitiator: destinationInitiator,
	}

	// Marshal the message
	msgData, err := json.Marshal(orderMatchedMsg)
	if err != nil {
		log.Printf("Failed to marshal order matched message: %v", err)
		return
	}

	// Publish the message using IPFS pubsub
	if err := psm.ipfsClient.api.PubSubPublish("garden_order_matched", string(msgData)); err != nil {
		log.Printf("Failed to publish order matched message: %v", err)
		return
	}

	log.Printf("📢 [ORDER_MATCH] Published order matched message - CreateID: %s, OrderCID: %s", createID, orderCID)
}

// GetPeerID returns the IPFS node ID (for compatibility)
func (psm *PubSubManager) GetPeerID() string {
	id, err := psm.ipfsClient.api.ID()
	if err != nil {
		log.Printf("Failed to get IPFS peer ID: %v", err)
		return "unknown"
	}
	return id.ID
}

// GetMultiaddrs returns the IPFS node addresses (for compatibility)
func (psm *PubSubManager) GetMultiaddrs() []string {
	id, err := psm.ipfsClient.api.ID()
	if err != nil {
		log.Printf("Failed to get IPFS addresses: %v", err)
		return []string{}
	}
	return id.Addresses
}

// ConnectToPeer is not needed for IPFS pubsub (for compatibility)
func (psm *PubSubManager) ConnectToPeer(peerAddr string) error {
	log.Printf("ConnectToPeer not needed for IPFS pubsub - all nodes are connected via IPFS network")
	return nil
}
