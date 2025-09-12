import { useState } from "react";

export default function Orderbook() {
  const [showOpenOrders, setShowOpenOrders] = useState(true);
  return (
    <div className="w-2/3">
      <div className="w-full flex items-center justify-between">
        <p className="self-start text-[#EFEFEF] text-crow-regular">
          Order Book
        </p>
        <div className="bg-[#121212] text-white flex items-center justify-center gap-2 p-2 rounded-xl">
          <p
            className={` p-1 cursor-pointer ${
              showOpenOrders ? " bg-[#8EE3FB] rounded-md text-black " : ""
            }`}
            onClick={() => setShowOpenOrders(true)}
          >
            Open Orders
          </p>
          <p
            className={` px-2 py-1.5 cursor-pointer ${
              !showOpenOrders ? " bg-[#8EE3FB] rounded-md text-black " : ""
            }`}
            onClick={() => setShowOpenOrders(false)}
          >
            Order history
          </p>
        </div>
      </div>
    </div>
  );
}
