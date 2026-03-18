"use client";

import { useState, useEffect } from "react";
import { ChatInterface } from "@/components/custom/chat";
import { BackendFileUploader, DocumentsList } from "@/components/custom/backend";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { apiClient, DocumentInfo } from "@/lib/api-client";
import { BookOpen, Server, CheckCircle, XCircle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export default function NotebookLMPage() {
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [backendStatus, setBackendStatus] = useState<"checking" | "online" | "offline">("checking");
  const [documents, setDocuments] = useState<DocumentInfo[]>([]);

  // Check backend health on mount
  useEffect(() => {
    const checkHealth = async () => {
      try {
        await apiClient.healthCheck();
        setBackendStatus("online");
      } catch (error) {
        console.error("Backend health check failed:", error);
        setBackendStatus("offline");
      }
    };

    checkHealth();
    
    // Check health every 30 seconds
    const interval = setInterval(checkHealth, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleUploadComplete = (newDocs: DocumentInfo[]) => {
    setRefreshTrigger((prev) => prev + 1);
    setDocuments((prev) => [...prev, ...newDocs]);
  };

  const handleDocumentsChange = (docs: DocumentInfo[]) => {
    setDocuments(docs);
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900">
      {/* Header */}
      <header className="border-b bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <BookOpen className="h-8 w-8 text-primary" />
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-teal-500 bg-clip-text text-transparent">
                  NotebookLM
                </h1>
                <p className="text-sm text-muted-foreground">
                  AI-powered document assistant
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <Server className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">Backend:</span>
              <Badge
                variant={backendStatus === "online" ? "default" : "destructive"}
                className={cn(
                  "flex items-center gap-1",
                  backendStatus === "online" && "bg-green-500 hover:bg-green-600"
                )}
              >
                {backendStatus === "checking" ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : backendStatus === "online" ? (
                  <CheckCircle className="h-3 w-3" />
                ) : (
                  <XCircle className="h-3 w-3" />
                )}
                {backendStatus === "checking" ? "Checking..." : backendStatus === "online" ? "Online" : "Offline"}
              </Badge>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8">
        {backendStatus === "offline" && (
          <Card className="mb-6 border-destructive/50 bg-destructive/5">
            <CardContent className="py-4">
              <div className="flex items-center gap-3 text-destructive">
                <XCircle className="h-5 w-5" />
                <div>
                  <p className="font-medium">Backend server is offline</p>
                  <p className="text-sm opacity-80">
                    Please start the backend server at http://localhost:8000 to use NotebookLM.
                    Run <code className="bg-destructive/20 px-1 rounded">python -m uvicorn api.main:app --reload</code> in the backend directory.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Upload & Documents */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Upload Documents</CardTitle>
              </CardHeader>
              <CardContent>
                <BackendFileUploader
                  onUploadComplete={handleUploadComplete}
                />
              </CardContent>
            </Card>

            <DocumentsList
              refreshTrigger={refreshTrigger}
              onDocumentsChange={handleDocumentsChange}
            />
          </div>

          {/* Right Column - Chat */}
          <div className="lg:col-span-2">
            <ChatInterface />
            
            {documents.length === 0 && backendStatus === "online" && (
              <Card className="mt-4 bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800">
                <CardContent className="py-4">
                  <div className="flex items-center gap-3 text-blue-700 dark:text-blue-300">
                    <BookOpen className="h-5 w-5" />
                    <div>
                      <p className="font-medium">Getting started</p>
                      <p className="text-sm opacity-80">
                        Upload some documents first, then you can ask questions about their content.
                        The AI will search through your documents to provide relevant answers.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
