import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import PhotoCard from "./PhotoCard";

interface Photo {
  id: string;
  image_url: string;
  title: string | null;
  created_at: string;
  family_slug: string | null;
}

interface PhotoGridProps {
  familySlug?: string;
  isAdmin: boolean;
  highlightedPhotoId?: string | null;
  isMainPage?: boolean;
  onPhotoClick?: (photo: { id: string; image_url: string; title: string | null }) => void;
  showOnlyPrintRequested?: boolean;
}

export default function PhotoGrid({ familySlug, isAdmin, highlightedPhotoId, isMainPage = false, onPhotoClick, showOnlyPrintRequested = false }: PhotoGridProps) {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [printRequestedPhotoIds, setPrintRequestedPhotoIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (highlightedPhotoId) {
      const element = document.getElementById(`photo-${highlightedPhotoId}`);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        // Wait for scroll to complete before highlighting (500ms delay)
        setTimeout(() => {
          element.classList.add('highlight-flash');
        }, 500);
      }
    }
  }, [highlightedPhotoId]);

  useEffect(() => {
    fetchPhotos();
    if (showOnlyPrintRequested) {
      fetchPrintRequestedPhotos();
    }

    // Set up realtime subscription
    const channel = supabase
      .channel('public:photos')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'photos'
        },
        (payload) => {
          console.log('INSERT event:', payload);
          const newPhoto = payload.new as Photo;
          if (!familySlug || newPhoto.family_slug === familySlug) {
            setPhotos(prev => [newPhoto, ...prev]);
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'photos'
        },
        (payload) => {
          console.log('DELETE event:', payload);
          setPhotos(prev => prev.filter(photo => photo.id !== payload.old.id));
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'photos'
        },
        (payload) => {
          console.log('UPDATE event:', payload);
          const updatedPhoto = payload.new as Photo;
          setPhotos(prev => prev.map(photo => 
            photo.id === updatedPhoto.id ? updatedPhoto : photo
          ));
        }
      )
      .subscribe((status) => {
        console.log('Subscription status:', status);
      });

    // Set up print requests subscription
    const printRequestsChannel = supabase
      .channel('public:print_requests')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'print_requests'
        },
        () => {
          if (showOnlyPrintRequested) {
            fetchPrintRequestedPhotos();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
      supabase.removeChannel(printRequestsChannel);
    };
  }, [familySlug, showOnlyPrintRequested]);

  const fetchPhotos = async () => {
    let query = supabase.from("photos").select("*").order("created_at", { ascending: false });
    // Always filter by family slug when provided, regardless of admin status
    if (familySlug) {
      query = query.eq("family_slug", familySlug);
    }
    const { data } = await query;
    setPhotos(data || []);
  };

  const fetchPrintRequestedPhotos = async () => {
    const { data: printRequests } = await supabase
      .from("print_requests")
      .select("photo_id");
    
    if (printRequests) {
      setPrintRequestedPhotoIds(new Set(printRequests.map(pr => pr.photo_id)));
    }
  };

  const filteredPhotos = showOnlyPrintRequested 
    ? photos.filter(photo => printRequestedPhotoIds.has(photo.id))
    : photos;

  return (
    <div className={`gap-4 space-y-4 ${isMainPage ? 'columns-2 sm:columns-3 lg:columns-4 xl:columns-5' : 'columns-1 sm:columns-2 lg:columns-3 xl:columns-4'}`}>
      {filteredPhotos.map((photo) => (
          <PhotoCard
            key={photo.id}
            photo={photo}
            familySlug={familySlug}
            isAdmin={isAdmin}
            isHighlighted={photo.id === highlightedPhotoId}
            onPhotoClick={onPhotoClick}
          />
      ))}
    </div>
  );
}
