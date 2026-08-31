import React, { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import WebView from 'react-native-webview';
import { RoutePoint } from '../types/workout';

interface Props {
  routePoints: RoutePoint[];
  currentLocation?: RoutePoint | null;
  routeColor: string;
  followUser?: boolean;
}

const FALLBACK_LOCATION = { latitude: 37.78825, longitude: -122.4324 };
const TypedWebView = WebView as React.ComponentType<any>;

const toCoordinateJson = (points: RoutePoint[]) =>
  JSON.stringify(points.map(({ latitude, longitude }) => ({ latitude, longitude })));

export const OpenStreetMap: React.FC<Props> = ({
  routePoints,
  currentLocation,
  routeColor,
  followUser = false,
}) => {
  const webViewRef = useRef<WebView>(null);
  const initialLocation = currentLocation || routePoints[0] || FALLBACK_LOCATION;

  useEffect(() => {
    const location = currentLocation || routePoints[routePoints.length - 1];
    webViewRef.current?.injectJavaScript(`updateMap(${toCoordinateJson(routePoints)}, ${JSON.stringify(location || null)}, ${JSON.stringify(routeColor)}, ${followUser}); true;`);
  }, [currentLocation, followUser, routeColor, routePoints]);

  const html = `
    <!doctype html>
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
        <style>html, body, #map { height: 100%; margin: 0; } .leaflet-control-attribution { font-size: 10px; }</style>
      </head>
      <body>
        <div id="map"></div>
        <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
        <script>
          const map = L.map('map', { zoomControl: true }).setView([${initialLocation.latitude}, ${initialLocation.longitude}], 16);
          L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
          }).addTo(map);
          let line;
          let startMarker;
          let currentMarker;
          function updateMap(points, location, color, follow) {
            const coordinates = points.map(point => [point.latitude, point.longitude]);
            if (line) map.removeLayer(line);
            if (startMarker) map.removeLayer(startMarker);
            if (currentMarker) map.removeLayer(currentMarker);
            if (coordinates.length > 1) line = L.polyline(coordinates, { color: color, weight: 5 }).addTo(map);
            if (coordinates.length) startMarker = L.marker(coordinates[0]).addTo(map).bindTooltip('Start Point');
            if (location) {
              currentMarker = L.marker([location.latitude, location.longitude]).addTo(map).bindTooltip('Current Position');
              if (follow) map.setView([location.latitude, location.longitude], map.getZoom(), { animate: true });
            }
          }
        </script>
      </body>
    </html>`;

  return (
    <View style={styles.container}>
      <TypedWebView
        ref={webViewRef}
        source={{ html, baseUrl: 'https://gotrack.local' }}
        originWhitelist={['*']}
        javaScriptEnabled
        domStorageEnabled
        style={styles.webView}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  webView: { flex: 1, backgroundColor: '#DDE7E4' },
});
