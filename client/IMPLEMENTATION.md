# P2P Orderbook on IPFS - Implementation Guide

## Overview

This React application implements a peer-to-peer orderbook system using IPFS and libp2p for decentralized trading. The system uses a pub-sub messaging pattern where nodes communicate through specific topics.

## Architecture

### Core Components

1. **IPFSService** (`src/lib/ipfs.ts`)

   - Manages Helia and libp2p instances
   - Handles network connections and peer discovery
   - Provides WebSocket transport with Noise encryption

2. **PubSubService** (`src/lib/pubsub.ts`)

   - Handles topic subscriptions and message publishing
   - Manages message handlers for different message types
   - Provides convenience methods for specific message types

3. **OrderbookService** (`src/lib/orderbook.ts`)

   - Orchestrates the complete order flow
   - Manages local order and swap state
   - Handles atomic swaps with hash locks

4. **useOrderbook Hook** (`src/hooks/useOrderbook.ts`)
   - React hook for managing orderbook state
   - Handles service initialization and cleanup
   - Provides reactive data updates

### Message Flow

The system implements the following P2P message flow:

1. **Order Creation**: `garden_create_order`

   - App publishes new orders to the network
   - Other peers receive and store these orders locally

2. **Match Request**: `match_request`

   - Clients browse open orders from other peers
   - Client sends match request for specific order with desired amount/price
   - Order maker receives and validates the request

3. **Order Matching**: `garden_order_matched`

   - Order maker publishes match confirmation if request is valid
   - Both parties receive the match notification

4. **Swap Initiation**: `source_swap_init`

   - App initiates atomic swap with hash lock
   - Publishes swap details to counterparty

5. **Swap Confirmation**: `destination_swap_init`

   - Counterparty confirms swap initiation
   - App listens for confirmation

6. **Swap Redemption**: `destination_redeem`
   - App publishes secret to unlock hash lock
   - Completes the atomic swap

### Topics

- `garden_create_order` - New order creation
- `match_request` - Match requests from clients
- `garden_order_matched` - Order matching notifications
- `source_swap_init` - Swap initiation
- `destination_swap_init` - Swap confirmation
- `destination_redeem` - Swap redemption

## Features

### Order Management

- Create buy/sell orders with custom amounts and prices
- Support for multiple trading pairs (BTC/USDT, ETH/USDT, ETH/BTC)
- Configurable order expiration times
- Real-time order status updates
- Browse open orders from other peers
- Request matches with existing orders

### Atomic Swaps

- Hash lock-based atomic swaps
- Time-locked transactions
- Secret revelation for swap completion
- Automatic swap state management

### Network Features

- IPFS peer discovery and connection
- GossipSub for efficient message propagation
- WebSocket transport with Noise encryption
- Real-time connection status monitoring

## Usage

### Starting the Application

```bash
cd client
npm install
npm run dev
```

### Creating an Order

1. Select trading pair (BTC/USDT, ETH/USDT, ETH/BTC)
2. Choose side (Buy/Sell)
3. Enter amount and price
4. Set expiration time
5. Click "Create Order"

### Managing Swaps

1. Orders automatically transition to swaps when matched
2. Monitor swap status in the Swaps panel
3. Redeem confirmed swaps by entering the secret
4. View swap details and expiration times

## Technical Details

### Dependencies

- **Helia**: IPFS implementation for JavaScript
- **libp2p**: Modular networking stack
- **GossipSub**: Pub-sub protocol for message propagation
- **React**: UI framework
- **Tailwind CSS**: Styling framework

### Security Features

- Noise protocol for encrypted connections
- Hash locks for atomic swap security
- Time locks for swap expiration
- Peer ID verification

### Network Configuration

- Bootstrap nodes for peer discovery
- WebSocket transport for browser compatibility
- Yamux for stream multiplexing
- Identify protocol for peer information

## Development

### Project Structure

```
src/
├── lib/           # Core services
├── hooks/         # React hooks
├── components/    # UI components
├── types/         # TypeScript definitions
└── App.tsx        # Main application
```

### Adding New Features

1. Define message types in `src/types/messages.ts`
2. Add handlers in `PubSubService`
3. Implement logic in `OrderbookService`
4. Update UI components as needed

## Future Enhancements

- Order book depth visualization
- Advanced order types (limit, market, stop-loss)
- Multi-asset support
- Cross-chain swap capabilities
- Order matching engine optimization
- Mobile-responsive design improvements
