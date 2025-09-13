import { useEffect, useState } from "react";
import TransactionRow from "../components/TransactionRow";
import { IPNSService } from "../lib/ipns-service";
import {
  defaultAsset,
  type AssetResponseType,
  type AssetType,
  type SwapOrder,
} from "../types/primitives";
import axios from "axios";
import { ASSETS_URL } from "../utils/api";
import { useAccount } from "wagmi";

interface OrderbookProps {
  onOrderClick?: (order: SwapOrder) => void;
}

export default function Orderbook({ onOrderClick }: OrderbookProps) {
  const ipns = new IPNSService();
  const { address } = useAccount();
  const [orders, setOrders] = useState<SwapOrder[]>([]);
  const [assets, setAssets] = useState<AssetType[]>([defaultAsset]);
  const [userOrders, setUserOrders] = useState<SwapOrder[]>([]);

  useEffect(() => {
    const getOrders = async () => {
      const res: SwapOrder[] = await ipns.fetchOrders();
      // Sort orders by created_at in descending order (newest first)
      const sortedOrders = res.sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
      setOrders(sortedOrders);
      console.log(sortedOrders);
    };

    const fetchAndSetAssets = async () => {
      try {
        const result = (await axios.get(ASSETS_URL)).data;
        if (result) {
          const assetsResult: AssetResponseType[] = result.result;
          const assets = [];
          for (const assetResult of assetsResult) {
            const updatedAssets = assetResult.assets.map((asset) => ({
              ...asset,
              chainLogo: assetResult.icon,
            }));
            assets.push(...updatedAssets);
          }
          setAssets(assets);
        }
      } catch (error) {
        console.error("error", error);
      }
    };

    // Initial fetch
    fetchAndSetAssets();
    getOrders();

    // Set up interval to fetch every 5 seconds
    const interval = setInterval(() => {
      fetchAndSetAssets();
      getOrders();
    }, 5000);

    // Cleanup interval on component unmount
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (address) {
      let userSpecificOrders = orders.filter(
        (order) =>
          order.source_swap.initiator.toLowerCase() === address.toLowerCase()
      );
      setUserOrders(userSpecificOrders);
    }
  }, [orders, address]);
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
                Status
              </th>
            </tr>
          </thead>
          {showOpenOrders ? (
            <tbody className="bg-[#0a0a0a] overflow-y-auto">
              {orders.map((tx, index) => (
                <TransactionRow
                  key={index}
                  tx={tx}
                  assets={assets}
                  onOrderClick={onOrderClick}
                />
              ))}
            </tbody>
          ) : (
            <tbody className="bg-[#0a0a0a] overflow-y-auto">
              {userOrders.map((tx, index) => (
                <TransactionRow
                  key={index}
                  tx={tx}
                  assets={assets}
                  onOrderClick={onOrderClick}
                />
              ))}
            </tbody>
          )}
        </table>
      </div>
    </div>
  );
}
