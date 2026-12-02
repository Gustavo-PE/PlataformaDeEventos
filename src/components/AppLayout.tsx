import { useState } from 'react'
import {
  Building2,
  CalendarDays,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  ShieldCheck,
  TicketCheck,
  X,
} from 'lucide-react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { initials } from '../lib/format'
import { Logo } from './Logo'

const pageTitles: Record<string, { eyebrow: string; title: string }> = {
  '/eventos': { eyebrow: 'Explorar', title: 'Descubra novos eventos' },
  '/meus-eventos': { eyebrow: 'Minha agenda', title: 'Meus eventos' },
  '/admin/eventos': { eyebrow: 'Administração', title: 'Gerenciar eventos' },
  '/admin/locais': { eyebrow: 'Administração', title: 'Locais disponíveis' },
}

export function AppLayout() {
  const { profile, user, signOut, isDemo } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const page = pageTitles[location.pathname] ?? pageTitles['/eventos']
  const isAdmin = profile?.role === 'admin'

  const closeMenu = () => setMenuOpen(false)
  const handleSignOut = async () => {
    await signOut()
    navigate('/login')
  }

  return (
    <div className="app-shell">
      {menuOpen && (
        <button
          aria-label="Fechar menu"
          className="sidebar-overlay"
          onClick={closeMenu}
          type="button"
        />
      )}
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-header">
          <Logo />
          <button
            aria-label="Fechar menu"
            className="sidebar-close"
            onClick={closeMenu}
            type="button"
          >
            <X size={21} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Navegação principal">
          <span className="nav-section-label">Navegação</span>
          <NavLink onClick={closeMenu} to="/eventos">
            <LayoutDashboard size={19} />
            <span>Explorar eventos</span>
          </NavLink>
          <NavLink onClick={closeMenu} to="/meus-eventos">
            <TicketCheck size={19} />
            <span>Meus eventos</span>
          </NavLink>

          {isAdmin && (
            <>
              <span className="nav-section-label nav-admin-label">
                <ShieldCheck size={14} /> Administração
              </span>
              <NavLink onClick={closeMenu} to="/admin/eventos">
                <CalendarDays size={19} />
                <span>Gerenciar eventos</span>
              </NavLink>
              <NavLink onClick={closeMenu} to="/admin/locais">
                <Building2 size={19} />
                <span>Locais</span>
              </NavLink>
            </>
          )}
        </nav>

        {isAdmin && (
          <NavLink className="sidebar-create" to="/admin/eventos?novo=1">
            <PlusCircle size={18} /> Novo evento
          </NavLink>
        )}

        <div className="sidebar-profile">
          <span className="avatar">{initials(profile?.full_name)}</span>
          <div>
            <strong>{profile?.full_name ?? 'Usuário'}</strong>
            <small>{isAdmin ? 'Administrador' : 'Participante'}</small>
          </div>
          <button aria-label="Sair" onClick={handleSignOut} type="button">
            <LogOut size={18} />
          </button>
        </div>
      </aside>

      <div className="app-main">
        <header className="topbar">
          <button
            aria-label="Abrir menu"
            className="mobile-menu-button"
            onClick={() => setMenuOpen(true)}
            type="button"
          >
            <Menu size={22} />
          </button>
          <div className="topbar-title">
            <span>{page.eyebrow}</span>
            <h1>{page.title}</h1>
          </div>
          <button className="topbar-user" type="button">
            <span className="avatar avatar-small">{initials(profile?.full_name)}</span>
            <span className="topbar-user-copy">
              <strong>{profile?.full_name?.split(' ')[0] ?? 'Usuário'}</strong>
              <small>{user?.email}</small>
            </span>
            <ChevronDown size={17} />
          </button>
        </header>

        {isDemo && (
          <div className="demo-banner">
            <span>Modo demonstração</span>
            Os dados exibidos são locais. Configure o arquivo <code>.env</code> para usar o Supabase.
          </div>
        )}

        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
