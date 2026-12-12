# 🥟 Momo Mia

A cute 3D game where you run an Indian street-food momo stall, built as a cosy storybook diorama. The title screen shows the whole stall as a little floating world; when you start, the camera swoops behind the counter so you can serve. Each day starts at a golden sunset and turns into a lantern-lit night.

## Play

Open `index.html` in a browser. Nothing to install and no build step: Three.js is included in `lib/`.
You can also host the folder on GitHub Pages. Your progress (day, savings, shop items, regulars) is saved in the browser.

## How to play

Customers walk up to the counter. Each one has an order ticket hanging above them, and the step bar at the bottom always shows the next step for the order you're working on.

1. **Food**: tap what they ordered: a momo steamer (**Veg**, **Paneer** or **Chicken**), the **Spring Roll** tray or the **Noodle** wok. Steamers and woks hold a few servings and refill over time (the little dots under each one).
2. **Cook** (once unlocked): **Fry** momos in the kadhai, roast them in the **Tandoor**, or ladle momos / noodles into the **Jhol** pot for soup (Jhol Momos and Thukpa).
3. **Plate**: tap the stack of paper plates.
4. **Chutney**: tap the chutney they asked for (**Spicy Red**, **Creamy Mayo** or **Mint**). Soups don't need chutney.
5. **Chai** (once unlocked): pour a kulhad of chai from the kettle if they want one.
6. **Serve**: tap the customer. The faster you serve, the bigger the tip. Serve correctly in a row for combo bonuses, and happy customers come back as ⭐ regulars who order their favourite and pay a bonus.

Made a mistake? Press **🗑️ Toss**. Each day lasts 2 minutes; earn enough rupees to get stars and move on to the next day.

### Days, weather & festivals

- Some days are **monsoon days**: rain, puddles and umbrellas, and customers want hot jhol soup and chai (the soup pot is free on rainy days).
- **Holi** (Day 4, 11, …): colour powder everywhere and festive tips.
- **Diwali** (Day 7, 14, …): diyas, rangoli and fireworks, and festive tips.

### The shop

Between days, spend your savings in the **🛍️ Shop**:

- **Upgrades**: Big Steamers, Second Wok, Table Fan (more patience), Tip Jar (bigger tips), Cute Radio (a full band joins the music).
- **New dishes**: Masala Chai, Jhol Soup Pot, Frying Kadhai, Mini Tandoor.
- **Decorate**: awning colours, lantern styles (including rainbow), a neon sign, potted plants, and the stall cat.

Keyboard shortcuts: `1` `2` `3` momos · `4` spring rolls · `5` noodles · `F` fry · `T` tandoor · `J` jhol · `C` chai · `Q` plates · `A` `S` `D` chutneys · `Space` serve · `X` toss · `Esc` pause.

## Files

- `index.html`: the page and all the screens
- `css/style.css`: the HUD, shop and menu styles
- `js/game.js`: the 3D scene, characters, weather, game logic and synthesized music & sound
- `lib/three.min.js`: Three.js r149 (MIT)
