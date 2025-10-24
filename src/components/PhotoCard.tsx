import { useState, useEffect } from "react";
import { Card, CardContent, CardFooter } from "./ui/card";
import { Badge } from "./ui/badge";
import { Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface PhotoCardProps {
  photo: { id: string; image_url: string; title: string | null; created_at: string; user_id?: string | null; family_slug?: string | null };
  familySlug?: string;
  isAdmin: boolean;
  isHighlighted?: boolean;
  onPhotoClick?: (photo: { id: string; image_url: string; title: string | null }) => void;
}

export default function PhotoCard({ photo, familySlug, isAdmin, isHighlighted, onPhotoClick }: PhotoCardProps) {
  const [hasPrintRequest, setHasPrintRequest] = useState(false);
  const [printRequestId, setPrintRequestId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    checkPrintRequest();
    
    // Subscribe to print request changes for this photo
    const channel = supabase
      .channel(`print_requests_${photo.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'print_requests',
          filter: `photo_id=eq.${photo.id}`
        },
        () => {
          checkPrintRequest();
        }
      )
      .subscribe();
    
    return () => {
      supabase.removeChannel(channel);
    };
  }, [familySlug, photo.id, isAdmin]);

  const checkPrintRequest = async () => {
    // Check for print requests either when viewing as family or as admin
    if (!familySlug && !isAdmin) return;
    
    let query = supabase
      .from("print_requests")
      .select("id")
      .eq("photo_id", photo.id);
    
    // If viewing as family, filter by family_slug
    if (familySlug && !isAdmin) {
      query = query.eq("family_slug", familySlug);
    }
    
    const { data } = await query.maybeSingle();
    setHasPrintRequest(!!data);
    setPrintRequestId(data?.id || null);
  };

  const handleDelete = async () => {
    const { error } = await supabase.from("photos").delete().eq("id", photo.id);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Success", description: "Photo deleted" });
    }
  };

  const handleRequestPrint = async () => {
    if (isSubmitting) return;

    setIsSubmitting(true);
    const { error } = await supabase.from("print_requests").insert({
      photo_id: photo.id,
      family_slug: familySlug,
      size: "standard",
      quantity: 1,
      status: "pending"
    });

    setIsSubmitting(false);

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Success", description: "Print request submitted" });
      setHasPrintRequest(true);
      checkPrintRequest();
    }
  };

  const handleCancelPrintRequest = async () => {
    if (!printRequestId) return;

    const { error } = await supabase
      .from("print_requests")
      .delete()
      .eq("id", printRequestId);

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Success", description: "Print request cancelled" });
      setHasPrintRequest(false);
      setPrintRequestId(null);
    }
  };

  const formatFamilyName = (slug: string | null) => {
    if (!slug) return "Unknown Family";
    return slug.split("-").map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
  };

  return (
    <>
      <Card 
        id={`photo-${photo.id}`}
        className="break-inside-avoid mb-4 transition-all duration-500 relative overflow-hidden group rounded-none"
      >
        <CardContent className="p-0 relative">
          <img 
            src={photo.image_url} 
            alt={photo.title || ""} 
            className="w-full h-auto cursor-pointer"
            onClick={() => onPhotoClick?.(photo)}
          />
          <div className="absolute top-2 right-2 flex flex-col gap-2">
            {photo.family_slug && (
              <Badge className="bg-primary/90 hover:bg-primary rounded-none">
                {formatFamilyName(photo.family_slug)}
              </Badge>
            )}
            {isAdmin && hasPrintRequest && (
              <Badge className="bg-green-500/90 hover:bg-green-500 rounded-none">
                Print Requested
              </Badge>
            )}
          </div>
          
          {/* Delete button overlay for admin - always visible */}
          {isAdmin && (
            <div 
              className="absolute bottom-0 left-0 right-0 bg-destructive cursor-pointer"
              onClick={handleDelete}
            >
              <div className="flex items-center justify-center gap-2 py-3 text-destructive-foreground font-medium">
                <Trash2 className="w-4 h-4" />
                Delete Photo
              </div>
            </div>
          )}
        </CardContent>
        <CardFooter className="p-0 flex-col gap-0">
          {photo.title && !isAdmin && <p className="text-sm font-medium p-3 pb-2">{photo.title}</p>}
          {isAdmin ? null : familySlug && photo.family_slug === familySlug ? (
            <div className="w-full space-y-0">
              {/* Request Print button - same style as other action buttons */}
              {!hasPrintRequest && (
                <div 
                  className="w-full bg-primary hover:bg-primary/90 transition-all duration-300 cursor-pointer border-b"
                  onClick={handleRequestPrint}
                >
                  <div className="flex items-center justify-center gap-2 py-2 text-primary-foreground font-medium">
                    {isSubmitting ? "Submitting..." : "Request Print"}
                  </div>
                </div>
              )}
              
              {/* Cancel button for families - same style as delete */}
              {hasPrintRequest && (
                <div 
                  className="w-full bg-muted hover:bg-muted/80 transition-all duration-300 cursor-pointer border-b"
                  onClick={handleCancelPrintRequest}
                >
                  <div className="flex items-center justify-center gap-2 py-2 text-muted-foreground font-medium">
                    <Trash2 className="w-4 h-4" />
                    Cancel Print Request
                  </div>
                </div>
              )}
              
              {/* Delete button for families */}
              <div 
                className="w-full bg-destructive hover:bg-destructive/90 transition-all duration-300 cursor-pointer"
                onClick={handleDelete}
              >
                <div className="flex items-center justify-center gap-2 py-2 text-destructive-foreground font-medium">
                  <Trash2 className="w-4 h-4" />
                  Delete Photo
                </div>
              </div>
            </div>
          ) : null}
        </CardFooter>
      </Card>
    </>
  );
}
