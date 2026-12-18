import JoinQr from './JoinQr'

const STEPS = ['Point your phone camera at the code', 'Pick a name, real or silly', 'Post to the wall and smash in the joust']

/** The big "how to join" block: the check-in QR, large, beside three short steps. */
export default function JoinPrompt({ title = 'Check in and joust' }) {
  return (
    <div className="joinprompt">
      <JoinQr className="qr joinprompt-qr" />
      <div>
        <h1>{title}</h1>
        <ol>{STEPS.map((s, i) => <li key={s} style={{ '--i': i }}><b>{i + 1}</b>{s}</li>)}</ol>
        <p className="joinprompt-note">Or scan the flyer under the screen. No app, no sign-in required.</p>
        <p className="joinprompt-note joinprompt-slack">New to Napa Next? Join the Slack at <b>join.napanext.co</b></p>
      </div>
    </div>
  )
}
