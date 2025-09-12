package main

import (
	"encoding/hex"
	"fmt"
	"regexp"
	"strings"
)

// Validator handles order validation logic
type Validator struct{}

// NewValidator creates a new validator instance
func NewValidator() *Validator {
	return &Validator{}
}

// ValidateCreateOrderMessage validates the structure of a create order message
func (v *Validator) ValidateCreateOrderMessage(msg *CreateOrderMessage) error {
	var errors []ValidationError

	// Validate source
	if err := v.validateOrderSide(&msg.Source, "source"); err != nil {
		if ve, ok := err.(ValidationError); ok {
			errors = append(errors, ve)
		} else {
			errors = append(errors, ValidationError{Field: "source", Message: err.Error()})
		}
	}

	// Validate destination
	if err := v.validateOrderSide(&msg.Destination, "destination"); err != nil {
		if ve, ok := err.(ValidationError); ok {
			errors = append(errors, ve)
		} else {
			errors = append(errors, ValidationError{Field: "destination", Message: err.Error()})
		}
	}

	// Validate secret hash
	if err := v.validateSecretHash(msg.SecretHash); err != nil {
		errors = append(errors, ValidationError{Field: "secret_hash", Message: err.Error()})
	}

	// Check if source and destination are different
	if msg.Source.Asset.String() == msg.Destination.Asset.String() {
		errors = append(errors, ValidationError{
			Field:   "order",
			Message: "source and destination assets cannot be the same",
		})
	}

	if len(errors) > 0 {
		return fmt.Errorf("validation failed: %v", errors)
	}

	return nil
}

// ValidateMatchOrderMessage validates the structure of a match order message
func (v *Validator) ValidateMatchOrderMessage(msg *MatchOrderMessage) error {
	var errors []ValidationError

	// Validate order CID
	if err := v.validateCID(msg.OrderCID); err != nil {
		errors = append(errors, ValidationError{
			Field:   "order_cid",
			Message: err.Error(),
		})
	}

	// Validate destination owner
	if err := v.validateAddress(msg.DestinationOwner); err != nil {
		errors = append(errors, ValidationError{
			Field:   "destination_owner",
			Message: err.Error(),
		})
	}

	// Validate destination delegate
	if err := v.validateAddress(msg.DestinationDelegate); err != nil {
		errors = append(errors, ValidationError{
			Field:   "destination_delegate",
			Message: err.Error(),
		})
	}

	if len(errors) > 0 {
		return fmt.Errorf("validation failed: %v", errors)
	}

	return nil
}

// validateOrderSide validates a single order side (source or destination)
func (v *Validator) validateOrderSide(side *OrderSide, sideName string) error {
	var errors []ValidationError

	// Validate asset
	if err := v.validateAsset(&side.Asset); err != nil {
		errors = append(errors, ValidationError{
			Field:   sideName + ".asset",
			Message: err.Error(),
		})
	}

	// Validate owner
	if err := v.validateAddress(side.Owner); err != nil {
		errors = append(errors, ValidationError{
			Field:   sideName + ".owner",
			Message: err.Error(),
		})
	}

	// Validate delegate
	if err := v.validateAddress(side.Delegate); err != nil {
		errors = append(errors, ValidationError{
			Field:   sideName + ".delegate",
			Message: err.Error(),
		})
	}

	// Validate amount
	if err := v.validateAmount(side.Amount); err != nil {
		errors = append(errors, ValidationError{
			Field:   sideName + ".amount",
			Message: err.Error(),
		})
	}

	if len(errors) > 0 {
		return fmt.Errorf("validation failed: %v", errors)
	}

	return nil
}

// validateAsset validates an asset structure
func (v *Validator) validateAsset(asset *Asset) error {
	if asset.Network == "" {
		return fmt.Errorf("network cannot be empty")
	}

	if asset.Token == "" {
		return fmt.Errorf("token cannot be empty")
	}

	// Validate network format (should be lowercase, alphanumeric with hyphens)
	networkRegex := regexp.MustCompile(`^[a-z0-9-]+$`)
	if !networkRegex.MatchString(asset.Network) {
		return fmt.Errorf("network must be lowercase alphanumeric with hyphens only")
	}

	// Validate token format (should be lowercase, alphanumeric with hyphens)
	tokenRegex := regexp.MustCompile(`^[a-z0-9-]+$`)
	if !tokenRegex.MatchString(asset.Token) {
		return fmt.Errorf("token must be lowercase alphanumeric with hyphens only")
	}

	return nil
}

