import OrionLogo from "../assets/orion_logo.svg";
import OrionTitle from "../assets/orion_title.svg";
import { ConnectButton } from "@rainbow-me/rainbowkit";

export default function Navbar() {
  return (
    <nav className="w-screen h-fit absolute left-0 top-0 flex items-center justify-between p-4 z-50">
      <div className="flex items-center justify-center h-8 gap-1">
        <img
          className="h-full aspect-square"
          alt="Orion logo"
          src={OrionLogo}
        />
        <img className="h-2/3" alt="Orion logo" src={OrionTitle} />
      </div>

      <div className="flex items-center gap-4">
        <ConnectButton
          chainStatus="icon"
          accountStatus={{
            smallScreen: "avatar",
            largeScreen: "full",
          }}
          showBalance={{
            smallScreen: false,
            largeScreen: true,
          }}
        />
      </div>
    </nav>
  );
}
