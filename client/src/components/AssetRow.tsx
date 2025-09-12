import type { AssetType } from "../types/asset";
import { parseAssetName } from "../utils/helpers";

export default function AssetRow(asset: AssetType){
    return (
        <div className="w-full h-fit">
            <div className="flex items-center justify-end self-end gap-1 mx-2">
                <p className="text-xs text-gray-400">LTP: </p>
                <p className="text-sm text-black">${asset?.price}</p>
            </div>
            <div className="flex items-center justify-between p-2 w-full">
                <i>{parseAssetName(asset?.id??":")}</i>
                <div className="w-12 flex items-center justify-center flex-wrap">
                    <img className="w-1/2 aspect-square" alt="asset" src={asset.icon}/>
                    <img className="w-1/2 aspect-square" alt="chain" src={asset.chainLogo || "https://garden.imgix.net/token-images/bitcoin.svg"}/>
                </div>
            </div>
        </div>
    )
}