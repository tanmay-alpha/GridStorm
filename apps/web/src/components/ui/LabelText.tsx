/**
 * Text of an upper-cased `.gs-label`: bracketed units and symbols keep their own case, because
 * "kV", "s_nom" and "ρ" upper-cased ("KV", "S_NOM", "Ρ") are different or wrong symbols.
 */
export function LabelText({ children }: { children: string }) {
  return children
    .split(/(\[[^\]]*\]|\([^)]*\)|ρ)/)
    .map((part, i) => (i % 2 ? <span key={i} className="normal-case">{part}</span> : part))
}
