package main

import (
	"crypto/sha256"
	"encoding/hex"
	"time"
)

// Swap represents a single swap in the order
type Swap struct {
	CreatedAt             string  `json:"created_at"`
	UpdatedAt             string  `json:"updated_at"`
	DeletedAt             *string `json:"deleted_at"`
	PeerID                string  `json:"peer_id"`
	SwapID                string  `json:"swap_id"`
	AssetID               string  `json:"asset_id"`
	Chain                 string  `json:"chain"`
	ChainID               string  `json:"chain_id"`
	Asset                 string  `json:"asset"`
	Decimals              int     `json:"decimals"`
	HTLCAddress           string  `json:"htlc_address"`
	TokenAddress          string  `json:"token_address"`
	Initiator             string  `json:"initiator"`
	Redeemer              string  `json:"redeemer"`
	Delegate              string  `json:"delegate"`
	Timelock              int     `json:"timelock"`
	FilledAmount          string  `json:"filled_amount"`
	Amount                string  `json:"amount"`
	SecretHash            string  `json:"secret_hash"`
	Secret                string  `json:"secret"`
	InitiateTxHash        string  `json:"initiate_tx_hash"`
	RedeemTxHash          string  `json:"redeem_tx_hash"`
	RefundTxHash          string  `json:"refund_tx_hash"`
	InitiateBlockNumber   string  `json:"initiate_block_number"`
	RedeemBlockNumber     string  `json:"redeem_block_number"`
	RefundBlockNumber     string  `json:"refund_block_number"`
	RequiredConfirmations int     `json:"required_confirmations"`
	CurrentConfirmations  int     `json:"current_confirmations"`
	InitiateTimestamp     *string `json:"initiate_timestamp"`
	RedeemTimestamp       *string `json:"redeem_timestamp"`
	RefundTimestamp       *string `json:"refund_timestamp"`
}

// Order represents a complete order in the orderbook
type Order struct {
	SourceSwap      Swap    `json:"source_swap"`
	DestinationSwap Swap    `json:"destination_swap"`
	CreatedAt       string  `json:"created_at"`
	UpdatedAt       string  `json:"updated_at"`
	DeletedAt       *string `json:"deleted_at"`
	CreateID        string  `json:"create_id"`
	Status          string  `json:"status"` // "active", "matched", "cancelled"
	CID             string  `json:"cid,omitempty"`
}

// MatchAttempt represents an attempt to match an order
type MatchAttempt struct {
	OrderCID            string    `json:"order_cid"`
	DestinationOwner    string    `json:"destination_owner"`
	DestinationDelegate string    `json:"destination_delegate"`
	Timestamp           time.Time `json:"timestamp"`
}

// Orderbook represents the root structure of all orders
type Orderbook struct {
	Orders    []string  `json:"orders"` // Array of order CIDs
	RootCID   string    `json:"root_cid"`
	UpdatedAt time.Time `json:"updated_at"`
}

// Asset represents a blockchain asset with its network and identifier
type Asset struct {
	Network string `json:"network"`
	Token   string `json:"token"`
}

// String returns the asset as a string in format "network:token"
func (a Asset) String() string {
	return a.Network + ":" + a.Token
}

// OrderSide represents either source or destination side of an order
type OrderSide struct {
	Asset    Asset  `json:"asset"`
	Owner    string `json:"owner"`
	Delegate string `json:"delegate"`
	Amount   string `json:"amount"`
}

// CreateOrderMessage represents the incoming message for creating an order
type CreateOrderMessage struct {
	Source      OrderSide `json:"source"`
	Destination OrderSide `json:"destination"`
	SecretHash  string    `json:"secret_hash"`
}

// MatchOrderMessage represents the incoming message for matching an order
type MatchOrderMessage struct {
	OrderCID             string `json:"order_cid"`
	SourceRedeemer       string `json:"source_redeemer"`
	DestinationInitiator string `json:"destination_initiator"`
}

// OrderCreatedMessage represents the outgoing message when an order is created
type OrderCreatedMessage struct {
	Timestamp time.Time `json:"timestamp"`
	CID       string    `json:"cid"`
}

// OrderMatchedMessage represents the outgoing message when an order is matched
type OrderMatchedMessage struct {
	Timestamp            time.Time `json:"timestamp"`
	CreateID             string    `json:"create_id"`
	OrderCID             string    `json:"order_cid"`
	SourceInitiator      string    `json:"source_initiator"`
	DestinationInitiator string    `json:"destination_initiator"`
}

// SourceInitMessage represents the incoming message for source swap initiation
type SourceInitMessage struct {
	OldCID          string `json:"old_cid"`
	CreateID        string `json:"create_id"`
	TxHash          string `json:"tx_hash"`
	BlockNumber     string `json:"block_number"`
	Timestamp       string `json:"timestamp"`
	Source_Init_CID string `json:"source_init_cid"`
}

