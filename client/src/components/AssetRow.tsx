import type { SwapParams } from "../types/asset";
import { parseAssetName } from "../utils/helpers";

export default function AssetRow(swapAsset: SwapParams){
    return (
        <div className="w-full h-fit bg-[#18022F66] cut-path p-2 gap-2 flex flex-col">
            <div className="text-[#656565] text-xs flex w-full items-center justify-between text-crow-regular">
                <p>You pay</p>
                <p>${swapAsset.asset?.price}</p>
            </div>
            <div className="flex items-center gap-2 justify-between">
                <p className="text-[#656565] text-3xl text-orbitron-regular">{swapAsset.amount}</p>
                <div className="flex items-center justify-center text-crow-regular text-white gap-2 text-[14px] bg-[#121212] px-4 py-2 rounded-full">
                    <img alt="selected-logo" src={swapAsset.asset.icon}/>
                    <p>{parseAssetName(swapAsset.asset.id)}</p>
                </div>
            </div>
        </div>
    )
}