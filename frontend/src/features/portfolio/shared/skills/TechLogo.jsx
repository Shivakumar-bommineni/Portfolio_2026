import { Code2, Database, KeyRound, Server, ServerCog } from "lucide-react";

const shield = "M3.6 2h16.8l-1.5 17L12 22l-6.9-3z";
const hexagon = "M12 1.8 20.9 6.9v10.2L12 22.2 3.1 17.1V6.9z";
const text = (t, x, y, size, fill = "#fff") => <text x={x} y={y} fontSize={size} fontWeight="800" fontFamily="Inter, Arial, sans-serif" textAnchor="middle" fill={fill}>{t}</text>;

/* Simple drawings in each technology's colour. `test` is matched against the name; the first hit wins. */
const LOGOS = [
  { test: /react/i, color: "#22b8dc", art: <g fill="none" stroke="#22b8dc" strokeWidth="1.5"><ellipse cx="12" cy="12" rx="10.4" ry="4" /><ellipse cx="12" cy="12" rx="10.4" ry="4" transform="rotate(60 12 12)" /><ellipse cx="12" cy="12" rx="10.4" ry="4" transform="rotate(120 12 12)" /><circle cx="12" cy="12" r="1.7" fill="#22b8dc" /></g> },
  { test: /next/i, color: "#7a8599", art: <><circle cx="12" cy="12" r="10.4" fill="#0b0f19" stroke="#7a8599" strokeWidth=".8" /><path d="M8.4 16.5v-9l8.4 11.2M15.7 7.5v6.2" fill="none" stroke="#fff" strokeWidth="1.7" /></> },
  { test: /nuxt/i, color: "#00c978", art: <path d="m2 18.5 6.6-11.6 3.5 6.1M8.5 18.5l6-10.8L22 18.5zM2 18.5h6.5" fill="none" stroke="#00c978" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" /> },
  { test: /vue/i, color: "#3fb27f", art: <><path d="M1.5 4h4.3L12 14.8 18.2 4h4.3L12 21.8z" fill="#3fb27f" /><path d="M5.8 4h3.8L12 8.2 14.4 4h3.8L12 14.8z" fill="#35495e" /></> },
  { test: /typescript/i, color: "#3178c6", art: <><rect x="2" y="2" width="20" height="20" rx="3" fill="#3178c6" />{text("TS", 13.2, 18.6, 10)}</> },
  { test: /javascript/i, color: "#e3c61c", art: <><rect x="2" y="2" width="20" height="20" rx="3" fill="#f0d722" />{text("JS", 13.4, 18.6, 10, "#1c1c12")}</> },
  { test: /html/i, color: "#e8562f", art: <><path d={shield} fill="#e8562f" /><path d="M16.8 7H7.6l.4 4.6h8l-.5 4.6-3.5 1.2-3.5-1.2-.2-2" fill="none" stroke="#fff" strokeWidth="1.7" /></> },
  { test: /tailwind/i, color: "#1fb1cf", art: <path d="M6.5 10.4q1.3-4.6 5.2-4.6c5 0 4.2 4.7 8.8 2.6-1.3 3.8-3 4.7-5.2 4.7-5 0-4.2-4.8-8.8-2.7zM1.7 16.3q1.3-4.6 5.2-4.6c5 0 4.2 4.7 8.8 2.6-1.3 3.8-3 4.7-5.2 4.7-5 0-4.2-4.8-8.8-2.7z" fill="#1fb1cf" /> },
  { test: /css/i, color: "#2f7fe0", art: <><path d={shield} fill="#2f7fe0" /><path d="M7.3 7h9.4l-.4 4.6H8M16.3 11.6l-.4 4.6-3.9 1.2-3.7-1.2-.2-2" fill="none" stroke="#fff" strokeWidth="1.7" /></> },
  { test: /node/i, color: "#4fa03f", art: <><path d={hexagon} fill="#4fa03f" />{text("JS", 12.2, 15.6, 9)}</> },
  { test: /socket/i, color: "#8b98ad", art: <><circle cx="12" cy="12" r="10" fill="none" stroke="#8b98ad" strokeWidth="2" /><path d="m8 11.4 7.2-5.5-3.4 5.5zM16 12.6l-7.2 5.5 3.4-5.5z" fill="#8b98ad" /></> },
  { test: /postgres/i, color: "#4a86c0", art: <><path d="M12 2.4c5.8 0 9.2 2.6 9.2 7.3 0 3.6-2 7.3-4 7.3-1.300 0-1.600-1-1.600-2.300v4.500c0 1.700-1.200 2.700-2.700 2.700s-2.500-1-2.500-2.700v-3.700c-1 .9-2.100 1.500-3.200 1.500-2.700 0-4.400-3.800-4.400-7.600 0-4.500 3.500-7 9.200-7z" fill="#4a86c0" /><circle cx="8.600" cy="8.500" r="1.050" fill="#fff" /><circle cx="15" cy="8.500" r="1.050" fill="#fff" /><path d="M11.800 7.500v5.500q0 1.700-1.800 1.700" fill="none" stroke="#fff" strokeWidth="1.300" strokeLinecap="round" /></> },
  { test: /mongo/i, color: "#3fa34d", art: <><path d="M12 1.500c.6 2 6 5.300 6 11.200 0 4.300-3.100 6.600-5.300 7.700L12 22.500l-.7-2.100C9.100 19.300 6 17 6 12.700 6 6.800 11.400 3.500 12 1.500z" fill="#3fa34d" /><path d="M12 6v14" stroke="#d6f3d9" strokeWidth="1.100" /></> },
  { test: /git/i, color: "#ee5b3a", art: <><rect x="4.200" y="4.200" width="15.600" height="15.600" rx="2.200" transform="rotate(45 12 12)" fill="#ee5b3a" /><path d="M9.300 6.700v0l2.700 2.600v6.400M12 9.500l3.300 3.200" stroke="#fff" strokeWidth="1.500" fill="none" /><g fill="#fff"><circle cx="12" cy="9.300" r="1.600" /><circle cx="12" cy="16" r="1.600" /><circle cx="15.500" cy="12.800" r="1.600" /></g></> },
  { test: /docker/i, color: "#2496ed", art: <g fill="#2496ed"><path d="M1.300 12.300h17.500c1 0 1.900-.4 2.400-1.200.6.200 1.200.2 1.700 0-.5 1.600-1.700 2.400-3.300 2.500-1.300 4.300-4.600 6.600-9.300 6.600-5.700 0-8.900-3-9-7.900z" /><path d="M3.300 9.100h2.500v2.400H3.300zM6.400 9.100h2.500v2.400H6.400zM9.500 9.100H12v2.400H9.500zM12.600 9.100h2.500v2.400h-2.500zM6.400 6h2.500v2.400H6.400zM9.500 6H12v2.400H9.500zM9.500 3H12v2.300H9.500z" /></g> },
  { test: /aws/i, color: "#f29a26", art: <><text x="12" y="13" fontSize="9.500" fontWeight="800" fontFamily="Inter, Arial, sans-serif" textAnchor="middle" fill="currentColor">aws</text><path d="M3.500 16.300c5 3.600 12 3.600 16.600.4M20.700 19.200c.7-1.300.9-2.400.6-3-.6-.4-1.700-.4-3 0" fill="none" stroke="#f29a26" strokeWidth="1.700" strokeLinecap="round" /></> },
  { test: /\.net/i, color: "#7a5be0", art: <><circle cx="12" cy="12" r="10.400" fill="#6a46d8" />{text(".NET", 11.700, 14.500, 7)}</> },
  { test: /jwt|auth/i, color: "#d94a8c", Icon: KeyRound },
  { test: /api/i, color: "#7c6cf0", Icon: ServerCog },
  { test: /sql/i, color: "#4a86c0", Icon: Database },
];
const BY_CAT = { Backend: ["#8b6cf0", Server], Database: ["#22a57a", Database] };

const find = (skill) => LOGOS.find((l) => l.test.test(skill?.name || ""));
export const hasLogo = (name) => Boolean(find({ name }));
export const techColor = (skill) => find(skill)?.color || BY_CAT[skill?.cat]?.[0] || "#4f8cff";

/** Logo of a skill; one that is not known here shows a general icon in its category's colour. */
export default function TechLogo({ skill, size = 28 }) {
  const logo = find(skill);
  if (logo?.art) return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">{logo.art}</svg>;
  const Icon = logo?.Icon || BY_CAT[skill?.cat]?.[1] || Code2;
  return <Icon size={size * 0.9} color={techColor(skill)} aria-hidden="true" />;
}
