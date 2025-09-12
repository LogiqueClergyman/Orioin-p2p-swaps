# Garden Orderbook Validator

A Go-based validator for the Garden P2P swap orderbook system using IPFS DAG storage and libp2p pubsub messaging.

## Features

- **IPFS DAG Storage**: Orders are stored in IPFS as DAG nodes for decentralized storage
- **IPNS Integration**: Orderbook root is managed via IPNS for consistent addressing
- **PubSub Messaging**: Uses libp2p pubsub for real-time order processing
- **Order Validation**: Comprehensive validation of order structure and data
- **Match Processing**: Handles order matching and status updates

## Architecture

### Topics

The validator listens to these pubsub topics:

- `garden_create_order`: Receives new order creation requests
- `garden_match_order`: Receives order matching attempts

The validator publishes to:

- `garden_order_created`: Announces when a new order has been created and stored

### Data Structures

#### Order Structure
```go
type Order struct {
    Source      OrderSide `json:"source"`
    Destination OrderSide `json:"destination"`
    SecretHash  string    `json:"secret_hash"`
    CreatedAt   time.Time `json:"created_at"`
    Status      string    `json:"status"` // "active", "matched", "cancelled"
    CID         string    `json:"cid,omitempty"`
}
```

#### Order Side
```go
type OrderSide struct {
    Asset    Asset  `json:"asset"`
    Owner    string `json:"owner"`
    Delegate string `json:"delegate"`
    Amount   string `json:"amount"`
}
```

## Prerequisites

- Go 1.21 or later
- IPFS node running (local or remote)
- libp2p compatible network

## Installation

1. Clone the repository
2. Navigate to the validator directory
3. Install dependencies:
   ```bash
   go mod tidy
   ```

## Usage

### Basic Usage

```bash
go run . -ipfs-api=localhost:5001 -orderbook-key=garden-orderbook
```

### Command Line Options

- `-ipfs-api`: IPFS API URL (default: "localhost:5001")
- `-orderbook-key`: IPNS key name for orderbook (default: "garden-orderbook")
- `-bootstrap-peers`: Comma-separated list of bootstrap peer addresses

### Example with Custom Settings

```bash
go run . \
  -ipfs-api=192.168.1.100:5001 \
  -orderbook-key=my-custom-orderbook \
  -bootstrap-peers="/ip4/192.168.1.101/tcp/4001/p2p/QmPeer1,/ip4/192.168.1.102/tcp/4001/p2p/QmPeer2"
```

## Message Formats

### Create Order Message

```json
{
  "source": {
    "asset": "arbitrum:ibtc",
    "owner": "0x1234567890123456789012345678901234567890",
    "delegate": "0x0987654321098765432109876543210987654321",
    "amount": "1000000000000000000"
  },
  "destination": {
    "asset": "ethereum:usdc",
    "owner": "0x1111111111111111111111111111111111111111",
    "delegate": "0x2222222222222222222222222222222222222222",
    "amount": "1000000"
  },
  "secret_hash": "0x057ff5cacab1d75df04e8e9d349f0d8dd92e87b989244b934d9b09bc99fc4173"
}
```

### Match Order Message

```json
{
  "order_cid": "QmOrderCID123456789",
  "destination_owner": "0x3333333333333333333333333333333333333333",
  "destination_delegate": "0x4444444444444444444444444444444444444444"
}
```

### Order Created Response

```json
{
  "timestamp": "2024-01-15T10:30:00Z",
  "cid": "QmNewOrderCID123456789"
}
```

## Validation Rules

### Asset Validation
- Network and token must be lowercase alphanumeric with hyphens
- Format: `network:token` (e.g., "arbitrum:ibtc")

### Address Validation
- Must start with "0x"
- Must be valid hex string
- Length between 20-42 characters

### Amount Validation
- Must be a positive number
- Can include decimal places
- String format for precision

### Secret Hash Validation
- Must start with "0x"
- Must be exactly 64 hex characters (SHA256)
- Must be valid hex string

## IPFS Integration

### Order Storage
- Each order is stored as a separate IPFS object
- Orders are referenced by their CID in the orderbook
- Orderbook root is published to IPNS for consistent access

### Orderbook Management
- Root orderbook contains array of order CIDs
- Updated whenever orders are added or modified
- Published to IPNS for decentralized access

## Network Configuration

The validator creates a libp2p host that:
- Listens on all available network interfaces
- Uses random port assignment
- Supports peer discovery and connection
- Handles pubsub message routing

## Error Handling

The validator includes comprehensive error handling for:
- Network connectivity issues
- Invalid message formats
- IPFS storage failures
- Validation errors
- Pubsub communication problems

## Logging

The validator provides detailed logging for:
- Startup and shutdown events
- Message processing
- Validation results
- IPFS operations
- Network events

## Development

### Building

```bash
go build -o validator .
```

### Testing

```bash
go test ./...
```

### Running Tests

```bash
go test -v ./...
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

[Add your license information here]

## Support

For issues and questions:
- Create an issue in the repository
- Check the logs for detailed error information
- Ensure IPFS node is running and accessible
- Verify network connectivity for pubsub
