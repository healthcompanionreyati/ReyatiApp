import { SignIn } from "@clerk/nextjs";
import RecoveryScreen from "@/app/components/RecoveryScreen";

export const dynamic = "force-dynamic";

export default function SignInPage() {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    return <RecoveryScreen title="Secure sign-in is not configured" message="This environment cannot open the identity service yet. No account or healthcare information has been changed." />;
  }
  return <main className="clerk-auth-shell" id="main-content">
    <a className="clerk-auth-brand" href="/">
      <img src="/brand/qivaya-logo-primary.png" alt="Qivaya" />
      <span>Care, intelligently connected</span>
    </a>
    <section className="clerk-auth-intro">
      <span>SECURE ACCOUNT ACCESS</span>
      <h1>Welcome to Qivaya</h1>
      <p>Continue to your private healthcare workspace.</p>
    </section>
    <SignIn
      routing="path"
      path="/sign-in"
      signUpUrl="/sign-up"
      fallbackRedirectUrl="/auth"
      appearance={{
        variables: { colorPrimary: "#007a8f", colorBackground: "#ffffff", borderRadius: "0.9rem", fontFamily: "Manrope, Arial, sans-serif" },
        elements: { rootBox: "clerk-qivaya-root", cardBox: "clerk-card-box", card: "clerk-card", formButtonPrimary: "clerk-primary-button" },
      }}
    />
  </main>;
}
