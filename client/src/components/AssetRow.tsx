export default function AssetRow(){
    return (
        <div className="w-full h-fit">
            <div className="flex items-center justify-end self-end gap-1 mx-2">
                <p className="text-xs text-gray-400">LTP: </p>
                <p className="text-sm text-black">108$</p>
            </div>
            <div className="flex items-center justify-between bg-white p-2 w-full">
                <i>USDC</i>
                <div className="w-12 flex items-center justify-center flex-wrap">
                    <img className="w-1/2 aspect-square" alt="asset" src="https://garden.imgix.net/token-images/usdc.svg"/>
                    <img className="w-1/2 aspect-square" alt="chain" src="https://garden.imgix.net/chain_images/arbitrum.svg"/>
                </div>
            </div>
        </div>
    )
}