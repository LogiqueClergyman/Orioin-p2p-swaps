import Orderbook from "./Orderbook";
import Swap from "./Swap";
import type { SwapOrder } from "../types/primitives";
import { useState } from "react";

export default function Hero() {
  const [selectedOrder, setSelectedOrder] = useState<SwapOrder | undefined>(undefined);

  const handleOrderClick = (order: SwapOrder) => {
    console.log("Order clicked in Hero:", order);
    setSelectedOrder(order);
  };

  return (
    <section className="h-[60dvh] flex items-center justify-around w-[90dvw] p-2 m-auto gap-4 absolute z-10 left-0 right-0 bottom-0 top-0">
      <Swap selectedOrder={selectedOrder} />
      <Orderbook onOrderClick={handleOrderClick} />
    </section>
  );
}
