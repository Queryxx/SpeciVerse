"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Image as ImageIcon, UploadCloud, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type SpeciesDropzoneProps = {
  name?: string;
  id?: string;
  required?: boolean;
  onFileSelect?: (file: File | null) => void;
  resetSignal?: number;
};

export function SpeciesDropzone({
  name = "image",
  id = "image",
  required = true,
  onFileSelect,
  resetSignal = 0,
}: SpeciesDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Clean up object URL when file changes or component unmounts
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  // Reset when parent signals reset (e.g. form submission success)
  useEffect(() => {
    if (resetSignal > 0) {
      clearSelection();
    }
  }, [resetSignal]);

  function handleFile(file: File) {
    if (!file.type.startsWith("image/")) {
      alert("Please upload an image file (JPG, PNG, or WebP).");
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    const url = URL.createObjectURL(file);
    setSelectedFile(file);
    setPreviewUrl(url);

    // Sync with native input element using DataTransfer
    if (inputRef.current) {
      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(file);
      inputRef.current.files = dataTransfer.files;
    }

    onFileSelect?.(file);
  }

  function clearSelection(e?: React.MouseEvent) {
    if (e) e.stopPropagation();
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
    onFileSelect?.(null);
  }

  function onDragOver(e: React.DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }

  function onDragLeave(e: React.DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFile(file);
    }
  }

  function onInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      handleFile(file);
    }
  }

  function formatFileSize(bytes: number) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  return (
    <div className="space-y-2">
      <input
        ref={inputRef}
        id={id}
        name={name}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        required={required && !selectedFile}
        onChange={onInputChange}
        className="sr-only"
        tabIndex={-1}
      />

      {!selectedFile ? (
        <div
          onClick={() => inputRef.current?.click()}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          className={cn(
            "group relative flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-8 text-center cursor-pointer transition-all duration-200",
            isDragging
              ? "border-moss bg-moss/10 scale-[0.99]"
              : "border-border hover:border-moss/70 hover:bg-muted/40",
          )}
        >
          <div className="flex size-14 items-center justify-center rounded-full bg-muted group-hover:bg-card transition-colors">
            <UploadCloud
              size={28}
              className={cn(
                "transition-transform group-hover:-translate-y-0.5",
                isDragging ? "text-moss" : "text-muted-foreground",
              )}
            />
          </div>
          <p className="mt-3 text-sm font-medium text-foreground">
            <span className="text-moss underline-offset-4 hover:underline">Click to browse</span> or
            drag and drop portrait
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            JPG, PNG, or WebP · High quality recommended (up to 10 MB)
          </p>
        </div>
      ) : (
        <div className="relative flex items-center gap-4 rounded-lg border border-border bg-card p-3 shadow-sm">
          {previewUrl ? (
            <div className="relative size-20 shrink-0 overflow-hidden rounded-md border border-border bg-muted">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
                alt="Selected portrait preview"
                className="size-full object-cover"
              />
            </div>
          ) : (
            <div className="flex size-20 shrink-0 items-center justify-center rounded-md border border-border bg-muted text-muted-foreground">
              <ImageIcon size={24} />
            </div>
          )}

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-medium text-moss">
              <CheckCircle2 size={14} />
              <span>Portrait attached</span>
            </div>
            <p className="truncate text-sm font-medium text-foreground">{selectedFile.name}</p>
            <p className="text-xs text-muted-foreground">{formatFileSize(selectedFile.size)}</p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => inputRef.current?.click()}
              className="text-xs"
            >
              Change
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={clearSelection}
              className="size-8 p-0 text-muted-foreground hover:text-destructive"
              title="Remove image"
            >
              <X size={16} />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
