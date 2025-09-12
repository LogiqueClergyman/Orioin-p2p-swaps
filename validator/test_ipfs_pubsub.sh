#!/bin/bash

# Simple IPFS PubSub Test Script for Garden Validator
# This script sends test messages to your validator's libp2p pubsub topics

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}Garden Validator IPFS PubSub Test${NC}"
echo "=================================="
echo ""

# Function to check if IPFS is running
check_ipfs() {
    echo -e "${YELLOW}Checking IPFS connection...${NC}"
    if ! command -v ipfs &> /dev/null; then
        echo -e "${RED}✗ IPFS CLI not found. Please install IPFS CLI.${NC}"
        echo "Install from: https://docs.ipfs.io/install/command-line/"
        exit 1
    fi
    
    if ! ipfs id &> /dev/null; then
        echo -e "${RED}✗ IPFS daemon not running. Start it with: ipfs daemon${NC}"
        exit 1
    fi
    
    echo -e "${GREEN}✓ IPFS is running${NC}"
    echo ""
}

# Function to create test order message (now as Order struct)
create_test_order() {
    cat << 'EOF'
{
  "source_swap": {
    "created_at": "2024-01-01T00:00:00Z",
    "updated_at": "2024-01-01T00:00:00Z",
    "deleted_at": null,
    "peer_id": "",
    "swap_id": "",
    "asset_id": "",
    "chain": "arbitrum",
    "asset": "ibtc",
    "htlc_address": "",
    "token_address": "",
    "initiator": "0x1234567890123456789012345678901234567890",
    "redeemer": "",
    "delegate": "0x0987654321098765432109876543210987654321",
    "timelock": 0,
    "filled_amount": "0",
    "amount": "1000000000000000000",
    "secret_hash": "0x057ff5cacab1d75df04e8e9d349f0d8dd92e87b989244b934d9b09bc99fc4173",
    "secret": "",
    "initiate_tx_hash": "",
    "redeem_tx_hash": "",
    "refund_tx_hash": "",
    "initiate_block_number": "0",
    "redeem_block_number": "0",
    "refund_block_number": "0",
    "required_confirmations": 0,
    "current_confirmations": 0,
    "initiate_timestamp": null,
    "redeem_timestamp": null,
    "refund_timestamp": null
  },
  "destination_swap": {
    "created_at": "2024-01-01T00:00:00Z",
    "updated_at": "2024-01-01T00:00:00Z",
    "deleted_at": null,
    "peer_id": "",
    "swap_id": "",
    "asset_id": "",
    "chain": "ethereum",
    "asset": "usdc",
    "htlc_address": "",
    "token_address": "",
    "initiator": "0x1111111111111111111111111111111111111111",
    "redeemer": "",
    "delegate": "0x2222222222222222222222222222222222222222",
    "timelock": 0,
    "filled_amount": "0",
    "amount": "1000000",
    "secret_hash": "0x057ff5cacab1d75df04e8e9d349f0d8dd92e87b989244b934d9b09bc99fc4173",
    "secret": "",
    "initiate_tx_hash": "",
    "redeem_tx_hash": "",
    "refund_tx_hash": "",
    "initiate_block_number": "0",
    "redeem_block_number": "0",
    "refund_block_number": "0",
    "required_confirmations": 0,
    "current_confirmations": 0,
    "initiate_timestamp": null,
    "redeem_timestamp": null,
    "refund_timestamp": null
  },
  "created_at": "2024-01-01T00:00:00Z",
  "updated_at": "2024-01-01T00:00:00Z",
  "deleted_at": null,
  "create_id": "test_create_id_123456789",
  "status": "active",
  "cid": ""
}
EOF
}

# Function to create test match message
create_test_match() {
    local order_cid="$1"
    cat << EOF
{
  "order_cid": "${order_cid}",
  "destination_owner": "0x3333333333333333333333333333333333333333",
  "destination_delegate": "0x4444444444444444444444444444444444444444"
}
EOF
}

# Function to create test source init message
create_test_source_init() {
    local order_cid="$1"
    cat << EOF
{
  "cid": "${order_cid}",
  "tx_hash": "0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890",
  "block_number": "12345678",
  "timestamp": "$(date -u +%Y-%m-%dT%H:%M:%SZ)"
}
EOF
}

