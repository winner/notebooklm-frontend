"use client";

import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { apiClient, DocumentInfo } from "@/lib/api-client";
import { Upload, FileText, X, Loader2, Check, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface UploadStatus {
  file: File;
  status: "pending" | "uploading" | "success" | "error";
  progress: number;
  error?: string;
  documentInfo?: DocumentInfo;
}

interface BackendFileUploaderProps {
  onUploadComplete?: (documents: DocumentInfo[]) => void;
  className?: string;
  accept?: Record<string, string[]>;
}

export function BackendFileUploader({
  onUploadComplete,
  className,
  accept = {
    "application/pdf": [".pdf"],
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
    "text/plain": [".txt"],
  },
}: BackendFileUploaderProps) {
  const [uploadStatuses, setUploadStatuses] = useState<UploadStatus[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  const uploadFile = async (file: File, index: number): Promise<DocumentInfo | null> => {
    try {
      setUploadStatuses((prev) =>
        prev.map((s, i) =>
          i === index ? { ...s, status: "uploading", progress: 50 } : s
        )
      );

      const documentInfo = await apiClient.uploadDocument(file);

      setUploadStatuses((prev) =>
        prev.map((s, i) =>
          i === index
            ? { ...s, status: "success", progress: 100, documentInfo }
            : s
        )
      );

      return documentInfo;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Upload failed";
      
      setUploadStatuses((prev) =>
        prev.map((s, i) =>
          i === index ? { ...s, status: "error", error: errorMessage } : s
        )
      );

      return null;
    }
  };

  const handleUpload = async () => {
    setIsUploading(true);
    const uploadedDocs: DocumentInfo[] = [];

    for (let i = 0; i < uploadStatuses.length; i++) {
      const status = uploadStatuses[i];
      if (status.status === "pending") {
        const doc = await uploadFile(status.file, i);
        if (doc) {
          uploadedDocs.push(doc);
        }
      }
    }

    setIsUploading(false);

    if (uploadedDocs.length > 0) {
      toast.success(`Successfully uploaded ${uploadedDocs.length} document(s)`);
      onUploadComplete?.(uploadedDocs);
    }

    // Clear successful uploads after a delay
    setTimeout(() => {
      setUploadStatuses((prev) => prev.filter((s) => s.status !== "success"));
    }, 2000);
  };

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const newStatuses: UploadStatus[] = acceptedFiles.map((file) => ({
      file,
      status: "pending",
      progress: 0,
    }));

    setUploadStatuses((prev) => [...prev, ...newStatuses]);
  }, []);

  const removeFile = (index: number) => {
    setUploadStatuses((prev) => prev.filter((_, i) => i !== index));
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept,
    multiple: true,
  });

  const pendingCount = uploadStatuses.filter((s) => s.status === "pending").length;

  return (
    <div className={cn("space-y-4", className)}>
      <Card
        {...getRootProps()}
        className={cn(
          "border-2 border-dashed cursor-pointer transition-colors",
          isDragActive
            ? "border-primary bg-primary/5"
            : "border-muted-foreground/25 hover:border-primary/50"
        )}
      >
        <CardContent className="flex flex-col items-center justify-center py-8">
          <input {...getInputProps()} />
          <Upload
            className={cn(
              "h-10 w-10 mb-4",
              isDragActive ? "text-primary" : "text-muted-foreground"
            )}
          />
          {isDragActive ? (
            <p className="text-primary font-medium">Drop files here...</p>
          ) : (
            <>
              <p className="font-medium">Drag & drop files here</p>
              <p className="text-sm text-muted-foreground mt-1">
                or click to browse (PDF, DOCX, TXT)
              </p>
            </>
          )}
        </CardContent>
      </Card>

      {uploadStatuses.length > 0 && (
        <div className="space-y-2">
          {uploadStatuses.map((status, index) => (
            <div
              key={`${status.file.name}-${index}`}
              className="flex items-center gap-3 p-3 bg-muted rounded-lg"
            >
              <FileText className="h-5 w-5 text-muted-foreground flex-shrink-0" />
              
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{status.file.name}</p>
                <p className="text-xs text-muted-foreground">
                  {(status.file.size / 1024).toFixed(1)} KB
                </p>
                {status.status === "uploading" && (
                  <Progress value={status.progress} className="h-1 mt-1" />
                )}
                {status.error && (
                  <p className="text-xs text-destructive mt-1">{status.error}</p>
                )}
              </div>

              <div className="flex-shrink-0">
                {status.status === "pending" && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => removeFile(index)}
                    className="h-8 w-8"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                )}
                {status.status === "uploading" && (
                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                )}
                {status.status === "success" && (
                  <Check className="h-4 w-4 text-green-500" />
                )}
                {status.status === "error" && (
                  <AlertCircle className="h-4 w-4 text-destructive" />
                )}
              </div>
            </div>
          ))}

          {pendingCount > 0 && (
            <Button
              onClick={handleUpload}
              disabled={isUploading}
              className="w-full"
            >
              {isUploading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4 mr-2" />
                  Upload {pendingCount} file(s)
                </>
              )}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
