# SimpleWebsiteListOfGeminiThreeJS

A collection of interactive web experiments built with HTML, CSS, JavaScript, and Three.js. Open `index.html` for the catalog and automatic demo tour.

## Automatic tour

The home page starts a timed tour automatically. Each playable page stays open for 15 seconds by default, then advances to the next page and loops through the catalog. Use the floating controls on any page to pause or resume, skip to the next demo, or choose a 10-second interval. The tour uses a fixed interval because many scenes animate continuously rather than having a single detectable end. Individual pages are also linked from the catalog.

The tour uses the static [`demos.json`](demos.json) playlist and shared [`autoplay.js`](autoplay.js) controller, so it works when deployed as a static site on Vercel. `GeminiHeliumTujuh.html` was empty, so it now displays a placeholder until its demo is added.

## Demos

| File | What it contains |
| --- | --- |
| [`GeminiNeonSatu.html`](GeminiNeonSatu.html) | Kyoto night scene with day/night atmosphere, falling sakura, ambient audio, cinematic camera tour, and camera reset. |
| [`GeminiNeonDua.html`](GeminiNeonDua.html) | Neon Osaka scene with night/dusk atmosphere, rain, ambient sound, cinematic camera tour, and camera reset. |
| [`GeminiNeonTiga.html`](GeminiNeonTiga.html) | Moonlit Hokkaido sea with winter/dawn atmosphere, snowfall, ambient ocean sound, cinematic camera drift, and camera reset. |
| [`GeminiNeonEmpat.html`](GeminiNeonEmpat.html) | Interactive 3D portfolio/business card with About, Skills, Projects, and Contact sections and a flip-card interaction. |
| [`GeminiNeonLima.html`](GeminiNeonLima.html) | 3D Indonesia population explorer with landscape, bar, donut, and density views; searchable and sortable provincial data; CSV and screenshot export; and theme controls. |
| [`GeminiNeonEnam.html`](GeminiNeonEnam.html) | Interactive IPv6 learning experience covering addressing, subnetting, neighbor discovery, autoconfiguration, packets, and routing, with animated labs, practical commands, and a quiz. |
| [`geminiNeonTujuh.html`](geminiNeonTujuh.html) | 3D router lab for static routing, RIPv2, OSPF, EIGRP, BGP, ECMP, and redistribution, with packet/failure simulations and a quiz. |
| [`GeminiNeonDelapan.html`](GeminiNeonDelapan.html) | 3D cloud/networking blueprint covering VPCs, gateways, security, DNS/CDN/load balancing, hybrid connectivity, a packet lab, and a quiz. |
| [`GeminiNeonSembilan.html`](GeminiNeonSembilan.html) | Procedurally shaded neon Earth visualization using Three.js and GLSL. |
| [`GeminiNeonSebelas.html`](GeminiNeonSebelas.html) | Real-time Schwarzschild black-hole visualization with gravitational lensing. |
| [`GeminiNeonSepuluh.html`](GeminiNeonSepuluh.html) | Iridescent procedural butterfly visualization using Three.js. |
| [`GeminiNeonDuaBelas.html`](GeminiNeonDuaBelas.html) | 3D pendulum-wave physics simulation. |
| [`kota-denyut/index.html`](kota-denyut/index.html) | “Kota Denyut 3D,” an Indonesian 3D visualization of conversation history, with JSON loading, search, camera presets, playback, speed, and cumulative/30-day views. |
| [`ClaudeSonnet5.5HighSatu.html`](ClaudeSonnet5.5HighSatu.html) | Animated 3D comedy scene with camera, environment, and playback controls. |
| [`GLM1Satu.html`](GLM1Satu.html), [`GeminiHeliumEmpat.html`](GeminiHeliumEmpat.html), [`GeminiHeliumTiga.html`](GeminiHeliumTiga.html), [`GeminiNeonDuaPuluhDua.html`](GeminiNeonDuaPuluhDua.html), [`Grok4.5Satu.html`](Grok4.5Satu.html) | Alternate cinematic 3D flight scenes over Koriko. |
| [`GeminiHeliumDua.html`](GeminiHeliumDua.html), [`GeminiNeonSembilanBelas.html`](GeminiNeonSembilanBelas.html) | Cinematic 3D hot-air-balloon journeys. |
| [`GeminiHeliumEnam.html`](GeminiHeliumEnam.html) | Interactive historical journey through World War II. |
| [`GeminiHeliumLima.html`](GeminiHeliumLima.html) | 3D Raja Ampat island and seascape experience. |
| [`GeminiHeliumSatu.html`](GeminiHeliumSatu.html) | Animated 3D village environment in Kampung Durian Runtuh. |
| [`GeminiHeliumTujuh.html`](GeminiHeliumTujuh.html) | Placeholder page for the currently empty demo file. |
| [`GeminiNeonDelapanBelas.html`](GeminiNeonDelapanBelas.html) | 3D laptop manufacturing and assembly walkthrough. |
| [`GeminiNeonDuaPuluh.html`](GeminiNeonDuaPuluh.html) | Cinematic 3D story experience across time. |
| [`GeminiNeonDuaPuluhEmpat.html`](GeminiNeonDuaPuluhEmpat.html), [`GeminiNeonDuaPuluhEnam.html`](GeminiNeonDuaPuluhEnam.html) | Historical 3D experiences about Hiroshima/Nagasaki and September 11, 2001. |
| [`GeminiNeonDuaPuluhLima.html`](GeminiNeonDuaPuluhLima.html) | Real-time 3D flood simulation from Bogor to Jakarta. |
| [`GeminiNeonDuaPuluhSatu.html`](GeminiNeonDuaPuluhSatu.html) | Cinematic 3D animation. |
| [`GeminiNeonDuaPuluhTiga.html`](GeminiNeonDuaPuluhTiga.html) | Real-time Milky Way scientific visualization. |
| [`GeminiNeonEmpatBelas.html`](GeminiNeonEmpatBelas.html) | Real-time rainy railway-station scene. |
| [`GeminiNeonEnamBelas.html`](GeminiNeonEnamBelas.html) | 3D walkthrough of how internet service reaches a home in Indonesia. |
| [`GeminiNeonLimaBelas.html`](GeminiNeonLimaBelas.html) | 3D butterfly life-cycle experience. |
| [`GeminiNeonTigaBelash.html`](GeminiNeonTigaBelash.html) | Interactive journey through Indonesia's presidential election. |
| [`GeminiNeonTujuhBelas.html`](GeminiNeonTujuhBelas.html) | Interactive 3D satellite-internet and electromagnetic simulation. |

## Run the demos

Open `index.html` in a modern browser through a local or hosted HTTP server. The pages use WebGL, load the playlist with `fetch`, and load some libraries from CDNs, so serving over HTTP and an internet connection may be needed.

For example, with the VS Code **Live Server** extension, open the project folder and choose **Open with Live Server** on `index.html`. To explore a page directly, open its link from the catalog. The conversation visualization is also available at `kota-denyut/index.html`.

To deploy on Vercel, import the repository as a static site, leave the build command empty, and use the repository root (`.`) as the output directory. The root `index.html`, playlist, controller, and demos are served as static files; no server-side route configuration is required.

## Kota Denyut data

The Node.js preprocessing script converts a compatible conversation export into visualization data. Conversation exports and generated visualization JSON can contain private conversation content, so they are intentionally excluded from this public repository by `.gitignore`.

To use the visualizer, place your own compatible export at `kota-denyut/conversations.json`, then run these commands from that folder:

```sh
node preprocess.js conversations.json data.visual.json
```

Serve the repository root and open `kota-denyut/index.html`. The page loads the generated `data.visual.json`; you can also select another compatible JSON file in the interface.
