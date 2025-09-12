import { useEffect, useState } from "react";
import TransactionRow from "../components/TransactionRow";
import { IPNSService } from "../lib/ipns-service";
import type { SwapOrder } from "../types/asset";

const dummy_txs = [
  {
    createdAt: "2024-01-15T09:10:00Z",
    fromAddress: "0x742d35Cc6634C0532925a3b8D4C9db96C4b4d8b6",
    toAddress: "0x8ba1f109551bD432803012645Hac136c9e4d3b2e",
    fromToken: "BTC",
    toToken: "ETH",
    fees: "$23.23",
    status: "Pending" as const,
  },
  {
    createdAt: "2024-01-15T09:04:00Z",
    fromAddress: "0x8ba1f109551bD432803012645Hac136c9e4d3b2e",
    toAddress: "0x1234567890abcdef1234567890abcdef12345678",
    fromToken: "ETH",
    toToken: "USDC",
    fees: "$23.23",
    status: "Completed" as const,
  },
  {
    createdAt: "2024-01-15T08:58:00Z",
    fromAddress: "0x1234567890abcdef1234567890abcdef12345678",
    toAddress: "0xabcdef1234567890abcdef1234567890abcdef12",
    fromToken: "USDC",
    toToken: "BTC",
    fees: "$23.23",
    status: "Pending" as const,
  },
  {
    createdAt: "2024-01-15T08:18:00Z",
    fromAddress: "0xabcdef1234567890abcdef1234567890abcdef12",
    toAddress: "0x9876543210fedcba9876543210fedcba98765432",
    fromToken: "BTC",
    toToken: "USDT",
    fees: "$23.23",
    status: "Not inited" as const,
  },
  {
    createdAt: "2024-01-15T07:04:00Z",
    fromAddress: "0x9876543210fedcba9876543210fedcba98765432",
    toAddress: "0x1234567890abcdef1234567890abcdef12345678",
    fromToken: "ETH",
    toToken: "BTC",
    fees: "$23.23",
    status: "Not inited" as const,
  },
  {
    createdAt: "2024-01-15T06:04:00Z",
    fromAddress: "0x1234567890abcdef1234567890abcdef12345678",
    toAddress: "0xabcdef1234567890abcdef1234567890abcdef12",
    fromToken: "USDC",
    toToken: "BTC",
    fees: "$23.23",
    status: "Pending" as const,
  },
  {
    createdAt: "2024-01-15T04:04:00Z",
    fromAddress: "0xabcdef1234567890abcdef1234567890abcdef12",
    toAddress: "0x9876543210fedcba9876543210fedcba98765432",
    fromToken: "BTC",
    toToken: "USDT",
    fees: "$23.23",
    status: "Completed" as const,
  },
  {
    createdAt: "2024-01-15T01:04:00Z",
    fromAddress: "0x9876543210fedcba9876543210fedcba98765432",
    toAddress: "0x1234567890abcdef1234567890abcdef12345678",
    fromToken: "ETH",
    toToken: "BTC",
    fees: "$23.23",
    status: "Not inited" as const,
  },
];

export default function Orderbook() {
  const ipns = new IPNSService();
  const [orders, setOrders] = useState<SwapOrder[]>([]);
  useEffect(() => {
    const getOrders = async () => {
      const res: SwapOrder[] = await ipns.fetchOrders();
      setOrders(res);
    };
    getOrders();
  }, []);
  const [showOpenOrders, setShowOpenOrders] = useState(true);
  return (
    <div className="w-2/3">
      <div className="w-full flex items-center justify-between py-4">
        <p className="text-[#656565] text-crow-regular text-center">
          Order Book
        </p>
        <div className="bg-[#121212] text-white flex items-center justify-center gap-2 rounded-xl">
          <p
            className={` px-2 py-1.5 cursor-pointer ${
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
      <div className="border-2 max-h-[50dvh] border-dashed border-[#8EE3FB] rounded-lg overflow-y-scroll">
        <table className="w-full">
          <thead className="bg-[#1a1a1a]">
            <tr className="border-b border-[#333]">
              <th className="px-4 py-3 text-left text-[#EFEFEF] text-sm font-medium">
                Created
              </th>
              <th className="px-4 py-3 text-left text-[#EFEFEF] text-sm font-medium">
                Address
              </th>
              <th className="px-4 py-3 text-left text-[#EFEFEF] text-sm font-medium">
                Assets
              </th>
              <th className="px-4 py-3 text-left text-[#EFEFEF] text-sm font-medium">
                fees
              </th>
              <th className="px-4 py-3 text-left text-[#EFEFEF] text-sm font-medium">
                Status
              </th>
            </tr>
          </thead>
          <tbody className="bg-[#0a0a0a] overflow-y-auto">
            {orders.map((tx, index) => (
              <TransactionRow key={index} {...tx} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
