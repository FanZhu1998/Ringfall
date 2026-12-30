# Ringfall

**[Play it now in your browser](https://fanzhu1998.github.io/Ringfall/)**, on a phone or a computer. Nothing to install.

A 3D spaceship shooter that runs in the browser, on phones and desktops. You fly low over the rings of a giant planet, under a dark nebula: thread the gates of light, dodge the ice, and fight whatever comes for you.

![The ship at full boost on long jets of blue plasma under a red nebula, a wingman beside it and enemies going up in flames ahead](docs/hero.jpg)

<p>
  <img src="docs/title.jpg" width="19%" alt="The title screen, with ten sectors to start from">
  <img src="docs/night.jpg" width="19%" alt="An explosion throwing out its shock rings on the night side of the planet">
  <img src="docs/gate.jpg" width="19%" alt="Boosting through a gate of light under a blue nebula">
  <img src="docs/nuke.jpg" width="19%" alt="What a nuke leaves behind: a cloud of glowing threads round a blue core">
  <img src="docs/boss.jpg" width="19%" alt="The Harvester, the boss, with a furnace behind its grinder">
</p>

## Run it yourself

```sh
git clone https://github.com/FanZhu1998/Ringfall.git
cd Ringfall
python3 -m http.server 8000
```

Then open <http://localhost:8000>. To play on a phone, put it on the same Wi-Fi and use your computer's address instead of `localhost`.

You need to be online, because three.js and the fonts load from the web. Opening `index.html` straight from the folder works too, but browsers then block the recorded sounds and music, so simpler built-in ones play instead.

## Controls

| | Phone | Keyboard and mouse | Gamepad |
|---|---|---|---|
| Steer | Drag | Mouse, WASD or arrow keys | Left stick or d-pad |
| Fire | Automatic | Space or left button | A or right trigger |
| Missiles | Missiles | R | Right bumper |
| Nuke | Nuke | X | Y |
| Roll, deflects shots | Roll | Q or E | X |
| Boost, rams small ice | Boost | Shift or right button | B, left bumper or left trigger |
| Pause | Top right | P or Esc | Start |

M turns the sound off and on. F goes full screen.

## What's in it

- **Ten sectors to start from**, and they keep coming after that. The Harvester, a boss with three claws, waits at the end of every second one.
- **Upgrades to collect:** guns that grow from two barrels to five beams, homing missiles, wingmen, chain lightning, defense turrets that also turn a roll into a shockwave, overdrive, and a few seconds of invincibility when boosting smashes whatever you hit.
- **A fight that adapts:** it eases off when your shield is low.
- **Music that follows the action**, stepping up and down with the fight, and a separate track for the boss.
- **A dark, cinematic look:** volumetric nebulae in five color moods, thousands of tumbling rocks over fine bands of ice, sunbeams, worn metal that mirrors the sky, glow and motion blur. You can switch the cinematic effects off in the pause menu.
- **A boost you can feel:** the engines throw out long jets of blue plasma that bend as you steer and wind around each other as you roll, while the world smears past.
- **Explosions in layers:** a double flash, shock rings that bend the view, fire that burns away, sparks and scrap. The nuke goes off in open space, so there's no mushroom cloud, but a flash, a shell of radiation and a glowing cloud of gas.
- **Keeps up with your device:** the picture's sharpness follows what your phone or computer can draw, to keep the motion smooth.

## How it's built

`index.html` is the whole game in one page, joined together from the parts in `src/`. There is nothing to install. Edit a part, then run `sh build.sh`, which needs Node only to check the script.

| Part | What's in it |
|---|---|
| `0-page.html` | The page, menus, status panel and styles |
| `helpers.js` | Small math helpers and settings |
| `1-sound.js` | The sound engine and the music that follows the fight |
| `2-world.js` | The colors of each sector, the planet, the rings, the pickups, and the tools for everything that glows |
| `2n-nebula.js` | The skies: volumetric nebulae, painted a small piece at a time while you fly |
| `2r-rocks.js` | The asteroids, and the thousands of pieces that float in the rings |
| `2a-hull.js` | The ship and its wingmen, the modeling tools, and the metal and paint everything is made of |
| `2p-plasma.js` | The engines' fire: jets of plasma made of up to two thousand instanced streaks |
| `2b-blast.js`, `2e-fire.js` | The nuke, and all other explosions |
| `2c-foes.js` | The enemies, the boss, the gates, the supply pods and the old freighter |
| `2d-film.js` | How the scene becomes a picture: glow, sunbeams, motion blur, colors and the quality levels |
| `3-state.js` | Everything the game keeps track of |
| `4-arms.js` | Weapons and upgrades |
| `5-foes.js`, `5-course.js` | How enemies and the boss behave, and how each sector is laid out |
| `6-game.js` | The main loop, controls, display and drawing, and what keeps it smooth |

Every sound and all of the music were made from scratch in Python and C, with no samples. `sh audio/build.sh` makes them again in about four minutes. It needs gcc, ffmpeg, and python3 with numpy, scipy and pillow.

## Credits

[three.js](https://threejs.org) (MIT license) draws the 3D. How the explosions are layered and timed was learned from the sample effects of [Effekseer](https://github.com/effekseer/Effekseer) (CC0); the code and the shapes are the game's own. The lettering is [Saira Stencil One](https://fonts.google.com/specimen/Saira+Stencil+One) and [Saira Semi Condensed](https://fonts.google.com/specimen/Saira+Semi+Condensed) (SIL Open Font License).
