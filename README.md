# SimpleWebsiteListOfGeminiThreeJS

A collection of standalone, interactive web experiments built with HTML, CSS, JavaScript, and Three.js. Each page is its own demo; there is no single application entry point.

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

## Run the demos

The HTML demos are standalone pages. Open a file in a modern browser, or serve this folder locally for the most reliable module and data-file loading. The pages use WebGL and load some libraries from CDNs, so an internet connection may be needed.

For example, with the VS Code **Live Server** extension, open a demo and choose **Open with Live Server**. To explore the conversation visualization, serve the repository root and open `kota-denyut/index.html`.

## Kota Denyut data

The Node.js preprocessing script converts a compatible conversation export into visualization data. Conversation exports and generated visualization JSON can contain private conversation content, so they are intentionally excluded from this public repository by `.gitignore`.

To use the visualizer, place your own compatible export at `kota-denyut/conversations.json`, then run these commands from that folder:

```sh
node preprocess.js conversations.json data.visual.json
```

Serve the repository root and open `kota-denyut/index.html`. The page loads the generated `data.visual.json`; you can also select another compatible JSON file in the interface.
