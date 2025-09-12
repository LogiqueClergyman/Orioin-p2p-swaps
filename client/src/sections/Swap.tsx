import { useEffect} from "react";
import AssetRow from "../components/AssetRow";
import { ASSETS_URL } from "../utils/api";
import axios from "axios";
import { ExchangeIcon } from "@gardenfi/garden-book";

export default function Swap(){
    useEffect(
        ()=>{
            const fetchAndSetAssets = async ()=>{
                try{
                    const result = (await axios.get(ASSETS_URL)).data;
                    if(result){
                        console.log(result);
                    }
                }catch(error){
                    console.error("error",error);
                }
            };
            fetchAndSetAssets();
        }
    ,[]);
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