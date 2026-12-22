# Gravity Flip - قلب الجاذبية

A one-button arcade game. One tap flips gravity; the cat runs along the ceiling or the floor,
you dodge obstacles, collect stars, and fight a boss at the end of each world.

- 3 worlds x 12 levels, 3 stars per level, best time per level
- 3 boss fights
- Arabic UI, right-to-left
- Plain static files: index.html + game.js. No dependencies, no assets, no CDN.
- All art drawn in code, all sound synthesised with Web Audio.

Open index.html over http(s). Progress is saved in localStorage, so it needs a real origin
(it does not work from a sandboxed iframe).
