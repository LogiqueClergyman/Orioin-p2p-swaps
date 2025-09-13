package main

import (
	"testing"
)

func TestValidator_ValidateCreateOrderMessage(t *testing.T) {
	validator := NewValidator()

	// Valid message
	validMsg := &CreateOrderMessage{
		Source: OrderSide{
			Asset:    Asset{Network: "arbitrum", Token: "ibtc"},
			Owner:    "0x1234567890123456789012345678901234567890",
			Delegate: "0x0987654321098765432109876543210987654321",
			Amount:   "1000000000000000000",
		},
		Destination: OrderSide{
			Asset:    Asset{Network: "ethereum", Token: "usdc"},
			Owner:    "0x1111111111111111111111111111111111111111",
			Delegate: "0x2222222222222222222222222222222222222222",
			Amount:   "1000000",
		},
		SecretHash: "0x057ff5cacab1d75df04e8e9d349f0d8dd92e87b989244b934d9b09bc99fc4173",
	}

	err := validator.ValidateCreateOrderMessage(validMsg)
	if err != nil {
		t.Errorf("Expected valid message to pass validation, got error: %v", err)
	}

	// Invalid message - same source and destination
	invalidMsg := &CreateOrderMessage{
		Source: OrderSide{
			Asset:    Asset{Network: "arbitrum", Token: "ibtc"},
			Owner:    "0x1234567890123456789012345678901234567890",
			Delegate: "0x0987654321098765432109876543210987654321",
			Amount:   "1000000000000000000",
		},
		Destination: OrderSide{
			Asset:    Asset{Network: "arbitrum", Token: "ibtc"}, // Same as source
			Owner:    "0x1111111111111111111111111111111111111111",
			Delegate: "0x2222222222222222222222222222222222222222",
			Amount:   "1000000",
		},
		SecretHash: "0x057ff5cacab1d75df04e8e9d349f0d8dd92e87b989244b934d9b09bc99fc4173",
	}

	err = validator.ValidateCreateOrderMessage(invalidMsg)
	if err == nil {
		t.Error("Expected invalid message to fail validation")
	}
}

func TestValidator_ValidateMatchOrderMessage(t *testing.T) {
	validator := NewValidator()

	// Valid message
	validMsg := &MatchOrderMessage{
		OrderCID:             "QmTestCID123456789",
		SourceRedeemer:       "0x3333333333333333333333333333333333333333",
		DestinationInitiator: "0x4444444444444444444444444444444444444444",
	}

	err := validator.ValidateMatchOrderMessage(validMsg)
	if err != nil {
		t.Errorf("Expected valid message to pass validation, got error: %v", err)
	}

	// Invalid message - empty CID
	invalidMsg := &MatchOrderMessage{
		OrderCID:             "",
		SourceRedeemer:       "0x3333333333333333333333333333333333333333",
		DestinationInitiator: "0x4444444444444444444444444444444444444444",
	}

	err = validator.ValidateMatchOrderMessage(invalidMsg)
	if err == nil {
		t.Error("Expected invalid message to fail validation")
	}
}

func TestValidator_ValidateOrder(t *testing.T) {
	validator := NewValidator()

	// Valid order
	validOrder := &Order{
		SourceSwap: Swap{
			Chain:      "arbitrum",
			Asset:      "ibtc",
			Initiator:  "0x1234567890123456789012345678901234567890",
			Delegate:   "0x0987654321098765432109876543210987654321",
			Amount:     "1000000000000000000",
			SecretHash: "0x057ff5cacab1d75df04e8e9d349f0d8dd92e87b989244b934d9b09bc99fc4173",
		},
		DestinationSwap: Swap{
			Chain:      "ethereum",
			Asset:      "usdc",
			Initiator:  "0x1111111111111111111111111111111111111111",
			Delegate:   "0x2222222222222222222222222222222222222222",
			Amount:     "1000000",
			SecretHash: "0x057ff5cacab1d75df04e8e9d349f0d8dd92e87b989244b934d9b09bc99fc4173",
		},
		CreatedAt: "2024-01-15T10:30:00Z",
		UpdatedAt: "2024-01-15T10:30:00Z",
		CreateID:  "test-create-id",
		Status:    "active",
	}

	err := validator.ValidateOrder(validOrder)
	if err != nil {
		t.Errorf("Expected valid order to pass validation, got error: %v", err)
	}

	// Invalid order - invalid status
	invalidOrder := &Order{
		SourceSwap: Swap{
			Chain:      "arbitrum",
			Asset:      "ibtc",
			Initiator:  "0x1234567890123456789012345678901234567890",
			Delegate:   "0x0987654321098765432109876543210987654321",
			Amount:     "1000000000000000000",
			SecretHash: "0x057ff5cacab1d75df04e8e9d349f0d8dd92e87b989244b934d9b09bc99fc4173",
		},
		DestinationSwap: Swap{
			Chain:      "ethereum",
			Asset:      "usdc",
			Initiator:  "0x1111111111111111111111111111111111111111",
			Delegate:   "0x2222222222222222222222222222222222222222",
			Amount:     "1000000",
			SecretHash: "0x057ff5cacab1d75df04e8e9d349f0d8dd92e87b989244b934d9b09bc99fc4173",
		},
		CreatedAt: "2024-01-15T10:30:00Z",
		UpdatedAt: "2024-01-15T10:30:00Z",
		CreateID:  "test-create-id",
		Status:    "invalid_status",
	}

	err = validator.ValidateOrder(invalidOrder)
	if err == nil {
		t.Error("Expected invalid order to fail validation")
	}
}

