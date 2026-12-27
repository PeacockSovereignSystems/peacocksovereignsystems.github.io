# Peacock Sovereign Systems

A static corporate gateway for Peacock Dynamics, Peacock Orbital Empire and Peacock Terrestrial Empire.

## Local preview

From this project directory, run

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open http://127.0.0.1:8000/. The divisions are available at /dynamics/, /land/ and /orbital/. Use Division selection in any division to return to the gateway without replaying its intro. Stop the server with Ctrl+C.

## Structure

- `index.html`, `style.css`, `script.js` and `assets/` implement the parent gateway.
- `dynamics/` and `orbital/` contain independent copies of the division websites and their assets.
- `land/` contains the Land division’s under-construction page.
- Each division retains its license and icon attribution. Orbital audio attribution and sample provenance are in `orbital/tools/`.
- `.nojekyll` allows GitHub Pages to serve the files directly.

The gateway uses relative URLs and has no build step, backend, or external runtime dependencies. Its introductory sequence is silent and respects reduced-motion preferences. Both divisions retain their original cinematic introductions and skip controls. Dynamics uses the same intro soundtrack and playback behavior as Orbital. Each division retains its Piku game. Direct links point to each division’s index.html for reliable navigation from disk and HTTP.

## Deployment notes

The intended addresses are `https://peacocksovereignsystems.github.io/`, `https://peacocksovereignsystems.github.io/dynamics/` and `https://peacocksovereignsystems.github.io/orbital/`. They are proposed addresses. Once the repository and hosting are configured, enable GitHub Pages from the desired branch and root directory. Add canonical URLs if desired after confirming the final address.

The existing division links to external sites and GitHub remain in place. Both division inquiry forms use FormSubmit with lightfallpriest@gmail.com. Submit a test inquiry from a web server and confirm the activation email if required. Local preview alone does not verify delivery.
