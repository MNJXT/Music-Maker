import { useState, useRef, ChangeEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Upload, X } from 'lucide-react';

interface FileUploadProps {
  onFileSelect: (file: File) => void;
  onClear: () => void;
  accept?: string;
  selectedFile: File | null;
  isUploading?: boolean;
  progress?: number;
  className?: string;
}

export function FileUpload({
  onFileSelect,
  onClear,
  accept = "audio/*",
  selectedFile,
  isUploading = false,
  progress = 0,
  className = "",
}: FileUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      onFileSelect(files[0]);
    }
  };

  const handleButtonClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className={`relative border-2 border-dashed rounded-md p-4 ${className}`}>
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept={accept}
        className="hidden"
      />
      
      {!selectedFile ? (
        <div className="flex flex-col items-center justify-center py-4">
          <Upload className="h-10 w-10 mb-2 text-muted-foreground" />
          <p className="text-sm text-muted-foreground mb-2">
            Drag and drop your file here or click to browse
          </p>
          <Button 
            type="button" 
            variant="outline" 
            onClick={handleButtonClick} 
            className="mt-2"
          >
            Select File
          </Button>
        </div>
      ) : (
        <div className="flex flex-col">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium truncate max-w-[80%]">
              {selectedFile.name}
            </span>
            {!isUploading && (
              <Button 
                type="button" 
                variant="ghost" 
                size="sm" 
                onClick={onClear}
                className="h-8 w-8 p-0"
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>
          
          {isUploading && (
            <div className="w-full">
              <Progress value={progress} className="h-2" />
              <p className="text-xs text-muted-foreground mt-1 text-right">
                {progress}%
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}