// validateAddress validates a blockchain address
func (v *Validator) validateAddress(address string) error {
	if address == "" {
		return fmt.Errorf("address cannot be empty")
	}

	// Basic validation - should be a hex string starting with 0x
	if !strings.HasPrefix(address, "0x") {
		return fmt.Errorf("address must start with 0x")
	}

	// Check if it's a valid hex string
	hexPart := address[2:]
	if len(hexPart) < 20 || len(hexPart) > 42 { // Basic length check for Ethereum addresses
		return fmt.Errorf("address must be between 20 and 42 hex characters")
	}

	if _, err := hex.DecodeString(hexPart); err != nil {
		return fmt.Errorf("address must be a valid hex string")
	}

	return nil
}

// validateAmount validates an amount string
func (v *Validator) validateAmount(amount string) error {
	if amount == "" {
		return fmt.Errorf("amount cannot be empty")
	}

	// Basic validation - should be a positive number
	// This is a simple check, in production you might want more sophisticated validation
	amountRegex := regexp.MustCompile(`^[0-9]+(\.[0-9]+)?$`)
	if !amountRegex.MatchString(amount) {
		return fmt.Errorf("amount must be a valid positive number")
	}

	return nil
}

// validateSecretHash validates a secret hash
func (v *Validator) validateSecretHash(secretHash string) error {
	if secretHash == "" {
		return fmt.Errorf("secret hash cannot be empty")
	}

	// Check if it's a valid hex string
	hexPart := secretHash[2:]
	if len(hexPart) != 64 { // SHA256 hash should be 64 hex characters
		return fmt.Errorf("secret hash must be 64 hex characters (SHA256)")
	}

	if _, err := hex.DecodeString(hexPart); err != nil {
		return fmt.Errorf("secret hash must be a valid hex string")
	}

	return nil
}

// validateCID validates an IPFS CID
func (v *Validator) validateCID(cid string) error {
	if cid == "" {
		return fmt.Errorf("CID cannot be empty")
	}

	// Basic CID validation - should start with Qm or bafy
	if !strings.HasPrefix(cid, "Qm") && !strings.HasPrefix(cid, "bafy") {
		return fmt.Errorf("CID must be a valid IPFS CID")
	}

	// Additional validation could be added here to ensure it's a proper CID format
	return nil
}

// validateSwap validates a swap structure
func (v *Validator) validateSwap(swap *Swap, swapName string) error {
	var errors []ValidationError

	// Validate chain
	if swap.Chain == "" {
		errors = append(errors, ValidationError{
			Field:   swapName + ".chain",
			Message: "chain cannot be empty",
		})
	}

	// Validate asset
	if swap.Asset == "" {
		errors = append(errors, ValidationError{
			Field:   swapName + ".asset",
			Message: "asset cannot be empty",
		})
	}

	// Validate initiator
	if swap.Initiator == "" {
		errors = append(errors, ValidationError{
			Field:   swapName + ".initiator",
			Message: "initiator cannot be empty",
		})
	}

	// Validate amount
	if err := v.validateAmount(swap.Amount); err != nil {
		errors = append(errors, ValidationError{
			Field:   swapName + ".amount",
			Message: err.Error(),
		})
	}

	// Validate secret hash
	if err := v.validateSecretHash(swap.SecretHash); err != nil {
		errors = append(errors, ValidationError{
			Field:   swapName + ".secret_hash",
			Message: err.Error(),
		})
	}

	if len(errors) > 0 {
		return fmt.Errorf("validation failed: %v", errors)
	}

	return nil
}

// ValidateOrder validates a complete order structure
func (v *Validator) ValidateOrder(order *Order) error {
	var errors []ValidationError

	// Validate source swap
	if err := v.validateSwap(&order.SourceSwap, "source_swap"); err != nil {
		if ve, ok := err.(ValidationError); ok {
			errors = append(errors, ve)
		} else {
			errors = append(errors, ValidationError{Field: "source_swap", Message: err.Error()})
		}
	}

	// Validate destination swap
	if err := v.validateSwap(&order.DestinationSwap, "destination_swap"); err != nil {
		if ve, ok := err.(ValidationError); ok {
			errors = append(errors, ve)
		} else {
			errors = append(errors, ValidationError{Field: "destination_swap", Message: err.Error()})
		}
	}

	// Validate status
	if order.Status != "" {
		validStatuses := []string{"active", "matched", "cancelled"}
		isValidStatus := false
		for _, status := range validStatuses {
			if order.Status == status {
				isValidStatus = true
				break
			}
		}
		if !isValidStatus {
			errors = append(errors, ValidationError{
				Field:   "status",
				Message: "status must be one of: active, matched, cancelled",
			})
		}
	}

	// Validate CreateID
	if order.CreateID == "" {
		errors = append(errors, ValidationError{
			Field:   "create_id",
			Message: "create_id cannot be empty",
		})
	}

	if len(errors) > 0 {
		return fmt.Errorf("validation failed: %v", errors)
	}

	return nil
}
