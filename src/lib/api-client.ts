/**
 * API Client for NotebookLM Backend
 * Connects to the Python FastAPI backend for document management and chat
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000/api";

export interface DocumentInfo {
  id: string;
  filename: string;
  filepath: string;
  chunk_count: number;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface ChatResponse {
  response: string;
  sources: string[];
}

export interface HealthResponse {
  status: string;
  version: string;
  langsmith: boolean;
  phoenix: boolean;
}

class NotebookLMApiClient {
  private baseUrl: string;

  constructor(baseUrl?: string) {
    this.baseUrl = baseUrl || API_BASE_URL;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    
    const response = await fetch(url, {
      ...options,
      headers: {
        ...options.headers,
      },
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`API Error: ${response.status} - ${error}`);
    }

    return response.json();
  }

  // Health check
  async healthCheck(): Promise<HealthResponse> {
    const response = await fetch(`${this.baseUrl.replace('/api', '')}/health`);
    return response.json();
  }

  // Document operations
  async uploadDocument(file: File): Promise<DocumentInfo> {
    const formData = new FormData();
    formData.append("file", file);

    return this.request<DocumentInfo>("/documents/upload", {
      method: "POST",
      body: formData,
    });
  }

  async listDocuments(): Promise<DocumentInfo[]> {
    return this.request<DocumentInfo[]>("/documents");
  }

  async getDocument(docId: string): Promise<DocumentInfo> {
    return this.request<DocumentInfo>(`/documents/${docId}`);
  }

  async deleteDocument(docId: string): Promise<{ success: boolean; message: string }> {
    return this.request<{ success: boolean; message: string }>(`/documents/${docId}`, {
      method: "DELETE",
    });
  }

  // Chat operations
  async chat(
    query: string,
    chatHistory?: { role: string; content: string }[]
  ): Promise<ChatResponse> {
    return this.request<ChatResponse>("/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query,
        chat_history: chatHistory || [],
      }),
    });
  }
}

// Export singleton instance
export const apiClient = new NotebookLMApiClient();

// Export class for custom instances
export { NotebookLMApiClient };
