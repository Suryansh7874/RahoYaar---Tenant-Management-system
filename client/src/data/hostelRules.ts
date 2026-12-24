export interface HostelRule {
  id: string;
  icon: string;
  title: string;
  description: string;
}

export const HOSTEL_LIVING_RULES: HostelRule[] = [
  {
    id: "cleanliness",
    icon: "✨",
    title: "Maintain cleanliness",
    description:
      "Keep your room, shared spaces, and washrooms neat and hygienic at all times.",
  },
  {
    id: "privacy",
    icon: "🤝",
    title: "Respect other occupants' privacy",
    description:
      "Be considerate of roommates' personal space, belongings, and study time.",
  },
  {
    id: "noise",
    icon: "🔇",
    title: "Avoid loud noise and disturbances",
    description:
      "Keep music, calls, and conversations at a respectful volume, especially at night.",
  },
  {
    id: "timings",
    icon: "⏰",
    title: "Follow entry/exit timings",
    description:
      "Adhere to hostel gate timings and inform management in advance for late returns.",
  },
  {
    id: "substances",
    icon: "🚭",
    title: "No smoking, alcohol, or illegal substances",
    description:
      "Smoking, alcohol, and any prohibited substances are strictly forbidden on the premises.",
  },
  {
    id: "guests",
    icon: "🪪",
    title: "Guests require prior admin permission",
    description:
      "Visitors are only permitted with prior approval from the hostel administration.",
  },
  {
    id: "rent",
    icon: "💳",
    title: "Pay rent on time",
    description:
      "Clear monthly rent invoices by the due date and submit payment details promptly.",
  },
  {
    id: "electricity",
    icon: "💡",
    title: "Avoid unnecessary electricity wastage",
    description:
      "Switch off lights, fans, and appliances when leaving your room.",
  },
  {
    id: "maintenance",
    icon: "🛠️",
    title: "Report maintenance issues",
    description:
      "Inform the admin promptly about any plumbing, electrical, or fixture issues.",
  },
  {
    id: "property",
    icon: "🏠",
    title: "Do not damage property",
    description:
      "Take care of furniture, walls, and fittings; damages may incur repair charges.",
  },
];
