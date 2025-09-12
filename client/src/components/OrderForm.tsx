import { useState } from "react";

interface OrderFormProps {
  onCreateOrder: (
    pair: string,
    side: "buy" | "sell",
    amount: number,
    price: number,
    expiresIn: number
  ) => Promise<void>;
  isLoading?: boolean;
}

export function OrderForm({
  onCreateOrder,
  isLoading = false,
}: OrderFormProps) {
  const [pair, setPair] = useState("BTC/USDT");
  const [side, setSide] = useState<"buy" | "sell">("buy");
  const [amount, setAmount] = useState("");
  const [price, setPrice] = useState("");
  const [expiresIn, setExpiresIn] = useState(3600); // 1 hour in seconds

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!amount || !price) {
      alert("Please fill in all fields");
      return;
    }

    const amountNum = parseFloat(amount);
    const priceNum = parseFloat(price);
    const expiresInMs = expiresIn * 1000; // Convert to milliseconds

    if (amountNum <= 0 || priceNum <= 0) {
      alert("Amount and price must be positive");
      return;
    }

    try {
      await onCreateOrder(pair, side, amountNum, priceNum, expiresInMs);
      // Reset form
      setAmount("");
      setPrice("");
    } catch (error) {
      console.error("Failed to create order:", error);
      alert("Failed to create order");
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-md">
      <h2 className="text-xl font-bold mb-4 text-gray-900">Create Order</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Trading Pair
          </label>
          <select
            value={pair}
            onChange={(e) => setPair(e.target.value)}
            className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="BTC/USDT">BTC/USDT</option>
            <option value="ETH/USDT">ETH/USDT</option>
            <option value="ETH/BTC">ETH/BTC</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Side
          </label>
          <div className="flex space-x-4">
            <label className="flex items-center text-gray-900">
              <input
                type="radio"
                value="buy"
                checked={side === "buy"}
                onChange={(e) => setSide(e.target.value as "buy" | "sell")}
                className="mr-2"
              />
              Buy
            </label>
            <label className="flex items-center text-gray-900">
              <input
                type="radio"
                value="sell"
                checked={side === "sell"}
                onChange={(e) => setSide(e.target.value as "buy" | "sell")}
                className="mr-2"
              />
              Sell
            </label>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Amount
          </label>
          <input
            type="number"
            step="0.00000001"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00000000"
            className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Price
          </label>
          <input
            type="number"
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="0.00"
            className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Expires In (seconds)
          </label>
          <select
            value={expiresIn}
            onChange={(e) => setExpiresIn(parseInt(e.target.value))}
            className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value={300}>5 minutes</option>
            <option value={900}>15 minutes</option>
            <option value={1800}>30 minutes</option>
            <option value={3600}>1 hour</option>
            <option value={7200}>2 hours</option>
            <option value={86400}>24 hours</option>
          </select>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isLoading ? "Creating..." : "Create Order"}
        </button>
      </form>
    </div>
  );
}
