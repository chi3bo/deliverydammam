import { useEffect, useRef, useState } from "react";
import { Loader2, AlertCircle, MapPin, Navigation } from "lucide-react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { supabase } from "@/integrations/supabase/client";

interface RoutePoint {
  lat: number;
  lng: number;
  speed: number | null;
  recorded_at: string;
}

interface TripRouteMapProps {
  tripId: string;
}

export const TripRouteMap = ({ tripId }: TripRouteMapProps) => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mapboxToken, setMapboxToken] = useState<string | null>(null);
  const [routePoints, setRoutePoints] = useState<RoutePoint[]>([]);

  // Fetch Mapbox token
  useEffect(() => {
    const fetchToken = async () => {
      try {
        const { data, error } = await supabase.functions.invoke('get-mapbox-token');
        if (error) throw error;
        if (data?.token) {
          setMapboxToken(data.token);
        } else {
          throw new Error('لم يتم العثور على مفتاح الخريطة');
        }
      } catch (err) {
        console.error('Error fetching Mapbox token:', err);
        setError('فشل تحميل الخريطة');
        setLoading(false);
      }
    };
    fetchToken();
  }, []);

  // Fetch route points
  useEffect(() => {
    const fetchRoutePoints = async () => {
      try {
        const { data, error } = await supabase
          .from('trip_route_points')
          .select('lat, lng, speed, recorded_at')
          .eq('trip_id', tripId)
          .order('recorded_at', { ascending: true });

        if (error) throw error;
        setRoutePoints(data || []);
      } catch (err) {
        console.error('Error fetching route points:', err);
        setError('فشل تحميل مسار الرحلة');
      }
    };

    if (tripId) {
      fetchRoutePoints();
    }
  }, [tripId]);

  // Initialize map
  useEffect(() => {
    if (!mapContainer.current || !mapboxToken || routePoints.length === 0) return;

    mapboxgl.accessToken = mapboxToken;

    const center: [number, number] = routePoints.length > 0 
      ? [routePoints[0].lng, routePoints[0].lat]
      : [50.1033, 26.4207];

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/streets-v12',
      center,
      zoom: 13,
      language: 'ar',
    });

    map.current.addControl(
      new mapboxgl.NavigationControl({ visualizePitch: true }),
      'top-left'
    );

    map.current.on('load', () => {
      setLoading(false);
      
      // Set RTL text plugin for Arabic labels
      if (!mapboxgl.getRTLTextPluginStatus || mapboxgl.getRTLTextPluginStatus() === 'unavailable') {
        mapboxgl.setRTLTextPlugin(
          'https://api.mapbox.com/mapbox-gl-js/plugins/mapbox-gl-rtl-text/v0.2.3/mapbox-gl-rtl-text.js',
          null,
          true
        );
      }

      // Add route line
      const coordinates = routePoints.map(p => [p.lng, p.lat]);
      
      map.current?.addSource('route', {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {},
          geometry: {
            type: 'LineString',
            coordinates
          }
        }
      });

      // Gradient line based on position
      map.current?.addLayer({
        id: 'route-line',
        type: 'line',
        source: 'route',
        layout: {
          'line-join': 'round',
          'line-cap': 'round'
        },
        paint: {
          'line-color': '#10b981',
          'line-width': 5,
          'line-opacity': 0.8
        }
      });

      // Add start marker
      if (routePoints.length > 0) {
        const startEl = document.createElement('div');
        startEl.innerHTML = `
          <div style="
            width: 36px;
            height: 36px;
            background: #10b981;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 4px 12px rgba(16, 185, 129, 0.4);
            border: 3px solid white;
          ">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5">
              <polygon points="5 3 19 12 5 21 5 3"></polygon>
            </svg>
          </div>
        `;

        new mapboxgl.Marker({ element: startEl })
          .setLngLat([routePoints[0].lng, routePoints[0].lat])
          .setPopup(new mapboxgl.Popup({ offset: 25 }).setHTML(`
            <div style="text-align: right; padding: 4px;">
              <strong>🟢 نقطة البداية</strong>
            </div>
          `))
          .addTo(map.current!);
      }

      // Add end marker
      if (routePoints.length > 1) {
        const endPoint = routePoints[routePoints.length - 1];
        const endEl = document.createElement('div');
        endEl.innerHTML = `
          <div style="
            width: 36px;
            height: 36px;
            background: #ef4444;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 4px 12px rgba(239, 68, 68, 0.4);
            border: 3px solid white;
          ">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5">
              <rect x="6" y="4" width="12" height="16" rx="2"></rect>
            </svg>
          </div>
        `;

        new mapboxgl.Marker({ element: endEl })
          .setLngLat([endPoint.lng, endPoint.lat])
          .setPopup(new mapboxgl.Popup({ offset: 25 }).setHTML(`
            <div style="text-align: right; padding: 4px;">
              <strong>🔴 نقطة النهاية</strong>
            </div>
          `))
          .addTo(map.current!);
      }

      // Fit bounds to show entire route
      const bounds = new mapboxgl.LngLatBounds();
      routePoints.forEach(point => bounds.extend([point.lng, point.lat]));
      map.current?.fitBounds(bounds, { padding: 50, maxZoom: 15 });
    });

    map.current.on('error', (e) => {
      console.error('Map error:', e);
      setError('حدث خطأ في تحميل الخريطة');
      setLoading(false);
    });

    return () => {
      map.current?.remove();
    };
  }, [mapboxToken, routePoints]);

  if (error) {
    return (
      <div className="h-64 flex flex-col items-center justify-center bg-muted/30 rounded-xl text-muted-foreground">
        <AlertCircle className="w-8 h-8 mb-2 text-destructive" />
        <p>{error}</p>
      </div>
    );
  }

  if (routePoints.length === 0 && !loading) {
    return (
      <div className="h-64 flex flex-col items-center justify-center bg-muted/30 rounded-xl text-muted-foreground">
        <MapPin className="w-8 h-8 mb-2" />
        <p>لا توجد بيانات مسار لهذه الرحلة</p>
      </div>
    );
  }

  return (
    <div className="relative h-64 rounded-xl overflow-hidden border">
      {loading && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-muted/50">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      )}
      <div ref={mapContainer} className="w-full h-full" />
      
      {/* Route Info Badge */}
      {routePoints.length > 0 && (
        <div className="absolute top-3 right-3 bg-card/95 backdrop-blur px-3 py-2 rounded-lg shadow-lg text-sm flex items-center gap-2">
          <Navigation className="w-4 h-4 text-primary" />
          <span className="font-medium">{routePoints.length} نقطة مسجلة</span>
        </div>
      )}
    </div>
  );
};
