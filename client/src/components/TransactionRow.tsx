import { useEffect, useState } from "react";
import type { AssetType, SwapOrder } from "../types/primitives";
import { formatTimeAgo, normalizeAmount, parseAddress } from "../utils/helpers";

interface TransactionRowProps {
  tx: SwapOrder;
  assets: AssetType[];
  onOrderClick?: (order: SwapOrder) => void;
}

export default function TransactionRow({
  tx,
  assets,
  onOrderClick,
}: TransactionRowProps) {
  const [sourcePrice, setSourcePrice] = useState<number>(0);
  const [sourceDecimals, setSourceDecimals] = useState<number>(0);
  const [destPrice, setDestPrice] = useState<number>(0);
  const [destDecimals, setDestDecimals] = useState<number>(0);
  const [fees, setFees] = useState<number>(0);

  if (
    tx.source_swap.initiate_tx_hash == "" &&
    new Date(tx.created_at) > new Date(Date.now() - 1000 * 60 * 60 * 24)
  ) {
    tx.status = "active";
  }

  useEffect(() => {
    setSourcePrice(
      parseFloat(
        assets.find((asset) => asset.id === tx.source_swap.asset_id)?.price ??
          "0"
      )
    );
    setDestPrice(
      parseFloat(
        assets.find((asset) => asset.id === tx.destination_swap.asset_id)
          ?.price ?? "0"
      )
    );
    setSourceDecimals(
      assets.find((asset) => asset.id === tx.source_swap.asset_id)?.decimals ??
        8
    );
    setDestDecimals(
      assets.find((asset) => asset.id === tx.destination_swap.asset_id)
        ?.decimals ?? 8
    );

    console.log("tx.source_swap.amount", tx.source_swap.amount)
    console.log("sourceDecimals", sourceDecimals)
    console.log("sourcePrice", sourcePrice)
    console.log("sourcePriceusd", normalizeAmount(tx.source_swap.amount, sourceDecimals) * sourcePrice)
    setFees(
      normalizeAmount(tx.destination_swap.amount, destDecimals) * sourcePrice -
        normalizeAmount(tx.source_swap.amount, sourceDecimals) * destPrice
    );

  }, [tx.source_swap.asset_id, tx.destination_swap.asset_id, assets]);
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return (
          <span className="px-2 py-1 rounded-full text-xs font-medium bg-yellow-400 text-black">
            {status}
          </span>
        );
      case "completed":
        return (
          <span className="px-2 py-1 rounded-full text-xs font-medium bg-[#8EE3FB] text-black">
            {status}
          </span>
        );
      case "not inited":
        return (
          <span className="px-2 py-1 rounded-full text-xs font-medium bg-gray-500 text-black">
            {status}
          </span>
        );
      default:
        return (
          <span className="px-2 py-1 rounded-full text-xs font-medium bg-gray-500 text-black">
            Expired
          </span>
        );
    }
  };

  const handleClick = () => {
    if (tx.status === "active" && onOrderClick) {
      onOrderClick(tx);
    }
  };

  const isClickable = tx.status === "active";

  return (
    <tr
      className={`border-b border-[#333] transition-colors ${
        isClickable ? "hover:bg-[#1a1a1a] cursor-pointer" : "hover:bg-[#0f0f0f]"
      }`}
      onClick={handleClick}
    >
      <td className="px-4 py-3 text-[#EFEFEF] text-sm font-medium">
        {formatTimeAgo(tx.created_at)}
      </td>
      <td className="px-4 py-3 text-[#EFEFEF] text-sm">
        {parseAddress(tx.source_swap.initiator)} →{" "}
        {parseAddress(tx.source_swap.redeemer)}
      </td>
      <td className="px-4 py-3 text-[#EFEFEF] text-sm">
        {tx.source_swap.asset_id} → {tx.destination_swap.asset_id}
      </td>
      <td className="px-4 py-3 text-[#EFEFEF] text-sm font-medium">
        {fees}
      </td>
      <td className="px-4 py-3">
        {getStatusBadge(tx?.status.toLowerCase() ?? "Expired")}
      </td>
    </tr>
  );
}
