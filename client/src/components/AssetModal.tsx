import type { AssetType } from "../types/asset";
import { parseAssetName, parseChainName } from "../utils/helpers";

interface AssetModalProps {
  isOpen: boolean;
  onClose: () => void;
  assets: AssetType[];
  onSelectAsset: (asset: AssetType) => void;
}

export default function AssetModal({ isOpen, onClose, assets, onSelectAsset }: AssetModalProps) {
  if (!isOpen) return null;

  const handleAssetClick = (asset: AssetType) => {
    onSelectAsset(asset);
    onClose();
  };

  return (
    <div className="fixed inset-0 backdrop-blur-sm bg-white/10 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl p-6 max-w-md w-full mx-4 max-h-[80vh] overflow-hidden flex flex-col shadow-2xl">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">Select Asset</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 text-2xl"
          >
            ×
          </button>
        </div>
        
        <div className="overflow-y-auto flex-1">
          <div className="space-y-2">
            {assets.map((asset, index) => (
              <div
                key={`${asset.id}-${index}`}
                onClick={() => handleAssetClick(asset)}
                className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-100 cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="flex relative">
                    <img 
                      className="w-8 h-8 rounded-full" 
                      alt="asset" 
                      src={asset.icon}
                    />
                    <img 
                      className="w-4 h-4 rounded-full absolute -bottom-1 -right-1 border-2 border-white bg-white" 
                      alt="chain" 
                      src={asset.chainLogo || "https://garden.imgix.net/token-images/bitcoin.svg"}
                    />
                  </div>
                  <div>
                    <p className="font-medium">{parseAssetName(asset.id)}</p>
                    <p className="text-sm text-gray-500 capitalize">{parseChainName(asset.chain)}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-medium">${asset.price}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
