export function parseAssetName(id: string) {
  return id.split(":")[1].toUpperCase();
}
