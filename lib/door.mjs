// The flyer door. The printed event flyer's QR opens the join page; while an event's door is open,
// anyone arriving that way can join with just a name. Outside those hours the rotating room code still works.
// Kept in its own file so pages can read the link without the server code.

/** The link printed on the flyers. The website sends flyer scans on to FLYER_JOIN. Screen slides show this same link. */
export const FLYER_URL = 'https://napanext.co/e/9rMuk5fwJL?rsvp=1#src=flyer'
export const FLYER_JOIN = 'https://live.napanext.co/join#src=flyer'
/** What the screen's QR opens. It goes straight to check-in, so the screen never depends on the website's redirect.
    Set it to FLYER_URL to make the screen's code identical to the printed one. */
export const SCREEN_QR = FLYER_JOIN

export const DOORS = [
  { name: 'Holiday Gathering 2026', from: Date.parse('2026-12-17T10:00:00-08:00'), to: Date.parse('2026-12-18T01:00:00-08:00') },
]
export const doorOpen = now => DOORS.find(d => now >= d.from && now < d.to) || null
