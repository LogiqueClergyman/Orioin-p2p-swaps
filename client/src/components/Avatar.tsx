import type { AvatarComponent } from "@rainbow-me/rainbowkit";
import OrionLogo from "../assets/orion_logo.svg";

const CustomAvatar: AvatarComponent = ({ ensImage, size }) => {
  return (
    <img
      alt="Orion logo"
      src={ensImage || OrionLogo}
      width={size}
      height={size}
      style={{ borderRadius: 999 }}
    />
  );
};

export default CustomAvatar;
