/**
 * Interface v2 button roles (ADR-048): gold `save` is the only one that saves, purple `go`
 * moves or opens, `ghost` is secondary and `danger` voids or deactivates.
 * The v1 names still work while the screens move over (PR 5 of Stage 6).
 */
export type ButtonRole = 'save' | 'go' | 'ghost' | 'danger';
type LegacyVariant = 'primary' | 'light' | 'gold';
export type ButtonVariant = ButtonRole | LegacyVariant;

const LEGACY: Record<LegacyVariant, ButtonRole> = { primary: 'go', light: 'ghost', gold: 'save' };

/** The role a variant stands for, old names included. */
export function buttonRole(variant: ButtonVariant): ButtonRole {
  return variant in LEGACY ? LEGACY[variant as LegacyVariant] : (variant as ButtonRole);
}
