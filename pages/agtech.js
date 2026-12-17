import AgTechCard from '../components/AgTechCard'

// Patrick's AgTech card (Dec 16, revised Dec 17 with the UC Davis I-Corps call), kept exactly as designed.
const GROUPS = [
  ['NAPA NEXT  /  HOLIDAY GATHERING', 'AgTech opportunities', 'From the California AgTech Alliance’s events & open calls'],
  ['COMPETITION', 'APPLY BY DEC. 31', 'Small Farm', 'Innovation Challenge', 'Ideas and tools that help small farms.', 'Community Alliance with Family Farmers'],
  ['STARTUP PROGRAM', 'APPLY BY JAN. 14', 'UC Davis I-Corps', 'Customer Discovery', 'Free training to test who’d use your idea.', 'UC Davis Venture Catalyst'],
  ['Find details and more open calls', 'calagtechalliance.org/events-opportunities', 'QR code'],
]

export default function AgTech() {
  return <AgTechCard src="/live/agtech-card.svg" groups={GROUPS} title="AgTech opportunities · Napa Next" />
}