# Function to create test destination init message
create_test_destination_init() {
    local order_cid="$1"
    cat << EOF
{
  "cid": "${order_cid}",
  "tx_hash": "0xfedcba0987654321fedcba0987654321fedcba0987654321fedcba0987654321",
  "block_number": "12345679",
  "timestamp": "$(date -u +%Y-%m-%dT%H:%M:%SZ)"
}
EOF
}

# Function to create test destination redeem message
create_test_destination_redeem() {
    local order_cid="$1"
    cat << EOF
{
  "cid": "${order_cid}",
  "tx_hash": "0x1111111111111111111111111111111111111111111111111111111111111111",
  "block_number": "12345680",
  "timestamp": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
  "secret": "0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef"
}
EOF
}

# Function to create test source redeem message
create_test_source_redeem() {
    local order_cid="$1"
    cat << EOF
{
  "cid": "${order_cid}",
  "tx_hash": "0x2222222222222222222222222222222222222222222222222222222222222222",
  "block_number": "12345681",
  "timestamp": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
  "secret": "0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef"
}
EOF
}

# Function to send order creation message
send_order() {
    echo -e "${YELLOW}Sending test order creation message...${NC}"
    
    local order_msg=$(create_test_order)
    echo "Order message:"
    echo "$order_msg" | jq .
    echo ""
    
    echo "$order_msg" | ipfs pubsub pub garden_create_order
    echo -e "${GREEN}✓ Order creation message sent to garden_create_order topic${NC}"
    echo ""
}

# Function to send order match message
send_match() {
    local order_cid="$1"
    
    if [ -z "$order_cid" ]; then
        echo -e "${RED}✗ Order CID required for match message${NC}"
        echo "Usage: $0 match <order_cid>"
        echo "Example: $0 match QmOrderCID123456789"
        exit 1
    fi
    
    echo -e "${YELLOW}Sending test order match message...${NC}"
    
    local match_msg=$(create_test_match "$order_cid")
    echo "Match message:"
    echo "$match_msg" | jq .
    echo ""
    
    echo "$match_msg" | ipfs pubsub pub garden_match_order
    echo -e "${GREEN}✓ Order match message sent to garden_match_order topic${NC}"
    echo ""
}

# Function to send source init message
send_source_init() {
    local order_cid="$1"
    
    if [ -z "$order_cid" ]; then
        echo -e "${RED}✗ Order CID required for source init message${NC}"
        echo "Usage: $0 source-init <order_cid>"
        exit 1
    fi
    
    echo -e "${YELLOW}Sending test source init message...${NC}"
    
    local source_init_msg=$(create_test_source_init "$order_cid")
    echo "Source init message:"
    echo "$source_init_msg" | jq .
    echo ""
    
    echo "$source_init_msg" | ipfs pubsub pub garden_source_init
    echo -e "${GREEN}✓ Source init message sent to garden_source_init topic${NC}"
    echo ""
}

# Function to send destination init message
send_destination_init() {
    local order_cid="$1"
    
    if [ -z "$order_cid" ]; then
        echo -e "${RED}✗ Order CID required for destination init message${NC}"
        echo "Usage: $0 destination-init <order_cid>"
        exit 1
    fi
    
    echo -e "${YELLOW}Sending test destination init message...${NC}"
    
    local dest_init_msg=$(create_test_destination_init "$order_cid")
    echo "Destination init message:"
    echo "$dest_init_msg" | jq .
    echo ""
    
    echo "$dest_init_msg" | ipfs pubsub pub garden_destination_init
    echo -e "${GREEN}✓ Destination init message sent to garden_destination_init topic${NC}"
    echo ""
}

# Function to send destination redeem message
send_destination_redeem() {
    local order_cid="$1"
    
    if [ -z "$order_cid" ]; then
        echo -e "${RED}✗ Order CID required for destination redeem message${NC}"
        echo "Usage: $0 destination-redeem <order_cid>"
        exit 1
    fi
    
    echo -e "${YELLOW}Sending test destination redeem message...${NC}"
    
    local dest_redeem_msg=$(create_test_destination_redeem "$order_cid")
    echo "Destination redeem message:"
    echo "$dest_redeem_msg" | jq .
    echo ""
    
    echo "$dest_redeem_msg" | ipfs pubsub pub garden_destination_redeem
    echo -e "${GREEN}✓ Destination redeem message sent to garden_destination_redeem topic${NC}"
    echo ""
}

