import { useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "./ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { useToast } from "@/hooks/use-toast";
import { Camera, Upload } from "lucide-react";
import PhotoUploadPreviewDialog from "./PhotoUploadPreviewDialog";
import confetti from "canvas-confetti";

interface PhotoUploadProps {
  familySlug: string;
  onPhotoUploaded?: () => void;
}

export default function PhotoUpload({ familySlug, onPhotoUploaded }: PhotoUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const uploadPhoto = async (file: File, title: string) => {
    try {
      setUploading(true);
      const extension = (file.name.split(".").pop() || "jpg").toLowerCase();
      const uniqueId =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const fileName = `${familySlug}/${uniqueId}.${extension}`;
      const { error: uploadError } = await supabase.storage.from("family-photos").upload(fileName, file);
      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage.from("family-photos").getPublicUrl(fileName);
      const { error: insertError } = await supabase.from("photos").insert({
        image_url: publicUrl,
        title: title || null,
        family_slug: familySlug,
      });
      if (insertError) throw insertError;

      // Check if this is the 12th photo for celebration
      const { count } = await supabase
        .from("photos")
        .select("*", { count: "exact", head: true })
        .eq("family_slug", familySlug);

      if (count === 12) {
        // Trigger celebration confetti
        const duration = 3000;
        const end = Date.now() + duration;

        const frame = () => {
          confetti({
            particleCount: 5,
            angle: 60,
            spread: 55,
            origin: { x: 0 },
            colors: ["#FFD700", "#FF6B6B", "#4ECDC4", "#45B7D1", "#FFA07A"],
          });
          confetti({
            particleCount: 5,
            angle: 120,
            spread: 55,
            origin: { x: 1 },
            colors: ["#FFD700", "#FF6B6B", "#4ECDC4", "#45B7D1", "#FFA07A"],
          });

          if (Date.now() < end) {
            requestAnimationFrame(frame);
          }
        };
        frame();

        toast({ 
          title: "🎉 Congratulations!", 
          description: "All 12 photos uploaded! Your gallery is complete!" 
        });
      } else {
        toast({ title: "Success!", description: "Photo uploaded successfully" });
      }

      setPreviewOpen(false);
      setSelectedFile(null);
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        setPreviewUrl(null);
      }
      onPhotoUploaded?.();
    } catch (error: any) {
      toast({ title: "Error", description: error.message || "Failed to upload photo", variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
      setPreviewOpen(true);
    }
    // Reset input so same file can be selected again
    e.target.value = "";
  };

  const handleConfirmUpload = (title: string) => {
    if (selectedFile) {
      uploadPhoto(selectedFile, title);
    }
  };

  const handlePreviewClose = (open: boolean) => {
    if (!open && !uploading) {
      setPreviewOpen(false);
      setSelectedFile(null);
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        setPreviewUrl(null);
      }
    }
  };

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Take or Upload Photos</CardTitle>
          <CardDescription>Add images directly to your family gallery.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Button onClick={() => cameraInputRef.current?.click()} disabled={uploading} variant="outline">
              <Camera className="mr-2 h-4 w-4" />
              Take Photo
            </Button>
            <Button onClick={() => fileInputRef.current?.click()} disabled={uploading} variant="outline">
              <Upload className="mr-2 h-4 w-4" />
              Upload Photo
            </Button>
          </div>
          <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
          <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" onChange={handleFileChange} className="hidden" />
        </CardContent>
      </Card>

      <PhotoUploadPreviewDialog
        file={selectedFile}
        previewUrl={previewUrl}
        open={previewOpen}
        onOpenChange={handlePreviewClose}
        onConfirm={handleConfirmUpload}
        isUploading={uploading}
      />
    </>
  );
}
