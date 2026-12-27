# Ringfall

**[Play it now in your browser](https://fanzhu1998.github.io/Ringfall/)**, on a phone or a computer. Nothing to install.

A 3D spaceship shooter that runs in the browser, on phones and desktops. You fly low over the rings of a giant planet: thread the striped gates, dodge the ice, and fight whatever comes for you.

![The ship firing its beams low over the rings under a pink sky, with explosions ahead and a wingman alongside](docs/hero.jpg)

<p>
  <img src="docs/title.jpg" width="24%" alt="The title screen, with ten sectors to start from">
  <img src="docs/night.jpg" width="24%" alt="A fight on the night side of the planet">
  <img src="docs/gate.jpg" width="24%" alt="Lining up with a gate under a red sky">
  <img src="docs/boss.jpg" width="24%" alt="The Harvester, the boss, with its three claws">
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
- **A film look:** rings made of fine bands of ice, sunbeams through the dust, light that spills over, and its own colors for every sky. You can switch the cinematic effects off in the pause menu.
- **Keeps up with your device:** the picture's sharpness follows what your phone or computer can draw, to keep the motion smooth.

## How it's built

`index.html` is the whole game in one page, joined together from the parts in `src/`. There is nothing to install. Edit a part, then run `sh build.sh`, which needs Node only to check the script.

| Part | What's in it |
|---|---|
| `0-page.html` | The page, menus, status panel and styles |
| `helpers.js` | Small math helpers and settings |
| `1-sound.js` | The sound engine and the music that follows the fight |
| `2-world.js`, `2b-blast.js`, `2c-foes.js` | Shapes and shaders: ship, planet, rings, pickups, the nuke, the enemies |
| `2d-film.js` | How the scene becomes a picture: glow, sunbeams, colors and the quality levels |
| `3-state.js` | Everything the game keeps track of |
| `4-arms.js` | Weapons and upgrades |
| `5-foes.js`, `5-course.js` | How enemies and the boss behave, and how each sector is laid out |
| `6-game.js` | The main loop, controls, display and drawing, and what keeps it smooth |

Every sound and all of the music were made from scratch in Python and C, with no samples. `sh audio/build.sh` makes them again in about four minutes. It needs gcc, ffmpeg, and python3 with numpy, scipy and pillow.

## Credits

[three.js](https://threejs.org) (MIT license) draws the 3D. The lettering is [Saira Stencil One](https://fonts.google.com/specimen/Saira+Stencil+One) and [Saira Semi Condensed](https://fonts.google.com/specimen/Saira+Semi+Condensed) (SIL Open Font License).
