# Menu photography

The built-in image generator produced one original image per dish. These are illustrative images. Check the actual plating and serving sizes with the kitchen before using them for service.

The full-size WebP files live in `client/public/menu/`. The menu grid uses 540 × 360 versions in `client/public/menu/thumb/`. Both sizes share the same filename. The first dish in each catalog section is the preferred cover. Choosing another existing dish for the cover only requires moving it to the start of its section.

## Prompt set

Each generation used the following prompt with `SUBJECT` replaced by the matching row below.

> Use case: photorealistic-natural. Landscape 3:2 high definition food photograph for a real independent neighbourhood restaurant menu in Kathmandu, Nepal. One serving of SUBJECT. Natural editorial food photography, true-to-life rich colours, real texture and slight imperfections, delicious and freshly made. Warm daylight coming from the left, natural contact shadows, on a worn medium-dark walnut dining table, subtle out of focus cotton napkin near one far corner. Medium close-up, looking down diagonally from about 50 degrees, the dish fills the frame generously, all key food in the middle for a square crop, edge of plate may be cropped slightly. Crisp detail, 50mm lens, f/5.6. No other dishes, text, logos, people, cutlery, frames, collage, plastic or synthetic gloss.

| File | Subject |
| --- | --- |
| `chicken-khana.webp` | Nepali chicken dal bhat khana set on a wide round traditional brass thali. A neat mound of white rice in the center, small brass katoris of black lentil dal and bone-in Nepali chicken curry, mustard greens, cauliflower potato tarkari, vibrant tomato achar, papad, sliced cucumber tucked around it |
| `veg-khana.webp` | Nepali vegetarian dal bhat tarkari set on a broad round silver steel thali with a dome of fluffy white rice, a little bowl of yellow lentil dal, mustard greens, spiced cauliflower with potatoes, crunchy papad and red tomato achar, sliced cucumber. No meat |
| `dhido.webp` | Nepali kodo ko dhido with mutton curry, one rounded mound of smooth dense dark grey-brown finger millet dough, brass bowl of bone-in goat curry, leafy mustard greens, gundruk achar, and black dal beside it arranged on a traditional round brass thali. No rice, no bread |
| `buff-momo.webp` | buff steam momo, ten plump hand pleated round white steamed Nepali buffalo dumplings arranged around a small bowl of orange tomato sesame chutney, on a simple speckled off-white ceramic plate, a few coriander leaves |
| `jhol-momo.webp` | Nepali chicken jhol momo, pale pleated crescent dumplings partially submerged in a pool of orange soupy tomato and sesame achar, sprigs of coriander and a little red chili oil, a shallow off-white hand thrown ceramic bowl |
| `veg-kothey.webp` | Nepali vegetable kothey momo, pan fried crescent pleated dumplings with crispy golden brown bases, a small dipping bowl of red tomato chutney on one side of a dark stoneware plate, green onion garnish |
| `samay-baji.webp` | authentic Newari samay baji khaja set arranged neatly on a round hammered brass plate, white beaten rice flakes (chiura), small piles of black soybeans and tiny dried fish, seared dark buffalo choila, ginger, potato pickle, halved boiled egg, greens and bara lentil cake |
| `bara.webp` | Newari wo or bara, two overlapping small round thick pan fried dark brown black lentil pancakes with crispy edges, garnished with chopped green onion, fresh tomato achaar in small bowl on the same brass plate, no egg |
| `chatamari.webp` | one Newari egg chatamari, a single round thin rice flour crepe with crinkly crisp lacy edges, cooked minced buffalo meat, chopped onion and tomato, coriander and a fried egg sunny side up in the center on a steel plate |
| `buff-choila.webp` | Newari buff choila, a pile of irregular dark chargrilled cubed buffalo meat tossed in brick-red mustard oil and chilli, roasted garlic, chopped green garlic shoots, fenugreek seeds and raw red onion slivers on a traditional leaf plate |
| `mutton-sekuwa.webp` | Nepali mutton sekuwa, smoky spiced grilled goat meat chunks with charred edges threaded on thin metal skewers laid across a black ceramic plate with lime wedge and raw sliced red onion |
| `chicken-sadheko.webp` | Nepali chicken sadheko, a tossed salad of hand-torn grilled chicken strips with slivers of red onion, sliced green chilli, chopped tomato, fresh cilantro, lemon and orange mustard oil, on a rustic ceramic plate |
| `aloo-tama.webp` | traditional Nepali aloo tama bodi, soupy turmeric potato curry with visible strips of bamboo shoots, black eyed peas, coriander and potatoes served in a brass bowl |
| `mutton-curry.webp` | Nepali khasiko masu, bone-in goat curry in rich deep red brown onion and tomato gravy with coriander leaves on top, in a small hammered copper serving bowl |
| `paneer-peas.webp` | Nepali matar paneer, generous cubes of white paneer and bright green peas in spiced tomato onion gravy, cilantro garnish, in a copper serving bowl |
| `veg-chowmein.webp` | Nepali street style veg chow mein stir fried thin golden noodles with shredded cabbage, sliced green capsicum, carrots and spring onions tossed in a wok, on an ivory ceramic plate |
| `chicken-chowmein.webp` | Nepali chicken chow mein, slightly smoky brown stir-fried noodles with strips of seared chicken breast, cabbage, carrots, spring onions, onions and bell pepper, served on a matte black plate |
| `thukpa.webp` | Nepali chicken thukpa, long thin noodles in golden orange broth topped with shredded chicken, julienned carrot, leafy bok choy, fresh coriander, spring onion and chili oil in a deep blue-grey bowl |
| `sel-roti.webp` | Nepali breakfast of two overlapping golden brown homemade sel roti, large thin irregular rings of deep-fried grainy rice batter with a very wide hole in each, accompanied by a small portion of spicy turmeric potato achar on a brass plate |
| `puri-tarkari.webp` | Nepali puri tarkari breakfast. Three puffed fried round golden whole wheat puris alongside a small metal bowl of potato and chickpea curry and a spoonful of bright orange pickle on a stainless steel plate |
| `chana-anda.webp` | Nepali chana anda breakfast, dry spiced black chickpeas, fine chopped onion and fresh coriander with a hard boiled egg cut in half on a simple round enamel plate |
| `chatpate.webp` | Nepali street chatpate in a folded leaf bowl. Colourful fluffy puffed rice mixed with crunchy broken wai wai noodles, peanuts, chilli, tomato, onion, cucumber, potato cubes, lemon and fresh coriander |
| `pani-puri.webp` | Nepali pani puri. Six crisp hollow little golden semolina shells with small openings on top filled with spiced potato and chickpeas, served with a small bowl of green mint tamarind water on a steel plate |
| `aloo-sadheko.webp` | Nepali aloo sadheko. Large boiled potato chunks dressed in ground toasted sesame seeds, mustard oil, fenugreek seeds, lemon, fresh coriander and green chili on a small charcoal plate |
| `gundruk.webp` | Nepali gundruk ko achar, finely chopped dark greenish brown strands of dried fermented leafy greens mixed with chopped red tomato, green chilies, sliced red onion and mustard oil, in a small earthen bowl |
| `saag.webp` | Nepali rayo ko saag, chopped deep green wilted mustard leaves stir fried with sliced garlic and dried red chilli flakes, in a small brass serving bowl |
| `jeera-rice.webp` | Nepali jeera rice, steamed long grain basmati rice speckled with toasted whole cumin seeds and a couple of coriander leaves in a shallow brushed copper serving bowl |
| `yomari.webp` | Newari yomari. Two plump white steamed rice flour dumplings shaped like teardrops with long curled pointed tails. One split open to reveal a dark molten chaku molasses and sesame filling, served on a leaf-lined ceramic plate |
| `juju-dhau.webp` | Bhaktapur juju dhau, thick creamy white set buffalo milk yogurt in a small wide shallow reddish terracotta bowl with a delicate pale caramel cream skin, no garnish |
| `kheer.webp` | Nepali kheer, creamy rice pudding with visible rice grains, toasted slivers of almonds, cashew nuts and a few raisins on top, in a small brass dessert bowl |
| `chiya.webp` | a single clear small ribbed tea glass of steaming caramel brown Nepali milk tea (masala chiya) on a saucer. Cardamom pods beside the glass. Frame the whole glass at a low three-quarter angle |
| `lemon-tea.webp` | one clear handled glass cup of hot amber lemon ginger tea with a thin lemon wheel floating on top, small slices of fresh ginger beside it, warm backlight, low three quarter angle |
| `black-tea.webp` | one small clear tapered glass of deep translucent reddish brown Nepali black tea without milk on a simple brass saucer, gentle steam, low three-quarter angle, no lemon or garnish |
| `lassi.webp` | a single chilled tall tumbler filled with creamy white sweet Nepali lassi, frothy top with chopped cashew nuts and raisins, a few condensation droplets, whole glass centered, low three-quarter angle |
| `lemon-soda.webp` | one clear tall glass of fresh sparkling Nepali kagati soda with ice, thin lime rounds, fresh mint and visible tiny bubbles, condensation on glass, whole drink centered, low three quarter angle |
| `mohi.webp` | one brushed silver metal tumbler of pale white Nepali salted buttermilk (mohi), a tiny pinch of crushed toasted cumin on frothy surface, low angle, whole glass centered, a traditional copper pitcher out of focus behind |
