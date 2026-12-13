import type { ReactNode } from "react";

type IconProps = { size?: number };

function Icon({ size = 24, children }: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export function IconPath(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="9" fill="currentColor" fillOpacity=".14" />
      <path d="m15.8 8.2-2 5.6-5.6 2 2-5.6z" fill="currentColor" />
    </Icon>
  );
}

export function IconQuest(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M6 21V4m0 1c5-4 8 4 13 0v10c-5 4-8-4-13 0" fill="currentColor" fillOpacity=".14" />
    </Icon>
  );
}

export function IconBook(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 6c-2.5-2.2-5.6-2.6-9-1v13c3.4-1.6 6.5-1.2 9 1 2.5-2.2 5.6-2.6 9-1V5c-3.4-1.6-6.5-1.2-9 1zm0 0v13" fill="currentColor" fillOpacity=".14" />
    </Icon>
  );
}

export function IconProfile(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="8" r="3.6" fill="currentColor" fillOpacity=".14" />
      <path d="M5 20v-1.6a7 7 0 0 1 14 0V20" />
    </Icon>
  );
}

export function IconFamily(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="9" cy="7.5" r="3.1" fill="currentColor" fillOpacity=".14" />
      <circle cx="17.5" cy="10" r="2.3" fill="currentColor" fillOpacity=".14" />
      <path d="M3 20v-1.8a6 6 0 0 1 12 0V20m2.4-5c2.2 0 3.6 1.4 3.6 3.5V20" />
    </Icon>
  );
}

export function IconSpeaker(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 9h3l5-4v14l-5-4H4z" fill="currentColor" fillOpacity=".14" />
      <path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" />
    </Icon>
  );
}

export function IconSpeakerOff(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 9h3l5-4v14l-5-4H4z" fill="currentColor" fillOpacity=".14" />
      <path d="m16 9 5 6m0-6-5 6" />
    </Icon>
  );
}

export function IconClose(props: IconProps) {
  return <Icon {...props}><path d="m7 7 10 10M17 7 7 17" /></Icon>;
}

export function IconHint(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M8.5 15.5c0-2-2.5-2.7-2.5-6a6 6 0 0 1 12 0c0 3.3-2.5 4-2.5 6z" fill="currentColor" fillOpacity=".14" />
      <path d="M9 19h6m-4.5 3h3" />
    </Icon>
  );
}

export function IconHelp(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="9" fill="currentColor" fillOpacity=".14" />
      <path d="M9.6 9a2.5 2.5 0 1 1 3.8 2.1c-.9.5-1.4 1-1.4 2.3m0 2.8h.01" />
    </Icon>
  );
}

export function IconCheck(props: IconProps) {
  return <Icon {...props}><path d="m5 12 4.5 4.5L19 7" /></Icon>;
}

export function IconNext(props: IconProps) {
  return <Icon {...props}><path d="m9 6 6 6-6 6" /></Icon>;
}

export function IconLock(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="5" y="10" width="14" height="10" rx="3" fill="currentColor" fillOpacity=".14" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v2" />
    </Icon>
  );
}

export function IconCertificate(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="m2 9 10-5 10 5-10 5z" fill="currentColor" fillOpacity=".14" />
      <path d="M6 11v5c3 3 9 3 12 0v-5m4-2v6" />
    </Icon>
  );
}

export function IconCrown(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M3 18h18l-1.5-10-4.5 4-3-6-3 6-4.5-4z" fill="currentColor" fillOpacity=".16" />
    </Icon>
  );
}

export function IconMic(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" fillOpacity=".14" />
      <path d="M5 11a7 7 0 0 0 14 0m-7 7v3m-3 0h6" />
    </Icon>
  );
}

export function IconPlay(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M7 5v14l12-7z" fill="currentColor" fillOpacity=".16" />
    </Icon>
  );
}

export function IconPause(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor" fillOpacity=".16" />
      <rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor" fillOpacity=".16" />
    </Icon>
  );
}

export function IconCards(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3" y="6" width="13" height="14" rx="2" fill="currentColor" fillOpacity=".14" />
      <path d="M8 6V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" />
    </Icon>
  );
}

export function IconDrop(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 3c-2 4-7 7.6-7 12a7 7 0 0 0 14 0c0-4.4-5-8-7-12Z" fill="currentColor" fillOpacity=".16" />
      <path d="M8.5 15.5a3.5 3.5 0 0 0 3.5 3.5" />
    </Icon>
  );
}

export function IconFlame(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 3c1 4.5 6.5 5.5 6.5 11.5a6.5 6.5 0 1 1-13 0c0-2.2 1.1-4 2.5-5.5.4 1.6 1.4 2.4 2 2.5C11.2 8.9 12 5.7 12 3Z" fill="currentColor" fillOpacity=".16" />
    </Icon>
  );
}

export function IconStar({ filled, ...props }: IconProps & { filled: boolean }) {
  return (
    <Icon {...props}>
      <path d="m12 2.5 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5-5.8-3.1-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9z" fill={filled ? "currentColor" : "none"} />
    </Icon>
  );
}
