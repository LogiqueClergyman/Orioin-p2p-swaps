import type { AssetType } from "../types/asset";
import { parseAssetName } from "../utils/helpers";

export default function AssetRow(asset: AssetType){
    return (
        <div className="w-full h-fit">
            <div className="flex items-center justify-end self-end gap-1 mx-2 px-2">
                <p className="text-xs text-gray-400">LTP: </p>
                <p className="text-sm text-black">${asset?.price}</p>
            </div>
            <div className="flex items-center justify-between p-2 w-full">
                <p className="font-semibold">{parseAssetName(asset?.id??":")}</p>
                <div className="w-12 flex items-center justify-center relative right-0">
                    <img className="w-6 h-6 rounded-full absolute z-10 -left-1 border-2 border-white shadow-sm" alt="asset" src={asset.icon}/>
                    <div className="bg-white w-6 h-6 rounded-full">
                        <img className="w-6 h-6 rounded-full" alt="chain" src={asset.chainLogo || "https://garden.imgix.net/token-images/bitcoin.svg"}/>
                    </div>
                </div>
            </div>
        </div>
    )
}