import type { Transaction } from "../types/asset";
import { formatTimeAgo, parseAddress } from "../utils/helpers";

export default function TransactionRow(tx: Transaction) {
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Pending":
        return (
          <span className="px-2 py-1 rounded-full text-xs font-medium bg-yellow-400 text-black">
            {status}
          </span>
        );
      case "Completed":
        return (
          <span className="px-2 py-1 rounded-full text-xs font-medium bg-[#8EE3FB] text-black">
            {status}
          </span>
        );
      case "Not inited":
        return (
          <span className="px-2 py-1 rounded-full text-xs font-medium bg-gray-500 text-black">
            {status}
          </span>
        );
      default:
        return (
          <span className="px-2 py-1 rounded-full text-xs font-medium bg-gray-500 text-black">
            {status}
          </span>
        );
    }
  };

  return (
    <tr className="border-b border-[#333] hover:bg-[#1a1a1a] transition-colors">
      <td className="px-4 py-3 text-[#EFEFEF] text-sm font-medium">
        {formatTimeAgo(tx.createdAt)}
      </td>
      <td className="px-4 py-3 text-[#EFEFEF] text-sm">
        {parseAddress(tx.fromAddress)} → {parseAddress(tx.toAddress)}
      </td>
      <td className="px-4 py-3 text-[#EFEFEF] text-sm">
        {parseAddress(tx.fromToken)} → {parseAddress(tx.toToken)}
      </td>
      <td className="px-4 py-3 text-[#EFEFEF] text-sm font-medium">
        {tx.fees}
      </td>
      <td className="px-4 py-3">{getStatusBadge(tx.status)}</td>
    </tr>
  );
}
