// PORSHA'S POTS AND PANS CATERING — SOUL LOG ADDITIONS
// Self-applying extension: load AFTER content.js, BEFORE app.js.
// Mutates window.BIBLE in place. Additive only — nothing here redefines
// or replaces anything that already exists.
// Genie: Lakeema Hendricks. The book is the SOUL LOG — never "Bible".

(function () {
  var B = window.BIBLE;
  if (!B) return;

  // 1. NEW LOGO SHEETS 37-84 — 48 sheets, 4 logos each (192 logos)
  B.logoSheets.push(
    { sheet: 37, image: "assets/logo-sheet-37.webp", logos: ["Sunday Best", "Cast Iron Classic", "Golden Skillet", "Sweet Tea Social"] },
    { sheet: 38, image: "assets/logo-sheet-38.webp", logos: ["Church Hat Rose", "Grandma's Apron", "Cornbread Crown", "Peach Cobbler Pink"] },
    { sheet: 39, image: "assets/logo-sheet-39.webp", logos: ["Smoke & Soul", "Brisket & Gold", "Collard Crown", "Mac Attack"] },
    { sheet: 40, image: "assets/logo-sheet-40.webp", logos: ["Food Truck Fiesta", "Rolling Kitchen", "Street Eats Pink", "Curbside Queen"] },
    { sheet: 41, image: "assets/logo-sheet-41.webp", logos: ["Bayou Bubblegum", "Creole Crown", "Gumbo Gold", "Jazz Skillet"] },
    { sheet: 42, image: "assets/logo-sheet-42.webp", logos: ["Soulful Sunday", "Family Reunion", "Reunion Table", "Heritage Plate"] },
    { sheet: 43, image: "assets/logo-sheet-43.webp", logos: ["Pink Apron Club", "Chef's Kiss", "Simmer & Shine", "Taste of Home"] },
    { sheet: 44, image: "assets/logo-sheet-44.webp", logos: ["Golden Hour Grill", "Sunset Supper", "Porch Light", "Backyard Feast"] },
    { sheet: 45, image: "assets/logo-sheet-45.webp", logos: ["Velvet Skillet", "Satin Apron", "Pearl Onion", "Diamond Diner"] },
    { sheet: 46, image: "assets/logo-sheet-46.webp", logos: ["Honey Glazed", "Butter Love", "Sugar Rush", "Syrup & Soul"] },
    { sheet: 47, image: "assets/logo-sheet-47.webp", logos: ["Neon Plate", "Midnight Snack", "Late Night Bite", "After Dark Diner"] },
    { sheet: 48, image: "assets/logo-sheet-48.webp", logos: ["Garden Party", "Fresh Picked", "Farm to Truck", "Green Soul"] },
    { sheet: 49, image: "assets/logo-sheet-49.webp", logos: ["Carnival Queen", "Festival Flame", "Mardi Gras Magic", "Parade Plate"] },
    { sheet: 50, image: "assets/logo-sheet-50.webp", logos: ["Winter Warmth", "Holiday Ham", "Christmas Kitchen", "New Year Noodles"] },
    { sheet: 51, image: "assets/logo-sheet-51.webp", logos: ["Spring Bloom", "Easter Brunch", "Blossom & Butter", "Garden Tea"] },
    { sheet: 52, image: "assets/logo-sheet-52.webp", logos: ["Summer Sizzle", "BBQ Bliss", "Picnic Pink", "Lemonade Stand"] },
    { sheet: 53, image: "assets/logo-sheet-53.webp", logos: ["Fall Harvest", "Pumpkin Spice Soul", "Harvest Moon", "Autumn Apron"] },
    { sheet: 54, image: "assets/logo-sheet-54.webp", logos: ["Ocean Soul", "Catfish Crown", "Seafood Social", "Gulf & Gold"] },
    { sheet: 55, image: "assets/logo-sheet-55.webp", logos: ["Vegan Soul", "Plant Power", "Green Goddess", "Garden Greens"] },
    { sheet: 56, image: "assets/logo-sheet-56.webp", logos: ["Dessert First", "Sweet Tooth", "Cake Queen", "Pie Palace"] },
    { sheet: 57, image: "assets/logo-sheet-57.webp", logos: ["Coffee & Cream", "Morning Magic", "Brunch Babe", "Sunrise Skillet"] },
    { sheet: 58, image: "assets/logo-sheet-58.webp", logos: ["Taco Soul", "Fiesta Flame", "Salsa & Soul", "Spice Route"] },
    { sheet: 59, image: "assets/logo-sheet-59.webp", logos: ["Pasta & Love", "Noodle Queen", "Sauce Boss", "Italian Soul"] },
    { sheet: 60, image: "assets/logo-sheet-60.webp", logos: ["Crown Jewel", "The Big Pot", "Porsha's Pride", "Legacy & Love"] },
    { sheet: 61, image: "assets/logo-sheet-61.webp", logos: ["Sunday Morning", "Church Bells", "Gospel Gold", "Praise & Plates"] },
    { sheet: 62, image: "assets/logo-sheet-62.webp", logos: ["Soul Train", "Groove Kitchen", "Funky Skillet", "Disco Diner"] },
    { sheet: 63, image: "assets/logo-sheet-63.webp", logos: ["Mardi Gras Beads", "Bourbon Street", "French Quarter", "Jazz Brunch"] },
    { sheet: 64, image: "assets/logo-sheet-64.webp", logos: ["Harvest Table", "Cornbread & Collards", "Field & Feast", "Country Soul"] },
    { sheet: 65, image: "assets/logo-sheet-65.webp", logos: ["Pink Lemonade", "Strawberry Soul", "Berry Sweet", "Cherry Blossom"] },
    { sheet: 66, image: "assets/logo-sheet-66.webp", logos: ["Chocolate Love", "Cocoa Queen", "Fudge & Gold", "Sweet Surrender"] },
    { sheet: 67, image: "assets/logo-sheet-67.webp", logos: ["Spicy Mama", "Hot Sauce Hero", "Pepper Pot", "Chili Queen"] },
    { sheet: 68, image: "assets/logo-sheet-68.webp", logos: ["Ocean Breeze", "Seaside Soul", "Coastal Kitchen", "Beachside Bites"] },
    { sheet: 69, image: "assets/logo-sheet-69.webp", logos: ["Mountain Soul", "Cabin Kitchen", "Campfire Cookout", "Smoky Mountain"] },
    { sheet: 70, image: "assets/logo-sheet-70.webp", logos: ["City Lights", "Downtown Diner", "Uptown Eats", "Memphis Nights"] },
    { sheet: 71, image: "assets/logo-sheet-71.webp", logos: ["Golden Spoon", "Silver Skillet", "Copper Pot", "Iron & Gold"] },
    { sheet: 72, image: "assets/logo-sheet-72.webp", logos: ["Honey Bee", "Sweet as Honey", "Bee Kind", "Golden Honey"] },
    { sheet: 73, image: "assets/logo-sheet-73.webp", logos: ["Flower Power", "Daisy Diner", "Rose & Thyme", "Lavender Love"] },
    { sheet: 74, image: "assets/logo-sheet-74.webp", logos: ["Star Power", "Shining Star", "Bright Lights", "Superstar Chef"] },
    { sheet: 75, image: "assets/logo-sheet-75.webp", logos: ["Heart & Soul", "Love on a Plate", "Made with Love", "Soul Kisses"] },
    { sheet: 76, image: "assets/logo-sheet-76.webp", logos: ["Royal Feast", "Queen's Table", "King's Plate", "Castle Kitchen"] },
    { sheet: 77, image: "assets/logo-sheet-77.webp", logos: ["Island Soul", "Tropical Treat", "Caribbean Queen", "Coconut & Lime"] },
    { sheet: 78, image: "assets/logo-sheet-78.webp", logos: ["Breakfast Club", "Morning Glory", "Early Bird", "Sunrise Cafe"] },
    { sheet: 79, image: "assets/logo-sheet-79.webp", logos: ["Midnight Magic", "Starry Night", "Moonlight Menu", "Dream Diner"] },
    { sheet: 80, image: "assets/logo-sheet-80.webp", logos: ["Comfort Zone", "Cozy Kitchen", "Warm & Wonderful", "Home Sweet Home"] },
    { sheet: 81, image: "assets/logo-sheet-81.webp", logos: ["Fiesta Time", "Party Plate", "Celebration Station", "Joyful Table"] },
    { sheet: 82, image: "assets/logo-sheet-82.webp", logos: ["Fresh & Fabulous", "Crisp & Clean", "Light & Lovely", "Pure & Simple"] },
    { sheet: 83, image: "assets/logo-sheet-83.webp", logos: ["Bold & Beautiful", "Fierce Food", "Fearless Flavor", "Brave Bites"] },
    { sheet: 84, image: "assets/logo-sheet-84.webp", logos: ["Porsha's World", "The Soul Log", "Lakeema's Genie", "Forever Porsha"] }
  );

  // 2. NEW QUESTIONS — 90 total, 10 per chapter, numbering continues
  // ch1: q19-q28 | ch2: q17-q26 | ch3: q17-q26 | ch4: q16-q25
  // ch5: q15-q24 | ch6: q19-q28 | ch7: q16-q25 | ch8: q15-q24 | ch9: q15-q24
  B.chapters[0].questions.push(
    { key: "ch1_q19", text: "If your business had a birthday, what day would we celebrate — and how would you want to celebrate it?", chips: null },
    { key: "ch1_q20", text: "What's a hard day in this business that taught you something you still carry?", chips: null },
    { key: "ch1_q21", text: "Who is the first person you call when something good happens with the business?", chips: null },
    { key: "ch1_q22", text: "What did cooking save you from, or carry you through?", chips: null },
    { key: "ch1_q23", text: "If a little girl in Memphis asked you how to start, what would you tell her first?", chips: null },
    { key: "ch1_q24", text: "What part of your story have you never told anybody about the business — the part that deserves to be heard?", chips: null },
    { key: "ch1_q25", text: "Pick the feeling you want people to carry away after eating your food.", chips: ["Loved", "Full and happy", "Proud of Memphis", "Like family", "Ready to come back", "Blessed"] },
    { key: "ch1_q26", text: "What does a perfect day in Porsha's kitchen look like, start to finish?", chips: null },
    { key: "ch1_q27", text: "Is there a dish that tastes like a memory — somebody's kitchen, somebody's hug? Tell me about it.", chips: null },
    { key: "ch1_q28", text: "When you hear the name Pots and Pans Catering out loud, what do you want people to picture?", chips: null }
  );
  B.chapters[1].questions.push(
    { key: "ch2_q17", text: "What's the dish you could cook in your sleep — the one your hands just know?", chips: null },
    { key: "ch2_q18", text: "How spicy is Porsha spicy? Should the menu warn people, or let them find out?", chips: null },
    { key: "ch2_q19", text: "What do you put in your mac and cheese that makes people ask for the recipe?", chips: null },
    { key: "ch2_q20", text: "Tell me about your fried chicken — the crunch, the seasoning, the way you know it's done.", chips: null },
    { key: "ch2_q21", text: "Do you have a dish that only comes out for special people or special days?", chips: null },
    { key: "ch2_q22", text: "What's your favorite thing to cook for YOURSELF after a long day at the truck?", chips: null },
    { key: "ch2_q23", text: "Which sides go together like they were born together on a Porsha plate?", chips: ["Mac & cheese + greens", "Yams + cornbread", "Black-eyed peas + rice", "Cabbage + cornbread", "All of them together"] },
    { key: "ch2_q24", text: "What dessert disappears fastest — the one you can never make enough of?", chips: null },
    { key: "ch2_q25", text: "Is there a drink you serve that people come back just for?", chips: null },
    { key: "ch2_q26", text: "If you could add one brand-new dish to the menu tomorrow, what would it be — and what would you name it?", chips: null }
  );
  B.chapters[2].questions.push(
    { key: "ch3_q17", text: "What would a fair price look like for a plate that feeds a grown man twice?", chips: null },
    { key: "ch3_q18", text: "Do you want a kids' price — a little plate for little appetites?", chips: null },
    { key: "ch3_q19", text: "How do you want to handle big orders — half now, half later, or all up front?", chips: null },
    { key: "ch3_q20", text: "Should there be a Sunday family special — one price, the whole table fed?", chips: null },
    { key: "ch3_q21", text: "What does a catering deposit look like to you — how much holds the date?", chips: null },
    { key: "ch3_q22", text: "Would you want a tip jar at the truck, or a tip line on the order form?", chips: null },
    { key: "ch3_q23", text: "What costs more than people think — the part of cooking nobody sees on the plate?", chips: null },
    { key: "ch3_q24", text: "If a church or a school can't pay full price, how do you want to handle that?", chips: null },
    { key: "ch3_q25", text: "Would a monthly meal plan work — families paying once and eating all month?", chips: null },
    { key: "ch3_q26", text: "What's the first thing you'd do with a really big catering check — pay something off, buy something, save it, celebrate?", chips: null }
  );
  B.chapters[3].questions.push(
    { key: "ch4_q16", text: "What does the inside of your dream truck look like — where does everything go?", chips: null },
    { key: "ch4_q17", text: "Where's the best lunch crowd in Memphis — the corner everybody already knows?", chips: null },
    { key: "ch4_q18", text: "Do you want a regular weekly schedule — same spots, same days, so folks can find you?", chips: null },
    { key: "ch4_q19", text: "What should the menu board look like — big pictures, chalk, neon, all of it?", chips: null },
    { key: "ch4_q20", text: "Should the truck have a name of its own, or is it just Porsha's Pots and Pans rolling?", chips: null },
    { key: "ch4_q21", text: "What do you do when the line gets long — how do you keep folks happy while they wait?", chips: null },
    { key: "ch4_q22", text: "Picture the storefront's front door — what does somebody see the second they walk in?", chips: null },
    { key: "ch4_q23", text: "Would you want outdoor tables — a little porch where folks can sit and eat slow?", chips: null },
    { key: "ch4_q24", text: "What happens on a holiday — is the truck out, or is the kitchen closed for family?", chips: null },
    { key: "ch4_q25", text: "If the truck could talk, what would it say to the people walking past?", chips: null }
  );
  B.chapters[4].questions.push(
    { key: "ch5_q15", text: "What's the sweetest event you ever catered — the one that still makes you smile?", chips: null },
    { key: "ch5_q16", text: "How do you want a bride to feel when she tastes your food for the first time?", chips: null },
    { key: "ch5_q17", text: "What's in a Porsha birthday party package — the food, the cake, the whole thing?", chips: null },
    { key: "ch5_q18", text: "Would you cater a baby shower, a graduation, a homecoming — what parties are yours?", chips: null },
    { key: "ch5_q19", text: "How many people is too many — or is there no such thing at Porsha's table?", chips: null },
    { key: "ch5_q20", text: "Do you stay and serve at events, or drop the pans and let the family take it from there?", chips: null },
    { key: "ch5_q21", text: "What do you need from a customer before the big day — a head count, a deposit, a tasting?", chips: null },
    { key: "ch5_q22", text: "What's the one dish that HAS to be at every Porsha wedding?", chips: null },
    { key: "ch5_q23", text: "Would you want a photo wall at events — Porsha's table, the happy people, the empty pans?", chips: null },
    { key: "ch5_q24", text: "If somebody books you a year ahead, what do you promise them — and what do you ask for in return?", chips: null }
  );
  B.chapters[5].questions.push(
    { key: "ch6_q19", text: "Which of the new logo sheets — Sunday Best, Mac Attack, Neon Plate, all of them — feels most like you?", chips: null },
    { key: "ch6_q20", text: "Should your logo have a pot, a pan, a crown, or all three? What belongs in it?", chips: null },
    { key: "ch6_q21", text: "Pick the pink — soft and sweet, or bold and loud?", chips: ["Soft bubblegum", "Hot pink", "Dusty rose", "Pink with gold"] },
    { key: "ch6_q22", text: "What should your crew's aprons say — your name, a saying, a picture?", chips: null },
    { key: "ch6_q23", text: "Should the truck wrap and the logo match exactly, or is the truck allowed to be wilder?", chips: null },
    { key: "ch6_q24", text: "Is there a color you love that nobody has put in your brand yet?", chips: null },
    { key: "ch6_q25", text: "What would a Porsha sticker look like — the one people stick on their fridge and their car?", chips: null },
    { key: "ch6_q26", text: "Should your face be on the menu, the truck, the website — all three, or just one?", chips: null },
    { key: "ch6_q27", text: "What does 'Sunday Best' look like as a brand — the clothes, the colors, the feeling?", chips: null },
    { key: "ch6_q28", text: "If you could only keep ONE logo from all three hundred thirty-six, which one would it be — and why that one?", chips: null }
  );
  B.chapters[6].questions.push(
    { key: "ch7_q16", text: "Who's your loudest cheerleader — the one telling everybody about your food?", chips: null },
    { key: "ch7_q17", text: "What do you want a first-time customer to hear from you when they walk up?", chips: null },
    { key: "ch7_q18", text: "Should regulars get a card, a stamp, a name on the wall — how do you honor them?", chips: null },
    { key: "ch7_q19", text: "What's the best review you ever got — the words you still remember?", chips: null },
    { key: "ch7_q20", text: "How do you want people to order — call, text, walk up, all of it?", chips: null },
    { key: "ch7_q21", text: "Would you want a Porsha's Pots and Pans fan page — a place where customers post their plates?", chips: null },
    { key: "ch7_q22", text: "Who taught you how to treat people — the kindness customers feel at your window?", chips: null },
    { key: "ch7_q23", text: "What do the kids call you at the truck — Miss Porsha, Auntie, Chef?", chips: null },
    { key: "ch7_q24", text: "If a customer is having a hard day, what does Porsha do — a little extra, a kind word, a free taste?", chips: null },
    { key: "ch7_q25", text: "Who should be the first face on your website's community wall?", chips: null }
  );
  B.chapters[7].questions.push(
    { key: "ch8_q15", text: "Should the website have a truck tracker — 'Porsha is HERE today'?", chips: null },
    { key: "ch8_q16", text: "Want an online form where folks can book a tasting before a big event?", chips: null },
    { key: "ch8_q17", text: "Should the site show the new sample sites too — Garden Party and Sunday Best Brunch — and which one do you like best?", chips: null },
    { key: "ch8_q18", text: "What photos are missing from the site — the ones you wish somebody had taken?", chips: null },
    { key: "ch8_q19", text: "Should the site have a 'Porsha's Picks' page — your favorite plates, your favorite logos, your favorite days?", chips: null },
    { key: "ch8_q20", text: "Want a little shop on the site — tees, sauce, seasoning, right there next to the menu?", chips: null },
    { key: "ch8_q21", text: "Should the website play music when it opens — or only when somebody presses play?", chips: null },
    { key: "ch8_q22", text: "What should the contact page say — how fast do you answer, and what's the best way to reach you?", chips: null },
    { key: "ch8_q23", text: "Would a calendar on the site help — booked dates, truck days, open dates, all in one place?", chips: null },
    { key: "ch8_q24", text: "If somebody finds your site from another city, what should they know about Memphis and Porsha first?", chips: null }
  );
  B.chapters[8].questions.push(
    { key: "ch9_q15", text: "Wish for the truck — what does it become one day?", chips: null },
    { key: "ch9_q16", text: "Wish for your menu — the dish the whole city knows your name for?", chips: null },
    { key: "ch9_q17", text: "Wish for your family — what does this business give them?", chips: null },
    { key: "ch9_q18", text: "Wish for a day off — a whole day with no pots. What does it look like?", chips: null },
    { key: "ch9_q19", text: "Wish for Memphis — a Porsha's Pots and Pans on every corner, or one perfect place?", chips: null },
    { key: "ch9_q20", text: "Wish for the women coming behind you — what door do you open for them?", chips: null },
    { key: "ch9_q21", text: "Wish for Grandmama — if she could see this book, what would you want her to say?", chips: null },
    { key: "ch9_q22", text: "Wish for the storefront's grand opening — who cuts the ribbon, who eats first?", chips: null },
    { key: "ch9_q23", text: "Wish for ten years from now — what's the headline about Porsha?", chips: null },
    { key: "ch9_q24", text: "One last wish, Porsha — the one you haven't said out loud yet. Say it here.", chips: null }
  );

  // Keep each chapter's count in step with its questions.
  B.chapters.forEach(function (c) { c.count = c.questions.length; });

  // 3. NEW GAMES — 8 new play games, kinds already supported by the engine
  B.games.play.push(
    { name: "Soul Food Quiz", key: "portia_soul_food_quiz", kind: "quiz", data: {
      styles: ["Sunday Dinner Legend", "Truck Line Favorite", "Dessert Royalty", "Sauce Boss"],
      questions: [
        { q: "Sunday dinner is on the table. What do you reach for first?", options: [
          { text: "The fried chicken — crispy, hot, and gone in a minute", style: "Sunday Dinner Legend" },
          { text: "Whatever the truck is serving today — I follow the smell", style: "Truck Line Favorite" },
          { text: "The cobbler. Always the cobbler, before anything else", style: "Dessert Royalty" },
          { text: "The hot sauce bottle — everything needs a little fire", style: "Sauce Boss" } ] },
        { q: "Your dream Porsha plate has how many sides?", options: [
          { text: "Three at least — mac, greens, and yams, no skimping", style: "Sunday Dinner Legend" },
          { text: "Whatever fits on the plate — pile it high", style: "Truck Line Favorite" },
          { text: "Sides are just the warm-up for dessert", style: "Dessert Royalty" },
          { text: "As long as there's sauce for every single bite", style: "Sauce Boss" } ] },
        { q: "Porsha asks you to taste something new. You say:", options: [
          { text: "Yes, ma'am — if Grandmama would approve, I approve", style: "Sunday Dinner Legend" },
          { text: "Only if I can get it from the truck window first", style: "Truck Line Favorite" },
          { text: "Is it sweet? If it's sweet, I'm in", style: "Dessert Royalty" },
          { text: "How hot is it? I want the one that makes me sweat", style: "Sauce Boss" } ] },
        { q: "The line at the truck is long. You:", options: [
          { text: "Wait it out — good food is worth a Sunday wait", style: "Sunday Dinner Legend" },
          { text: "Make friends in line — that's half the fun", style: "Truck Line Favorite" },
          { text: "Order dessert first so it doesn't sell out", style: "Dessert Royalty" },
          { text: "Ask for extra sauce while I wait — and then more sauce", style: "Sauce Boss" } ] }
      ],
      results: {
        "Sunday Dinner Legend": "You are a Sunday Dinner Legend — church clothes, full plates, and everybody at the table. Porsha's Sunday best is your happy place.",
        "Truck Line Favorite": "You are a Truck Line Favorite — you follow the smell, you know the schedule, and the window knows your order.",
        "Dessert Royalty": "You are Dessert Royalty — cobbler first, questions later. Porsha's sweet side is your whole personality, and honestly? Correct.",
        "Sauce Boss": "You are a Sauce Boss — mild is not in your vocabulary. Porsha's Pot Sauce was made for people exactly like you."
      }
    } },
    { name: "Dish Memory Match", key: "portia_dish_memory", kind: "memory", data: {
      pairs: 8,
      cards: ["Fried Chicken", "Baked Mac & Cheese", "Collard Greens", "Peach Cobbler", "Catfish Plate", "Banana Pudding", "Cornbread Dressing", "Sweet Potato Pie"]
    } },
    { name: "Secret Recipe Flip Cards", key: "portia_secret_recipe_flip", kind: "flip-cards", data: {
      cards: ["Grandmama's Greens Secret — The greens simmer low and slow with a smoked turkey leg, and the pot liquor is liquid gold — save every drop for the cornbread.", "The Mac & Cheese Rule — Three cheeses, never two, and the top has to bubble golden before it leaves the oven. No shortcuts, no apologies.", "Fried Chicken Crunch — The chicken rests in seasoned buttermilk overnight, and the crust crackles because the oil is hot enough to sing.", "Cobbler Crust Magic — The crust goes on top AND underneath, so every spoonful has crunch and juice together. That's the whole secret.", "Yams Like Candy — Brown sugar, butter, cinnamon, and a little vanilla — candied yams should taste like dessert that showed up early.", "Catfish Fry-Day — Cornmeal, a pinch of cayenne, and oil so hot the fish floats when it's ready. Lemon on the side, always.", "Cornbread Dressing — Day-old cornbread, sage, and love — baked until the edges go crispy and the middle stays soft as a hug.", "Sweet Tea Ceremony — The tea steeps strong, the sugar goes in while it's hot, and it pours over ice so cold it sweats in July.", "Banana Pudding Layers — Vanilla wafers, ripe bananas, and pudding that sets overnight — the top gets meringue or whipped cream, never both, Porsha's house rules.", "Smothered Pork Chop Gravy — The chops brown first, then the gravy builds right in the same pan — onions, love, and patience until it coats the spoon.", "Red Velvet Crown — Cocoa, buttermilk, and that deep red that makes the whole room gasp — cream cheese frosting, thick as a promise.", "The Pot Sauce — Mild or hot, it starts with peppers Porsha picks herself — shake it on everything, and keep a spare bottle in your purse."]
    } },
    { name: "Dessert Wheel", key: "portia_dessert_wheel", kind: "wheel", data: {
      specials: ["Cobbler Sunday — a free scoop with every peach cobbler", "Banana Pudding Monday — $1 off every cup", "Sweet Potato Pie Friday — a free slice with every plate", "Red Velvet Wednesday — two slices for the price of one", "Lemon Pound Cake Day — free coffee with every slice", "Pie Palace Saturday — a whole pie for the family table", "Dessert First Night — order dessert before dinner, get a surprise taste", "Birthday Cobbler Club — a free mini cobbler in your birthday month"]
    } },
    { name: "Catering Would You Rather", key: "portia_catering_would_you_rather", kind: "would-you-rather", data: { rounds: [
      { a: "cater a wedding for 200", b: "cater a family reunion for 200" },
      { a: "serve a church banquet", b: "serve a backyard birthday" },
      { a: "drop off the pans and go", b: "stay and serve the whole night" },
      { a: "cook the same beloved menu every time", b: "invent a new menu for every event" },
      { a: "feed a celebrity's party", b: "feed your whole neighborhood free" },
      { a: "one giant order a month", b: "small orders every single day" },
      { a: "cater in a ballroom", b: "cater in a backyard under the trees" },
      { a: "dessert table that steals the show", b: "main course nobody stops talking about" }
    ] } },
    { name: "Price the Family Pan", key: "portia_price_the_family_pan", kind: "price-it", data: { dishes: [
      { name: "Family Pan of Mac & Cheese", options: ["$40", "$45", "$50", "$55"] },
      { name: "Family Pan of Candied Yams", options: ["$35", "$38", "$42", "$48"] },
      { name: "Whole Sweet Potato Pie", options: ["$18", "$20", "$22", "$25"] },
      { name: "Sunday Family Feast (feeds 10)", options: ["$85", "$95", "$110", "$125"] },
      { name: "Peach Cobbler Pan", options: ["$35", "$40", "$45", "$50"] }
    ] } },
    { name: "Sunday Playlist", key: "portia_sunday_playlist", kind: "playlist", data: { vibes: ["After-church gospel hour", "Mahalia Jackson mornings", "Aretha Franklin anthems", "The Clark Sisters", "Kirk Franklin praise", "Yolanda Adams slow praise", "Old-school quartet harmony", "Sam Cooke soul", "Al Green Memphis smooth", "Anita Baker brunch", "Boyz II Men harmonies", "Shirley Caesar shout"] } },
    { name: "Design Your Storefront", key: "portia_storefront_design", kind: "designer", data: { wraps: ["Bubblegum Pink Storefront", "Royal Purple & Gold", "Kente Sunset", "Cream & Copper Diner", "Heritage Green", "Midnight Neon"], signs: ["Neon script", "Gold crown", "Giant smiling pot", "Grandmama's portrait", "Hand-painted letters", "Light-up marquee"], windows: ["Sunday table display", "Menu board with photos", "Daily special chalkboard", "Blessing board", "Little Pots kids' corner", "Merch rack"], music: ["Gospel mornings", "Classic soul", "Memphis blues", "Two-step party", "Old-school R&B", "Whatever the cook is humming"] } }
  );

  // 4. NEW DISH OPTIONS — 16 more for the dishes pick group (B.picks.dishes.options)
  // Starter prices match the sample sites where the dish already appears.
  B.picks.dishes.options.push(
    { name: "Fried Chicken Plate", price: "$14" },
    { name: "Baked Mac & Cheese", price: "$6" },
    { name: "Collard Greens", price: "$5" },
    { name: "Candied Yams", price: "$6" },
    { name: "Peach Cobbler", price: "$6" },
    { name: "BBQ Rib Plate", price: "$17" },
    { name: "Smothered Pork Chops", price: "$15" },
    { name: "Catfish Plate", price: "$16" },
    { name: "Cornbread Dressing", price: "$5" },
    { name: "Banana Pudding", price: "$5" },
    { name: "Sweet Potato Pie", price: "$5" },
    { name: "Black-Eyed Peas", price: "$5" },
    { name: "Fried Green Tomatoes", price: "$8" },
    { name: "Shrimp & Grits", price: "$15" },
    { name: "Lemon Pound Cake", price: "$6" },
    { name: "Red Velvet Cake", price: "$6" }
  );

  // 5a. NEW TRUCK WRAPS (8) — extra options for B.picks.trucks.options
  B.picks.trucks.options.push("Sunset Strip", "Bubblegum Boulevard", "Kente Cruise", "Neon Nights Ride", "Sunday Best Roll", "Heritage Highway", "Pink Parade", "Midnight Feast Mobile");

  // 5b. NEW SIGNS (8) — extra options for B.picks.signs.options
  B.picks.signs.options.push("Golden Arch Sign", "Neon Pot Sign", "Wooden Soul Sign", "Pink Script Sign", "Church Hat Sign", "Crown Topper", "Chalkboard Special", "Marquee Lights");

  // 5c. NEW TEE SHEETS — 2 sheets, 4 tees each, for B.merch.tees
  B.merch.tees.push(
    { sheet: 4, image: "assets/tee-sheet-4.webp", items: ["Sunday Best Tee", "Golden Skillet Tee", "Soul Food Queen Tee", "Truck Life Tee"] },
    { sheet: 5, image: "assets/tee-sheet-5.webp", items: ["Church Hat Tee", "Mac Attack Tee", "Porsha's Pride Tee", "Legacy Tee"] }
  );

  // 5d. New sample-site pick options (merge into B.picks.sampleSite.options)
  B.picks.sampleSite.options.push("No.6", "No.7");

  // 6. NEW SAMPLE WEBSITES — No. 6 and No. 7
  B.sampleSites.push(
    {
      n: 6,
      name: "Garden Party Catering Site",
      tag: "garden parties/showers/outdoor",
      menu: [
        { section: "Garden Plates", items: [{ name: "Grilled Chicken & Greens", price: "$15" }, { name: "Veggie Soul Plate", price: "$13" }, { name: "Shrimp & Grits", price: "$15" }, { name: "Garden Pasta", price: "$12" }] },
        { section: "Sides & Sweets", items: [{ name: "Fresh Cornbread", price: "$3" }, { name: "Peach Cobbler", price: "$6" }, { name: "Lemon Pound Cake", price: "$6" }, { name: "Sweet Tea", price: "$3" }] },
        { section: "Party Pans", items: [{ name: "Garden Party Pan (feeds 10–12)", price: "$48" }] }
      ],
      note: "Outdoor setups with tents and tables.",
      image: "assets/scene-site-garden.webp"
    },
    {
      n: 7,
      name: "Sunday Best Brunch Site",
      tag: "Sunday brunch/after church",
      menu: [
        { section: "Brunch Plates", items: [{ name: "Chicken & Waffles", price: "$14" }, { name: "Shrimp & Grits", price: "$15" }, { name: "Breakfast Plate", price: "$12" }, { name: "French Toast & Fried Chicken", price: "$13" }] },
        { section: "Sweets & Sips", items: [{ name: "Banana Pudding", price: "$5" }, { name: "Sweet Potato Pie", price: "$5" }, { name: "Peach Cobbler", price: "$6" }, { name: "Sweet Tea", price: "$3" }, { name: "Lemonade", price: "$4" }] },
        { section: "Family Brunch", items: [{ name: "Sunday Best Family Pan", price: "from $45" }] }
      ],
      note: "Sundays after church — come as you are, leave full.",
      image: "assets/scene-site-brunch.webp"
    }
  );

  // 7. DISH GALLERY — 12 dishes with image and starter price
  B.dishGallery = [
    { name: "Fried Chicken Plate", image: "assets/scene-dish-fried-chicken.webp", price: "$14" },
    { name: "Baked Mac & Cheese", image: "assets/scene-dish-mac-cheese.webp", price: "$6" },
    { name: "Collard Greens", image: "assets/scene-dish-collards.webp", price: "$5" },
    { name: "Candied Yams", image: "assets/scene-dish-candied-yams.webp", price: "$5" },
    { name: "Peach Cobbler", image: "assets/scene-dish-peach-cobbler.webp", price: "$6" },
    { name: "BBQ Rib Plate", image: "assets/scene-dish-bbq-ribs.webp", price: "$17" },
    { name: "Shrimp & Grits", image: "assets/scene-dish-shrimp-grits.webp", price: "$15" },
    { name: "Sweet Potato Pie", image: "assets/scene-dish-sweet-potato-pie.webp", price: "$5" },
    { name: "Banana Pudding", image: "assets/scene-dish-banana-pudding.webp", price: "$5" },
    { name: "Smothered Pork Chops", image: "assets/scene-dish-smothered-chops.webp", price: "$15" },
    { name: "Cornbread Dressing", image: "assets/scene-dish-cornbread-dressing.webp", price: "$5" },
    { name: "Red Velvet Cake", image: "assets/scene-dish-red-velvet.webp", price: "$6" }
  ];

  // 8. Keep the meta totals and footer in step with the growth.
  B.meta.totalQuestions = 230;
  B.meta.totalLogos = 336;
  B.meta.totalGames = 26;
  B.footer = "230 questions, one genie — Lakeema Hendricks — and one Porsha — and three hundred thirty-six logos with Porsha's name on them.";
})();
