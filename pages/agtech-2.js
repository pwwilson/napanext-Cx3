import AgTechCard from '../components/AgTechCard'

// The second AgTech card: two Napa dates from the same Alliance listings, in Patrick's layout.
const GROUPS = [
  ['NAPA NEXT  /  HOLIDAY GATHERING', 'AgTech opportunities', 'From the California AgTech Alliance’s events & open calls'],
  ['NAPA WORKFORCE', 'JAN. 13 TO 15', 'Welding', 'Boot Camp', 'Three hands-on days for farmworkers.', 'Napa Valley Farmworker Foundation'],
  ['NAPA NETWORKING', 'FEB. 18  ·  5:30 PM', 'Business', 'After Hours', 'An after-work mixer for Napa businesses.', 'Napa Chamber of Commerce'],
  ['Find details and more open calls', 'calagtechalliance.org/events-opportunities', 'QR code'],
]

export default function AgTechTwo() {
  return <AgTechCard src="/live/agtech-card-2.svg" groups={GROUPS} title="AgTech opportunities in Napa · Napa Next" />
}