// DestinationInitMessage represents the incoming message for destination swap initiation
type DestinationInitMessage struct {
	OldCID               string `json:"old_cid"`
	CreateID             string `json:"create_id"`
	TxHash               string `json:"tx_hash"`
	BlockNumber          string `json:"block_number"`
	Timestamp            string `json:"timestamp"`
	Source_Init_CID      string `json:"source_init_cid"`
	Destination_Init_CID string `json:"destination_init_cid"`
}

// SourceRedeemMessage represents the incoming message for source swap redemption
type SourceRedeemMessage struct {
	OldCID            string `json:"old_cid"`
	CreateID          string `json:"create_id"`
	TxHash            string `json:"tx_hash"`
	BlockNumber       string `json:"block_number"`
	Timestamp         string `json:"timestamp"`
	Secret            string `json:"secret"`
	Source_Redeem_CID string `json:"source_redeem_cid"`
}

// DestinationRedeemMessage represents the incoming message for destination swap redemption
type DestinationRedeemMessage struct {
	OldCID                 string `json:"old_cid"`
	CreateID               string `json:"create_id"`
	TxHash                 string `json:"tx_hash"`
	BlockNumber            string `json:"block_number"`
	Timestamp              string `json:"timestamp"`
	Secret                 string `json:"secret"`
	Destination_Init_CID   string `json:"destination_init_cid"`
	Destination_Redeem_CID string `json:"destination_redeem_cid"`
}

// ValidationError represents an error during order validation
type ValidationError struct {
	Field   string `json:"field"`
	Message string `json:"message"`
}

func (ve ValidationError) Error() string {
	return ve.Field + ": " + ve.Message
}

// CreateOrderFromMessage creates an Order from a CreateOrderMessage
func CreateOrderFromMessage(msg *CreateOrderMessage) *Order {
	now := time.Now().UTC().Format(time.RFC3339Nano)

	// Create CreateID from secret hash
	createID := CreateIDFromSecretHash(msg.SecretHash)

	// Convert simple message format to swap-based order format
	sourceSwap := Swap{
		CreatedAt:             now,
		UpdatedAt:             now,
		DeletedAt:             nil,
		PeerID:                "",
		SwapID:                "",
		AssetID:               "",
		Chain:                 msg.Source.Asset.Network,
		Asset:                 msg.Source.Asset.Token,
		HTLCAddress:           "",
		TokenAddress:          "",
		Initiator:             msg.Source.Owner,
		Redeemer:              "",
		Delegate:              msg.Source.Delegate,
		Timelock:              0,
		FilledAmount:          "0",
		Amount:                msg.Source.Amount,
		SecretHash:            msg.SecretHash,
		Secret:                "",
		InitiateTxHash:        "",
		RedeemTxHash:          "",
		RefundTxHash:          "",
		InitiateBlockNumber:   "0",
		RedeemBlockNumber:     "0",
		RefundBlockNumber:     "0",
		RequiredConfirmations: 0,
		CurrentConfirmations:  0,
		InitiateTimestamp:     nil,
		RedeemTimestamp:       nil,
		RefundTimestamp:       nil,
	}

	destinationSwap := Swap{
		CreatedAt:             now,
		UpdatedAt:             now,
		DeletedAt:             nil,
		PeerID:                "",
		SwapID:                "",
		AssetID:               "",
		Chain:                 msg.Destination.Asset.Network,
		Asset:                 msg.Destination.Asset.Token,
		HTLCAddress:           "",
		TokenAddress:          "",
		Initiator:             msg.Destination.Owner,
		Redeemer:              "",
		Delegate:              msg.Destination.Delegate,
		Timelock:              0,
		FilledAmount:          "0",
		Amount:                msg.Destination.Amount,
		SecretHash:            msg.SecretHash,
		Secret:                "",
		InitiateTxHash:        "",
		RedeemTxHash:          "",
		RefundTxHash:          "",
		InitiateBlockNumber:   "0",
		RedeemBlockNumber:     "0",
		RefundBlockNumber:     "0",
		RequiredConfirmations: 0,
		CurrentConfirmations:  0,
		InitiateTimestamp:     nil,
		RedeemTimestamp:       nil,
		RefundTimestamp:       nil,
	}

	return &Order{
		SourceSwap:      sourceSwap,
		DestinationSwap: destinationSwap,
		CreatedAt:       now,
		UpdatedAt:       now,
		DeletedAt:       nil,
		CreateID:        createID,
		Status:          "active",
	}
}

// CreateIDFromSecretHash creates a CreateID by hashing the secret hash
func CreateIDFromSecretHash(secretHash string) string {
	// Remove 0x prefix if present
	if len(secretHash) > 2 && secretHash[:2] == "0x" {
		secretHash = secretHash[2:]
	}

	// Hash the secret hash
	hash := sha256.Sum256([]byte(secretHash))
	return hex.EncodeToString(hash[:])
}
