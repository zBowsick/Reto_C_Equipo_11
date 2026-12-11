export const CRITERIOS_CONTRASENA = {
  minLength: 8,
  hasUppercase: (value: string) => /[A-Z]/.test(value),
  hasSpecial: (value: string) => /[^A-Za-z0-9]/.test(value),
  hasValidLength: (value: string) => new TextEncoder().encode(value).length <= 72,
};

export function cumpleCriteriosContrasena(value: string): boolean {
  return (
    value.length >= CRITERIOS_CONTRASENA.minLength &&
    CRITERIOS_CONTRASENA.hasUppercase(value) &&
    CRITERIOS_CONTRASENA.hasSpecial(value) &&
    CRITERIOS_CONTRASENA.hasValidLength(value)
  );
}
