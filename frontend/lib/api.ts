const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost/travel/web_Project/backend/api";

export async function apiRequest(endpoint: string, options: RequestInit = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  
  const defaultOptions: RequestInit = {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  };

  try {
    const response = await fetch(url, defaultOptions);
    
    let data;
    try {
      data = await response.json();
    } catch (parseError) {
      console.error("Failed to parse JSON response:", parseError);
      console.error("Response status:", response.status);
      console.error("Response URL:", response.url);
      throw new Error(`Invalid response from server (Status: ${response.status})`);
    }

    if (!response.ok) {
      const errorMsg = data?.message || "Something went wrong";
      const apiError: any = new Error(errorMsg);
      apiError.status = response.status;
      if (response.status !== 404) {
        console.error(`API Error [${response.status}] at ${endpoint}:`, errorMsg);
        if (data?.debug) {
          console.error("Debug info:", data.debug);
        }
      }
      throw apiError;
    }

    return data;
  } catch (error: any) {
    const errorMsg = error.message || String(error);
    if (error.status !== 404) {
      console.error(`API Request Error at ${endpoint}:`, errorMsg);
    }
    throw error;
  }
}
