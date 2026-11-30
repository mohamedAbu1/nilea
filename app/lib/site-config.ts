const phoneNumbers = [
  { display: "+201018539889", tel: "+201018539889" },
  { display: "+41765082885", tel: "+41765082885" },
  { display: "+201064026826", tel: "+201064026826" },
] as const;

export const SITE_CONTACT = {
  email: "info@alpnile.com",
  phoneNumbers,
  phoneDisplay: phoneNumbers[0].display,
  phoneTel: phoneNumbers[0].tel,
  whatsappNumber: "201018539889",
} as const;
