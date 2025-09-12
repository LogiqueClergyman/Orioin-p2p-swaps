// Utility for generating and storing swap secrets

// Generate a random 32-byte secret
export function generateSecret(): string {
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    // Use crypto.getRandomValues for better randomness
    const array = new Uint8Array(32);
    crypto.getRandomValues(array);
    return Array.from(array, (byte) => byte.toString(16).padStart(2, "0")).join(
      ""
    );
  }
  // Fallback for older browsers
  let result = "";
  for (let i = 0; i < 64; i++) {
    result += Math.floor(Math.random() * 16).toString(16);
  }
  return result;
}

// Generate SHA256 hash of a secret
export async function hashSecret(secret: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(secret);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Local storage key for swap secrets
const SWAP_SECRETS_KEY = "orion_swap_secrets";

export interface SwapSecret {
  secret: string;
  secretHash: string;
  createOrderId: string;
  timestamp: number;
}

// Store swap secret locally
export function storeSwapSecret(
  createOrderId: string,
  secret: string,
  secretHash: string
): void {
  try {
    const existingSecrets = getStoredSwapSecrets();
    const newSecret: SwapSecret = {
      secret,
      secretHash,
      createOrderId,
      timestamp: Date.now(),
    };

    existingSecrets[createOrderId] = newSecret;
    localStorage.setItem(SWAP_SECRETS_KEY, JSON.stringify(existingSecrets));
    console.log(`🔐 Stored swap secret for order: ${createOrderId}`);
  } catch (error) {
    console.error("Failed to store swap secret:", error);
  }
}

// Retrieve stored swap secrets
export function getStoredSwapSecrets(): Record<string, SwapSecret> {
  try {
    const stored = localStorage.getItem(SWAP_SECRETS_KEY);
    return stored ? JSON.parse(stored) : {};
  } catch (error) {
    console.error("Failed to retrieve swap secrets:", error);
    return {};
  }
}

// Get specific swap secret by create order ID
export function getSwapSecret(createOrderId: string): SwapSecret | null {
  const secrets = getStoredSwapSecrets();
  return secrets[createOrderId] || null;
}

// Clean up old secrets (older than 24 hours)
export function cleanupOldSecrets(): void {
  try {
    const secrets = getStoredSwapSecrets();
    const now = Date.now();
    const oneDayMs = 24 * 60 * 60 * 1000;

    const filteredSecrets = Object.fromEntries(
      Object.entries(secrets).filter(
        ([_, secret]) => now - secret.timestamp < oneDayMs
      )
    );

    localStorage.setItem(SWAP_SECRETS_KEY, JSON.stringify(filteredSecrets));
    console.log("🧹 Cleaned up old swap secrets");
  } catch (error) {
    console.error("Failed to cleanup old secrets:", error);
  }
}
