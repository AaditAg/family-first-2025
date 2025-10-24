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
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface PhotoPreviewDialogProps {
  photo: {
    id: string;
    image_url: string;
    title: string | null;
  } | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function PhotoPreviewDialog({
  photo,
  open,
  onOpenChange,
}: PhotoPreviewDialogProps) {
  const [title, setTitle] = useState(photo?.title || "");
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  const handleConfirm = async () => {
    if (!photo) return;

    setIsSaving(true);
    const { error } = await supabase
      .from("photos")
      .update({ title: title.trim() || null })
      .eq("id", photo.id);

    setIsSaving(false);

    if (error) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } else {
      toast({
        title: "Success",
        description: "Photo title updated",
      });
      onOpenChange(false);
    }
  };

  // Update local title when photo changes
  if (photo && title !== (photo.title || "")) {
    setTitle(photo.title || "");
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Photo Preview</DialogTitle>
          <DialogDescription>
            Add or edit a title for this photo
          </DialogDescription>
        </DialogHeader>

        {photo && (
          <div className="space-y-4">
            <div className="relative w-full aspect-auto rounded-lg overflow-hidden bg-muted">
              <img
                src={photo.image_url}
                alt={photo.title || "Photo preview"}
                className="w-full h-auto object-contain"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="title">Photo Title</Label>
              <Input
                id="title"
                placeholder="Enter a title for this photo (optional)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={200}
              />
            </div>
          </div>
        )}

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSaving}
          >
            Cancel
          </Button>
          <Button onClick={handleConfirm} disabled={isSaving}>
            {isSaving ? "Saving..." : "Confirm"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
