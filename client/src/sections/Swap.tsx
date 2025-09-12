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
                <div
                    className="text-black"
                >
                    <div className="h-8 w-8 origin-center rounded-full border border-light-grey bg-white p-1.5 transition-transform hover:scale-[1.1]"></div>
                    <ExchangeIcon className="pointer-events-none absolute bottom-1.5 left-1.5" />
                </div>
                <AssetRow/>
            </div>
        </div>
    )
}