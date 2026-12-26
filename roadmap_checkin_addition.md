# Return-visit check-in — implementation status

The original check-in concept has been adapted to the current Descry preview. This page records what works now and what remains future work; it is not a claim that every item in the original concept is implemented.

## Implemented

- `js/checkin.js` stores one snapshot per profile in `localStorage`, reports malformed saved snapshots, rounds stored coordinates, and removes a profile's snapshot when that profile is deleted.
- Return visits compare elapsed time, weekday correspondence, Moon phase/sign, time of day, weather, temperature changes of at least 6°F, location changes, and mood.
- The catch-up card shows steady/changed context and creates actions for the affected dashboard sections.
- Mood changes update the reflection without rebuilding the rest of the dashboard.
- Profile forms collect a full name plus optional birth date, time, and place; values remain in the profile's local browser storage and are not sent to a service.
- The personal reading shows Pythagorean Expression, Soul Urge, and Life Path numbers, an approximate date-based tropical Sun sign, and its element relationship to today's Moon sign.
- The mood reflection blends the chosen mood with a weather-overrides-time suggestion slot and a Sun/Moon element prompt. Prompts are invitations, not assumptions about a person's feelings.
- A chosen location may refresh automatically on app open; the app uses the saved approximate location rather than prompting for GPS again.
- Weather refresh failures retain and identify a saved forecast instead of replacing it with a success-shaped empty result.
- Focused behavior tests live in `tests/checkin.test.js`; sky and weather helpers have their own tests.

## Deliberate boundaries

- Snapshots and profiles are local to this browser and are not encrypted or synchronized.
- The app does not calculate planetary hours. The saved `planetaryHour` remains empty, and the related catch-up action only navigates within the dashboard.
- An approximate Rising sign is calculated locally after the user selects their entered birthplace from the bundled GeoNames U.S. city index. Local birth time is resolved with the city's IANA zone; ambiguous daylight-saving times require a choice, nonexistent times are not guessed, and results are especially approximate before 1970.
- Time and mood actions navigate to existing controls; they do not generate a new personalized prose reading.
- The app does not request GPS on its own. A user may explicitly request approximate-location weather or choose a city.
- Plant safety data is still under human review. Blank source fields remain unknown and must not be interpreted as safe.

## Follow-up before public release

- Review `data/all-data.csv` and source claims before using plant information in recommendations.
- Test profile deletion, profile switching, city search, location clearing, unit changes, stale-weather behavior, and keyboard/screen-reader flows in the target browsers.
- Decide whether to implement planetary hours, richer correspondence templates, and a dedicated selective-retap experience; these are not prerequisites for the current preview.
- Create a Git repository and backup before removing any files. The review CSVs and likely duplicate source candidates remain untouched.
