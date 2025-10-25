import { useState, useEffect } from "react";
import { Card, CardContent, CardFooter } from "./ui/card";
import { Badge } from "./ui/badge";
import { Trash2, Printer } from "lucide-react";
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

  const handlePrintPhoto = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Print Photo - ${photo.title || formatFamilyName(photo.family_slug)}</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { 
              display: flex; 
              justify-content: center; 
              align-items: center; 
              min-height: 100vh;
              background: white;
            }
            .print-container {
              max-width: 100%;
              max-height: 100vh;
              display: flex;
              flex-direction: column;
              align-items: center;
              padding: 20px;
            }
            img {
              max-width: 100%;
              max-height: 90vh;
              height: auto;
              width: auto;
              object-fit: contain;
            }
            .photo-info {
              margin-top: 20px;
              text-align: center;
              font-family: Arial, sans-serif;
            }
            .photo-title {
              font-size: 18px;
              font-weight: bold;
              margin-bottom: 5px;
            }
            .photo-family {
              font-size: 14px;
              color: #666;
            }
            @media print {
              body { background: white; }
              .print-container { padding: 0; }
              @page { margin: 0.5cm; }
            }
          </style>
        </head>
        <body>
          <div class="print-container">
            <img src="${photo.image_url}" alt="${photo.title || ''}" onload="window.print(); window.close();" />
            <div class="photo-info">
              ${photo.title ? `<div class="photo-title">${photo.title}</div>` : ''}
              ${photo.family_slug ? `<div class="photo-family">${formatFamilyName(photo.family_slug)}</div>` : ''}
            </div>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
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
          
          {/* Action buttons overlay for admin - always visible */}
          {isAdmin && (
            <div className="absolute bottom-0 left-0 right-0 flex">
              <div 
                className="flex-1 bg-primary cursor-pointer hover:bg-primary/90 transition-colors"
                onClick={handlePrintPhoto}
              >
                <div className="flex items-center justify-center gap-2 py-3 text-primary-foreground font-medium">
                  <Printer className="w-4 h-4" />
                  Print
                </div>
              </div>
              <div 
                className="flex-1 bg-destructive cursor-pointer hover:bg-destructive/90 transition-colors"
                onClick={handleDelete}
              >
                <div className="flex items-center justify-center gap-2 py-3 text-destructive-foreground font-medium">
                  <Trash2 className="w-4 h-4" />
                  Delete
                </div>
              </div>
            </div>
          )}
        </CardContent>
        <CardFooter className="p-0 flex-col gap-0">
          {photo.title && <p className="text-sm font-medium p-3 pb-2">{photo.title}</p>}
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
