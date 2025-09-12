export function parseAssetName(id: string) {
  let trimmedId = id.split(":");
  if (trimmedId.length < 2) {
    return "";
  }
  return trimmedId[1].toUpperCase();
}

export function parseChainName(id: string) {
  let trimmedId = id.split(":");
  if (trimmedId.length < 2) {
    return "";
  }
  return trimmedId[0];
}

export function parseAddress(address: string) {
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export function formatTimeAgo(timestamp: string): string {
  const now = Date.now();
  const past = new Date(timestamp).getTime();
  const diffMs = now - past;

  const seconds = Math.floor(diffMs / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (seconds < 60) {
    return `${seconds} sec${seconds !== 1 ? "s" : ""} ago`;
  } else if (minutes < 60) {
    return `${minutes} min${minutes !== 1 ? "s" : ""} ago`;
  } else if (hours < 24) {
    return `${hours} hr${hours !== 1 ? "s" : ""} ago`;
  } else {
    return `${days} day${days !== 1 ? "s" : ""} ago`;
  }
}

export function normalizeAmount(amount: string, decimals: string) {
  return BigInt(amount) / BigInt(10 ** parseInt(decimals));
}
