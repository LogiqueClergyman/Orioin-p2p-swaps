import { useEffect, useState} from "react";
import AssetRow from "../components/AssetRow";
import AssetModal from "../components/AssetModal";
import { ASSETS_URL } from "../utils/api";
import axios from "axios";
import { defaultAsset, type AssetResponseType, type AssetType, type SwapParams } from "../types/asset";

export default function Swap(){
    const [assets, setAssets] = useState<AssetType[]>([defaultAsset]);
    const [fromSwap, setFromSwap] = useState<SwapParams>({asset: defaultAsset, amount: 0});
    const [toSwap, setToSwap] = useState<SwapParams>({asset: defaultAsset, amount: 0});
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
        setFromSwap(prev => ({ ...prev, asset }));
    };

    const handleToAssetSelect = (asset: AssetType) => {
        setToSwap(prev => ({ ...prev, asset }));
    };

    const handleFromAmountChange = (amount: number) => {
        setFromSwap(prev => ({ ...prev, amount }));
    };

    const handleToAmountChange = (amount: number) => {
        setToSwap(prev => ({ ...prev, amount }));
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
            <p className="self-start text-[#EFEFEF] text-crow-regular">SWAP</p>
            <div className="w-full h-[40dvh] flex items-center justify-center flex-col gap-4 border-[0.5px] rounded-xl p-2 bg-[#570AA466]">
                {fromSwap && (
                    <AssetRow 
                        {...fromSwap} 
                        onAmountChange={handleFromAmountChange}
                        onAssetClick={handleOpenFromModal}
                        label="You pay"
                    />
                )}
                {toSwap && (
                    <AssetRow 
                        {...toSwap} 
                        onAmountChange={handleToAmountChange}
                        onAssetClick={handleOpenToModal}
                        label="You receive"
                    />
                )}
                <button className="bg-[#7dd3ea] w-3/4 py-2 cut-path">Place order</button>
            </div>
            
            <AssetModal
                isOpen={isFromModalOpen}
                onClose={handleCloseFromModal}
                assets={assets.filter(asset => asset.id !== toSwap.asset.id)}
                onSelectAsset={handleFromAssetSelect}
            />
            
            <AssetModal
                isOpen={isToModalOpen}
                onClose={handleCloseToModal}
                assets={assets.filter(asset => asset.id !== fromSwap.asset.id)}
                onSelectAsset={handleToAssetSelect}
            />
        </div>
    )
}