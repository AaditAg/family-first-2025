import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "./ui/card";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Trash2 } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./ui/table";
import { ScrollArea } from "./ui/scroll-area";

interface PrintRequest {
  id: string;
  photo_id: string;
  family_slug: string;
  size: string;
  quantity: number;
  delivery_address: string;
  status: string;
  created_at: string;
  photos?: {
    image_url: string;
    title: string | null;
  };
}

interface PrintRequestsViewProps {
  onPhotoClick?: (photoId: string) => void;
}

export default function PrintRequestsView({ onPhotoClick }: PrintRequestsViewProps) {
  const [requests, setRequests] = useState<PrintRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    fetchPrintRequests();

    // Set up real-time subscription
    const channel = supabase
      .channel('print_requests_changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'print_requests'
        },
        (payload) => {
          setRequests((current) => [payload.new as PrintRequest, ...current]);
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'print_requests'
        },
        (payload) => {
          setRequests((current) =>
            current.map((req) =>
              req.id === payload.new.id ? (payload.new as PrintRequest) : req
            )
          );
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'print_requests'
        },
        (payload) => {
          setRequests((current) =>
            current.filter((req) => req.id !== payload.old.id)
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchPrintRequests = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("print_requests")
      .select("*, photos(image_url, title)")
      .order("created_at", { ascending: false });

    if (!error && data) {
      setRequests(data);
    }
    setLoading(false);
  };

  const formatFamilyName = (slug: string) => {
    return slug.split("-").map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending":
        return "bg-yellow-500/10 text-yellow-500 border-yellow-500/20";
      case "processing":
        return "bg-blue-500/10 text-blue-500 border-blue-500/20";
      case "completed":
        return "bg-green-500/10 text-green-500 border-green-500/20";
      case "cancelled":
        return "bg-red-500/10 text-red-500 border-red-500/20";
      default:
        return "";
    }
  };

  const handleDeleteRequest = async (requestId: string, event: React.MouseEvent) => {
    event.stopPropagation();
    
    const { error } = await supabase
      .from("print_requests")
      .delete()
      .eq("id", requestId);

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Success", description: "Print request cancelled" });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Print Requests</CardTitle>
        <CardDescription>
          View all print requests from families
        </CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? (
          <p className="text-center text-muted-foreground py-4">Loading...</p>
        ) : requests.length === 0 ? (
          <p className="text-center text-muted-foreground py-4">No print requests yet</p>
        ) : (
          <ScrollArea className="h-[400px]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Photo</TableHead>
                  <TableHead>Family</TableHead>
                  <TableHead>Size</TableHead>
                  <TableHead>Quantity</TableHead>
                  <TableHead>Delivery Address</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {requests.map((request) => (
                  <TableRow 
                    key={request.id}
                    onClick={() => onPhotoClick?.(request.photo_id)}
                    className="cursor-pointer hover:bg-muted/50 transition-colors"
                  >
                    <TableCell>
                      {request.photos?.image_url ? (
                        <img 
                          src={request.photos.image_url} 
                          alt={request.photos.title || "Photo"} 
                          className="w-16 h-16 object-cover rounded"
                        />
                      ) : (
                        <div className="w-16 h-16 bg-muted rounded flex items-center justify-center text-xs text-muted-foreground">
                          No image
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="font-medium">
                      {formatFamilyName(request.family_slug)}
                    </TableCell>
                    <TableCell className="capitalize">{request.size}</TableCell>
                    <TableCell>{request.quantity}</TableCell>
                    <TableCell className="max-w-[200px] truncate">
                      {request.delivery_address}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={getStatusColor(request.status)}>
                        {request.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {new Date(request.created_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => handleDeleteRequest(request.id, e)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}
