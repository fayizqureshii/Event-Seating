import { SeatingMapView } from "@/components/SeatingMapView";
import venueData from "@/../public/venue.json";
import type { VenueData } from "@/types/venue";

export default function Home() {
  return <SeatingMapView venue={venueData as VenueData} />;
}
