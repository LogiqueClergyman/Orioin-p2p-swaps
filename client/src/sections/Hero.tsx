import Orderbook from "./Orderbook";
import Swap from "./Swap";

export default function Hero(){
    return (
        <section className="min-h-[60dvh] flex items-center justify-around absolute left-0 right-0 top-0 bottom-0 w-[90dvw] p-2 h-fit m-auto gap-4">
            <Swap/>
            <Orderbook/>
        </section>
    )
}