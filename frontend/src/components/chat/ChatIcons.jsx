import {
  ArrowUp,
  FileText,
  LogOut,
  Menu,
  Paperclip,
  PanelLeftClose,
  PencilLine,
  Plus,
  Search,
  UserRound,
  X,
} from 'lucide-react'
import './ChatIcons.css'

const icons = {
  menu: Menu,
  close: X,
  search: Search,
  plus: Plus,
  compose: PencilLine,
  logout: LogOut,
  user: UserRound,
  send: ArrowUp,
  attach: Paperclip,
  panel: PanelLeftClose,
}

export function Icon({ name, size = 18 }) {
  const LucideIcon = icons[name] ?? FileText
  return <LucideIcon size={size} strokeWidth={1.8} aria-hidden="true" focusable="false" />
}

export function AssistantAvatar() {
  return <img className="assistant-avatar" src="/assistant-orb.png" alt="Vault assistant" />
}
