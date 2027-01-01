// Boss B — the owner's mother, the institute's lead consultant.
// Her WhatsApp is 09129147988 local = +234 912 914 7988 international.
// (v1.4.90: the old +234 703 736 7480 line shown before was NOT her number.)
export const BOSSB_WHATSAPP = '2349129147988';
export const BOSSB_PHONE_DISPLAY = '+234 912 914 7988';

// The DamzD WhatsApp bot's Render service — bookings POST straight into it
// (POST /api/book) and it alerts Boss B on WhatsApp the moment one lands,
// then auto-replies the booker with her message. If the Render URL ever
// changes, this one line is the only thing to touch.
// (v1.4.94 site: the old damzd.onrender.com URL answers 404 on everything —
// it is NOT the bot. The live service with the /api/book CORS headers is
// damzd-bot.onrender.com; every booking "network error" died right here.)
export const BOT_API_URL = 'https://damzd-bot.onrender.com';
