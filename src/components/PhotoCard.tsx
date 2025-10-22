import { useState, useEffect } from "react";
import { Card, CardContent, CardFooter } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Input } from "./ui/input";
import { Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface PhotoCardProps {
  photo: { id: string; image_url: string; title: string | null; created_at: string; user_id?: string | null; family_slug?: string | null };
  familySlug?: string;
  isAdmin: boolean;
  isHighlighted?: boolean;
}

export default function PhotoCard({ photo, familySlug, isAdmin, isHighlighted }: PhotoCardProps) {
  const [showAddressInput, setShowAddressInput] = useState(false);
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [hasPrintRequest, setHasPrintRequest] = useState(false);
  const [printRequestId, setPrintRequestId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    checkPrintRequest();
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
    if (!showAddressInput) {
      setShowAddressInput(true);
      return;
    }

    if (!deliveryAddress.trim()) {
      toast({ title: "Error", description: "Please enter a delivery address", variant: "destructive" });
      return;
    }

    setIsSubmitting(true);
    const { error } = await supabase.from("print_requests").insert({
      photo_id: photo.id,
      family_slug: familySlug,
      delivery_address: deliveryAddress.trim(),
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
      setShowAddressInput(false);
      setDeliveryAddress("");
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
        className="break-inside-avoid mb-4 transition-all duration-500 relative overflow-hidden group"
      >
        <CardContent className="p-0 relative">
          <img src={photo.image_url} alt={photo.title || ""} className="w-full h-auto" />
          <div className="absolute top-2 right-2 flex flex-col gap-2">
            {photo.family_slug && (
              <Badge className="bg-primary/90 hover:bg-primary">
                {formatFamilyName(photo.family_slug)}
              </Badge>
            )}
            {isAdmin && hasPrintRequest && (
              <Badge className="bg-green-500/90 hover:bg-green-500">
                Print Requested
              </Badge>
            )}
          </div>
          
          {/* Delete button overlay for admin */}
          {isAdmin && (
            <div 
              className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-destructive/90 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 cursor-pointer"
              onClick={handleDelete}
            >
              <div className="flex items-center justify-center gap-2 py-3 text-white font-medium">
                <Trash2 className="w-4 h-4" />
                Delete Photo
              </div>
            </div>
          )}
        </CardContent>
        <CardFooter className="flex-col gap-2">
          <p className="text-sm font-medium">{photo.title}</p>
          {isAdmin ? null : familySlug && photo.family_slug === familySlug ? (
            <>
              {!hasPrintRequest && showAddressInput && (
                <Input
                  placeholder="Enter delivery address"
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleRequestPrint()}
                  className="w-full"
                />
              )}
              {!hasPrintRequest ? (
                <Button 
                  variant="default" 
                  size="sm" 
                  onClick={handleRequestPrint} 
                  className="w-full" 
                  disabled={isSubmitting}
                >
                  {showAddressInput ? "Submit Request" : "Request Print"}
                </Button>
              ) : (
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={handleCancelPrintRequest} 
                  className="w-full"
                >
                  <Trash2 className="mr-2 h-4 w-4" />Cancel Print Request
                </Button>
              )}
              
              {/* Delete button overlay for families */}
              <div className="relative w-full -mt-2">
                <div 
                  className="w-full bg-gradient-to-r from-destructive/90 to-destructive hover:from-destructive hover:to-destructive/90 transition-all duration-300 cursor-pointer rounded-md overflow-hidden"
                  onClick={handleDelete}
                >
                  <div className="flex items-center justify-center gap-2 py-2 text-white font-medium">
                    <Trash2 className="w-4 h-4" />
                    Delete Photo
                  </div>
                </div>
              </div>
            </>
          ) : null}
        </CardFooter>
      </Card>
    </>
  );
}
