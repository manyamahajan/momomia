# 🥟 Momo Mia

A cute 3D game where you run an Indian street-food momo stall at night, built as a cosy storybook diorama. The title screen shows the whole stall as a little floating world; when you start, the camera swoops behind the counter so you can serve.

## Play

Open `index.html` in a browser. Nothing to install and no build step: Three.js is included in `lib/`.
You can also host the folder on GitHub Pages.

## How to play

Customers walk up to the counter. Each one has an order ticket hanging above them.

1. **Food**: tap what they ordered: a momo steamer (**Veg**, **Paneer** or **Chicken**), the **Spring Roll** tray or the **Noodle** wok.
2. **Plate**: tap the stack of paper plates to plate it up.
3. **Chutney**: tap the chutney they asked for (**Spicy Red**, **Creamy Mayo** or **Mint**). From Day 2 some customers want two.
4. **Serve**: tap the customer to hand over the plate. The faster you serve, the bigger the tip.

Made a mistake? Press **🗑️ Toss**. Each day lasts 2 minutes. Earn enough rupees to get stars and unlock the next day.

Keyboard shortcuts: `1` `2` `3` momos · `4` spring rolls · `5` noodles · `Q` plates · `A` `S` `D` chutneys · `X` toss · `Esc` pause.

## Files

- `index.html`: the page and all the screens
- `css/style.css`: the HUD and menu styles
- `js/game.js`: the 3D scene, characters and game logic (procedural toon-shaded models and synthesized sound effects)
- `lib/three.min.js`: Three.js r149 (MIT)