func TestAsset_String(t *testing.T) {
	asset := Asset{Network: "arbitrum", Token: "ibtc"}
	expected := "arbitrum:ibtc"
	if asset.String() != expected {
		t.Errorf("Expected %s, got %s", expected, asset.String())
	}
}

func TestValidationError_Error(t *testing.T) {
	ve := ValidationError{
		Field:   "test_field",
		Message: "test message",
	}
	expected := "test_field: test message"
	if ve.Error() != expected {
		t.Errorf("Expected %s, got %s", expected, ve.Error())
	}
}

func TestCreateOrderFromMessage(t *testing.T) {
	msg := &CreateOrderMessage{
		Source: OrderSide{
			Asset:    Asset{Network: "arbitrum", Token: "ibtc"},
			Owner:    "0x1234567890123456789012345678901234567890",
			Delegate: "0x0987654321098765432109876543210987654321",
			Amount:   "1000000000000000000",
		},
		Destination: OrderSide{
			Asset:    Asset{Network: "ethereum", Token: "usdc"},
			Owner:    "0x1111111111111111111111111111111111111111",
			Delegate: "0x2222222222222222222222222222222222222222",
			Amount:   "1000000",
		},
		SecretHash: "0x057ff5cacab1d75df04e8e9d349f0d8dd92e87b989244b934d9b09bc99fc4173",
	}

	order := CreateOrderFromMessage(msg)

	// Check basic fields
	if order.Status != "active" {
		t.Errorf("Expected status 'active', got '%s'", order.Status)
	}

	if order.CreateID == "" {
		t.Error("Expected CreateID to be set")
	}

	// Check source swap
	if order.SourceSwap.Chain != "arbitrum" {
		t.Errorf("Expected source chain 'arbitrum', got '%s'", order.SourceSwap.Chain)
	}

	if order.SourceSwap.Asset != "ibtc" {
		t.Errorf("Expected source asset 'ibtc', got '%s'", order.SourceSwap.Asset)
	}

	if order.SourceSwap.Initiator != "0x1234567890123456789012345678901234567890" {
		t.Errorf("Expected source initiator, got '%s'", order.SourceSwap.Initiator)
	}

	// Check destination swap
	if order.DestinationSwap.Chain != "ethereum" {
		t.Errorf("Expected destination chain 'ethereum', got '%s'", order.DestinationSwap.Chain)
	}

	if order.DestinationSwap.Asset != "usdc" {
		t.Errorf("Expected destination asset 'usdc', got '%s'", order.DestinationSwap.Asset)
	}

	if order.DestinationSwap.Initiator != "0x1111111111111111111111111111111111111111" {
		t.Errorf("Expected destination initiator, got '%s'", order.DestinationSwap.Initiator)
	}
}

func TestCreateIDFromSecretHash(t *testing.T) {
	secretHash := "0x057ff5cacab1d75df04e8e9d349f0d8dd92e87b989244b934d9b09bc99fc4173"
	createID := CreateIDFromSecretHash(secretHash)

	if createID == "" {
		t.Error("Expected CreateID to be generated")
	}

	// Test with secret hash without 0x prefix
	secretHashNoPrefix := "057ff5cacab1d75df04e8e9d349f0d8dd92e87b989244b934d9b09bc99fc4173"
	createID2 := CreateIDFromSecretHash(secretHashNoPrefix)

	if createID != createID2 {
		t.Error("Expected same CreateID for secret hash with and without 0x prefix")
	}
}
