# PlayMap

PlayMap replaces the existing FindMatches tab placeholder. The route name stays
`FindMatches` so Dashboard shortcuts and existing links keep working.

## Data and integration

- `courtService.loadCourts()` reads the existing `Courts` collection. Firestore
  document IDs are carried through previews and the new `CourtDetail` route.
- `matchService.subscribeToPlayMapGames()` streams upcoming `Matches` directly,
  including full, joined, and hosted games. The subscription runs while PlayMap
  is focused. Map movement and filters operate locally without fetching again.
- `selectPlayMapResults` is the shared source for map and list. Distances are
  approximate straight-line distances from the chosen search center, never a
  distance saved by the host. Games without valid future times and records
  without valid coordinates are excluded. A notice reports unmappable records.
- Courts may provide optional `sport` or `sports: ('tennis' | 'pickleball')[]` and
  `amenities: string[]`. Existing records without these fields remain supported.
  Unknown sports appear only under Both sports. No sport is inferred from a name
  or a game hosted there; no amenities or booking availability are fabricated.
- Skills and time filter games only; an `any` skill game matches every skill.
  Today and evening use the device time zone, which is also shown with dates.
  The current model has no court time-zone field.
- View Game opens `MatchDetail` and its existing join confirmation flow. Detail
  availability now receives server-confirmed live updates. The existing
  Firestore join transaction rechecks membership, capacity, host and start time;
  authentication and invalid/negative capacity checks are also enforced. The
  transaction, rather than a preview's cached availability, decides whether a
  join succeeds. Firestore security rules remain the server authorization boundary.
- The current catalog/discovery services load all courts and all upcoming games.
  A larger deployment needs indexed geospatial bounds queries behind these
  service methods. There is no synthetic or demonstration data in production.

## Location and platforms

Location is requested only after tapping Use my location. The explanation is
shown before the OS prompt. Denial and disabled services leave manual search,
map navigation and list discovery usable. Coordinates are held in screen memory;
PlayMap neither publishes them nor renders a player location marker.

`searchPlayMapPlaces` first searches saved court names/addresses, the Portland
preset, and explicit `latitude, longitude`. iOS also uses native geocoding on
submission without requiring device-location permission. Android's native
geocoder requires that permission and web has no native geocoder, so arbitrary
city/address search on these platforms needs a `PlaceSearchProvider` supplied at
the service boundary. No third-party geocoder is called by default.

- iOS: existing Apple Maps integration; native glass is gated by the installed
  Expo module's API/runtime availability. Reduce Transparency or Increase
  Contrast uses solid surfaces. Content stays opaque; Reduce Motion disables
  map camera animation. The map and PlayMap surfaces always use light mode.
- Android: existing react-native-maps Google provider; configure the restricted
  `GOOGLE_MAPS_ANDROID_API_KEY` environment variable before prebuild/build. A new
  native build is required for native configuration changes.
- Web: defaults to the synchronized list. The map panel explains that interactive
  maps are available in the native app. Solid Swing surfaces are used.
- Global appearance, navigation, native controls, and glass surfaces are fixed
  to light mode, regardless of device appearance.

## Verification

Run `npm test`, `npm run typecheck`, and `npm run export:ios`. Android and web
bundles can be checked with `npx expo export --platform android` and
`npx expo export --platform web`. Exporting checks bundling, not native SDK/API
key configuration. `tests/playMap.test.cjs` covers geographical, sport, skill and
time filters; invalid/missing data; game states; 501 co-located results and zoom
splitting at compact widths; manual search independent of permissions; and
transactional duplicate/full/unavailable/unauthenticated join rejection. Mock
transactions model atomic retries; no test writes to production Firestore.

Manual UI checks were performed on the iPhone 17 Pro simulator (iOS 26.5) with
existing Firestore data: map/list consistency, sport filtering, court and joined
game previews, correct detail routes, manual court search after location failure,
pan/Search this area, and empty-result actions. A temporary constrained 320×568
point layout checked compact controls and scrollable previews, then was removed.
Larger system text and solid accessibility surfaces were inspected. The iOS
development binary also built successfully with Xcode.
Android device behavior, OS permission-denial UI, full VoiceOver gesture testing,
and live multi-account join races still require device/backend QA; unit tests
cover the join guards without changing real memberships.
