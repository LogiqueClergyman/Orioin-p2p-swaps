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
