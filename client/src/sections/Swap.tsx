import { useEffect, useState} from "react";
import AssetRow from "../components/AssetRow";
import AssetModal from "../components/AssetModal";
import { ASSETS_URL } from "../utils/api";
import axios from "axios";
import { ExchangeIcon } from "@gardenfi/garden-book";
import { defaultAsset, type AssetResponseType, type AssetType } from "../types/asset";

export default function Swap(){
    const [assets, setAssets] = useState<AssetType[]>([defaultAsset]);
    const [fromAsset, setFromAsset] = useState<AssetType>(defaultAsset);
    const [toAsset, setToAsset] = useState<AssetType>();
    const [isFromModalOpen, setIsFromModalOpen] = useState(false);
    const [isToModalOpen, setIsToModalOpen] = useState(false);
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

    const handleFromAssetSelect = (asset: AssetType) => {
        setFromAsset(asset);
    };

    const handleToAssetSelect = (asset: AssetType) => {
        setToAsset(asset);
    };

    const handleOpenFromModal = () => {
        setIsFromModalOpen(true);
    };

    const handleCloseFromModal = () => {
        setIsFromModalOpen(false);
    };

    const handleOpenToModal = () => {
        setIsToModalOpen(true);
    };

    const handleCloseToModal = () => {
        setIsToModalOpen(false);
    };
    return (
        <div className="w-1/3 flex flex-col items-center justify-start">
            <p className="self-start text-[#EFEFEF]">SWAP</p>
            <div className="w-full h-[40dvh] flex items-center justify-center flex-col gap-2 border-[0.5px] rounded-xl p-2">
                <div onClick={handleOpenFromModal} className="cursor-pointer w-full">
                    {fromAsset ? <AssetRow {...fromAsset} /> : <AssetRow {...defaultAsset}/>}
                </div>
                <ExchangeIcon className="pointer-events-none bg-white rounded-full w-12 aspect-square" />
                <div onClick={handleOpenToModal} className="cursor-pointer w-full">
                    {toAsset ? <AssetRow {...toAsset} /> : <p>Select token asset</p>}
                </div>
                <button className="bg-[#7dd3ea] w-3/4 py-2 cut-btn">Place order</button>
            </div>
            
            <AssetModal
                isOpen={isFromModalOpen}
                onClose={handleCloseFromModal}
                assets={assets}
                onSelectAsset={handleFromAssetSelect}
            />
            
            <AssetModal
                isOpen={isToModalOpen}
                onClose={handleCloseToModal}
                assets={assets.filter(asset => asset.id !== fromAsset.id)}
                onSelectAsset={handleToAssetSelect}
            />

        </div>
    )
}