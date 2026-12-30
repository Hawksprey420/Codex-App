import FirebaseLogin from './firebase-login'
import Workspace from './workspace'

export default function LoginPage() {
  return process.env.CODEX_AUTH_MODE === 'workspace' ? <Workspace /> : <FirebaseLogin />
}
