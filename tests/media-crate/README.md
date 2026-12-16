# Media Crate regression tests

Run from the media-crate extension directory. Install playwright-core in the repository's test environment and set CHROMIUM to a Chromium executable. Serve the extension folder on loopback with `python3 -m http.server 8897 --bind 127.0.0.1`. In another terminal run `node ../tests/media-crate/worker.cjs` and `node ../tests/media-crate/popup.cjs`. Inspect the two generated ZIPs using unzip -t. The first should contain two PNGs and the selected archive one. Generated archives are test artifacts only.

Store pages and images are intercepted in the test. The worker test uses simulated browser APIs. The popup test uses a separate browser document for the offscreen context. Verify real installation, permission prompts and downloads manually before relying on a store.
