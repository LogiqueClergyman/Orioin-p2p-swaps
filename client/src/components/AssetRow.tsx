import { useState, useEffect } from "react";
import type { SwapParams } from "../types/primitives";
import { parseAssetName } from "../utils/helpers";

interface AssetRowProps extends SwapParams {
  onAmountChange?: (amount: number) => void;
  onAssetClick?: () => void;
  label?: string;
}

export default function AssetRow({
  asset,
  amount,
  onAmountChange,
  onAssetClick,
  label = "You pay",
}: AssetRowProps) {
  const [displayValue, setDisplayValue] = useState(amount.toString());

  // Update display value when amount prop changes (from external calculations)
  useEffect(() => {
    setDisplayValue(amount.toString());
  }, [amount]);

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputValue = e.target.value;

    // Allow empty input or valid number formats (including partial decimals like "0." or "1.")
    if (inputValue === "" || /^\d*\.?\d*$/.test(inputValue)) {
      setDisplayValue(inputValue);

      const value = inputValue === "" ? 0 : parseFloat(inputValue);
      onAmountChange?.(isNaN(value) ? 0 : value);
    }
  };

  return (
    <div className="w-full h-fit bg-[#18022F66] cut-path p-2 gap-2 flex flex-col">
      <div className="text-[#656565] text-xs flex w-full items-center justify-between text-crow-regular">
        <p>{label}</p>
        <p>${asset?.price}</p>
      </div>
      <div className="flex items-center gap-2 justify-between">
        <input
          type="text"
          value={displayValue}
          onChange={handleAmountChange}
          placeholder="0"
          className="text-[#656565] text-3xl text-orbitron-regular bg-transparent border-none outline-none w-full flex-1"
        />
        <div
          onClick={onAssetClick}
          className="flex items-center justify-center text-crow-regular text-white gap-2 text-[14px] bg-[#121212] px-4 py-2 rounded-full cursor-pointer hover:bg-[#1a1a1a] transition-colors"
        >
          <img alt="selected-logo" src={asset.icon} className="w-4 h-4" />
          <p>{parseAssetName(asset.id)}</p>
        </div>
      </div>
    </div>
  );
}
