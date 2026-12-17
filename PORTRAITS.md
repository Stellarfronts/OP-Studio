# Portrait discovery

The magnifier in the image area opens the finder with the current title. Neutral searches just the name. Young, Side profile, Smiling and Long hair append the selected words. Google Images opens in a new tab and closes the finder so you can drop a photo into the gallery. No query leaves the browser until you choose a search provider.

Drag one or more image files onto the image area or use Add image. For browser drags, OP Studio tries the image data or an HTTPS image address supplied by the browser. A site can block importing its files. In that case, save a permitted copy and drop the local file. Google results are not screened or licensed by OP Studio. Check identity, adulthood and usage rights.

Search Flickr optionally shows Openverse results inside OP Studio. When fewer than six filtered results match a preset, the gallery also checks the name alone. Review each source before importing.

The crop control supports Free, 4:3 landscape, 3:4 portrait and 1:1 square. The original remains private for recropping. Publishing a cropped photo shares only its visible pixels.

## Provider decision

- **[Openverse](https://api.openverse.org/v1/)** supplies the in-app gallery through its anonymous, rate-limited image API. OP Studio requests Flickr results and skips flagged and no-derivatives items. Check each license and source before use. Some images may be unavailable or blocked by their host.
- **[Google Custom Search JSON API](https://developers.google.com/custom-search/v1/overview)** is closed to new customers. Google lists 100 free searches per day for existing customers, then $5 per 1,000 up to 10,000 per day, with service ending January 1, 2027. It requires a key and configured search engine. Search inclusion does not grant reuse rights. OP Studio uses a normal outbound link only.

## Implementation and limits

For the optional Flickr search, Openverse receives search queries. Wikipedia receives the name and Wikidata receives the matching entity ID solely for birth-date screening. Image requests go to Flickr. No notes, selections or existing photos are submitted. No facial recognition, age estimation from pixels, personality inference or paid model runs. A future provider requiring a secret needs an approved server endpoint and server-side credential storage.

The search compares normalized names, photo dates, dimensions, orientation and descriptive metadata. If a single matching biography is available, the age filter compares the latest plausible birthday with the earliest plausible capture date. An upload timestamp is never treated as a capture date. Unknown dates, ambiguous names and incorrect source metadata can leave uncertain results. The first few thumbnails also receive a small ranking adjustment for edge detail, clipped brightness and uneven illumination in the central image region. Poses and expressions depend on tags and descriptions. These are ranking signals only.

The importer appends compressed JPEG copies up to 1600 pixels on the longest edge using the existing save path. Existing storage limits apply. New images have optional `portrait` metadata containing `source`, `title`, `author` and `license`. Existing uploads need no migration. The information link opens Flickr for new imports and preserves Commons links for older photos. Keep attribution and crop notices when sharing. For legacy photos, see See [Commons reuse guidance](https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia).
