"use client";

import SystemState from "@/app/ui/SystemState";

type RecoveryScreenProps = {
  title: string;
  message: string;
  retry?: () => void;
};

export default function RecoveryScreen({ title, message, retry }: RecoveryScreenProps) {
  return <SystemState eyebrow="SAFE RECOVERY" title={title} message={message} note="Your secure Qivaya data is not displayed on this recovery screen." retry={retry}/>;
}
