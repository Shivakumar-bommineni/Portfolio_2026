import { Boxes, GraduationCap, QrCode, HardHat, ShoppingBag, Stethoscope, UserSearch, UsersRound } from "lucide-react";

const ICONS = [
  [/\besh\b|safety/i, HardHat],
  [/learning|lms/i, GraduationCap],
  [/hrmis|hris|human resource/i, UsersRound],
  [/ats|applicant|recruit/i, UserSearch],
  [/hospital|health|doctor/i, Stethoscope],
  [/commerce|shop|store/i, ShoppingBag],
  [/visitor|qr/i, QrCode],
];

export const projectIcon = (title = "") => ICONS.find(([re]) => re.test(title))?.[1] || Boxes;
