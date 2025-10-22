import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";

interface Photo {
  id: string;
  title: string | null;
  image_url: string;
  family_slug?: string | null;
}

interface PrintRequestDialogProps {
  photo: Photo;
  familySlug?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function PrintRequestDialog({
  photo,
  familySlug,
  open,
  onOpenChange,
}: PrintRequestDialogProps) {
  const [size, setSize] = useState("standard");
  const [quantity, setQuantity] = useState("1");
  const [address, setAddress] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { toast } = useToast();

  const resetForm = () => {
    setAddress("");
    setQuantity("1");
    setSize("standard");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!familySlug) {
      toast({
        title: "Unable to submit",
        description: "Open a family page to request prints.",
        variant: "destructive",
      });
      return;
    }

    setSubmitting(true);

    try {
      const { error } = await supabase.from("print_requests").insert({
        photo_id: photo.id,
        family_slug: familySlug,
        size,
        quantity: parseInt(quantity, 10),
        delivery_address: address,
        status: "pending",
      });

      if (error) throw error;

      toast({
        title: "Print request submitted!",
        description: "We'll process your order and contact you soon.",
      });

      onOpenChange(false);
      resetForm();
    } catch (error: any) {
      toast({
        title: "Failed to submit request",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => {
      if (!next) resetForm();
      onOpenChange(next);
    }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Request Print</DialogTitle>
          <DialogDescription>
            Order a physical print of "{photo.title || "this photo"}"
          </DialogDescription>
        </DialogHeader>

        <div className="aspect-video relative overflow-hidden rounded-lg mb-4 bg-muted">
          <img
            src={photo.image_url}
            alt={photo.title || ""}
            className="w-full h-full object-cover"
          />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="size">Print Size</Label>
            <Select value={size} onValueChange={setSize}>
              <SelectTrigger id="size">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="wallet">Wallet (2.5" x 3.5")</SelectItem>
                <SelectItem value="standard">Standard (4" x 6")</SelectItem>
                <SelectItem value="large">Large (8" x 10")</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="quantity">Quantity</Label>
            <Input
              id="quantity"
              type="number"
              min="1"
              max="50"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="address">Delivery Address</Label>
            <Textarea
              id="address"
              placeholder="Enter your complete delivery address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              required
              rows={3}
            />
          </div>

          <div className="flex gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                resetForm();
                onOpenChange(false);
              }}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting} className="flex-1">
              {submitting ? "Submitting..." : "Submit Request"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
