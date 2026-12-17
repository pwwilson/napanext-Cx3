import JoinQr from './JoinQr'

const STEPS = ['Point your phone camera at the code', 'Pick a name, real or silly', 'Post to the wall and smash in the joust']

/** The big "how to join" block: a large QR beside three short steps. Without a code (rehearsal) the tile says so. */
export default function JoinPrompt({ code, title = 'Get on the screen' }) {
  return (
    <div className="joinprompt">
      {code
        ? <JoinQr code={code} className="qr joinprompt-qr" />
        : <span className="qr joinprompt-qr placeholder">The join code shows here on the venue screen</span>}
      <div>
        <h1>{title}</h1>
        <ol>{STEPS.map((s, i) => <li key={s} style={{ '--i': i }}><b>{i + 1}</b>{s}</li>)}</ol>
        <p className="joinprompt-note">No app. No sign-in. Ten seconds.</p>
      </div>
    </div>
  )
}
