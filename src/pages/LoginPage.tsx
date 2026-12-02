import { useEffect, useState, type FormEvent } from 'react'
import {
  ArrowRight,
  CalendarCheck2,
  Check,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  Phone,
  UserRound,
} from 'lucide-react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Logo } from '../components/Logo'
import { useAuth } from '../context/AuthContext'

export function LoginPage() {
  const { user, signIn, signUp, isDemo } = useAuth()
  const navigate = useNavigate()
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [revealShown, setRevealShown] = useState(false)

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setRevealShown(true))
    return () => window.cancelAnimationFrame(frame)
  }, [])

  if (user) return <Navigate replace to="/eventos" />

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setLoading(true)
    setError(null)
    setMessage(null)
    const formData = new FormData(event.currentTarget)
    const email = String(formData.get('email') ?? '')
    const password = String(formData.get('password') ?? '')

    if (mode === 'login') {
      const result = await signIn(email, password)
      setLoading(false)
      if (result.error) setError(result.error)
      else navigate('/eventos')
      return
    }

    const result = await signUp(
      String(formData.get('fullName') ?? ''),
      email,
      password,
      String(formData.get('phone') ?? ''),
    )
    setLoading(false)
    if (result.error) setError(result.error)
    else if (result.needsEmailConfirmation) {
      setMessage('Cadastro realizado! Confira seu e-mail para confirmar a conta.')
    } else navigate('/eventos')
  }

  return (
    <div className="auth-page">
      <section className="auth-showcase">
        <div className="auth-showcase-glow auth-glow-one" />
        <div className="auth-showcase-glow auth-glow-two" />
        <Logo />
        <div className={`auth-showcase-copy t-stagger ${revealShown ? 'is-shown' : ''}`}>
          <span className="auth-kicker">
            <CalendarCheck2 size={17} /> Sua próxima experiência começa aqui
          </span>
          <h1 className="t-stagger-line t-stagger-line--1">Momentos incríveis merecem uma agenda simples.</h1>
          <p className="t-stagger-line t-stagger-line--2">
            Encontre eventos, confirme sua participação e acompanhe tudo em um
            só lugar.
          </p>
          <div className="auth-benefits">
            <span><Check size={17} /> Inscrição rápida e segura</span>
            <span><Check size={17} /> Todos os seus eventos organizados</span>
            <span><Check size={17} /> Novas experiências perto de você</span>
          </div>
        </div>
        <div className="auth-mini-card">
          <div className="mini-date"><strong>12</strong><span>DEZ</span></div>
          <div><small>Próximo evento</small><strong>Noite de Ideias</strong></div>
          <span className="mini-confirmed"><Check size={14} /> Confirmado</span>
        </div>
        <p className="auth-copyright">© 2026 Evento+. Todos os direitos reservados.</p>
      </section>

      <section className="auth-form-side">
        <div className="auth-mobile-logo"><Logo /></div>
        <div className={`auth-form-card t-input-wrap ${error ? 'is-error' : ''}`}>
          <div className={`auth-form-heading t-stagger ${revealShown ? 'is-shown' : ''}`}>
            <span className="t-stagger-line t-stagger-line--1">{mode === 'login' ? 'Bem-vindo de volta' : 'Crie sua conta'}</span>
            <h2 className="t-stagger-line t-stagger-line--2">{mode === 'login' ? 'Entre na sua conta' : 'Comece a descobrir eventos'}</h2>
            <p className="t-stagger-line t-stagger-line--3">
              {mode === 'login'
                ? 'Use seus dados para acessar sua agenda.'
                : 'Leva menos de um minuto para se cadastrar.'}
            </p>
          </div>

          {isDemo && (
            <div className="auth-demo-note">
              <strong>Modo demonstração:</strong> use qualquer e-mail e senha.
            </div>
          )}

          <form
            className={`auth-form t-input ${error ? 'is-error is-shaking' : ''}`}
            onInput={() => {
              if (error) setError(null)
            }}
            onSubmit={handleSubmit}
          >
            {mode === 'signup' && (
              <>
                <label>
                  Nome completo
                  <span className="input-wrap">
                    <UserRound size={18} />
                    <input name="fullName" placeholder="Como você quer ser chamado?" required />
                  </span>
                </label>
                <label>
                  Telefone <small>(opcional)</small>
                  <span className="input-wrap">
                    <Phone size={18} />
                    <input name="phone" placeholder="(63) 99999-9999" type="tel" />
                  </span>
                </label>
              </>
            )}
            <label>
              E-mail
              <span className="input-wrap">
                <Mail size={18} />
                <input name="email" placeholder="voce@exemplo.com" required type="email" />
              </span>
            </label>
            <label>
              Senha
              <span className="input-wrap">
                <LockKeyhole size={18} />
                <input
                  minLength={6}
                  name="password"
                  placeholder="Mínimo de 6 caracteres"
                  required
                  type={showPassword ? 'text' : 'password'}
                />
                <button
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  onClick={() => setShowPassword((current) => !current)}
                  type="button"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </span>
            </label>

            {error && <p className="form-message form-error t-error-msg">{error}</p>}
            {message && <p className="form-message form-success">{message}</p>}

            <button className="button button-primary auth-submit" disabled={loading} type="submit">
              {loading ? 'Aguarde...' : mode === 'login' ? 'Entrar' : 'Criar minha conta'}
              {!loading && <ArrowRight size={18} />}
            </button>
          </form>

          <p className="auth-switch">
            {mode === 'login' ? 'Ainda não tem uma conta?' : 'Já possui uma conta?'}
            <button
              onClick={() => {
                setMode((current) => (current === 'login' ? 'signup' : 'login'))
                setError(null)
                setMessage(null)
              }}
              type="button"
            >
              {mode === 'login' ? 'Cadastre-se grátis' : 'Entrar agora'}
            </button>
          </p>
        </div>
      </section>
    </div>
  )
}
