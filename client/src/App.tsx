import "./App.css";
import Hero from "./sections/Hero";
import Navbar from "./sections/Navbar";

function App() {
  return (
    <>
      <Navbar />
      <Hero />
    </>
  );
  // =======
  // import { useOrderbook } from "./hooks/useOrderbook";
  // import { ConnectionStatus } from "./components/ConnectionStatus";
  // import { OrderForm } from "./components/OrderForm";
  // import { OrderList } from "./components/OrderList";
  // import { OpenOrdersList } from "./components/OpenOrdersList";
  // import { SwapList } from "./components/SwapList";

  // function App() {
  //   const {
  //     isConnected,
  //     peerId,
  //     connectedPeers,
  //     orders,
  //     openOrders,
  //     swaps,
  //     createOrder,
  //     requestMatch,
  //     redeemSwap,
  //     isLoading,
  //     error,
  //   } = useOrderbook();

  //   return (
  //     <div className="min-h-screen bg-gray-100">
  //       <div className="w-full px-4 py-8">
  //         <header className="mb-8">
  //           <h1 className="text-3xl font-bold text-gray-900 mb-2">
  //             P2P Orderbook on IPFS
  //           </h1>
  //           <p className="text-gray-600">
  //             Decentralized trading powered by Helia and libp2p
  //           </p>
  //         </header>

  //         <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
  //           {/* Left Column - Order Creation */}
  //           <div className="lg:col-span-1">
  //             <ConnectionStatus
  //               isConnected={isConnected}
  //               peerId={peerId}
  //               connectedPeers={connectedPeers}
  //               isLoading={isLoading}
  //               error={error}
  //             />

  //             <div className="mt-6">
  //               <OrderForm
  //                 onCreateOrder={async (pair, side, amount, price, expiresIn) => {
  //                   await createOrder(pair, side, amount, price, expiresIn);
  //                 }}
  //                 isLoading={isLoading}
  //               />
  //             </div>
  //           </div>

  //           {/* Right Column - Orders and Swaps */}
  //           <div className="lg:col-span-2 space-y-6">
  //             <OrderList orders={orders} />
  //             <OpenOrdersList
  //               openOrders={openOrders}
  //               onRequestMatch={requestMatch}
  //               isLoading={isLoading}
  //             />
  //             <SwapList swaps={swaps} onRedeemSwap={redeemSwap} />
  //           </div>
  //         </div>

  //         {/* Footer */}
  //         <footer className="mt-12 text-center text-gray-500 text-sm">
  //           <p>
  //             Built with React, Helia, and libp2p •
  //             <a
  //               href="https://github.com/your-repo"
  //               className="ml-1 text-blue-600 hover:text-blue-800"
  //             >
  //               View on GitHub
  //             </a>
  //           </p>
  //         </footer>
  //       </div>
  //     </div>
  //   );
  // >>>>>>> feat/client_pub-sub
  // }
}
export default App;
