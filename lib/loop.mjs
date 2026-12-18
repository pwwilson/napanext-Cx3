// The screen's default playlist. Its own file so pages can read it without the server code.
// FrAIday Quick Cuts are spread through the loop, with live cards between them and a join card
// before the first live card and again near the end, so the QR is never far away. The two AgTech
// cards sit in different halves, with a Quick Cut between them. The joust cuts in about
// every ten minutes on the venue screen. Videos play muted and without captions.
const JOIN = { title: 'Check in', kind: 'page', url: '/join-card', seconds: 14 }
const SPONSORS = { title: 'Thank you to our wine sponsors', kind: 'page', url: '/sponsors', seconds: 16 }
const CUT = 'https://assets.napanext.co/fraiday'
export const DEFAULT_LOOP = [
  { title: 'FrAIday Quick Cut · Dec 11', kind: 'video', url: `${CUT}/2026-12-11/video-82d4b68cd32c/FrAIday-2026-12-11-quick-cut-720.mp4` },
  JOIN,
  { title: 'Who’s here', kind: 'page', url: '/tally', seconds: 25 },
  { title: 'AgTech opportunities', kind: 'page', url: '/agtech', seconds: 14 },
  { title: 'FrAIday Quick Cut · Dec 4', kind: 'video', url: `${CUT}/2026-12-04/fraiday-2026-12-04-final-720.mp4` },
  { title: 'Coming up', kind: 'page', url: '/coming-up', seconds: 25 },
  { title: 'AgTech in Napa', kind: 'page', url: '/agtech-2', seconds: 14 },
  SPONSORS,
  JOIN,
  { title: 'FrAIday Quick Cut · Nov 27', kind: 'video', url: `${CUT}/2026-11-27/fraiday-2026-11-27-720.mp4` },
]

// The same night from the venue laptop: 1080p masters read from public/local/ (not in the repo), newest
// Quick Cut first, a card or two between every cut. A missing file is skipped. Built only into a local
// presentation copy (NEXT_PUBLIC_LOCAL_LOOP=1).
const LOCAL = '/local'
export const LOCAL_LOOP = [
  { title: 'FrAIday Quick Cut · Dec 18', kind: 'video', url: `${LOCAL}/quick-cut-2026-12-18.mp4` },
  JOIN,
  { title: 'Who’s here', kind: 'page', url: '/tally', seconds: 25 },
  { title: 'AgTech opportunities', kind: 'page', url: '/agtech', seconds: 14 },
  { title: 'FrAIday Quick Cut · Dec 11', kind: 'video', url: `${LOCAL}/quick-cut-2026-12-11.mp4` },
  { title: 'Coming up', kind: 'page', url: '/coming-up', seconds: 25 },
  JOIN,
  { title: 'FrAIday Quick Cut · Dec 4', kind: 'video', url: `${LOCAL}/quick-cut-2026-12-04.mp4` },
  { title: 'AgTech in Napa', kind: 'page', url: '/agtech-2', seconds: 14 },
  SPONSORS,
  JOIN,
  { title: 'FrAIday Quick Cut · Nov 27', kind: 'video', url: `${LOCAL}/quick-cut-2026-11-27.mp4` },
]

// Standing rule (Patrick, Dec 17): never more than one QR code on screen at a time. These cards carry their
// own code, so the screen's bar drops its QR while they show. Add any new card with a QR here.
// "Who's here" also shows one, but only while nobody has checked in; the screen handles that case.
export const OWN_QR = new Set(['/join-card', '/sponsors', '/agtech', '/agtech-2'])
