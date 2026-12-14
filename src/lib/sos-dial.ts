/** Dedicated SOS USSD — never nested in the main Rieraa menu. */
export const sosDialCode =
  (import.meta.env.VITE_SOS_USSD_DIAL_CODE as string | undefined)?.trim() || "*384*96429#";
