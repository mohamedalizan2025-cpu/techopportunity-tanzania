export const GUEST_COOKIE = "techopp_guest";
export const TRIAL_DAYS = 365;
export const TRIAL_LIMIT = 2;

export function validGuestId(value: string | undefined): value is string {
  return !!value && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}
