import { FirebaseError } from 'firebase/app'

/** Mensagens de erro do Firebase Auth em português. */
export function authErrorMessage(err: unknown): string {
  const code = err instanceof FirebaseError ? err.code : ''
  switch (code) {
    case 'auth/invalid-email':
      return 'Esse email não parece válido.'
    case 'auth/missing-password':
      return 'Escreve a palavra-passe.'
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email ou palavra-passe errados.'
    case 'auth/email-already-in-use':
      return 'Já existe uma conta com esse email. Entra com ela ou recupera a palavra-passe.'
    case 'auth/weak-password':
    case 'auth/password-does-not-meet-requirements':
      return 'A palavra-passe é demasiado fraca: usa 10 ou mais caracteres, com letras e números.'
    case 'auth/requires-recent-login':
      return 'Por segurança, volta a escrever a palavra-passe atual.'
    case 'auth/expired-action-code':
      return 'Este link já expirou. Pede um novo.'
    case 'auth/invalid-action-code':
      return 'Este link já foi usado ou não é válido. Pede um novo.'
    case 'auth/too-many-requests':
      return 'Demasiadas tentativas. Espera um pouco e tenta outra vez.'
    case 'auth/network-request-failed':
      return 'Sem ligação. Verifica a rede.'
    case 'auth/operation-not-allowed':
      return 'O login com email ainda não está ativo. Fala com quem gere a app.'
    case 'auth/account-exists-with-different-credential':
      return 'Esse email já entra com outro método (por exemplo, Google).'
    default:
      return 'Não foi possível concluir. Tenta outra vez.'
  }
}

export function isPopupClosed(err: unknown) {
  const code = err instanceof FirebaseError ? err.code : ''
  return code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request'
}
