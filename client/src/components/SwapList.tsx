import { useState } from "react";
import { type Swap } from "../types/messages";

interface SwapListProps {
  swaps: Swap[];
  onRedeemSwap: (swapId: string, secret: string) => Promise<void>;
}

export function SwapList({ swaps, onRedeemSwap }: SwapListProps) {
  const [redeemingSwapId, setRedeemingSwapId] = useState<string | null>(null);
  const [secret, setSecret] = useState("");

  const formatTimestamp = (timestamp: number) => {
    return new Date(timestamp).toLocaleString();
  };

  const formatExpiry = (timeLock: number) => {
    const now = Date.now();
    const remaining = timeLock - now;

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

  const getStatusColor = (status: string) => {
    switch (status) {
      case "initiated":
        return "bg-blue-100 text-blue-800";
      case "confirmed":
        return "bg-purple-100 text-purple-800";
      case "redeemed":
        return "bg-green-100 text-green-800";
      case "expired":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const handleRedeem = async (swapId: string) => {
    if (!secret.trim()) {
      alert("Please enter the secret");
      return;
    }

    try {
      setRedeemingSwapId(swapId);
      await onRedeemSwap(swapId, secret);
      setSecret("");
      setRedeemingSwapId(null);
    } catch (error) {
      console.error("Failed to redeem swap:", error);
      alert("Failed to redeem swap");
      setRedeemingSwapId(null);
    }
  };

  if (swaps.length === 0) {
    return (
      <div className="bg-white p-6 rounded-lg shadow-md">
        <h2 className="text-xl font-bold mb-4">Swaps</h2>
        <p className="text-gray-500 text-center py-8">No swaps yet</p>
      </div>
    );
  }

  return (
    <div className="bg-white p-6 rounded-lg shadow-md">
      <h2 className="text-xl font-bold mb-4">Swaps ({swaps.length})</h2>
      <div className="space-y-4">
        {swaps.map((swap) => (
          <div key={swap.id} className="border border-gray-200 rounded-lg p-4">
            <div className="flex justify-between items-start mb-2">
              <div>
                <h3 className="font-mono text-sm text-gray-600">
                  {swap.id.slice(0, 8)}...
                </h3>
                <p className="text-sm text-gray-500">
                  Order: {swap.orderId.slice(0, 8)}...
                </p>
              </div>
              <span
                className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(
                  swap.status
                )}`}
              >
                {swap.status}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-500">Amount:</span>
                <span className="ml-2 font-medium">
                  {swap.amount.toFixed(8)} {swap.asset}
                </span>
              </div>
              <div>
                <span className="text-gray-500">Expires:</span>
                <span className="ml-2 font-medium">
                  {formatExpiry(swap.timeLock)}
                </span>
              </div>
              <div>
                <span className="text-gray-500">Counterparty:</span>
                <span className="ml-2 font-mono text-xs">
                  {swap.counterparty.slice(0, 8)}...
                </span>
              </div>
              <div>
                <span className="text-gray-500">Created:</span>
                <span className="ml-2">{formatTimestamp(swap.createdAt)}</span>
              </div>
            </div>

            {swap.status === "confirmed" && (
              <div className="mt-4 pt-4 border-t border-gray-200">
                <div className="flex space-x-2">
                  <input
                    type="text"
                    value={secret}
                    onChange={(e) => setSecret(e.target.value)}
                    placeholder="Enter secret to redeem"
                    className="flex-1 p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  <button
                    onClick={() => handleRedeem(swap.id)}
                    disabled={redeemingSwapId === swap.id}
                    className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 focus:ring-2 focus:ring-green-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {redeemingSwapId === swap.id ? "Redeeming..." : "Redeem"}
                  </button>
                </div>
              </div>
            )}

            {swap.secret && (
              <div className="mt-2 p-2 bg-green-50 border border-green-200 rounded-md">
                <p className="text-sm text-green-800">
                  <span className="font-medium">Secret:</span> {swap.secret}
                </p>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
