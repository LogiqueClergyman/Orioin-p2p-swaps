import { useEffect, useState} from "react";
import AssetRow from "../components/AssetRow";
import { ASSETS_URL } from "../utils/api";
import axios from "axios";
import { ExchangeIcon } from "@gardenfi/garden-book";
import type { AssetType } from "../types/asset";

export default function Swap(){
    const [assets, setAssets] = useState<AssetType[]>();
    useEffect(
        ()=>{
            const fetchAndSetAssets = async ()=>{
                try{
                    const result = (await axios.get(ASSETS_URL)).data;
                    if(result){
                        const assetsResult = result.result;
                        console.log("Fetched assets:", assetsResult);
                        setAssets(assetsResult);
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
            <div className="rounded-xl bg-[#D7D5D5] w-4/5 h-[40dvh] flex items-center justify-center flex-col gap-2">
                <AssetRow/>
                <ExchangeIcon className="pointer-events-none bg-white rounded-full w-12 aspect-square" />
                <AssetRow/>
            </div>
        </div>
    )
}