import { useState } from "react";
import { type Order } from "../types/messages";

interface OpenOrdersListProps {
  openOrders: Order[];
  onRequestMatch: (
    orderId: string,
    amount: number,
    maxPrice?: number,
    minPrice?: number
  ) => Promise<void>;
  isLoading?: boolean;
}

export function OpenOrdersList({
  openOrders,
  onRequestMatch,
  isLoading = false,
}: OpenOrdersListProps) {
  const [requestingMatch, setRequestingMatch] = useState<string | null>(null);
  const [matchAmount, setMatchAmount] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [minPrice, setMinPrice] = useState("");

  const formatExpiry = (expiresAt: number) => {
    const now = Date.now();
    const remaining = expiresAt - now;

    if (remaining <= 0) {
      return "Expired";
    }

    const hours = Math.floor(remaining / (1000 * 60 * 60));
    const minutes = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60));

    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    } else {
      return `${minutes}m`;
    }
  };

  const getSideColor = (side: string) => {
    return side === "buy" ? "text-green-600" : "text-red-600";
  };

  const handleRequestMatch = async (order: Order) => {
    if (!matchAmount.trim()) {
      alert("Please enter the amount you want to trade");
      return;
    }

    const amount = parseFloat(matchAmount);
    if (amount <= 0 || amount > order.amount) {
      alert("Invalid amount");
      return;
    }

    try {
      setRequestingMatch(order.id);
      await onRequestMatch(
        order.id,
        amount,
        maxPrice ? parseFloat(maxPrice) : undefined,
        minPrice ? parseFloat(minPrice) : undefined
      );
      setMatchAmount("");
      setMaxPrice("");
      setMinPrice("");
    } catch (error) {
      console.error("Failed to request match:", error);
      alert("Failed to request match");
    } finally {
      setRequestingMatch(null);
    }
  };

  if (openOrders.length === 0) {
    return (
      <div className="bg-white p-6 rounded-lg shadow-md">
        <h2 className="text-xl font-bold mb-4">Open Orders</h2>
        <p className="text-gray-500 text-center py-8">
          No open orders available
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white p-6 rounded-lg shadow-md">
      <h2 className="text-xl font-bold mb-4">
        Open Orders ({openOrders.length})
      </h2>
      <div className="space-y-4">
        {openOrders.map((order) => (
          <div key={order.id} className="border border-gray-200 rounded-lg p-4">
            <div className="flex justify-between items-start mb-2">
              <div>
                <h3 className="font-mono text-sm text-gray-600">
                  {order.id.slice(0, 8)}...
                </h3>
                <p className="text-sm text-gray-500">
                  From: {order.maker.slice(0, 8)}...
                </p>
              </div>
              <span
                className={`text-sm font-medium ${getSideColor(order.side)}`}
              >
                {order.side.toUpperCase()}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm mb-4">
              <div>
                <span className="text-gray-500">Pair:</span>
                <span className="ml-2 font-medium">{order.pair}</span>
              </div>
              <div>
                <span className="text-gray-500">Price:</span>
                <span className="ml-2 font-medium">
                  ${order.price.toFixed(2)}
                </span>
              </div>
              <div>
                <span className="text-gray-500">Amount:</span>
                <span className="ml-2 font-medium">
                  {order.amount.toFixed(8)}
                </span>
              </div>
              <div>
                <span className="text-gray-500">Expires:</span>
                <span className="ml-2 font-medium">
                  {formatExpiry(order.expiresAt)}
                </span>
              </div>
            </div>

            {/* Match Request Form */}
            <div className="pt-4 border-t border-gray-200">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-2 mb-3">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">
                    Amount
                  </label>
                  <input
                    type="number"
                    step="0.00000001"
                    value={matchAmount}
                    onChange={(e) => setMatchAmount(e.target.value)}
                    placeholder="0.00000000"
                    className="w-full p-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                {order.side === "sell" && (
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">
                      Max Price
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={maxPrice}
                      onChange={(e) => setMaxPrice(e.target.value)}
                      placeholder="0.00"
                      className="w-full p-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                )}
                {order.side === "buy" && (
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">
                      Min Price
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={minPrice}
                      onChange={(e) => setMinPrice(e.target.value)}
                      placeholder="0.00"
                      className="w-full p-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                )}
                <div className="flex items-end">
                  <button
                    onClick={() => handleRequestMatch(order)}
                    disabled={requestingMatch === order.id || isLoading}
                    className="w-full px-4 py-2 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {requestingMatch === order.id
                      ? "Requesting..."
                      : "Request Match"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
