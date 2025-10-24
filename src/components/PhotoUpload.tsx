import { useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "./ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { useToast } from "@/hooks/use-toast";
import { Camera, Upload } from "lucide-react";

interface PhotoUploadProps {
  familySlug: string;
  onPhotoUploaded?: () => void;
}

export default function PhotoUpload({ familySlug, onPhotoUploaded }: PhotoUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [title, setTitle] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const uploadPhoto = async (file: File) => {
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

      toast({ title: "Success!", description: "Photo uploaded successfully" });
      setTitle("");
      onPhotoUploaded?.();
    } catch (error: any) {
      toast({ title: "Error", description: error.message || "Failed to upload photo", variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) uploadPhoto(file);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Take or Upload Photos</CardTitle>
        <CardDescription>Add images directly to your family gallery.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="title">Photo Title (Optional)</Label>
          <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Enter a title" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Button onClick={() => cameraInputRef.current?.click()} disabled={uploading} variant="outline"><Camera className="mr-2 h-4 w-4" />Take Photo</Button>
          <Button onClick={() => fileInputRef.current?.click()} disabled={uploading} variant="outline"><Upload className="mr-2 h-4 w-4" />Upload Photo</Button>
        </div>
        <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
        <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" onChange={handleFileChange} className="hidden" />
        {uploading && <p className="text-center text-sm text-muted-foreground">Uploading...</p>}
      </CardContent>
    </Card>
  );
}
