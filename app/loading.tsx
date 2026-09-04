import SystemState from "@/app/ui/SystemState";

export default function Loading() {
  return <SystemState eyebrow="SECURE WORKSPACE" title="Preparing your secure workspace" message="Loading the latest information available to your Qivaya account." note="No care, payment, or access status is assumed while this page loads." tone="loading" showDestinations={false}/>;
}