# Function to send source redeem message
send_source_redeem() {
    local order_cid="$1"
    
    if [ -z "$order_cid" ]; then
        echo -e "${RED}✗ Order CID required for source redeem message${NC}"
        echo "Usage: $0 source-redeem <order_cid>"
        exit 1
    fi
    
    echo -e "${YELLOW}Sending test source redeem message...${NC}"
    
    local source_redeem_msg=$(create_test_source_redeem "$order_cid")
    echo "Source redeem message:"
    echo "$source_redeem_msg" | jq .
    echo ""
    
    echo "$source_redeem_msg" | ipfs pubsub pub garden_source_redeem
    echo -e "${GREEN}✓ Source redeem message sent to garden_source_redeem topic${NC}"
    echo ""
}

# Function to run full test flow
run_full_flow() {
    echo -e "${BLUE}🚀 Running Full Test Flow${NC}"
    echo "=========================="
    echo ""
    echo "This will test the complete order lifecycle:"
    echo "1. Create order"
    echo "2. Match order"
    echo "3. Source init"
    echo "4. Destination init"
    echo "5. Destination redeem"
    echo "6. Source redeem"
    echo ""
    
    # Step 1: Create order
    echo -e "${YELLOW}📝 Step 1: Creating order...${NC}"
    send_order
    echo -e "${BLUE}Waiting 3 seconds for order to be processed...${NC}"
    sleep 3
    
    # Get the order CID from IPNS
    echo -e "${YELLOW}🔍 Getting order CID from orderbook...${NC}"
    local orderbook_cid=$(ipfs name resolve garden-orderbook 2>/dev/null)
    if [ $? -ne 0 ] || [ -z "$orderbook_cid" ]; then
        echo -e "${RED}✗ Failed to get orderbook CID${NC}"
        echo "Make sure your validator is running and has processed the order."
        exit 1
    fi
    
    local orderbook_content=$(ipfs cat "$orderbook_cid" 2>/dev/null)
    local order_cid=$(echo "$orderbook_content" | jq -r '.orders[0]' 2>/dev/null)
    
    if [ -z "$order_cid" ] || [ "$order_cid" = "null" ]; then
        echo -e "${RED}✗ No orders found in orderbook${NC}"
        echo "Orderbook content:"
        echo "$orderbook_content" | jq . 2>/dev/null || echo "$orderbook_content"
        exit 1
    fi
    
    echo -e "${GREEN}✓ Found order CID: $order_cid${NC}"
    echo ""
    
    # Step 2: Match order
    echo -e "${YELLOW}🤝 Step 2: Matching order...${NC}"
    send_match "$order_cid"
    echo -e "${BLUE}Waiting 3 seconds for match to be processed...${NC}"
    sleep 3
    
    # Get updated order CID
    local updated_orderbook_cid=$(ipfs name resolve garden-orderbook 2>/dev/null)
    local updated_orderbook_content=$(ipfs cat "$updated_orderbook_cid" 2>/dev/null)
    local updated_order_cid=$(echo "$updated_orderbook_content" | jq -r '.orders[0]' 2>/dev/null)
    
    if [ -n "$updated_order_cid" ] && [ "$updated_order_cid" != "null" ]; then
        order_cid="$updated_order_cid"
        echo -e "${GREEN}✓ Order updated, new CID: $order_cid${NC}"
    fi
    echo ""
    
    # Step 3: Source init
    echo -e "${YELLOW}🔵 Step 3: Source init...${NC}"
    send_source_init "$order_cid"
    echo -e "${BLUE}Waiting 3 seconds for source init to be processed...${NC}"
    sleep 3
    
    # Get updated order CID
    local updated_orderbook_cid=$(ipfs name resolve garden-orderbook 2>/dev/null)
    local updated_orderbook_content=$(ipfs cat "$updated_orderbook_cid" 2>/dev/null)
    local updated_order_cid=$(echo "$updated_orderbook_content" | jq -r '.orders[0]' 2>/dev/null)
    
    if [ -n "$updated_order_cid" ] && [ "$updated_order_cid" != "null" ]; then
        order_cid="$updated_order_cid"
        echo -e "${GREEN}✓ Order updated, new CID: $order_cid${NC}"
    fi
    echo ""
    
    # Step 4: Destination init
    echo -e "${YELLOW}🟢 Step 4: Destination init...${NC}"
    send_destination_init "$order_cid"
    echo -e "${BLUE}Waiting 3 seconds for destination init to be processed...${NC}"
    sleep 3
    
    # Get updated order CID
    local updated_orderbook_cid=$(ipfs name resolve garden-orderbook 2>/dev/null)
    local updated_orderbook_content=$(ipfs cat "$updated_orderbook_cid" 2>/dev/null)
    local updated_order_cid=$(echo "$updated_orderbook_content" | jq -r '.orders[0]' 2>/dev/null)
    
    if [ -n "$updated_order_cid" ] && [ "$updated_order_cid" != "null" ]; then
        order_cid="$updated_order_cid"
        echo -e "${GREEN}✓ Order updated, new CID: $order_cid${NC}"
    fi
    echo ""
    
    # Step 5: Destination redeem
    echo -e "${YELLOW}🟡 Step 5: Destination redeem...${NC}"
    send_destination_redeem "$order_cid"
    echo -e "${BLUE}Waiting 3 seconds for destination redeem to be processed...${NC}"
    sleep 3
    
    # Get updated order CID
    local updated_orderbook_cid=$(ipfs name resolve garden-orderbook 2>/dev/null)
    local updated_orderbook_content=$(ipfs cat "$updated_orderbook_cid" 2>/dev/null)
    local updated_order_cid=$(echo "$updated_orderbook_content" | jq -r '.orders[0]' 2>/dev/null)
    
    if [ -n "$updated_order_cid" ] && [ "$updated_order_cid" != "null" ]; then
        order_cid="$updated_order_cid"
        echo -e "${GREEN}✓ Order updated, new CID: $order_cid${NC}"
    fi
    echo ""
    
    # Step 6: Source redeem
    echo -e "${YELLOW}🔴 Step 6: Source redeem...${NC}"
    send_source_redeem "$order_cid"
    echo -e "${BLUE}Waiting 3 seconds for source redeem to be processed...${NC}"
    sleep 3
    
    # Final check
    echo -e "${YELLOW}📊 Final orderbook state:${NC}"
    get_orderbook
    
    echo ""
    echo -e "${GREEN}🎉 Full test flow completed!${NC}"
    echo "Check your validator logs to see the complete processing flow."
}

