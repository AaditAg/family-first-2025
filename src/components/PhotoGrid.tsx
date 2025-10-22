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
}

export default function PhotoGrid({ familySlug, isAdmin }: PhotoGridProps) {
  const [photos, setPhotos] = useState<Photo[]>([]);

  useEffect(() => {
    fetchPhotos();

    // Set up realtime subscription
    const channel = supabase
      .channel('photos-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'photos'
        },
        (payload) => {
          console.log('Received photo event:', payload.eventType, payload);
          if (payload.eventType === 'INSERT') {
            const newPhoto = payload.new as Photo;
            // Only add if it matches the current filter
            if (!familySlug || newPhoto.family_slug === familySlug) {
              console.log('Adding new photo:', newPhoto.id);
              setPhotos(prev => [newPhoto, ...prev]);
            }
          } else if (payload.eventType === 'DELETE') {
            console.log('Deleting photo with id:', payload.old.id);
            setPhotos(prev => prev.filter(photo => photo.id !== payload.old.id));
          } else if (payload.eventType === 'UPDATE') {
            const updatedPhoto = payload.new as Photo;
            console.log('Updating photo:', updatedPhoto.id);
            setPhotos(prev => prev.map(photo => 
              photo.id === updatedPhoto.id ? updatedPhoto : photo
            ));
          }
        }
      )
      .subscribe((status) => {
        console.log('Photos subscription status:', status);
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [familySlug, isAdmin]);

  const fetchPhotos = async () => {
    let query = supabase.from("photos").select("*").order("created_at", { ascending: false });
    // Always filter by family slug when provided, regardless of admin status
    if (familySlug) {
      query = query.eq("family_slug", familySlug);
    }
    const { data } = await query;
    setPhotos(data || []);
  };

  return (
    <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-4 space-y-4">
      {photos.map((photo) => (
          <PhotoCard
            key={photo.id}
            photo={photo}
            familySlug={familySlug}
            isAdmin={isAdmin}
          />
      ))}
    </div>
  );
}
