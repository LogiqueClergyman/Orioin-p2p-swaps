import { ConnectButton } from "@rainbow-me/rainbowkit";
import OrionLogo from "../assets/orion_logo.svg";
import OrionTitle from "../assets/orion_title.svg";

export default function Navbar(){
    return (
        <nav className="w-screen h-fit absolute left-0 top-0 flex items-center justify-between p-2">
            <div className="flex items-center justify-center h-8 gap-1">
                <img className="h-full aspect-square" alt="Orion logo" src={OrionLogo}/>
                <img className="h-2/3" alt="Orion logo" src={OrionTitle}/>
            </div>
            <ConnectButton/>
        </nav>
    )
}