interface ConnectionStatusProps {
  isConnected: boolean;
  peerId: string;
  connectedPeers: number;
  isLoading: boolean;
  error: string | null;
}

export function ConnectionStatus({
  isConnected,
  peerId,
  connectedPeers,
  isLoading,
  error,
}: ConnectionStatusProps) {
  const getStatusColor = () => {
    if (isLoading) return "bg-yellow-100 text-yellow-800";
    if (error) return "bg-red-100 text-red-800";
    if (isConnected) return "bg-green-100 text-green-800";
    return "bg-gray-100 text-gray-800";
  };

  const getStatusText = () => {
    if (isLoading) return "Connecting...";
    if (error) return "Error";
    if (isConnected) return "Connected";
    return "Disconnected";
  };

  return (
    <div className="bg-white p-4 rounded-lg shadow-md">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div
            className={`w-3 h-3 rounded-full ${
              isConnected ? "bg-green-500" : "bg-red-500"
            }`}
          ></div>
          <span className="font-medium text-gray-900">IPFS Network</span>
          <span
            className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor()}`}
          >
            {getStatusText()}
          </span>
        </div>

        <div className="text-sm text-gray-600">{connectedPeers} peers</div>
      </div>

      {peerId && (
        <div className="mt-2 text-xs text-gray-500 font-mono">
          Peer ID: {peerId.slice(0, 16)}...
        </div>
      )}

      {error && (
        <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded-md">
          <p className="text-sm text-red-800">{error}</p>
        </div>
      )}
    </div>
  );
}
