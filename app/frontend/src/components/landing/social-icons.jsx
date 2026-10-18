function XIcon({ size = 18 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  );
}

function InstagramIcon({ size = 18 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function YoutubeIcon({ size = 18 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M2.5 17.5A2.5 2.5 0 0 0 5 20h14a2.5 2.5 0 0 0 2.5-2.5v-11A2.5 2.5 0 0 0 19 4H5a2.5 2.5 0 0 0-2.5 2.5z" />
      <polygon points="10,8 16,12 10,16" />
    </svg>
  );
}

const SOCIAL_ICONS = [XIcon, InstagramIcon, YoutubeIcon];

export default function SocialIcons() {
  return (
    <div className="mt-6 flex gap-3">
      {SOCIAL_ICONS.map((Icon, index) => (
        <button
          key={index}
          className="flex h-9 w-9 items-center justify-center border border-white/20 text-gray-300 transition-colors hover:border-white hover:text-white"
          aria-label="Social media"
        >
          <Icon size={17} />
        </button>
      ))}
    </div>
  );
}
