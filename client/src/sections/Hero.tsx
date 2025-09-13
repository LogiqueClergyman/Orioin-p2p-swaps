import Orderbook from "./Orderbook";
import Swap from "./Swap";
import type { SwapOrder } from "../types/primitives";
import { useState } from "react";
import { useOrderbook } from "../hooks/useOrderbook";
import { useAccount } from "wagmi";

export default function Hero() {
  const [selectedOrder, setSelectedOrder] = useState<SwapOrder | undefined>(
    undefined
  );
  const { matchOrder } = useOrderbook();
  const { address } = useAccount();

  const handleOrderClick = async (order: any) => {
    console.log("Order clicked in Hero:", order);
    setSelectedOrder(order);

    // Broadcast match order event
    if (address) {
      try {
        await matchOrder(order, address);
        console.log("✅ Match order broadcasted successfully");
      } catch (error) {
        console.error("❌ Failed to broadcast match order:", error);
      }
    }
  };

  return (
    <section className="h-[60dvh] flex items-center justify-around w-[90dvw] p-2 m-auto gap-4 absolute z-10 left-0 right-0 bottom-0 top-0">
      <Swap selectedOrder={selectedOrder} />
      <Orderbook onOrderClick={handleOrderClick} />
    </section>
  );
}
