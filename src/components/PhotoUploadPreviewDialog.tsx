import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Button } from "./ui/button";

interface PhotoUploadPreviewDialogProps {
  file: File | null;
  previewUrl: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (title: string) => void;
  isUploading: boolean;
}

export default function PhotoUploadPreviewDialog({
  file,
  previewUrl,
  open,
  onOpenChange,
  onConfirm,
  isUploading,
}: PhotoUploadPreviewDialogProps) {
  const [title, setTitle] = useState("");

  const handleConfirm = () => {
    onConfirm(title);
    setTitle("");
  };

  const handleCancel = () => {
    setTitle("");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Preview Photo</DialogTitle>
          <DialogDescription>
            Add a title and confirm to upload this photo
          </DialogDescription>
        </DialogHeader>

        {previewUrl && (
          <div className="space-y-4">
            <div className="relative w-full aspect-auto rounded-lg overflow-hidden bg-muted">
              <img
                src={previewUrl}
                alt="Photo preview"
                className="w-full h-auto object-contain max-h-[60vh]"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="upload-title">Photo Title (Optional)</Label>
              <Input
                id="upload-title"
                placeholder="Enter a title for this photo"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={200}
                disabled={isUploading}
              />
            </div>
          </div>
        )}

        <DialogFooter>
          <Button
            variant="outline"
            onClick={handleCancel}
            disabled={isUploading}
          >
            Cancel
          </Button>
          <Button onClick={handleConfirm} disabled={isUploading}>
            {isUploading ? "Uploading..." : "Confirm & Upload"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
