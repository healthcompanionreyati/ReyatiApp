import { SignUp } from "@clerk/nextjs";
import RecoveryScreen from "@/app/components/RecoveryScreen";

export const dynamic = "force-dynamic";

export default function SignUpPage() {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    return <RecoveryScreen title="Account creation is not configured" message="This environment cannot open the identity service yet. No account or healthcare information has been changed." />;
  }
  return <main className="clerk-auth-shell" id="main-content">
    <a className="clerk-auth-brand" href="/">
      <img src="/brand/qivaya-logo-primary.png" alt="Qivaya" />
      <span>Care, intelligently connected</span>
    </a>
    <section className="clerk-auth-intro">
      <span>CREATE YOUR QIVAYA ACCOUNT</span>
      <h1>Your care journey starts here</h1>
      <p>One secure account for appointments, records, and care coordination.</p>
    </section>
    <SignUp
      routing="path"
      path="/sign-up"
      signInUrl="/sign-in"
      fallbackRedirectUrl="/auth"
      appearance={{
        variables: { colorPrimary: "#007a8f", colorBackground: "#ffffff", borderRadius: "0.9rem", fontFamily: "Manrope, Arial, sans-serif" },
        elements: { rootBox: "clerk-qivaya-root", cardBox: "clerk-card-box", card: "clerk-card", formButtonPrimary: "clerk-primary-button" },
      }}
    />
  </main>;
}
