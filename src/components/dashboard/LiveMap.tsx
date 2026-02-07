import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Bus, MapPin, Navigation, Maximize2, Loader2, AlertCircle, LocateFixed } from "lucide-react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

interface BusLocation {
  id: string;
  name: string;
  status: string;
  lat: number;
  lng: number;
  speed?: number;
  driverName?: string;
  driverPhoto?: string;
}

interface LiveMapProps {
  schoolId?: string;
  fullHeight?: boolean;
}

export const LiveMap = ({ schoolId, fullHeight = false }: LiveMapProps) => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<mapboxgl.Marker[]>([]);
  const userMarkerRef = useRef<mapboxgl.Marker | null>(null);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mapboxToken, setMapboxToken] = useState<string | null>(null);
  const [busLocations, setBusLocations] = useState<BusLocation[]>([]);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);

  // Default center - will be updated based on bus locations or user location
  const [mapCenter, setMapCenter] = useState<[number, number]>([50.1033, 26.4207]);
  const pathsRef = useRef<{ [busId: string]: [number, number][] }>({});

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
        setError('فشل تحميل الخريطة. تأكد من إعداد مفتاح Mapbox');
        setLoading(false);
      }
    };
    fetchToken();
  }, []);

  // Fetch bus locations from database with driver info
  useEffect(() => {
    const fetchBuses = async () => {
      try {
        // First get buses (filtered by school if schoolId is provided)
        let busesQuery = supabase
          .from('buses')
          .select('id, plate_number, status, current_lat, current_lng, current_speed, school_id');
        
        if (schoolId) {
          busesQuery = busesQuery.eq('school_id', schoolId);
        }
        
        const { data: busesData, error: busError } = await busesQuery;

        if (busError) throw busError;

        // Then get drivers with their buses and photos
        const { data: driversData } = await supabase
          .from('drivers')
          .select('bus_id, user_id, photo_url')
          .not('bus_id', 'is', null);

        // Get profiles for drivers
        const userIds = driversData?.map(d => d.user_id).filter(Boolean) || [];
        const { data: profilesData } = await supabase
          .from('profiles')
          .select('id, full_name')
          .in('id', userIds);

        // Create a map of bus_id to driver info
        const busDriverMap: { [busId: string]: { name: string; photo?: string } } = {};
        driversData?.forEach(driver => {
          if (driver.bus_id && driver.user_id) {
            const profile = profilesData?.find(p => p.id === driver.user_id);
            if (profile) {
              busDriverMap[driver.bus_id] = {
                name: profile.full_name,
                photo: driver.photo_url || undefined
              };
            }
          }
        });

        const locations: BusLocation[] = (busesData || [])
          .filter(bus => bus.current_lat && bus.current_lng)
          .map(bus => ({
            id: bus.id,
            name: bus.plate_number,
            status: bus.status || 'inactive',
            lat: Number(bus.current_lat),
            lng: Number(bus.current_lng),
            speed: bus.current_speed ? Number(bus.current_speed) : 0,
            driverName: busDriverMap[bus.id]?.name,
            driverPhoto: busDriverMap[bus.id]?.photo,
          }));

        // Track paths for active buses
        locations.forEach(bus => {
          if (bus.status === 'active') {
            if (!pathsRef.current[bus.id]) {
              pathsRef.current[bus.id] = [];
            }
            const lastPos = pathsRef.current[bus.id][pathsRef.current[bus.id].length - 1];
            // Only add if position changed
            if (!lastPos || lastPos[0] !== bus.lng || lastPos[1] !== bus.lat) {
              pathsRef.current[bus.id].push([bus.lng, bus.lat]);
              // Keep last 100 points
              if (pathsRef.current[bus.id].length > 100) {
                pathsRef.current[bus.id].shift();
              }
            }
          }
        });

        setBusLocations(locations);
        
        // Update path lines on map
        if (map.current?.isStyleLoaded()) {
          updatePathLines(locations);
        }
      } catch (err) {
        console.error('Error fetching buses:', err);
      }
    };

    fetchBuses();
    
    // Subscribe to real-time updates
    const channel = supabase
      .channel('buses-location-realtime')
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'buses'
      }, (payload) => {
        console.log('Bus location update:', payload);
        fetchBuses();
      })
      .subscribe();

    // Poll every 3 seconds as backup
    const pollInterval = setInterval(fetchBuses, 3000);

    return () => {
      supabase.removeChannel(channel);
      clearInterval(pollInterval);
    };
  }, [schoolId]);

  // Update path lines on map
  const updatePathLines = (locations: BusLocation[]) => {
    if (!map.current) return;

    locations.forEach(bus => {
      const path = pathsRef.current[bus.id];
      if (!path || path.length < 2) return;

      const sourceId = `path-${bus.id}`;
      const layerId = `path-line-${bus.id}`;

      const geoJsonData: GeoJSON.Feature<GeoJSON.LineString> = {
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'LineString',
          coordinates: path
        }
      };

      if (map.current?.getSource(sourceId)) {
        (map.current.getSource(sourceId) as mapboxgl.GeoJSONSource).setData(geoJsonData);
      } else {
        map.current?.addSource(sourceId, {
          type: 'geojson',
          data: geoJsonData
        });

        map.current?.addLayer({
          id: layerId,
          type: 'line',
          source: sourceId,
          layout: {
            'line-join': 'round',
            'line-cap': 'round'
          },
          paint: {
            'line-color': bus.status === 'active' ? '#10b981' : '#6b7280',
            'line-width': 4,
            'line-opacity': 0.7
          }
        });
      }
    });
  };

  // Get user's current location
  const getUserLocation = () => {
    if (!navigator.geolocation) {
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setUserLocation({ lat: latitude, lng: longitude });
        
        if (map.current) {
          map.current.flyTo({
            center: [longitude, latitude],
            zoom: 14,
            duration: 1500
          });

          // Update or create user marker
          if (userMarkerRef.current) {
            userMarkerRef.current.setLngLat([longitude, latitude]);
          } else {
            const el = document.createElement('div');
            el.className = 'user-marker';
            el.innerHTML = `
              <div class="w-6 h-6 bg-blue-500 rounded-full border-3 border-white shadow-lg flex items-center justify-center">
                <div class="w-2 h-2 bg-white rounded-full"></div>
              </div>
              <div class="absolute -inset-2 bg-blue-500/30 rounded-full animate-ping"></div>
            `;
            el.style.cssText = 'position: relative;';

            userMarkerRef.current = new mapboxgl.Marker({ element: el })
              .setLngLat([longitude, latitude])
              .addTo(map.current);
          }
        }
      },
      (err) => {
        console.error('Geolocation error:', err);
      },
      { enableHighAccuracy: true }
    );
  };

  // Initialize map
  useEffect(() => {
    if (!mapContainer.current || !mapboxToken) return;

    mapboxgl.accessToken = mapboxToken;

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/streets-v12',
      center: mapCenter,
      zoom: 14,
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
    });

    map.current.on('error', (e) => {
      console.error('Map error:', e);
      setError('حدث خطأ في تحميل الخريطة');
      setLoading(false);
    });

    return () => {
      markersRef.current.forEach(marker => marker.remove());
      userMarkerRef.current?.remove();
      map.current?.remove();
    };
  }, [mapboxToken]);

  // Update bus markers
  useEffect(() => {
    if (!map.current || loading) return;

    // Clear existing markers
    markersRef.current.forEach(marker => marker.remove());
    markersRef.current = [];

    // Add new markers
    busLocations.forEach(bus => {
      const el = document.createElement('div');
      el.className = 'bus-marker';
      
      const statusColor = bus.status === 'active' ? '#10b981' : 
                          bus.status === 'inactive' ? '#6b7280' : '#f59e0b';
      
      // Create marker with driver photo if available
      if (bus.driverPhoto && bus.status === 'active') {
        el.innerHTML = `
          <div style="position: relative;">
            <div style="
              width: 50px;
              height: 50px;
              border-radius: 50%;
              overflow: hidden;
              box-shadow: 0 4px 12px rgba(0,0,0,0.3);
              border: 3px solid ${statusColor};
            ">
              <img src="${bus.driverPhoto}" alt="${bus.driverName}" style="width: 100%; height: 100%; object-fit: cover;" />
            </div>
            ${bus.speed && bus.speed > 0 ? `
              <div style="
                position: absolute;
                bottom: -8px;
                left: 50%;
                transform: translateX(-50%);
                background: ${statusColor};
                color: white;
                font-size: 10px;
                font-weight: bold;
                padding: 2px 6px;
                border-radius: 10px;
                white-space: nowrap;
                box-shadow: 0 2px 4px rgba(0,0,0,0.2);
              ">${Math.round(bus.speed)} كم/س</div>
            ` : ''}
          </div>
        `;
      } else {
        el.innerHTML = `
          <div style="position: relative;">
            <div style="
              width: 40px;
              height: 40px;
              background: ${statusColor};
              border-radius: 50%;
              display: flex;
              align-items: center;
              justify-content: center;
              box-shadow: 0 4px 12px rgba(0,0,0,0.3);
              border: 3px solid white;
              cursor: pointer;
            ">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2">
                <path d="M8 6v6m4-6v6m4-6v6M2 12h20M4 18h16a2 2 0 002-2V8a2 2 0 00-2-2H4a2 2 0 00-2 2v8a2 2 0 002 2zm2 0v2m12-2v2"/>
              </svg>
            </div>
            ${bus.speed && bus.speed > 0 ? `
              <div style="
                position: absolute;
                bottom: -8px;
                left: 50%;
                transform: translateX(-50%);
                background: ${statusColor};
                color: white;
                font-size: 10px;
                font-weight: bold;
                padding: 2px 6px;
                border-radius: 10px;
                white-space: nowrap;
                box-shadow: 0 2px 4px rgba(0,0,0,0.2);
              ">${Math.round(bus.speed)} كم/س</div>
            ` : ''}
          </div>
        `;
      }

      const popup = new mapboxgl.Popup({ offset: 25, closeButton: false })
        .setHTML(`
          <div style="text-align: right; font-family: inherit; padding: 8px;">
            <strong style="font-size: 14px;">${bus.name}</strong>
            ${bus.driverName ? `<p style="margin: 2px 0; font-size: 11px; color: #666;">السائق: ${bus.driverName}</p>` : ''}
            ${bus.speed && bus.speed > 0 ? `<p style="margin: 2px 0; font-size: 11px; color: #666;">السرعة: ${Math.round(bus.speed)} كم/س</p>` : ''}
            <p style="margin: 4px 0 0; color: ${statusColor}; font-size: 12px;">
              ${bus.status === 'active' ? '🟢 نشط - في رحلة' : bus.status === 'inactive' ? '⚫ متوقف' : '🟡 تنبيه'}
            </p>
          </div>
        `);

      const marker = new mapboxgl.Marker({ element: el })
        .setLngLat([bus.lng, bus.lat])
        .setPopup(popup)
        .addTo(map.current!);

      markersRef.current.push(marker);
    });

    // Fit bounds to show all buses if there are any
    if (busLocations.length > 0) {
      const bounds = new mapboxgl.LngLatBounds();
      busLocations.forEach(bus => bounds.extend([bus.lng, bus.lat]));
      
      if (userLocation) {
        bounds.extend([userLocation.lng, userLocation.lat]);
      }

      map.current.fitBounds(bounds, { padding: 50, maxZoom: 14 });
    }
  }, [busLocations, loading, userLocation]);

  if (error) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-card rounded-xl shadow-card overflow-hidden"
      >
        <div className="p-4 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-destructive/10 rounded-lg">
              <AlertCircle className="w-5 h-5 text-destructive" />
            </div>
            <div>
              <h3 className="font-bold">خطأ في الخريطة</h3>
              <p className="text-muted-foreground text-xs">{error}</p>
            </div>
          </div>
        </div>
        <div className="h-80 flex items-center justify-center bg-muted/20">
          <p className="text-muted-foreground">{error}</p>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, delay: 0.3 }}
      className="bg-card rounded-xl shadow-card overflow-hidden"
    >
      {/* Header */}
      <div className="p-4 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/10 rounded-lg">
            <Navigation className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h3 className="font-bold">التتبع المباشر</h3>
            <p className="text-muted-foreground text-xs">
              {busLocations.filter(b => b.status === 'active').length} حافلات نشطة الآن
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button 
            variant="outline" 
            size="icon" 
            onClick={getUserLocation}
            title="موقعي الحالي"
          >
            <LocateFixed className="w-4 h-4" />
          </Button>
          <button className="p-2 hover:bg-muted rounded-lg transition-colors">
            <Maximize2 className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>
      </div>

      {/* Map Container */}
      <div className={`relative ${fullHeight ? 'h-full' : 'h-80'}`}>
        {loading && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-muted/50">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        )}
        <div ref={mapContainer} className="w-full h-full" />

        {/* Legend */}
        <div className="absolute bottom-4 left-4 p-3 bg-card/90 backdrop-blur rounded-lg shadow-lg z-10">
          <div className="flex items-center gap-4 text-xs">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-emerald-500 rounded-full" />
              <span>نشط</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-amber-500 rounded-full" />
              <span>تنبيه</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-gray-500 rounded-full" />
              <span>متوقف</span>
            </div>
          </div>
        </div>

        {/* No buses message */}
        {!loading && busLocations.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="bg-card/90 backdrop-blur px-4 py-2 rounded-lg text-sm text-muted-foreground">
              لا توجد حافلات بمواقع مسجلة
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
};
