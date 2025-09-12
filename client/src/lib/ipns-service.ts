// Simplified IPNS service - only fetches last hash and logs its data

export class IPNSService {
  private pollingInterval: NodeJS.Timeout | null = null;
  private isPolling = false;

  constructor() {}

  // Start polling for updates
  startPolling(intervalMs: number = 10000): void {
    if (this.isPolling) {
      console.log("IPNS polling already active");
      return;
    }

    this.isPolling = true;

    // Initial fetch
    this.fetchOrders().then(orders => {
      console.log("📊 Initial orders fetched:", orders);
    }).catch(console.error);

    // Set up polling interval
    this.pollingInterval = setInterval(() => {
      this.fetchOrders().then(orders => {
        console.log("📊 Polled orders:", orders);
      }).catch(console.error);
    }, intervalMs);
  }

  // Stop polling
  stopPolling(): void {
    if (this.pollingInterval) {
      clearInterval(this.pollingInterval);
      this.pollingInterval = null;
    }
    this.isPolling = false;
    console.log("🛑 Stopped IPNS polling");
  }

  // Fetch orders from IPNS
  async fetchOrders(): Promise<any[]> {
    console.log("🚀 ===== SIMPLE IPNS FETCH STARTED =====");
    try {
      // First, fetch the root CID from the API
      console.log("📋 Fetching root CID from API...");
      const rootCidResponse = await fetch(
        "http://10.67.22.68:7777/api/root-cid",
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          mode: "cors",
        }
      );

      if (!rootCidResponse.ok) {
        console.log("❌ Failed to fetch root CID:", rootCidResponse.status);
        return [];
      }

      const rootCidData = await rootCidResponse.json();
      console.log("📊 Root CID data:", rootCidData);
      
      const rootCid = rootCidData.root_cid;
      console.log("🔍 Using root CID:", rootCid);

      // Fetch directory listing to get the last hash
      console.log("📋 Fetching directory listing...");
      const listResponse = await fetch(
        `http://10.67.22.68:5001/api/v0/ls?arg=${rootCid}&encoding=json`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          mode: "cors",
        }
      );

      if (listResponse.ok) {
        const listData = await listResponse.json();
        console.log("📋 Directory listing:", listData);

        // Get the last hash from the Links array
        if (listData.Objects && listData.Objects[0] && listData.Objects[0].Links) {
          const links = listData.Objects[0].Links;
          const lastHash = links[links.length - 1].Hash;
          console.log("🔍 Last hash found:", lastHash);

          // Fetch the data from the last hash
          console.log("📥 Fetching data from last hash...");
          const contentResponse = await fetch(
            `http://10.67.22.68:5001/api/v0/cat?arg=${lastHash}&encoding=json`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Accept: "application/json",
              },
              mode: "cors",
            }
          );

          if (contentResponse.ok) {
            const contentData = await contentResponse.json();
            console.log("📊 Data from last hash:", contentData);
            
            // Log the orders array if it exists
            if (contentData.orders) {
              console.log("📋 Orders array:", contentData.orders);
              
              // Fetch data from each CID in the orders array
              console.log(`🔄 Fetching data from ${contentData.orders.length} order CIDs...`);
              
              const allOrders = [];
              for (let i = 0; i < contentData.orders.length; i++) {
                const orderCid = contentData.orders[i];
                console.log(`📥 Fetching order ${i + 1}/${contentData.orders.length}: ${orderCid}`);
                
                try {
                  const orderResponse = await fetch(
                    `http://10.67.22.68:5001/api/v0/cat?arg=${orderCid}&encoding=json`,
                    {
                      method: "POST",
                      headers: {
                        "Content-Type": "application/json",
                        Accept: "application/json",
                      },
                      mode: "cors",
                    }
                  );
                  
                  if (orderResponse.ok) {
                    const orderData = await orderResponse.json();
                    console.log(`✅ Order ${i + 1} data:`, orderData);
                    allOrders.push(orderData);
                  } else {
                    console.log(`❌ Failed to fetch order ${i + 1} (${orderCid}):`, orderResponse.status);
                  }
                } catch (orderError) {
                  console.log(`❌ Error fetching order ${i + 1} (${orderCid}):`, orderError);
                }
              }
              
              console.log(`🎯 Successfully fetched ${allOrders.length} orders`);
              return allOrders;
            }
          } else {
            console.log("❌ Failed to fetch content from last hash:", contentResponse.status);
            return [];
          }
        } else {
          console.log("❌ No links found in directory listing");
          return [];
        }
      } else {
        console.log("❌ Failed to fetch directory listing:", listResponse.status);
        return [];
      }
    } catch (error) {
      console.error("❌ SIMPLE IPNS FETCH FAILED:", error);
      return [];
    }
    console.log("🏁 ===== SIMPLE IPNS FETCH COMPLETED =====");
    return [];
  }


  // Get current polling status
  isPollingActive(): boolean {
    return this.isPolling;
  }
}

// Singleton instance
export const ipnsService = new IPNSService();
