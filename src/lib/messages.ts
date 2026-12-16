// Textos que a app escreve para a pessoa enviar (convites). Funções puras.

/** Convite a quem o admin deu acesso, com o email com que deve entrar. */
export function inviteText(email: string, url: string) {
  return [
    'Olá! Já tens acesso à Caderneta FC, a app para registar a tua caderneta de cromos e trocar repetidos com amigos.',
    '',
    `Entra em ${url} com o email ${email}: "Entrar com Google" se for uma conta Google, ou "Criar conta" com esse email e uma palavra-passe.`,
  ].join('\n')
}
