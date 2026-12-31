#!/bin/bash
# Hoteles de OpenStreetMap por franjas de latitud (S,W,N,E)
i=0
for b in "-18.5,-76,-15,-68.5" "-15,-74,-12.8,-68.5" "-15,-79,-12.8,-74" "-12.8,-79,-11,-74" "-12.8,-74,-9,-68.5" "-11,-79.5,-7.5,-74" "-7.5,-81.5,-5,-75" "-5,-81.5,0,-69.5"; do i=$((i+1))
 for try in 1 2 3; do for h in overpass-api.de overpass.kumi.systems; do
  curl -s -m 90 -A "hotel-directory-builder/1.0" --data-urlencode "data=[out:json][timeout:80];nwr[\"tourism\"~\"^(hotel|hostel|guest_house|motel|apartment|chalet)\$\"][\"name\"]($b);out center tags;" https://$h/api/interpreter -o /tmp/osm_$i.json
  if head -c1 /tmp/osm_$i.json | grep -q '{'; then echo "$i ok $h $(stat -c%s /tmp/osm_$i.json)"; break 2; fi; done; sleep 4; done; done