# Function to listen for responses
listen_responses() {
    echo -e "${YELLOW}Listening for order created responses...${NC}"
    echo "Press Ctrl+C to stop listening"
    echo ""
    
    ipfs pubsub sub garden_order_created
}

# Function to check IPNS key and get CID
check_ipns() {
    local key_name="${1:-garden-orderbook}"
    
    echo -e "${YELLOW}Checking IPNS key: $key_name${NC}"
    
    # List all keys
    echo "Available IPNS keys:"
    ipfs key list
    echo ""
    
    # Try to resolve the key
    echo "Attempting to resolve IPNS key..."
    local cid=$(ipfs name resolve "$key_name" 2>/dev/null)
    
    # If key name fails, try to get key ID and resolve by that
    if [ $? -ne 0 ] || [ -z "$cid" ]; then
        echo "Key name resolution failed, trying with key ID..."
        local key_id=$(ipfs key list -l | grep "$key_name" | awk '{print $1}')
        if [ -n "$key_id" ]; then
            echo "Found key ID: $key_id"
            cid=$(ipfs name resolve "$key_id" 2>/dev/null)
        fi
    fi
    
    if [ $? -eq 0 ] && [ -n "$cid" ]; then
        echo -e "${GREEN}✓ IPNS key resolved successfully${NC}"
        echo "CID: $cid"
        echo ""
        
        # Get the content of the CID
        echo "Orderbook content:"
        ipfs cat "$cid" | jq . 2>/dev/null || ipfs cat "$cid"
    else
        echo -e "${RED}✗ Failed to resolve IPNS key${NC}"
        echo "This might mean:"
        echo "  - The validator hasn't published to IPNS yet"
        echo "  - The IPNS key doesn't exist"
        echo "  - The IPNS record hasn't propagated"
        echo ""
        echo "Try running your validator first, then check again."
    fi
}

# Function to clear IPNS data
clear_ipns() {
    local key_name="${1:-garden-orderbook}"
    
    echo -e "${YELLOW}Clearing IPNS key: $key_name${NC}"
    
    # Create empty orderbook
    local empty_orderbook='{"orders":[],"updated_at":"'$(date -u +%Y-%m-%dT%H:%M:%SZ)'"}'
    
    # Add to IPFS
    local cid=$(echo "$empty_orderbook" | ipfs add --quiet)
    if [ $? -eq 0 ] && [ -n "$cid" ]; then
        echo "Created empty orderbook with CID: $cid"
        
        # Publish to IPNS
        ipfs name publish --key="$key_name" "$cid" > /dev/null 2>&1
        if [ $? -eq 0 ]; then
            echo -e "${GREEN}✓ IPNS key cleared successfully${NC}"
            echo "Empty orderbook published to $key_name"
        else
            echo -e "${RED}✗ Failed to publish to IPNS${NC}"
        fi
    else
        echo -e "${RED}✗ Failed to create empty orderbook${NC}"
    fi
}

