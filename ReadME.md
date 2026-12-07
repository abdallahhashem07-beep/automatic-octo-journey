# MDPS261 — Galvanized Steel Pipe 3D Structural & Stress Analysis

An interactive web-based engineering tool built for the **MDPS261 Mechanics of Materials** project. It integrates a 3D CAD viewer (`model/Pipe_wrench.glb`) with a Normal Steel (`ASTM A36`, $S_y = 250\text{ MPa}$) pipe wrench applying a $45^\circ$ inclined load onto a Galvanized Steel pipe (`ASTM A53 Gr. B` / `ASTM A500 Gr. B` / `ASTM A53 Sch. 80`).

## Project Structure
- `index.html` — Three-column interactive engineering dashboard.
- `css/style.css` — Low-glare warm slate & sage styling with large stacked diagram cards.
- `js/calculations.js` — $45^\circ$ force decomposition ($F_\perp, F_\parallel$), 3D internal reactions ($N, V_y, V_z, T, M_y, M_z$), and hollow pipe section properties ($A, I, J, Q$).
- `js/stress.js` — Normal, bending, torsional, and transverse shear stresses, principal stresses ($\sigma_1, \sigma_2$), maximum shear ($\tau_{\max}$), von Mises stress ($\sigma_{\text{allow}}$), and Safety Factor ($\text{F.S.} = \frac{\sigma_{\text{fail}}}{\sigma_{\text{allow}}}$).
- `js/model.js` — Three.js GLTF viewer with OrbitControls, studio lighting, dynamic $45^\circ$ force vector snapped to the wrench handle, and pipe stress heatmap tinting.
- `js/visualization.js` — HTML5 Canvas renderers for the Free-Body Diagram (FBD), Shear Force Diagrams ($V_y, V_z$), Bending Moment Diagrams ($M_y, M_z$), Mohr's Circle, and live step-by-step equations.
- `js/controls.js` — Interactive sliders ($F, L_{\text{wrench}}, L_{\text{pipe}}, t_{\text{pipe}}$), grade selector, and verification presets.
- `js/main.js` — Application entry point.
- `model/Pipe_wrench.glb` — Exported SolidWorks CAD assembly.

## How to Run Locally
Open the project folder in **VS Code**, right-click `index.html`, and select **Open with Live Server** (or run `npx serve .` in the terminal).