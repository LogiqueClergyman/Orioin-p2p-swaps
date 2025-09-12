import type { AssetType } from "../types/primitives";
import { parseAssetName, parseChainName } from "../utils/helpers";

interface AssetModalProps {
  isOpen: boolean;
  onClose: () => void;
  assets: AssetType[];
  onSelectAsset: (asset: AssetType) => void;
}

export default function AssetModal({
  isOpen,
  onClose,
  assets,
  onSelectAsset,
}: AssetModalProps) {
  if (!isOpen) return null;

  const handleAssetClick = (asset: AssetType) => {
    onSelectAsset(asset);
    onClose();
  };

  return (
    <div className="fixed inset-0 backdrop-blur-sm bg-white/10 flex items-center justify-center z-50">
      <div className="bg-[#222222] rounded-xl p-6 max-w-md w-full mx-4 max-h-[80vh] overflow-hidden flex flex-col shadow-2xl border border-[#444444]">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold text-white text-crow-regular">
            Select Asset
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white text-2xl"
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
                className="flex items-center justify-between p-3 rounded-lg hover:bg-[#333333] cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <div className="w-8 h-8 bg-black rounded-full flex items-center justify-center">
                      <img
                        className="w-6 h-6 rounded-full"
                        alt="asset"
                        src={asset.icon}
                      />
                    </div>
                    {asset.chainLogo && (
                      <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-white rounded-full flex items-center justify-center border border-[#444444]">
                        <img
                          className="w-3 h-3 rounded-full z-50"
                          alt="chain"
                          src={asset.chainLogo}
                        />
                      </div>
                    )}
                  </div>
                  <div>
                    <p className="font-medium text-white text-crow-regular">
                      {parseAssetName(asset.id).toUpperCase()}
                    </p>
                    <p className="text-sm text-gray-400 capitalize">
                      {parseChainName(asset.chain)}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-medium text-white">${asset.price}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