# Function to get orderbook content
get_orderbook() {
    local key_name="${1:-garden-orderbook}"
    
    echo -e "${YELLOW}Getting orderbook from IPNS key: $key_name${NC}"
    
    # Try to resolve and get content
    local cid=$(ipfs name resolve "$key_name" 2>/dev/null)
    
    # If key name fails, try to get key ID and resolve by that
    if [ $? -ne 0 ] || [ -z "$cid" ]; then
        local key_id=$(ipfs key list -l | grep "$key_name" | awk '{print $1}')
        if [ -n "$key_id" ]; then
            cid=$(ipfs name resolve "$key_id" 2>/dev/null)
        fi
    fi
    
    if [ $? -eq 0 ] && [ -n "$cid" ]; then
        echo -e "${GREEN}✓ Found orderbook CID: $cid${NC}"
        echo ""
        echo "Orderbook content:"
        ipfs cat "$cid" | jq . 2>/dev/null || ipfs cat "$cid"
    else
        echo -e "${RED}✗ Could not get orderbook${NC}"
        echo "Make sure your validator is running and has published to IPNS."
    fi
}

# Function to show help
show_help() {
    echo "Usage: $0 [command] [options]"
    echo ""
    echo "Commands:"
    echo "  order                    - Send test order creation message"
    echo "  match <cid>              - Send test order match message"
    echo "  source-init <cid>        - Send test source init message"
    echo "  destination-init <cid>   - Send test destination init message"
    echo "  destination-redeem <cid> - Send test destination redeem message"
    echo "  source-redeem <cid>     - Send test source redeem message"
    echo "  full-flow               - Run complete test flow (order -> match -> init -> redeem)"
    echo "  listen                  - Listen for order created responses"
    echo "  check-ipns              - Check IPNS key and get current CID"
    echo "  orderbook               - Get current orderbook content"
    echo "  clear                   - Clear IPNS data and reset orderbook"
    echo "  help                    - Show this help message"
    echo ""
    echo "Examples:"
    echo "  $0 order"
    echo "  $0 match QmOrderCID123456789"
    echo "  $0 source-init QmOrderCID123456789"
    echo "  $0 destination-init QmOrderCID123456789"
    echo "  $0 destination-redeem QmOrderCID123456789"
    echo "  $0 source-redeem QmOrderCID123456789"
    echo "  $0 full-flow"
    echo "  $0 listen"
    echo "  $0 check-ipns"
    echo "  $0 orderbook"
    echo ""
    echo "Topics:"
    echo "  - garden_create_order         (send orders here)"
    echo "  - garden_match_order          (send matches here)"
    echo "  - garden_source_init          (send source init here)"
    echo "  - garden_destination_init     (send destination init here)"
    echo "  - garden_source_redeem        (send source redeem here)"
    echo "  - garden_destination_redeem   (send destination redeem here)"
    echo "  - garden_order_created        (listen for responses)"
    echo ""
}

# Main script logic
main() {
    case "${1:-help}" in
        "order")
            check_ipfs
            send_order
            echo -e "${BLUE}Tip: Run '$0 listen' in another terminal to see responses${NC}"
            ;;
        "match")
            check_ipfs
            send_match "$2"
            ;;
        "source-init")
            check_ipfs
            send_source_init "$2"
            ;;
        "destination-init")
            check_ipfs
            send_destination_init "$2"
            ;;
        "destination-redeem")
            check_ipfs
            send_destination_redeem "$2"
            ;;
        "source-redeem")
            check_ipfs
            send_source_redeem "$2"
            ;;
        "full-flow")
            check_ipfs
            run_full_flow
            ;;
        "listen")
            check_ipfs
            listen_responses
            ;;
        "check-ipns")
            check_ipfs
            check_ipns "$2"
            ;;
        "orderbook")
            check_ipfs
            get_orderbook "$2"
            ;;
        "clear")
            check_ipfs
            clear_ipns "$2"
            ;;
        "help"|*)
            show_help
            ;;
    esac
}

# Run the script
main "$@"
