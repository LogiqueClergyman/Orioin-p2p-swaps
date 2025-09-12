import { useEffect, useState} from "react";
import AssetRow from "../components/AssetRow";
import { ASSETS_URL } from "../utils/api";
import axios from "axios";
import { ExchangeIcon } from "@gardenfi/garden-book";
import { defaultAsset, type AssetResponseType, type AssetType } from "../types/asset";

export default function Swap(){
    const [assets, setAssets] = useState<AssetType[]>([defaultAsset]);
    useEffect(
        ()=>{
            const fetchAndSetAssets = async ()=>{
                try{
                    const result = (await axios.get(ASSETS_URL)).data;
                    if(result){
                        const assetsResult: AssetResponseType[] = result.result;
                        const assets = [];
                        for(const assetResult of assetsResult){
                            const updatedAssets = assetResult.assets.map((asset) => ({...asset, chainLogo: assetResult.icon}));
                            assets.push(...updatedAssets);
                        }
                        console.log("Fetched assets:", assets);
                        setAssets(assets);
                    }

                }catch(error){
                    console.error("error",error);
                }
            };
            fetchAndSetAssets();
        }
    ,[]);

    // Log assets when they're actually updated
    useEffect(() => {
        if (assets) {
            console.log("Assets state updated:", assets);
        }
    }, [assets]);
    return (
        <div className="w-1/3 flex flex-col items-center justify-start">
            <p className="self-start">Swap</p>
            <div className="rounded-xl w-4/5 h-[40dvh] flex items-center justify-center flex-col gap-2">
                {assets ? <AssetRow {...assets[0]} /> : <AssetRow {...defaultAsset}/>}
                <ExchangeIcon className="pointer-events-none bg-white rounded-full w-12 aspect-square" />
                {assets ? <AssetRow {...assets[1]} /> : <AssetRow {...defaultAsset}/>}
                <button className="border-2 rounded-2xl p-2">Place order</button>
            </div>

        </div>
    )
}