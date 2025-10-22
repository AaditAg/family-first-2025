import { useState, useEffect } from "react";
import { Card, CardContent, CardFooter } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Trash2 } from "lucide-react";
import PrintRequestDialog from "./PrintRequestDialog";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface PhotoCardProps {
  photo: { id: string; image_url: string; title: string | null; created_at: string; user_id?: string | null; family_slug?: string | null };
  familySlug?: string;
  isAdmin: boolean;
  onDelete?: () => void;
}

export default function PhotoCard({ photo, familySlug, isAdmin, onDelete }: PhotoCardProps) {
  const [showPrintDialog, setShowPrintDialog] = useState(false);
  const [hasPrintRequest, setHasPrintRequest] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (familySlug) checkPrintRequest();
  }, [familySlug, photo.id]);

  const checkPrintRequest = async () => {
    if (!familySlug) return;
    const { data } = await supabase
      .from("print_requests")
      .select("id")
      .eq("family_slug", familySlug)
      .eq("photo_id", photo.id)
      .maybeSingle();
    setHasPrintRequest(!!data);
  };

  const handleDelete = async () => {
    const { error } = await supabase.from("photos").delete().eq("id", photo.id);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Success", description: "Photo deleted" });
      onDelete?.();
    }
  };

  const formatFamilyName = (slug: string | null) => {
    if (!slug) return "Unknown Family";
    return slug.split("-").map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
  };

  return (
    <>
      <Card className="break-inside-avoid mb-4">
        <CardContent className="p-0 relative">
          <img src={photo.image_url} alt={photo.title || ""} className="w-full h-auto" />
          {photo.family_slug && (
            <Badge className="absolute top-2 right-2 bg-primary/90 hover:bg-primary">
              {formatFamilyName(photo.family_slug)}
            </Badge>
          )}
        </CardContent>
        <CardFooter className="flex-col gap-2">
          <p className="text-sm font-medium">{photo.title}</p>
          {isAdmin ? (
            <Button variant="destructive" size="sm" onClick={handleDelete} className="w-full"><Trash2 className="mr-2 h-4 w-4" />Delete</Button>
          ) : familySlug && photo.family_slug === familySlug ? (
            <Button variant="default" size="sm" onClick={() => setShowPrintDialog(true)} className="w-full" disabled={hasPrintRequest}>
              {hasPrintRequest ? "Print Already Requested" : "Request Print"}
            </Button>
          ) : null}
        </CardFooter>
      </Card>
      <PrintRequestDialog
        photo={photo}
        familySlug={familySlug}
        open={showPrintDialog}
        onOpenChange={(open) => {
          setShowPrintDialog(open);
          if (!open) checkPrintRequest();
        }}
      />
    </>
  );
}
