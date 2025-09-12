import { ConnectButton } from "@rainbow-me/rainbowkit";

export default function Navbar(){
    return (
        <nav className="w-screen h-fit absolute left-0 top-0 flex items-center justify-between p-2">
            <p>Orion</p>
            <ConnectButton/>
        </nav>
    )
}