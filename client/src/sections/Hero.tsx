import Orderbook from "./Orderbook";
import Swap from "./Swap";

export default function Hero() {
  return (
    <section className="h-[60dvh] flex items-center justify-around w-[90dvw] p-2 m-auto gap-4 absolute z-10 left-0 right-0 bottom-0 top-0">
      <Swap />
      <Orderbook />
    </section>
  );
}
